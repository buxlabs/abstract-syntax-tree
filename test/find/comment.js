const test = require("node:test")
const assert = require("node:assert")
const { parse, find, has, count, first, last } = require("../..")

const values = (nodes) => nodes.map((node) => node.value)

test("find: comments of a tree with whitespace", () => {
  const tree = parse("// a\nf(/* b */ x) // c", { whitespace: true })
  assert.deepStrictEqual(values(find(tree, "Comment")), [" a", " b ", " c"])
})

test("find: comments in the order of the source", () => {
  const source = "function /*1*/ f /*2*/ (/*3*/ a /*4*/, b /*5*/) /*6*/ { return /*7*/ `${/*8*/ a}` }"
  const tree = parse(source, { whitespace: true })
  assert.deepStrictEqual(values(find(tree, "Comment")), ["1", "2", "3", "4", "5", "6", "7", "8"])
})

test("find: comments of jsx and typescript", () => {
  const jsx = parse("x = <a>{/*a*/}</a>", { jsx: true, whitespace: true })
  const typescript = parse("let a: /*b*/ number", { typescript: true, whitespace: true })
  assert.deepStrictEqual(values(find(jsx, "Comment")), ["a"])
  assert.deepStrictEqual(values(find(typescript, "Comment")), ["b"])
})

test("find: comments of a single node", () => {
  const tree = parse("/*a*/ f(/*b*/ x)", { whitespace: true })
  assert.deepStrictEqual(values(find(tree.body[0], "Comment")), ["b"])
})

test("find: the comment nodes that are in the tree", () => {
  const tree = parse("/*a*/ b", { whitespace: true })
  assert.strictEqual(find(tree, "Comment")[0], tree.spacing.body[0].before[0])
})

test("find: comments by attribute", () => {
  const tree = parse("/*a*/ b // c", { whitespace: true })
  assert.deepStrictEqual(values(find(tree, 'Comment[kind="line"]')), [" c"])
  assert.deepStrictEqual(values(find(tree, { type: "Comment", kind: "block", value: "a" })), ["a"])
})

test("find: whitespace", () => {
  const tree = parse("a = 1", { whitespace: true })
  assert.deepStrictEqual(values(find(tree, "Whitespace")), [" ", " "])
})

test("find: no comments in a tree without whitespace", () => {
  assert.deepStrictEqual(find(parse("/*a*/ b"), "Comment"), [])
})

test("find: leaves comments out of the wildcard", () => {
  const tree = parse("/*a*/ b", { whitespace: true })
  assert.deepStrictEqual(find(tree, "*").map((node) => node.type), ["Program", "ExpressionStatement", "Identifier"])
})

test("find: the same comments that onComment reports", () => {
  const catalogs = [require("../typescript/cases").features.flatMap(({ options, sources }) => sources.map((source) => ({ source, options })))]
  for (const { source, options } of catalogs.flat()) {
    const reported = []
    parse(source, { ...options, onComment: (type, value) => reported.push(value) })
    assert.deepStrictEqual(values(find(parse(source, { ...options, whitespace: true }), "Comment")), reported, source)
  }
})

test("find: has, count, first and last agree on comments", () => {
  const tree = parse("/*a*/ b // c", { whitespace: true })
  const selector = { type: "Comment", kind: "line" }
  assert.strictEqual(has(tree, selector), true)
  assert.strictEqual(count(tree, "Comment"), 2)
  assert.strictEqual(first(tree, "Comment").value, "a")
  assert.strictEqual(last(tree, "Comment").value, " c")
})
