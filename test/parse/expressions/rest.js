const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: function singleRest(...[d]) { return d; }", () => {
  assert.deepStrictEqual(
    parse("function singleRest(...[d]) { return d; }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "singleRest" },
        params: [
          {
            type: "RestElement",
            argument: {
              type: "ArrayPattern",
              elements: [{ type: "Identifier", name: "d" }],
            },
          },
        ],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ReturnStatement",
              argument: { type: "Identifier", name: "d" },
            },
          ],
        },
        async: false,
        generator: false,
      },
    ]
  )
})

test("parse: var obj = { method(a, b, c, ...[d]) { return [a, b, c, d]...", () => {
  assert.deepStrictEqual(
    parse("var obj = { method(a, b, c, ...[d]) { return [a, b, c, d]; } };").body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "obj" },
            init: {
              type: "ObjectExpression",
              properties: [
                {
                  type: "Property",
                  key: { type: "Identifier", name: "method" },
                  value: {
                    type: "FunctionExpression",
                    params: [
                      { type: "Identifier", name: "a" },
                      { type: "Identifier", name: "b" },
                      { type: "Identifier", name: "c" },
                      {
                        type: "RestElement",
                        argument: {
                          type: "ArrayPattern",
                          elements: [{ type: "Identifier", name: "d" }],
                        },
                      },
                    ],
                    body: {
                      type: "BlockStatement",
                      body: [
                        {
                          type: "ReturnStatement",
                          argument: {
                            type: "ArrayExpression",
                            elements: [
                              { type: "Identifier", name: "a" },
                              { type: "Identifier", name: "b" },
                              { type: "Identifier", name: "c" },
                              { type: "Identifier", name: "d" },
                            ],
                          },
                        },
                      ],
                    },
                    async: false,
                    generator: false,
                    id: null,
                  },
                  kind: "init",
                  computed: false,
                  method: true,
                  shorthand: false,
                },
              ],
            },
          },
        ],
      },
    ]
  )
})

test("parse: rejects (a, ...b, ...rest) => {};", () => {
  assert.throws(() => parse("(a, ...b, ...rest) => {};"), {
    name: "SyntaxError",
    message: "[1:8-1:9]: Invalid rest argument",
  })
})
