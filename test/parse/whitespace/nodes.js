const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

const whitespace = (value) => ({ type: "Whitespace", value })
const block = (value) => ({ type: "Comment", kind: "block", value })
const line = (value) => ({ type: "Comment", kind: "line", value })
const hashbang = (value) => ({ type: "Comment", kind: "hashbang", value })

const spacingOf = (source, options) => parse(source, { whitespace: true, ...options }).spacing

const sections = {
  "nothing": ["a", [], []],
  "spaces": ["  a ", [whitespace("  ")], [whitespace(" ")]],
  "a tab": ["\ta", [whitespace("\t")], []],
  "a vertical tab and a form feed": ["\v\fa", [whitespace("\v\f")], []],
  "a line feed": ["\na", [whitespace("\n")], []],
  "a carriage return": ["\ra", [whitespace("\r")], []],
  "a carriage return and a line feed": ["\r\na", [whitespace("\r\n")], []],
  "a line separator and a paragraph separator": ["\u2028\u2029a", [whitespace("\u2028\u2029")], []],
  "a no-break space": ["\u00a0a", [whitespace("\u00a0")], []],
  "a byte order mark": ["\ufeffa", [whitespace("\ufeff")], []],
  "an ideographic space": ["\u3000a", [whitespace("\u3000")], []],
  "mixed whitespace as one node": [" \t\r\n \n\u00a0a", [whitespace(" \t\r\n \n\u00a0")], []],
  "a block comment": ["/* b */a", [block(" b ")], []],
  "an empty block comment": ["/**/a", [block("")], []],
  "a block comment of stars": ["/***/a", [block("*")], []],
  "a block comment over lines": ["/*\n * b\r\n */a", [block("\n * b\r\n ")], []],
  "a block comment that holds a line comment": ["/* // b */a", [block(" // b ")], []],
  "block comments in a row": ["/*b*//*c*/a", [block("b"), block("c")], []],
  "a block comment between spaces": [" /*b*/ a", [whitespace(" "), block("b"), whitespace(" ")], []],
  "a line comment": ["// b\na", [line(" b"), whitespace("\n")], []],
  "an empty line comment": ["//\na", [line(""), whitespace("\n")], []],
  "a line comment that holds a block comment": ["// /* b */\na", [line(" /* b */"), whitespace("\n")], []],
  "a line comment before a carriage return": ["//b\r\n  a", [line("b"), whitespace("\r\n  ")], []],
  "a line comment before a line separator": ["//b\u2028a", [line("b"), whitespace("\u2028")], []],
  "line comments in a row": ["//b\n//c\na", [line("b"), whitespace("\n"), line("c"), whitespace("\n")], []],
  "a line comment at the end": ["a//b", [], [line("b")]],
  "a line comment and a line feed at the end": ["a // b\n", [], [whitespace(" "), line(" b"), whitespace("\n")]],
  "a block comment at the end": ["a/*b*/", [], [block("b")]],
  "a hashbang": ["#!b\na", [hashbang("b"), whitespace("\n")], []],
}

for (const [label, [source, before, end]] of Object.entries(sections)) {
  test(`parse: keeps ${label} around a statement`, () => {
    assert.deepStrictEqual(spacingOf(source), { body: [{ before }], end })
  })
}

const empty = {
  "an empty source": ["", []],
  "a source of whitespace": [" \n", [whitespace(" \n")]],
  "a source of comments": ["/*a*/ //b", [block("a"), whitespace(" "), line("b")]],
  "a source of a hashbang": ["#!a", [hashbang("a")]],
}

for (const [label, [source, end]] of Object.entries(empty)) {
  test(`parse: keeps ${label} at the end of the program`, () => {
    assert.deepStrictEqual(spacingOf(source), { body: [], end })
  })
}

test("parse: keeps the whitespace of the question in its sections", () => {
  const source = "function        Hello       (/*foo*/    a,     b       ) {}"
  assert.deepStrictEqual(parse(source, { whitespace: true }).body[0].spacing, {
    beforeId: [whitespace("        ")],
    beforeOpen: [whitespace("       ")],
    params: [
      { before: [block("foo"), whitespace("    ")], after: [] },
      { before: [whitespace("     ")] },
    ],
    beforeClose: [whitespace("       ")],
    beforeBody: [whitespace(" ")],
  })
})

