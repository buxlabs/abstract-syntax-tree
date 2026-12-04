const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: async function f() { let y = await x * x }", () => {
  assert.deepStrictEqual(
    parse("async function f() { let y = await x * x }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "f" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "VariableDeclaration",
              kind: "let",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name: "y" },
                  init: {
                    type: "BinaryExpression",
                    left: {
                      type: "AwaitExpression",
                      argument: { type: "Identifier", name: "x" },
                    },
                    right: { type: "Identifier", name: "x" },
                    operator: "*",
                  },
                },
              ],
            },
          ],
        },
        async: true,
        generator: false,
      },
    ]
  )
})

test("parse: (async function foo(_ = (function() {}())) { })", () => {
  assert.deepStrictEqual(
    parse("(async function foo(_ = (function() {}())) { })").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "FunctionExpression",
          id: { type: "Identifier", name: "foo" },
          params: [
            {
              type: "AssignmentPattern",
              left: { type: "Identifier", name: "_" },
              right: {
                type: "CallExpression",
                callee: {
                  type: "FunctionExpression",
                  id: null,
                  params: [],
                  body: { type: "BlockStatement", body: [] },
                  async: false,
                  generator: false,
                },
                arguments: [],
                optional: false,
              },
            },
          ],
          body: { type: "BlockStatement", body: [] },
          async: true,
          generator: false,
        },
      },
    ]
  )
})

test("parse: rejects a = async (p\\\\u0061ckage) => { \"use strict\" }", () => {
  assert.throws(() => parse("a = async (p\\u0061ckage) => { \"use strict\" }"), {
    name: "SyntaxError",
    message: "[1:11-1:23]: Unexpected token: 'escaped future reserved keyword'",
  })
})
