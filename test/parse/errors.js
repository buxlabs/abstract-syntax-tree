const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../..")

function errorOf(source, options) {
  try {
    parse(source, options)
  } catch (error) {
    return error
  }
  assert.fail(`${source} was accepted`)
}

test("parse: throws a syntax error", () => {
  assert.ok(errorOf("let a = ;") instanceof SyntaxError)
})

test("parse: describes where the error is", () => {
  const error = errorOf("let a = ;")
  assert.strictEqual(error.message, "[1:8-1:9]: Unexpected token: ';'")
  assert.strictEqual(error.description, "Unexpected token: ';'")
  assert.strictEqual(error.start, 8)
  assert.strictEqual(error.end, 9)
  assert.deepStrictEqual(error.range, [8, 9])
  assert.deepStrictEqual(error.loc, {
    start: { line: 1, column: 8 },
    end: { line: 1, column: 9 },
  })
})

test("parse: counts lines in errors", () => {
  const error = errorOf("a\r\nb\r\n  )")
  assert.strictEqual(error.message, "[3:2-3:3]: Unexpected token: ')'")
  assert.strictEqual(error.start, 8)
})

test("parse: reports an unfinished source", () => {
  assert.strictEqual(errorOf("(").description, "Unexpected token: 'end of source'")
})

test("parse: reports an unfinished string, template, comment and regular expression", () => {
  assert.strictEqual(errorOf('"a').description, "Unterminated string literal")
  assert.strictEqual(errorOf("`a").description, "Unterminated template literal")
  assert.strictEqual(errorOf("/* a").description, "Multiline comment was not closed properly")
  assert.strictEqual(errorOf("/a").description, "Unterminated regular expression")
})

test("parse: accepts nested code", () => {
  const depth = 500
  assert.doesNotThrow(() => parse("(".repeat(depth) + "a" + ")".repeat(depth)))
  assert.doesNotThrow(() => parse("[".repeat(depth) + "]".repeat(depth)))
  assert.doesNotThrow(() => parse("{".repeat(depth) + "}".repeat(depth)))
})

test("parse: accepts a very long chain of operators", () => {
  assert.doesNotThrow(() => parse("a" + " + a".repeat(100000)))
})
