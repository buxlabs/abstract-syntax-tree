const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: (async function* h([cls = class {}, xCls = class X {}, xC...", () => {
  assert.deepStrictEqual(
    parse("(async function* h([cls = class {}, xCls = class X {}, xCls2 = class { static name() {} }]) { })").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "FunctionExpression",
          id: { type: "Identifier", name: "h" },
          params: [
            {
              type: "ArrayPattern",
              elements: [
                {
                  type: "AssignmentPattern",
                  left: { type: "Identifier", name: "cls" },
                  right: {
                    type: "ClassExpression",
                    id: null,
                    superClass: null,
                    body: { type: "ClassBody", body: [] },
                  },
                },
                {
                  type: "AssignmentPattern",
                  left: { type: "Identifier", name: "xCls" },
                  right: {
                    type: "ClassExpression",
                    id: { type: "Identifier", name: "X" },
                    superClass: null,
                    body: { type: "ClassBody", body: [] },
                  },
                },
                {
                  type: "AssignmentPattern",
                  left: { type: "Identifier", name: "xCls2" },
                  right: {
                    type: "ClassExpression",
                    id: null,
                    superClass: null,
                    body: {
                      type: "ClassBody",
                      body: [
                        {
                          type: "MethodDefinition",
                          kind: "method",
                          static: true,
                          computed: false,
                          key: { type: "Identifier", name: "name" },
                          value: {
                            type: "FunctionExpression",
                            params: [],
                            body: { type: "BlockStatement", body: [] },
                            async: false,
                            generator: false,
                            id: null,
                          },
                        },
                      ],
                    },
                  },
                },
              ],
            },
          ],
          body: { type: "BlockStatement", body: [] },
          async: true,
          generator: true,
        },
      },
    ]
  )
})

test("parse: rejects 0, async function* g(...x = []) {}", () => {
  assert.throws(() => parse("0, async function* g(...x = []) {}"), {
    name: "SyntaxError",
    message: "[1:30-1:31]: The binding declaration is not destructible",
  })
})
