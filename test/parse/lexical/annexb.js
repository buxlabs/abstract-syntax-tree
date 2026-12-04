const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects var x; let x; with lexical", () => {
  assert.throws(() => parse("var x; let x;", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:11-1:12]: Duplicate binding 'x'",
  })
})
