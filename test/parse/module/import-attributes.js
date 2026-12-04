const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: import foo from \"bar\" with { type: \"json\" };", () => {
  assert.deepStrictEqual(
    parse("import foo from \"bar\" with { type: \"json\" };").body,
    [
      {
        type: "ImportDeclaration",
        specifiers: [
          {
            type: "ImportDefaultSpecifier",
            local: { type: "Identifier", name: "foo" },
          },
        ],
        source: { type: "Literal", value: "bar" },
        attributes: [
          {
            type: "ImportAttribute",
            key: { type: "Identifier", name: "type" },
            value: { type: "Literal", value: "json" },
          },
        ],
      },
    ]
  )
})

test("parse: export * as foo from './foo' with { type: 'json' };", () => {
  assert.deepStrictEqual(
    parse("export * as foo from './foo' with { type: 'json' };").body,
    [
      {
        type: "ExportAllDeclaration",
        source: { type: "Literal", value: "./foo" },
        exported: { type: "Identifier", name: "foo" },
        attributes: [
          {
            type: "ImportAttribute",
            key: { type: "Identifier", name: "type" },
            value: { type: "Literal", value: "json" },
          },
        ],
      },
    ]
  )
})

test("parse: export { foo, } from './foo' with { type: 'html' };", () => {
  assert.deepStrictEqual(
    parse("export { foo, } from './foo' with { type: 'html' };").body,
    [
      {
        type: "ExportNamedDeclaration",
        declaration: null,
        specifiers: [
          {
            type: "ExportSpecifier",
            local: { type: "Identifier", name: "foo" },
            exported: { type: "Identifier", name: "foo" },
          },
        ],
        source: { type: "Literal", value: "./foo" },
        attributes: [
          {
            type: "ImportAttribute",
            key: { type: "Identifier", name: "type" },
            value: { type: "Literal", value: "html" },
          },
        ],
      },
    ]
  )
})

test("parse: for await (let module of [import('module', { type: 'json'...", () => {
  assert.deepStrictEqual(
    parse("for await (let module of [import('module', { type: 'json' })]) {}").body,
    [
      {
        type: "ForOfStatement",
        left: {
          type: "VariableDeclaration",
          kind: "let",
          declarations: [
            {
              type: "VariableDeclarator",
              id: { type: "Identifier", name: "module" },
              init: null,
            },
          ],
        },
        right: {
          type: "ArrayExpression",
          elements: [
            {
              type: "ImportExpression",
              source: { type: "Literal", value: "module" },
              options: {
                type: "ObjectExpression",
                properties: [
                  {
                    type: "Property",
                    key: { type: "Identifier", name: "type" },
                    value: { type: "Literal", value: "json" },
                    kind: "init",
                    computed: false,
                    method: false,
                    shorthand: false,
                  },
                ],
              },
            },
          ],
        },
        body: { type: "BlockStatement", body: [] },
        await: true,
      },
    ]
  )
})

test("parse: import foo from \"bar\" with { type: \"json\", \"data-type\": \"...", () => {
  assert.deepStrictEqual(
    parse("import foo from \"bar\" with { type: \"json\", \"data-type\": \"json\" };").body,
    [
      {
        type: "ImportDeclaration",
        specifiers: [
          {
            type: "ImportDefaultSpecifier",
            local: { type: "Identifier", name: "foo" },
          },
        ],
        source: { type: "Literal", value: "bar" },
        attributes: [
          {
            type: "ImportAttribute",
            key: { type: "Identifier", name: "type" },
            value: { type: "Literal", value: "json" },
          },
          {
            type: "ImportAttribute",
            key: { type: "Literal", value: "data-type" },
            value: { type: "Literal", value: "json" },
          },
        ],
      },
    ]
  )
})

test("parse: async function load() { return import('module', { type: '...", () => {
  assert.deepStrictEqual(
    parse("async function load() { return import('module', { type: 'json' }); }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "load" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ReturnStatement",
              argument: {
                type: "ImportExpression",
                source: { type: "Literal", value: "module" },
                options: {
                  type: "ObjectExpression",
                  properties: [
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "type" },
                      value: { type: "Literal", value: "json" },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                  ],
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

test("parse: var promise; for (promise = import('./2nd-param_FIXTURE.j...", () => {
  assert.deepStrictEqual(
    parse("var promise; for (promise = import('./2nd-param_FIXTURE.js', 'test262' in {} || undefined); false; );").body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "promise" },
            init: null,
          },
        ],
      },
      {
        type: "ForStatement",
        init: {
          type: "AssignmentExpression",
          left: { type: "Identifier", name: "promise" },
          operator: "=",
          right: {
            type: "ImportExpression",
            source: { type: "Literal", value: "./2nd-param_FIXTURE.js" },
            options: {
              type: "LogicalExpression",
              left: {
                type: "BinaryExpression",
                left: { type: "Literal", value: "test262" },
                right: { type: "ObjectExpression", properties: [] },
                operator: "in",
              },
              right: { type: "Identifier", name: "undefined" },
              operator: "||",
            },
          },
        },
        test: { type: "Literal", value: false },
        update: null,
        body: { type: "EmptyStatement" },
      },
    ]
  )
})

test("parse: rejects import foo from \"bar\" with { type:", () => {
  assert.throws(() => parse("import foo from \"bar\" with { type: "), {
    name: "SyntaxError",
    message: "[1:34-1:35]: Unexpected token: 'end of source'",
  })
})

test("parse: rejects import foo from \"bar\" with { 1: \"foo\" };", () => {
  assert.throws(() => parse("import foo from \"bar\" with { 1: \"foo\" };"), {
    name: "SyntaxError",
    message: "[1:29-1:30]: Unexpected token: 'number'",
  })
})

test("parse: rejects import(\"module\", { type: \"json\", \"extra\": \"value\"", () => {
  assert.throws(() => parse("import(\"module\", { type: \"json\", \"extra\": \"value\" "), {
    name: "SyntaxError",
    message: "[1:49-1:50]: Expected '}'",
  })
})

test("parse: rejects import x from './import-attribute-1_FIXTURE.js' with { ty...", () => {
  assert.throws(() => parse("import x from './import-attribute-1_FIXTURE.js' with {\n  type: 'json',\n  'type': ''\n};"), {
    name: "SyntaxError",
    message: "[4:0-4:1]: Duplicate binding 'type'",
  })
})
