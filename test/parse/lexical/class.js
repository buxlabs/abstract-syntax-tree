const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects class o {f([b, a], {b}) {}} with lexical", () => {
  assert.throws(() => parse("class o {f([b, a], {b}) {}}", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:20-1:21]: Duplicate binding 'b'",
  })
})
