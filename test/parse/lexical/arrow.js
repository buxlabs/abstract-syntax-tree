const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects (a,...a)=>0 with lexical", () => {
  assert.throws(() => parse("(a,...a)=>0", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:6-1:7]: Duplicate binding 'a'",
  })
})

test("parse: rejects a => let {a}", () => {
  assert.throws(() => parse("a => let {a}"), {
    name: "SyntaxError",
    message: "[1:9-1:10]: The identifier 'let' must not be in expression position in strict mode",
  })
})

test("parse: rejects await => { let await; }", () => {
  assert.throws(() => parse("await => { let await; }"), {
    name: "SyntaxError",
    message: "[1:15-1:20]: Can not use `await` as identifier in module or async func",
  })
})

test("parse: rejects ({x: y, x: x = y}) => { let y; } with lexical", () => {
  assert.throws(() => parse("({x: y, x: x = y}) => { let y; }", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:28-1:29]: Duplicate binding 'y'",
  })
})
