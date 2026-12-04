const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: ('\\\\0')", () => {
  assert.deepStrictEqual(parse("('\\0')").body, [
    {
      type: "ExpressionStatement",
      expression: { type: "Literal", value: "\u0000" },
    },
  ])
})

test("parse: ('\\\\\\\\\\\\'')", () => {
  assert.deepStrictEqual(parse("('\\\\\\'')").body, [
    {
      type: "ExpressionStatement",
      expression: { type: "Literal", value: "\\'" },
    },
  ])
})

test("parse: rejects ('\\\\7a')", () => {
  assert.throws(() => parse("('\\7a')"), {
    name: "SyntaxError",
    message: "[1:1-1:3]: Octal escape sequences are not allowed in strict mode",
  })
})
