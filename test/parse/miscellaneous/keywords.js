const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: function *a(){({yi\\\\u0065ld: 0})}", () => {
  assert.deepStrictEqual(parse("function *a(){({yi\\u0065ld: 0})}").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "a" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "ObjectExpression",
              properties: [
                {
                  type: "Property",
                  key: { type: "Identifier", name: "yield" },
                  value: { type: "Literal", value: 0 },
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
      async: false,
      generator: true,
    },
  ])
})
