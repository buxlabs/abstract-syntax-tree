const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("../..")
const { logicalExpressionReduction } = require("../..")

test("logicalExpressionReduction", () => {
  var tree = new AbstractSyntaxTree('const foo = "bar" && "baz"')
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, 'const foo = "baz";\n')

  var tree = new AbstractSyntaxTree('const foo = "bar" || "baz"')
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, 'const foo = "bar";\n')

  var tree = new AbstractSyntaxTree('const foo = undefined || "foo"')
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, 'const foo = "foo";\n')

  var tree = new AbstractSyntaxTree('const foo = null || "foo"')
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, 'const foo = "foo";\n')

  var tree = new AbstractSyntaxTree('const foo = NaN || "foo"')
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, 'const foo = "foo";\n')

  var tree = new AbstractSyntaxTree('const foo = Infinity || "foo"')
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, "const foo = Infinity;\n")

  var tree = new AbstractSyntaxTree('const foo = 1 ?? "foo"')
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, "const foo = 1;\n")

  var tree = new AbstractSyntaxTree("const foo = 0 ?? Infinity")
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, "const foo = 0;\n")

  var tree = new AbstractSyntaxTree("const foo = undefined ?? 5")
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, "const foo = 5;\n")

  var tree = new AbstractSyntaxTree('const foo = null ?? "bar"')
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, 'const foo = "bar";\n')
})

test("logicalExpressionReduction keeps a NaN result as the NaN identifier", () => {
  var tree = new AbstractSyntaxTree('const foo = NaN && "foo"')
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, "const foo = NaN;\n")

  var tree = new AbstractSyntaxTree("const foo = 0 || NaN")
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, "const foo = NaN;\n")

  var tree = new AbstractSyntaxTree('const foo = NaN ?? "foo"')
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, "const foo = NaN;\n")
})

// The parser reads `null` as a literal, but a tree built by hand can name it.
test("logicalExpressionReduction: treats a null identifier as null", () => {
  const node = {
    type: "LogicalExpression",
    operator: "&&",
    left: { type: "Identifier", name: "null" },
    right: { type: "Literal", value: true },
  }
  assert.deepEqual(logicalExpressionReduction(node), { type: "Identifier", name: "null" })
})

test("logicalExpressionReduction: keeps an undefined result as an identifier", () => {
  const tree = new AbstractSyntaxTree("const a = true && undefined")
  tree.replace(logicalExpressionReduction)
  assert.deepEqual(tree.source, "const a = undefined;\n")
})
