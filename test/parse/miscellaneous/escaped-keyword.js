const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects ({l\\\\u0065t})", () => {
  assert.throws(() => parse("({l\\u0065t})"), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Unexpected token: 'escaped keyword'",
  })
})

test("parse: rejects a\\\\u{0022}b=1", () => {
  assert.throws(() => parse("a\\u{0022}b=1"), {
    name: "SyntaxError",
    message: "[1:0-1:9]: Illegal Unicode escape sequence",
  })
})

test("parse: rejects class aw\\\\u0061it {}", () => {
  assert.throws(() => parse("class aw\\u0061it {}"), {
    name: "SyntaxError",
    message: "[1:6-1:16]: Class declaration must have a name in this context",
  })
})

test("parse: rejects ({ def\\\\u{61}ult }) => 42;", () => {
  assert.throws(() => parse("({ def\\u{61}ult }) => 42;"), {
    name: "SyntaxError",
    message: "[1:16-1:17]: Invalid keyword",
  })
})

test("parse: rejects class X { st\\\\u0061tic y }", () => {
  assert.throws(() => parse("class X { st\\u0061tic y }"), {
    name: "SyntaxError",
    message: "[1:22-1:23]: Unexpected token: 'identifier'",
  })
})

test("parse: rejects function impl\\\\u0065ments() {}", () => {
  assert.throws(() => parse("function impl\\u0065ments() {}"), {
    name: "SyntaxError",
    message: "[1:9-1:24]: Unexpected token: 'escaped keyword'",
  })
})

test("parse: rejects export function br\\\\u0065ak() {}", () => {
  assert.throws(() => parse("export function br\\u0065ak() {}"), {
    name: "SyntaxError",
    message: "[1:16-1:26]: Unexpected token: 'escaped keyword'",
  })
})
