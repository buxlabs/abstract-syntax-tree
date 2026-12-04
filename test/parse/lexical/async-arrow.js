const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects async (a, a) => {} with lexical", () => {
  assert.throws(() => parse("async (a, a) => {}", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Duplicate binding 'a'",
  })
})

test("parse: rejects async ({\"x\": x, x: x}) => a with lexical", () => {
  assert.throws(() => parse("async ({\"x\": x, x: x}) => a", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:19-1:20]: Duplicate binding 'x'",
  })
})
