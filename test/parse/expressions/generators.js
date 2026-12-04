const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects if (foo ++);", () => {
  assert.throws(() => parse("if (foo\n++);"), {
    name: "SyntaxError",
    message: "[2:0-2:2]: Expected ')'",
  })
})
