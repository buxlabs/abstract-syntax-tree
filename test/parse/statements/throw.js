const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: throw /(?=[^O-õ(-)])/imy", () => {
  assert.deepStrictEqual(parse("throw /(?=[^O-õ(-)])/imy").body, [
    {
      type: "ThrowStatement",
      argument: {
        type: "Literal",
        value: /(?=[^O-õ(-)])/imy,
        regex: { pattern: "(?=[^O-õ(-)])", flags: "imy" },
      },
    },
  ])
})

test("parse: throw ((((((d = null)))) ? (((--r))) : ((/|[--]*||[^⭺+-?]...", () => {
  assert.deepStrictEqual(
    parse("throw ((((((d = null)))) ? (((--r))) : ((/|[--]*||[^⭺+-?]+|(?!)/giy))));").body,
    [
      {
        type: "ThrowStatement",
        argument: {
          type: "ConditionalExpression",
          test: {
            type: "AssignmentExpression",
            left: { type: "Identifier", name: "d" },
            operator: "=",
            right: { type: "Literal", value: null },
          },
          consequent: {
            type: "UpdateExpression",
            argument: { type: "Identifier", name: "r" },
            operator: "--",
            prefix: true,
          },
          alternate: {
            type: "Literal",
            value: /|[--]*||[^⭺+-?]+|(?!)/giy,
            regex: { pattern: "|[--]*||[^⭺+-?]+|(?!)", flags: "giy" },
          },
        },
      },
    ]
  )
})

test("parse: rejects throw x;", () => {
  assert.throws(() => parse("throw\nx;"), {
    name: "SyntaxError",
    message: "[2:0-2:1]: Illegal newline after throw",
  })
})
