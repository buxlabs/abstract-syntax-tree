const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("../../..")
const catalog = require("../../whitespace/catalog")
const { parse } = AbstractSyntaxTree

const cases = Object.entries(catalog.cases).map(([label, [text]]) => [label, catalog.numbered(text)])

function recorded(source, options) {
  const comments = []
  const tokens = []
  const semicolons = []
  parse(source, {
    ...catalog.options,
    ...options,
    loc: true,
    onComment: (...details) => comments.push(details),
    onToken: (...details) => tokens.push(details),
    onInsertedSemicolon: (position) => semicolons.push(position),
  })
  return { comments, tokens, semicolons }
}

test("parse: leaves spacing out by default", () => {
  for (const [label, source] of cases) {
    const nodes = catalog.nodesOf(parse(source, { ...catalog.options, ranges: true }))
    assert.ok(nodes.every((node) => !("spacing" in node)), label)
  }
})

test("parse: leaves spacing out when the whitespace option is false", () => {
  assert.deepStrictEqual(parse(" a ", { whitespace: false }), parse(" a "))
})

test("parse: keeps raw text with whitespace", () => {
  const [statement] = parse("'a'", { whitespace: true }).body
  assert.strictEqual(statement.expression.raw, "'a'")
})

test("parse: keeps raw text with whitespace even when raw is turned off", () => {
  const [statement] = parse("'a'", { whitespace: true, raw: false }).body
  assert.strictEqual(statement.expression.raw, "'a'")
})

test("parse: keeps parentheses with whitespace", () => {
  const [statement] = parse("( a )", { whitespace: true }).body
  assert.strictEqual(statement.expression.type, "ParenthesizedExpression")
})

test("parse: keeps parentheses with whitespace even when they are turned off", () => {
  const [statement] = parse("( a )", { whitespace: true, preserveParens: false }).body
  assert.strictEqual(statement.expression.type, "ParenthesizedExpression")
})

test("parse: positions no whitespace or comment unless asked", () => {
  const { spacing } = parse(" /*a*/b", { whitespace: true })
  assert.deepStrictEqual(spacing.body[0].before, [
    { type: "Whitespace", value: " " },
    { type: "Comment", kind: "block", value: "a" },
  ])
})

test("parse: reports the same comments, tokens and semicolons with whitespace", () => {
  for (const [label, source] of cases) {
    assert.deepStrictEqual(recorded(source, { whitespace: true }), recorded(source, { preserveParens: true }), label)
  }
})

test("parse: keeps whitespace without the jsx and next options", () => {
  const tree = parse(" a ", { whitespace: true })
  assert.deepStrictEqual(tree.spacing, {
    body: [{ before: [{ type: "Whitespace", value: " " }] }],
    end: [{ type: "Whitespace", value: " " }],
  })
})

const invalid = [
  "/*",
  "a /* b",
  "a -->",
  "\n--> a",
  "\ufeff#!a",
  "a #!b",
  "return\na",
  "throw\na",
  "a\n=> b",
  "(a)\n=> b",
  "async a\n=> b",
  "for (;;) class A {}",
  "let a\nlet a",
  "'a\nb'",
  "`a",
  "<a> </b>",
  "a ?. `b`",
]

for (const source of invalid) {
  test(`parse: rejects ${JSON.stringify(source)} the same with whitespace`, () => {
    let expected
    try {
      parse(source, catalog.options)
    } catch (error) {
      expected = { name: error.name, message: error.message }
    }
    assert.ok(expected)
    assert.throws(() => parse(source, { ...catalog.options, whitespace: true }), expected)
  })
}

test("parse: passes the whitespace option through the constructor", () => {
  const source = "function  a ( ) { /*b*/ }\n"
  assert.strictEqual(new AbstractSyntaxTree(source, { whitespace: true }).source, source)
})

test("parse: passes the whitespace option through the static method", () => {
  assert.ok(AbstractSyntaxTree.parse(" a ", { whitespace: true }).spacing)
})

test("parse: fills arrays of comments and tokens the same with whitespace", () => {
  const collected = (options) => {
    const onComment = []
    const onToken = []
    parse("/*a*/ b ( c ) // d", { ...options, ranges: true, onComment, onToken })
    return { onComment, onToken }
  }
  const { onComment, onToken } = collected({ whitespace: true })
  assert.deepStrictEqual({ onComment, onToken }, collected({ preserveParens: true }))
  assert.strictEqual(onComment.length, 2)
  assert.strictEqual(onToken.length, 4)
})
