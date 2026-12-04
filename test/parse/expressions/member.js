const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: (2[x,x],x)>x", () => {
  assert.deepStrictEqual(parse("(2[x,x],x)>x").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: {
          type: "SequenceExpression",
          expressions: [
            {
              type: "MemberExpression",
              object: { type: "Literal", value: 2 },
              computed: true,
              property: {
                type: "SequenceExpression",
                expressions: [
                  { type: "Identifier", name: "x" },
                  { type: "Identifier", name: "x" },
                ],
              },
              optional: false,
            },
            { type: "Identifier", name: "x" },
          ],
        },
        right: { type: "Identifier", name: "x" },
        operator: ">",
      },
    },
  ])
})

test("parse: rejects abc.£", () => {
  assert.throws(() => parse("abc.£"), {
    name: "SyntaxError",
    message: "[1:4-1:4]: Illegal character '£'",
  })
})
