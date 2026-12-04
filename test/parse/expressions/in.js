const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: (NUMBER = Number, \"MAX_VALUE\") in NUMBER", () => {
  assert.deepStrictEqual(
    parse("(NUMBER = Number, \"MAX_VALUE\") in NUMBER").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "BinaryExpression",
          left: {
            type: "SequenceExpression",
            expressions: [
              {
                type: "AssignmentExpression",
                left: { type: "Identifier", name: "NUMBER" },
                operator: "=",
                right: { type: "Identifier", name: "Number" },
              },
              { type: "Literal", value: "MAX_VALUE" },
            ],
          },
          right: { type: "Identifier", name: "NUMBER" },
          operator: "in",
        },
      },
    ]
  )
})
