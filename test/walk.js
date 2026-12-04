const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("..")

test("it lets you walk over the tree", () => {
  const source = "var a = 1;"
  const tree = new AbstractSyntaxTree(source)
  tree.walk((node) => {
    if (node.type === "VariableDeclaration") {
      node.kind = "const"
    }
  })
  assert.deepEqual(tree.source, "const a = 1;\n")
})

test("walk: visits what parentheses hold", () => {
  const types = []
  const tree = AbstractSyntaxTree.parse("(a)", { preserveParens: true })
  AbstractSyntaxTree.walk(tree, (node) => types.push(node.type))
  assert.deepStrictEqual(types, [
    "Program",
    "ExpressionStatement",
    "ParenthesizedExpression",
    "Identifier",
  ])
})

test("walk: lets nodes inside parentheses be replaced", () => {
  const tree = new AbstractSyntaxTree("x = (a + 1)", { preserveParens: true })
  tree.replace((node) => {
    if (node.type === "Identifier" && node.name === "a") {
      return { type: "Identifier", name: "b" }
    }
    return node
  })
  assert.strictEqual(tree.source, "x = (b + 1);\n")
})
