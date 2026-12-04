const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../..")

const first = (source, options) => parse(source, options).body[0]

const location = (startLine, startColumn, endLine, endColumn) => ({
  start: { line: startLine, column: startColumn },
  end: { line: endLine, column: endColumn },
})

function commentsIn(source, options) {
  const comments = []
  parse(source, { ...options, onComment: comments })
  return comments
}

function tokensIn(source, options) {
  const tokens = []
  parse(source, { ...options, onToken: tokens })
  return tokens
}

test("parse: adds no positions by default", () => {
  assert.deepStrictEqual(first("a").expression, { type: "Identifier", name: "a" })
})

test("parse: adds start, end and range with ranges", () => {
  assert.deepStrictEqual(first("abc", { ranges: true }).expression, {
    type: "Identifier",
    name: "abc",
    start: 0,
    end: 3,
    range: [0, 3],
  })
})

test("parse: adds only the requested kind of range", () => {
  const expression = (ranges) => first("a", { ranges }).expression
  const identifier = { type: "Identifier", name: "a" }
  assert.deepStrictEqual(expression({ start: true }), { ...identifier, start: 0 })
  assert.deepStrictEqual(expression({ end: true }), { ...identifier, end: 1 })
  assert.deepStrictEqual(expression({ range: true }), { ...identifier, range: [0, 1] })
  assert.deepStrictEqual(expression(false), identifier)
})

test("parse: leaves the delimiters out of partial template element positions", () => {
  const quasis = (options) => first("`a${b}c`", options).expression.quasis
  assert.deepStrictEqual(
    quasis({ ranges: { start: true } }).map((quasi) => quasi.start),
    [1, 6]
  )
  assert.deepStrictEqual(
    quasis({ ranges: { end: true } }).map((quasi) => quasi.end),
    [2, 7]
  )
  assert.deepStrictEqual(
    quasis({ ranges: { range: true }, loc: true }).map((quasi) => [quasi.range, quasi.loc]),
    [
      [[1, 2], location(1, 1, 1, 2)],
      [[6, 7], location(1, 6, 1, 7)],
    ]
  )
})

test("parse: adds lines and columns with loc", () => {
  assert.deepStrictEqual(first("a +\n  b", { loc: true }).loc, location(1, 0, 2, 3))
})

test("parse: names the source in locations", () => {
  assert.deepStrictEqual(parse("a", { loc: true, source: "a.js" }).loc, {
    ...location(1, 0, 1, 1),
    source: "a.js",
  })
})

test("parse: keeps the written form of literals with raw", () => {
  assert.deepStrictEqual(first("0x10", { raw: true }).expression, {
    type: "Literal",
    value: 16,
    raw: "0x10",
  })
  assert.strictEqual(first('"\\x41"', { raw: true }).expression.raw, '"\\x41"')
  const element = first('<a b="&amp;">&lt;</a>', { raw: true, jsx: true }).expression
  assert.strictEqual(element.openingElement.attributes[0].value.raw, '"&amp;"')
  assert.deepStrictEqual(element.children, [{ type: "JSXText", value: "<", raw: "&lt;" }])
})

test("parse: accepts jsx only with jsx", () => {
  assert.throws(() => parse("<a />"), SyntaxError)
  assert.strictEqual(first("<a />", { jsx: true }).expression.type, "JSXElement")
})

test("parse: accepts decorators only with next", () => {
  assert.throws(() => parse("@a class B {}"), SyntaxError)
  assert.deepStrictEqual(first("@a class B {}", { next: true }).decorators, [
    { type: "Decorator", expression: { type: "Identifier", name: "a" } },
  ])
})

test("parse: lists decorators of classes and members with next", () => {
  const declaration = first("class A { @b c; accessor d }", { next: true })
  assert.deepStrictEqual(declaration.decorators, [])
  assert.deepStrictEqual(
    declaration.body.body.map((member) => [member.type, member.decorators.length]),
    [
      ["PropertyDefinition", 1],
      ["AccessorProperty", 0],
    ]
  )
  assert.ok(!("decorators" in first("class A {}")))
})

test("parse: accepts deferred and source imports only with next", () => {
  const source = [
    'import defer * as a from "b"',
    'import source c from "d"',
    'import.defer("e")',
    'import.source("f")',
  ].join("\n")
  assert.throws(() => parse(source), SyntaxError)
  assert.deepStrictEqual(
    parse(source, { next: true }).body.map((node) => (node.expression ?? node).phase),
    ["defer", "source", "defer", "source"]
  )
})

