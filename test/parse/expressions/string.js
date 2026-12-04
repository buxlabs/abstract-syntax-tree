const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: (\"\\u2028\");", () => {
  assert.deepStrictEqual(parse("(\"\u2028\");").body, [
    {
      type: "ExpressionStatement",
      expression: { type: "Literal", value: "\u2028" },
    },
  ])
})

test("parse: (\"\\\\\\u2028\");", () => {
  assert.deepStrictEqual(parse("(\"\\\u2028\");").body, [
    { type: "ExpressionStatement", expression: { type: "Literal", value: "" } },
  ])
})

test("parse: (\"\\\\\\u2029\");", () => {
  assert.deepStrictEqual(parse("(\"\\\u2029\");").body, [
    { type: "ExpressionStatement", expression: { type: "Literal", value: "" } },
  ])
})
