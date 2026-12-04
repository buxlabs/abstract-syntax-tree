const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: [50..foo] = x", () => {
  assert.deepStrictEqual(parse("[50..foo] = x").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: {
          type: "ArrayPattern",
          elements: [
            {
              type: "MemberExpression",
              object: { type: "Literal", value: 50 },
              computed: false,
              property: { type: "Identifier", name: "foo" },
              optional: false,
            },
          ],
        },
        operator: "=",
        right: { type: "Identifier", name: "x" },
      },
    },
  ])
})
