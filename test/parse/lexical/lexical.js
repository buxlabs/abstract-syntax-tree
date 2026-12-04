const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects const [x, x] = c with lexical", () => {
  assert.throws(() => parse("const [x, x] = c", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Duplicate binding 'x'",
  })
})

test("parse: rejects let a; export function a(){}; with lexical", () => {
  assert.throws(() => parse("let a; export function a(){};", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:23-1:24]: Duplicate binding 'a'",
  })
})
