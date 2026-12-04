const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../..")

const elements = (source) =>
  parse(source).body[0].expression.elements.map((element) => element.value)
const statements = (source) => parse(source).body.length

test("parse: skips a hashbang and counts it in positions", () => {
  const tree = parse("#!/usr/bin/env node\na", { ranges: true, loc: true })
  assert.strictEqual(tree.body.length, 1)
  assert.strictEqual(tree.body[0].start, 20)
  assert.strictEqual(tree.body[0].loc.start.line, 2)
})

test("parse: rejects a hashbang that is not first", () => {
  assert.throws(() => parse(" #!a"), SyntaxError)
})

test("parse: skips a byte order mark and counts it in positions", () => {
  assert.strictEqual(parse("﻿a", { ranges: true }).body[0].start, 1)
})

test("parse: ends lines at every line terminator", () => {
  const lines = parse("a\nb\r\nc\rd e f", { loc: true }).body.map(
    (node) => node.loc.start.line
  )
  assert.deepStrictEqual(lines, [1, 2, 3, 4, 5, 6])
})

test("parse: counts positions in utf-16 units", () => {
  const node = parse('"😀"; a', { ranges: true, loc: true }).body[1]
  assert.strictEqual(node.start, 6)
  assert.strictEqual(node.loc.start.column, 6)
})

test("parse: decodes escapes in identifiers", () => {
  assert.strictEqual(parse("const \\u0061b\\u{63} = 1").body[0].declarations[0].id.name, "abc")
})

test("parse: accepts identifiers outside of ascii", () => {
  const names = ["zażółć", "π", "℮", "゛", "𝒳", "a‌b", "a‍b"]
  for (const name of names) {
    assert.strictEqual(parse(name).body[0].expression.name, name)
  }
})

test("parse: decodes escapes in strings", () => {
  assert.strictEqual(
    parse('"a\\\nb\\x41\\u0042\\u{1F600}\\0\\q"').body[0].expression.value,
    "abAB😀\u0000q"
  )
})

test("parse: normalizes line endings in templates", () => {
  assert.deepStrictEqual(parse("`a\r\nb\rc`").body[0].expression.quasis[0].value, {
    cooked: "a\nb\nc",
    raw: "a\nb\nc",
  })
})

test("parse: keeps an invalid escape of a tagged template only as written", () => {
  assert.deepStrictEqual(parse("a`\\unicode`").body[0].expression.quasi.quasis[0].value, {
    cooked: null,
    raw: "\\unicode",
  })
  assert.throws(() => parse("`\\unicode`"), SyntaxError)
})

test("parse: reads every form of number", () => {
  assert.deepStrictEqual(
    elements("[1_000, 0b11, 0o17, 0xff, .5, 5., 1e3, 1E-3, 1e400, 10n, 0x1_0n]"),
    [1000, 3, 15, 255, 0.5, 5, 1000, 0.001, Infinity, 10n, 16n]
  )
})

test("parse: rejects malformed numbers", () => {
  for (const source of ["1__0", "1_", "0_1", "3in a", "1.5n", "0b2", "0x"]) {
    assert.throws(() => parse(source), SyntaxError, source)
  }
})

test("parse: keeps one statement when the next line can continue it", () => {
  assert.strictEqual(statements("a\n(b)"), 1)
  assert.strictEqual(statements("a\n[b]"), 1)
  assert.strictEqual(statements("a\n`b`"), 1)
  assert.strictEqual(statements("a\n+ b"), 1)
})

test("parse: ends a statement at a new line when it can not continue", () => {
  assert.strictEqual(statements("a\nb"), 2)
  assert.strictEqual(statements("a\n++b"), 2)
  assert.strictEqual(statements("a /*\n*/ b"), 2)
})

test("parse: ends a restricted statement at a new line", () => {
  const body = (source) => parse(`function a () { ${source} }`).body[0].body.body
  assert.strictEqual(body("return\nb")[0].argument, null)
  assert.strictEqual(body("for (;;) { continue\nb }")[0].body.body[0].label, null)
  assert.throws(() => parse("throw\na"), SyntaxError)
})

test("parse: reads await using only when both words share a line", () => {
  const statement = (source) => parse(source, { next: true }).body[0]
  assert.strictEqual(statement("await /* a */ using b = c").kind, "await using")
  assert.strictEqual(statement("await /* a\n */ using").expression.type, "AwaitExpression")
  assert.strictEqual(statement("await\nusing").expression.type, "AwaitExpression")
})

test("parse: tells a regular expression from a division", () => {
  const type = (source) => parse(source).body.at(-1).expression.type
  assert.strictEqual(type("a / b / c"), "BinaryExpression")
  assert.strictEqual(type("{} /b/"), "Literal")
  assert.strictEqual(type("({}) / b"), "BinaryExpression")
  assert.strictEqual(type("a\n/b/g"), "BinaryExpression")
})
