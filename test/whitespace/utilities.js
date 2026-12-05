const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("../..")
const { parse, generate, walk, traverse, find, count, has, first, last, replace, rename, scope, metrics, prune, reduce } =
  AbstractSyntaxTree

const source = [
  "const  foo = 1 ; // one",
  "const unused = ( 2 )",
  "function bar ( a , /* b */ b ) {",
  "\treturn foo + a",
  "}",
  "bar ( foo , 'x' )",
  "",
].join("\n")

const kept = () => parse(source, { whitespace: true })
const plain = () => parse(source, { raw: true, preserveParens: true })

const describe = (nodes) => nodes.map((node) => `${node.type} ${node.name ?? node.raw ?? ""}`.trim())

function visited(tree) {
  const nodes = []
  walk(tree, (node) => nodes.push(node))
  return describe(nodes)
}

function bindingsOf(tree) {
  const collect = (current) => [
    { type: current.type, bindings: current.bindings.map((binding) => binding.name) },
    ...current.children.flatMap(collect),
  ]
  return collect(scope(tree))
}

test("whitespace: walk visits the same nodes with and without spacing", () => {
  assert.deepStrictEqual(visited(kept()), visited(plain()))
})

test("whitespace: walk visits no whitespace and no comment", () => {
  const types = visited(kept())
  assert.ok(!types.some((type) => type.startsWith("Whitespace") || type.startsWith("Comment")))
})

test("whitespace: traverse enters and leaves the same nodes with and without spacing", () => {
  const record = (tree) => {
    const steps = []
    traverse(tree, {
      enter: (node) => steps.push(`enter ${node.type}`),
      leave: (node) => steps.push(`leave ${node.type}`),
    })
    return steps
  }
  assert.deepStrictEqual(record(kept()), record(plain()))
})

test("whitespace: traverse accepts a whitespace node and a comment node", () => {
  const types = []
  traverse({ type: "Whitespace", value: " " }, { enter: (node) => types.push(node.type) })
  traverse({ type: "Comment", kind: "block", value: "a" }, { enter: (node) => types.push(node.type) })
  assert.deepStrictEqual(types, ["Whitespace", "Comment"])
})

const selectors = [
  "Identifier",
  "Literal",
  "*",
  "FunctionDeclaration > Identifier",
  "FunctionDeclaration > Identifier:nth-child(2)",
  "CallExpression > :first-child",
  "CallExpression > :last-child",
  "VariableDeclaration + VariableDeclaration",
  "VariableDeclaration ~ ExpressionStatement",
  "[name=foo]",
]

for (const selector of selectors) {
  test(`whitespace: find matches ${selector} the same with and without spacing`, () => {
    assert.deepStrictEqual(describe(find(kept(), selector)), describe(find(plain(), selector)))
  })
}

test("whitespace: find matches an object the same with and without spacing", () => {
  const criteria = { type: "Identifier", name: "foo" }
  assert.strictEqual(find(kept(), criteria).length, find(plain(), criteria).length)
})

test("whitespace: count, has, first and last agree with and without spacing", () => {
  assert.strictEqual(count(kept(), "Identifier"), count(plain(), "Identifier"))
  assert.strictEqual(has(kept(), "ReturnStatement"), true)
  assert.strictEqual(has(kept(), "Whitespace"), false)
  assert.strictEqual(has(kept(), "Comment"), false)
  assert.deepStrictEqual(describe([first(kept(), "Identifier")]), describe([first(plain(), "Identifier")]))
  assert.deepStrictEqual(describe([last(kept(), "Identifier")]), describe([last(plain(), "Identifier")]))
})

test("whitespace: reduce sees the same nodes with and without spacing", () => {
  const total = (tree) => reduce(tree, (sum) => sum + 1, 0)
  assert.strictEqual(total(kept()), total(plain()))
})

test("whitespace: scope finds the same bindings with and without spacing", () => {
  assert.deepStrictEqual(bindingsOf(kept()), bindingsOf(plain()))
})

test("whitespace: scope finds the same references with and without spacing", () => {
  const references = (tree) => scope(tree).bindings.map((binding) => binding.references.length)
  assert.deepStrictEqual(references(kept()), references(plain()))
})

test("whitespace: metrics are the same with and without spacing", () => {
  assert.deepStrictEqual(metrics(kept()), metrics(plain()))
})

test("whitespace: rename keeps every space and comment", () => {
  const tree = kept()
  rename(tree, "foo", "renamed")
  assert.strictEqual(generate(tree), source.replaceAll("foo", "renamed"))
})

test("whitespace: rename of a shorthand property keeps the spacing around it", () => {
  const tree = parse("const  a = 1\nx = { a , b }\n", { whitespace: true })
  rename(tree, "a", "c")
  assert.strictEqual(generate(tree), "const  c = 1\nx = { a: c , b }\n")
})

test("whitespace: replace keeps the spacing around a replaced node", () => {
  const tree = kept()
  replace(tree, (node) => (node.type === "Literal" && node.value === 1 ? { type: "Literal", value: 3 } : node))
  assert.strictEqual(generate(tree), source.replace("1", "3"))
})

test("whitespace: replace that changes nothing keeps the source as it was", () => {
  const tree = kept()
  replace(tree, (node) => node)
  assert.strictEqual(generate(tree), source)
})

test("whitespace: walk that changes a name keeps the source around it", () => {
  const tree = kept()
  walk(tree, (node) => {
    if (node.type === "Identifier" && node.name === "bar") node.name = "baz"
  })
  assert.strictEqual(generate(tree), source.replaceAll("bar", "baz"))
})

test("whitespace: prune removes the same code with and without spacing", () => {
  const meaning = (tree) => {
    prune(tree)
    return parse(generate(tree))
  }
  assert.deepStrictEqual(meaning(kept()), meaning(plain()))
})

test("whitespace: the instance methods work on a tree with spacing", () => {
  const tree = new AbstractSyntaxTree(source, { whitespace: true })
  assert.strictEqual(tree.count("Identifier"), count(plain(), "Identifier"))
  assert.strictEqual(tree.source, source)
  tree.rename("foo", "renamed")
  assert.strictEqual(tree.source, source.replaceAll("foo", "renamed"))
})

test("whitespace: a source map of code in the default format is the same with and without spacing", () => {
  const formatted = "const a = 1;\nfunction b(c) {\n  return a + c;\n}\n"
  const mappings = (options) => JSON.parse(new AbstractSyntaxTree(formatted, options).map).mappings
  assert.strictEqual(mappings({ whitespace: true }), mappings({}))
})

test("whitespace: a source map follows the kept whitespace", () => {
  const spaced = "\n\n  a"
  const mappings = (text, options) => JSON.parse(new AbstractSyntaxTree(text, options).map).mappings
  assert.notStrictEqual(mappings(spaced, { whitespace: true }), mappings(spaced, {}))
  assert.ok(mappings(spaced, { whitespace: true }).startsWith(";;"))
})
