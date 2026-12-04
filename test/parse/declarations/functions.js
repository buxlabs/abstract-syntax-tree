const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: function* x() { for (const [j = yield] in (x) => {}) {} }", () => {
  assert.deepStrictEqual(
    parse("function* x() { for (const [j = yield] in (x) => {}) {} }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "x" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ForInStatement",
              body: { type: "BlockStatement", body: [] },
              left: {
                type: "VariableDeclaration",
                kind: "const",
                declarations: [
                  {
                    type: "VariableDeclarator",
                    id: {
                      type: "ArrayPattern",
                      elements: [
                        {
                          type: "AssignmentPattern",
                          left: { type: "Identifier", name: "j" },
                          right: {
                            type: "YieldExpression",
                            argument: null,
                            delegate: false,
                          },
                        },
                      ],
                    },
                    init: null,
                  },
                ],
              },
              right: {
                type: "ArrowFunctionExpression",
                params: [{ type: "Identifier", name: "x" }],
                body: { type: "BlockStatement", body: [] },
                async: false,
                expression: false,
                generator: false,
              },
            },
          ],
        },
        async: false,
        generator: true,
      },
    ]
  )
})

test("parse: function compareArray(a, b) { if (b.length !== a.length) ...", () => {
  assert.deepStrictEqual(
    parse("function compareArray(a, b) {\n    if (b.length !== a.length) {\n        return;\n    }\n    for (var i = 0; i < a.length; i++) {\n        b[0];\n    }\n}").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "compareArray" },
        params: [
          { type: "Identifier", name: "a" },
          { type: "Identifier", name: "b" },
        ],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "IfStatement",
              test: {
                type: "BinaryExpression",
                left: {
                  type: "MemberExpression",
                  object: { type: "Identifier", name: "b" },
                  computed: false,
                  property: { type: "Identifier", name: "length" },
                  optional: false,
                },
                right: {
                  type: "MemberExpression",
                  object: { type: "Identifier", name: "a" },
                  computed: false,
                  property: { type: "Identifier", name: "length" },
                  optional: false,
                },
                operator: "!==",
              },
              consequent: {
                type: "BlockStatement",
                body: [{ type: "ReturnStatement", argument: null }],
              },
              alternate: null,
            },
            {
              type: "ForStatement",
              init: {
                type: "VariableDeclaration",
                kind: "var",
                declarations: [
                  {
                    type: "VariableDeclarator",
                    id: { type: "Identifier", name: "i" },
                    init: { type: "Literal", value: 0 },
                  },
                ],
              },
              test: {
                type: "BinaryExpression",
                left: { type: "Identifier", name: "i" },
                right: {
                  type: "MemberExpression",
                  object: { type: "Identifier", name: "a" },
                  computed: false,
                  property: { type: "Identifier", name: "length" },
                  optional: false,
                },
                operator: "<",
              },
              update: {
                type: "UpdateExpression",
                argument: { type: "Identifier", name: "i" },
                operator: "++",
                prefix: false,
              },
              body: {
                type: "BlockStatement",
                body: [
                  {
                    type: "ExpressionStatement",
                    expression: {
                      type: "MemberExpression",
                      object: { type: "Identifier", name: "b" },
                      computed: true,
                      property: { type: "Literal", value: 0 },
                      optional: false,
                    },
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

test("parse: rejects function await() {}", () => {
  assert.throws(() => parse("function await() {}"), {
    name: "SyntaxError",
    message: "[1:9-1:14]: Can not use `await` as identifier in module or async func",
  })
})

test("parse: rejects function eval() {\"use strict\";}", () => {
  assert.throws(() => parse("function eval() {\"use strict\";}"), {
    name: "SyntaxError",
    message: "[1:9-1:13]: Unexpected eval or arguments in strict mode",
  })
})

test("parse: rejects function *f(){ class yield { } }", () => {
  assert.throws(() => parse("function *f(){ class yield { }  }"), {
    name: "SyntaxError",
    message: "[1:21-1:26]: 'yield' may not be used as an identifier in this context",
  })
})

test("parse: rejects function f({\"a\": b = 1}) { let b } with lexical", () => {
  assert.throws(() => parse("function f({\"a\": b = 1}) { let b }", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:31-1:32]: Duplicate binding 'b'",
  })
})
