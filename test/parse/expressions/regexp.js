const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: /\\\\B*/u with validateRegex", () => {
  assert.deepStrictEqual(parse("/\\B*/u", { validateRegex: false }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "Literal",
        value: null,
        regex: { pattern: "\\B*", flags: "u" },
      },
    },
  ])
})

test("parse: rejects /\\\\B*/u", () => {
  assert.throws(() => parse("/\\B*/u"), {
    name: "SyntaxError",
    message: "[1:0-1:6]: Unterminated regular expression",
  })
})
