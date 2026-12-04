const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects with ({}) { }", () => {
  assert.throws(() => parse("with ({}) { }"), {
    name: "SyntaxError",
    message: "[1:5-1:6]: Strict mode code may not include a with statement",
  })
})
