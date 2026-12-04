const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: ({ x: 'hi' } ?? 3).x", () => {
  assert.deepStrictEqual(parse("({ x: 'hi' } ?? 3).x").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "MemberExpression",
        object: {
          type: "LogicalExpression",
          left: {
            type: "ObjectExpression",
            properties: [
              {
                type: "Property",
                key: { type: "Identifier", name: "x" },
                value: { type: "Literal", value: "hi" },
                kind: "init",
                computed: false,
                method: false,
                shorthand: false,
              },
            ],
          },
          right: { type: "Literal", value: 3 },
          operator: "??",
        },
        computed: false,
        property: { type: "Identifier", name: "x" },
        optional: false,
      },
    },
  ])
})

test("parse: rejects c && d ?? e", () => {
  assert.throws(() => parse("c && d ?? e"), {
    name: "SyntaxError",
    message: "[1:7-1:9]: Coalescing and logical operators used together in the same expression must be disambiguated with parentheses",
  })
})

test("parse: rejects [a ?? b, c] = f(() => { });", () => {
  assert.throws(() => parse("[a ?? b, c] = f(() => {  }); "), {
    name: "SyntaxError",
    message: "[1:14-1:15]: Invalid left-hand side in assignment",
  })
})