test("parse: gives imports without a phase an empty one with next", () => {
  assert.strictEqual(first('import a from "b"', { next: true }).phase, null)
  assert.ok(!("phase" in first('import a from "b"')))
})

test("parse: reads import attributes", () => {
  assert.deepStrictEqual(first('import a from "b" with { type: "json" }').attributes, [
    {
      type: "ImportAttribute",
      key: { type: "Identifier", name: "type" },
      value: { type: "Literal", value: "json" },
    },
  ])
})

test("parse: collects comments into an array", () => {
  assert.deepStrictEqual(commentsIn("#!a\n// b\n/* c\n */ d"), [
    { type: "HashbangComment", value: "a" },
    { type: "SingleLine", value: " b" },
    { type: "MultiLine", value: " c\n " },
  ])
})

test("parse: adds positions to collected comments", () => {
  assert.deepStrictEqual(commentsIn("// a", { ranges: true, loc: true }), [
    {
      type: "SingleLine",
      value: " a",
      start: 0,
      end: 4,
      range: [0, 4],
      loc: location(1, 0, 1, 4),
    },
  ])
})

test("parse: reports comments to a function", () => {
  const calls = []
  parse("/*a*/", { onComment: (...values) => calls.push(values) })
  assert.deepStrictEqual(calls, [["MultiLine", "a", 0, 5, location(1, 0, 1, 5)]])
})

test("parse: rejects html comments, even with webcompat", () => {
  assert.throws(() => parse("<!-- a"), SyntaxError)
  assert.throws(() => parse("<!-- a", { webcompat: true }), SyntaxError)
})

test("parse: collects token kinds into an array", () => {
  assert.deepStrictEqual(
    tokensIn('x = ["s", true, null, 1, `a`, class {}, /b/]').map((token) => token.token),
    [
      "Identifier",
      "Punctuator",
      "Punctuator",
      "StringLiteral",
      "Punctuator",
      "BooleanLiteral",
      "Punctuator",
      "NullLiteral",
      "Punctuator",
      "NumericLiteral",
      "Punctuator",
      "TemplateLiteral",
      "Punctuator",
      "Keyword",
      "Punctuator",
      "Punctuator",
      "Punctuator",
      "RegularExpression",
      "Punctuator",
    ]
  )
})

test("parse: adds positions to collected tokens", () => {
  assert.deepStrictEqual(tokensIn("a", { ranges: true, loc: true }), [
    {
      token: "Identifier",
      start: 0,
      end: 1,
      range: [0, 1],
      loc: location(1, 0, 1, 1),
    },
  ])
})

test("parse: reports tokens to a function", () => {
  const calls = []
  parse("a;", { onToken: (...values) => calls.push(values) })
  assert.deepStrictEqual(calls, [
    ["Identifier", 0, 1, location(1, 0, 1, 1)],
    ["Punctuator", 1, 2, location(1, 1, 1, 2)],
  ])
})

test("parse: reports where semicolons were inserted", () => {
  const positions = []
  parse("a\nb++\n{ c }\nd;", { onInsertedSemicolon: (position) => positions.push(position) })
  assert.deepStrictEqual(positions, [1, 5, 9])
})

test("parse: keeps parentheses with preserveParens", () => {
  assert.deepStrictEqual(first("(a)", { preserveParens: true }).expression, {
    type: "ParenthesizedExpression",
    expression: { type: "Identifier", name: "a" },
  })
  assert.strictEqual(first("(a)").expression.type, "Identifier")
})

test("parse: reports duplicate bindings by default", () => {
  assert.throws(() => parse("let a; let a"), { description: "Duplicate binding 'a'" })
})

test("parse: skips the duplicate checks without lexical", () => {
  assert.strictEqual(parse("let a; let a", { lexical: false }).body.length, 2)
})

test("parse: validates regular expressions", () => {
  assert.throws(() => parse("/a/gg"), SyntaxError)
  assert.throws(() => parse("/(?<a/"), SyntaxError)
})

test("parse: skips pattern validation without validateRegex", () => {
  assert.deepStrictEqual(first("/(?<a/", { validateRegex: false }).expression, {
    type: "Literal",
    value: null,
    regex: { pattern: "(?<a", flags: "" },
  })
})
