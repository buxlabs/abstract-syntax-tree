const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects { class f {}; var f; } with lexical", () => {
  assert.throws(() => parse("{ class f {}; var f; }", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:18-1:19]: Duplicate binding 'f'",
  })
})
