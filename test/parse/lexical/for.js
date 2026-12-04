const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects for (let a, b, x, d;;) { var foo; var bar; { var doo, x, ... with lexical", () => {
  assert.throws(() => parse("for (let a, b, x, d;;) { var foo; var bar; { var doo, x, ee; } }", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:54-1:55]: Duplicate binding 'x'",
  })
})
