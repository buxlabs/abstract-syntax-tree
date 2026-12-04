const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: 0xdead_BEEFn", () => {
  assert.deepStrictEqual(parse("0xdead_BEEFn").body, [
    {
      type: "ExpressionStatement",
      expression: { type: "Literal", value: 3735928559n, bigint: "3735928559" },
    },
  ])
})
