const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../../..")

test("parse: rejects using => 0", () => {
  assert.throws(() => parse("using\n=> 0"), {
    name: "SyntaxError",
    message: "[2:0-2:2]: No line break is allowed after '=>'",
  })
})

test("parse: rejects async function f() { await using => 0; }", () => {
  assert.throws(() => parse("async function f() { await using => 0; }"), {
    name: "SyntaxError",
    message: "[1:33-1:35]: Unexpected token: '=>'",
  })
})
