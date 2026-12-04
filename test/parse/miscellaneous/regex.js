const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects /(?<42a>a)/", () => {
  assert.throws(() => parse("/(?<42a>a)/"), {
    name: "SyntaxError",
    message: "[1:0-1:11]: Unterminated regular expression",
  })
})
