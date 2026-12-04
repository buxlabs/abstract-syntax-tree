const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: import.meta()", () => {
  assert.deepStrictEqual(parse("import.meta()").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: {
          type: "MetaProperty",
          meta: { type: "Identifier", name: "import" },
          property: { type: "Identifier", name: "meta" },
        },
        arguments: [],
        optional: false,
      },
    },
  ])
})

test("parse: x = import.meta", () => {
  assert.deepStrictEqual(parse("x = import.meta").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "x" },
        operator: "=",
        right: {
          type: "MetaProperty",
          meta: { type: "Identifier", name: "import" },
          property: { type: "Identifier", name: "meta" },
        },
      },
    },
  ])
})

test("parse: delete import.meta", () => {
  assert.deepStrictEqual(parse("delete import.meta").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "delete",
        argument: {
          type: "MetaProperty",
          meta: { type: "Identifier", name: "import" },
          property: { type: "Identifier", name: "meta" },
        },
        prefix: true,
      },
    },
  ])
})

test("parse: t = [...import.meta]", () => {
  assert.deepStrictEqual(parse("t = [...import.meta]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "t" },
        operator: "=",
        right: {
          type: "ArrayExpression",
          elements: [
            {
              type: "SpreadElement",
              argument: {
                type: "MetaProperty",
                meta: { type: "Identifier", name: "import" },
                property: { type: "Identifier", name: "meta" },
              },
            },
          ],
        },
      },
    },
  ])
})

test("parse: do { import.meta } while (0)", () => {
  assert.deepStrictEqual(parse("do { import.meta } while (0)").body, [
    {
      type: "DoWhileStatement",
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "MetaProperty",
              meta: { type: "Identifier", name: "import" },
              property: { type: "Identifier", name: "meta" },
            },
          },
        ],
      },
      test: { type: "Literal", value: 0 },
    },
  ])
})

test("parse: const size = import.meta.scriptElement.dataset.size || 300;", () => {
  assert.deepStrictEqual(
    parse("const size = import.meta.scriptElement.dataset.size || 300;").body,
    [
      {
        type: "VariableDeclaration",
        kind: "const",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "size" },
            init: {
              type: "LogicalExpression",
              left: {
                type: "MemberExpression",
                object: {
                  type: "MemberExpression",
                  object: {
                    type: "MemberExpression",
                    object: {
                      type: "MetaProperty",
                      meta: { type: "Identifier", name: "import" },
                      property: { type: "Identifier", name: "meta" },
                    },
                    computed: false,
                    property: { type: "Identifier", name: "scriptElement" },
                    optional: false,
                  },
                  computed: false,
                  property: { type: "Identifier", name: "dataset" },
                  optional: false,
                },
                computed: false,
                property: { type: "Identifier", name: "size" },
                optional: false,
              },
              right: { type: "Literal", value: 300 },
              operator: "||",
            },
          },
        ],
      },
    ]
  )
})

test("parse: rejects import.\\\\u006deta;", () => {
  assert.throws(() => parse("import.\\u006deta;"), {
    name: "SyntaxError",
    message: "[1:7-1:16]: 'import.meta' must not contain escaped characters",
  })
})

test("parse: rejects import.m\\\\u0065ta;", () => {
  assert.throws(() => parse("import.m\\u0065ta;"), {
    name: "SyntaxError",
    message: "[1:7-1:16]: 'import.meta' must not contain escaped characters",
  })
})
