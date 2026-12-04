const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("../..")
const sourcemap = require("../../src/sourcemap")

function mappings(input) {
  return JSON.parse(new AbstractSyntaxTree(input).map).mappings
}

test("it maps a multiline source", () => {
  const source = "const answer = 42\nfunction foo (bar) {\n  return bar + answer\n}"
  assert.strictEqual(mappings(source), "MAAMA,SAAS;AACf,aAAcC;SACLA,MAAMD")
})

test("it maps the lines of a template literal", () => {
  const source = "const a = `x\ny`\nfoo(a)"
  assert.strictEqual(mappings(source), "MAAMA,KAAK;;AAEXC,IAAID")
})

test("it returns an empty map for a tree without locations", () => {
  const tree = new AbstractSyntaxTree({
    type: "Program",
    body: [
      {
        type: "ExpressionStatement",
        expression: { type: "Identifier", name: "a" },
      },
    ],
  })
  assert.strictEqual(
    tree.map,
    '{"version":3,"sources":[],"names":[],"mappings":"","file":"UNKNOWN"}'
  )
})

test("it returns the generated source along with the map", () => {
  const tree = AbstractSyntaxTree.parse("answer", { loc: true })
  const { source, map } = sourcemap(tree)
  assert.strictEqual(source, "answer;\n")
  assert.strictEqual(
    map,
    '{"version":3,"sources":["UNKNOWN"],"names":["answer"],"mappings":"AAAAA","file":"UNKNOWN"}'
  )
})

test("it lists every name once", () => {
  const tree = AbstractSyntaxTree.parse("foo(bar, foo, __proto__, constructor)", { loc: true })
  const { names, mappings } = JSON.parse(sourcemap(tree).map)
  assert.deepStrictEqual(names, ["foo", "bar", "__proto__", "constructor"])
  assert.strictEqual(mappings, "AAAAA,IAAIC,KAAKD,KAAKE,WAAWC")
})

test("it maps statements that changed their order", () => {
  const tree = AbstractSyntaxTree.parse("first\nsecond", { loc: true })
  tree.body.reverse()
  assert.strictEqual(JSON.parse(sourcemap(tree).map).mappings, "AACAA;AADAC")
})

test("it leaves the lines of added nodes unmapped", () => {
  const tree = AbstractSyntaxTree.parse("answer", { loc: true })
  tree.body.unshift({
    type: "ExpressionStatement",
    expression: { type: "Identifier", name: "added" },
  })
  assert.strictEqual(JSON.parse(sourcemap(tree).map).mappings, ";AAAAA")
})

test("it leaves out nodes with an incomplete location", () => {
  const tree = AbstractSyntaxTree.parse("answer + other", { loc: true })
  tree.body[0].expression.left.loc = {}
  assert.strictEqual(JSON.parse(sourcemap(tree).map).mappings, "SAASA")
})
