const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: import(\"lib.js\").then(doThis);", () => {
  assert.deepStrictEqual(parse("import(\"lib.js\").then(doThis);").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: {
          type: "MemberExpression",
          object: {
            type: "ImportExpression",
            source: { type: "Literal", value: "lib.js" },
            options: null,
          },
          computed: false,
          property: { type: "Identifier", name: "then" },
          optional: false,
        },
        arguments: [{ type: "Identifier", name: "doThis" }],
        optional: false,
      },
    },
  ])
})

test("parse: async function bar(){ await import(\"./nchanged\") }", () => {
  assert.deepStrictEqual(
    parse("async function bar(){ await import(\"./nchanged\") }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "bar" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ExpressionStatement",
              expression: {
                type: "AwaitExpression",
                argument: {
                  type: "ImportExpression",
                  source: { type: "Literal", value: "./nchanged" },
                  options: null,
                },
              },
            },
          ],
        },
        async: true,
        generator: false,
      },
    ]
  )
})

test("parse: function loadImport(file) { import(file).then(() => {}), ...", () => {
  assert.deepStrictEqual(
    parse("function loadImport(file) { import(file).then(() => {}), console.log(\"Done.\"); }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "loadImport" },
        params: [{ type: "Identifier", name: "file" }],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ExpressionStatement",
              expression: {
                type: "SequenceExpression",
                expressions: [
                  {
                    type: "CallExpression",
                    callee: {
                      type: "MemberExpression",
                      object: {
                        type: "ImportExpression",
                        source: { type: "Identifier", name: "file" },
                        options: null,
                      },
                      computed: false,
                      property: { type: "Identifier", name: "then" },
                      optional: false,
                    },
                    arguments: [
                      {
                        type: "ArrowFunctionExpression",
                        params: [],
                        body: { type: "BlockStatement", body: [] },
                        async: false,
                        expression: false,
                        generator: false,
                      },
                    ],
                    optional: false,
                  },
                  {
                    type: "CallExpression",
                    callee: {
                      type: "MemberExpression",
                      object: { type: "Identifier", name: "console" },
                      computed: false,
                      property: { type: "Identifier", name: "log" },
                      optional: false,
                    },
                    arguments: [{ type: "Literal", value: "Done." }],
                    optional: false,
                  },
                ],
              },
            },
          ],
        },
        async: false,
        generator: false,
      },
    ]
  )
})

test("parse: rejects {import}", () => {
  assert.throws(() => parse("{import}"), {
    name: "SyntaxError",
    message: "[1:7-1:8]: The import keyword can only be used with the module goal",
  })
})

test("parse: rejects import(\"x", () => {
  assert.throws(() => parse("import(\"x"), {
    name: "SyntaxError",
    message: "[1:7-1:9]: Unterminated string literal",
  })
})

test("parse: rejects import{x}", () => {
  assert.throws(() => parse("import{x}"), {
    name: "SyntaxError",
    message: "[1:8-1:9]: Expected 'from'",
  })
})

test("parse: rejects import.wat", () => {
  assert.throws(() => parse("import.wat"), {
    name: "SyntaxError",
    message: "[1:7-1:10]: The only valid meta property for import is 'import.meta'",
  })
})

test("parse: rejects import(...y)", () => {
  assert.throws(() => parse("import(...y)"), {
    name: "SyntaxError",
    message: "[1:7-1:10]: ... is not allowed in import()",
  })
})

test("parse: rejects new import(x)", () => {
  assert.throws(() => parse("new import(x)"), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Cannot use new with import(...)",
  })
})
