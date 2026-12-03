const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("..")

test("it works for jsx", () => {
  const tree = new AbstractSyntaxTree("<div>foo</div>;", { jsx: true })
  tree.replace((node) => {
    if (node.type === "JSXIdentifier") {
      return {
        ...node,
        name: "span",
      }
    }
  })
  assert.deepEqual(tree.source.trim(), "<span>foo</span>;")
})

test("it generates member expressions, attributes, namespaces and containers", () => {
  const { parse, generate } = AbstractSyntaxTree
  const source = '<a.b c="d" e:f={g} />'
  assert.deepEqual(generate(parse(source, { jsx: true })).trim(), source + ";")
})