test("parse: gives every section its own array", () => {
  const { spacing } = parse("a;b", { whitespace: true })
  assert.notStrictEqual(spacing.body[0].before, spacing.body[1].before)
  assert.notStrictEqual(spacing.body[0].before, spacing.end)
})

test("parse: positions whitespace and comments with ranges", () => {
  const { spacing } = parse(" /*a*/\n//b\nc", { whitespace: true, ranges: true })
  assert.deepStrictEqual(spacing.body[0].before, [
    { type: "Whitespace", value: " ", start: 0, end: 1, range: [0, 1] },
    { type: "Comment", kind: "block", value: "a", start: 1, end: 6, range: [1, 6] },
    { type: "Whitespace", value: "\n", start: 6, end: 7, range: [6, 7] },
    { type: "Comment", kind: "line", value: "b", start: 7, end: 10, range: [7, 10] },
    { type: "Whitespace", value: "\n", start: 10, end: 11, range: [10, 11] },
  ])
})

test("parse: positions whitespace and comments with locations", () => {
  const { spacing } = parse("/*a\n*/ b", { whitespace: true, loc: true })
  assert.deepStrictEqual(spacing.body[0].before, [
    {
      type: "Comment",
      kind: "block",
      value: "a\n",
      loc: { start: { line: 1, column: 0 }, end: { line: 2, column: 2 } },
    },
    {
      type: "Whitespace",
      value: " ",
      loc: { start: { line: 2, column: 2 }, end: { line: 2, column: 3 } },
    },
  ])
})

test("parse: counts every line terminator as one line in locations", () => {
  const { spacing } = parse("\r\r\n\n\u2028\u2029/**/a", { whitespace: true, loc: true })
  assert.deepStrictEqual(spacing.body[0].before[1].loc, {
    start: { line: 6, column: 0 },
    end: { line: 6, column: 4 },
  })
  assert.deepStrictEqual(parse("\r\r\n\n\u2028\u2029/**/a", { loc: true }).body[0].loc.start, { line: 6, column: 4 })
})

test("parse: positions a hashbang", () => {
  const { spacing } = parse("#!a\n", { whitespace: true, ranges: true })
  assert.deepStrictEqual(spacing.end, [
    { type: "Comment", kind: "hashbang", value: "a", start: 0, end: 3, range: [0, 3] },
    { type: "Whitespace", value: "\n", start: 3, end: 4, range: [3, 4] },
  ])
})

test("parse: keeps the raw text of what it would otherwise normalize", () => {
  const [identifier, string, number, template] = parse("\\u0061;'b';0x1;`\r\n`", { whitespace: true }).body
  assert.strictEqual(identifier.expression.name, "a")
  assert.strictEqual(identifier.expression.raw, "\\u0061")
  assert.strictEqual(string.expression.raw, "'b'")
  assert.strictEqual(number.expression.raw, "0x1")
  assert.strictEqual(template.expression.quasis[0].value.cooked, "\n")
  assert.strictEqual(template.expression.quasis[0].value.raw, "\n")
  assert.strictEqual(template.expression.quasis[0].raw, "\r\n")
})

test("parse: gives no raw text to an identifier written plainly", () => {
  const [statement] = parse("a", { whitespace: true }).body
  assert.deepStrictEqual(statement.expression, { type: "Identifier", name: "a" })
})

test("parse: gives no raw text to a template element without a carriage return", () => {
  const [statement] = parse("`a\n`", { whitespace: true }).body
  assert.deepStrictEqual(statement.expression.quasis, [
    { type: "TemplateElement", value: { cooked: "a\n", raw: "a\n" }, tail: true },
  ])
})

test("parse: keeps the whitespace of jsx text in the text", () => {
  const [statement] = parse("<a> b /*c*/ </a>", { whitespace: true, jsx: true }).body
  assert.strictEqual(statement.expression.children[0].value, " b /*c*/ ")
  assert.strictEqual(statement.expression.spacing, undefined)
})

test("parse: keeps a comment in an empty jsx expression", () => {
  const [statement] = parse("<a>{/*b*/}</a>", { whitespace: true, jsx: true }).body
  assert.deepStrictEqual(statement.expression.children[0].spacing, { beforeClose: [block("b")] })
})
