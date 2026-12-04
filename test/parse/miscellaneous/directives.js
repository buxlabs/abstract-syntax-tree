const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: \"\\\\u0061b\" \"c\\\\u0064\"", () => {
  assert.deepStrictEqual(parse("\"\\u0061b\"\n\"c\\u0064\"").body, [
    {
      type: "ExpressionStatement",
      expression: { type: "Literal", value: "ab" },
      directive: "\\u0061b",
    },
    {
      type: "ExpressionStatement",
      expression: { type: "Literal", value: "cd" },
      directive: "c\\u0064",
    },
  ])
})

test("parse: rejects function f() { \"use strict\" in a; var eval; }", () => {
  assert.throws(() => parse("function f() { \"use strict\"\nin a; var eval; }"), {
    name: "SyntaxError",
    message: "[2:10-2:14]: Unexpected eval or arguments in strict mode",
  })
})
