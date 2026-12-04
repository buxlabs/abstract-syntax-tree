const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects 0_", () => {
  assert.throws(() => parse("0_"), {
    name: "SyntaxError",
    message: "[1:0-1:1]: Unexpected token",
  })
})

test("parse: rejects 0x1_", () => {
  assert.throws(() => parse("0x1_"), {
    name: "SyntaxError",
    message: "[1:0-1:4]: Numeric separators are not allowed at the end of numeric literals",
  })
})

test("parse: rejects 0x_1", () => {
  assert.throws(() => parse("0x_1"), {
    name: "SyntaxError",
    message: "[1:0-1:2]: Only one underscore is allowed as numeric separator",
  })
})

test("parse: rejects 1__0", () => {
  assert.throws(() => parse("1__0"), {
    name: "SyntaxError",
    message: "[1:2-1:2]: Only one underscore is allowed as numeric separator",
  })
})

test("parse: rejects 09_0;", () => {
  assert.throws(() => parse("09_0;"), {
    name: "SyntaxError",
    message: "[1:0-1:1]: Octal escape sequences are not allowed in strict mode",
  })
})

test("parse: rejects 0b11_", () => {
  assert.throws(() => parse("0b11_"), {
    name: "SyntaxError",
    message: "[1:0-1:5]: Numeric separators are not allowed at the end of numeric literals",
  })
})

test("parse: rejects 1_e+1", () => {
  assert.throws(() => parse("1_e+1"), {
    name: "SyntaxError",
    message: "[1:2-1:2]: Numeric separators are not allowed at the end of numeric literals",
  })
})

test("parse: rejects 1e+_1", () => {
  assert.throws(() => parse("1e+_1"), {
    name: "SyntaxError",
    message: "[1:0-1:3]: Non-number found after exponent indicator",
  })
})

test("parse: rejects 0b1__1", () => {
  assert.throws(() => parse("0b1__1"), {
    name: "SyntaxError",
    message: "[1:0-1:4]: Only one underscore is allowed as numeric separator",
  })
})

test("parse: rejects 0o777_", () => {
  assert.throws(() => parse("0o777_"), {
    name: "SyntaxError",
    message: "[1:0-1:6]: Numeric separators are not allowed at the end of numeric literals",
  })
})

test("parse: rejects 0.0__21", () => {
  assert.throws(() => parse("0.0__21"), {
    name: "SyntaxError",
    message: "[1:4-1:4]: Only one underscore is allowed as numeric separator",
  })
})

test("parse: rejects 0o7__77", () => {
  assert.throws(() => parse("0o7__77"), {
    name: "SyntaxError",
    message: "[1:0-1:4]: Only one underscore is allowed as numeric separator",
  })
})

test("parse: rejects 0.0_2_1_", () => {
  assert.throws(() => parse("0.0_2_1_"), {
    name: "SyntaxError",
    message: "[1:8-1:8]: Numeric separators are not allowed at the end of numeric literals",
  })
})
