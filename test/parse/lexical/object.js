const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects !{f({[a]: b}, ...b) {}} with lexical", () => {
  assert.throws(() => parse("!{f({[a]: b}, ...b) {}}", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:17-1:18]: Duplicate binding 'b'",
  })
})

test("parse: rejects !{ get f(){ let a; var a; } }; with lexical", () => {
  assert.throws(() => parse("!{ get f(){ let a; var a; } };", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:23-1:24]: Duplicate binding 'a'",
  })
})
