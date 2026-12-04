const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects if (x) x; else async function f(){}", () => {
  assert.throws(() => parse("if (x) x;\nelse async function f(){}"), {
    name: "SyntaxError",
    message: "[2:11-2:19]: Async functions can only be declared at the top level or inside a block",
  })
})
