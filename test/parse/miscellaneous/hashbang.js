const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects #\\\\041", () => {
  assert.throws(() => parse("#\\041\n"), {
    name: "SyntaxError",
    message: "[1:1-1:1]: Illegal Unicode escape sequence",
  })
})

test("parse: rejects /* */#!", () => {
  assert.throws(() => parse("/*\n*/#!"), {
    name: "SyntaxError",
    message: "[2:2-2:3]: '#' not followed by identifier",
  })
})

test("parse: rejects \\\\u0023!", () => {
  assert.throws(() => parse("\\u0023!"), {
    name: "SyntaxError",
    message: "[1:0-1:6]: Illegal Unicode escape sequence",
  })
})
