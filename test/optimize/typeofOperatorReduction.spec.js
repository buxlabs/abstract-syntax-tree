const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("../..")
const { typeofOperatorReduction } = require("../..")

test("typeofOperatorReduction", () => {
  var tree = new AbstractSyntaxTree('const foo = typeof "baz"\n')
  tree.replace(typeofOperatorReduction)
  assert.deepEqual(tree.source, 'const foo = "string";\n')

  var tree = new AbstractSyntaxTree("const foo = typeof 42\n")
  tree.replace(typeofOperatorReduction)
  assert.deepEqual(tree.source, 'const foo = "number";\n')

  var tree = new AbstractSyntaxTree("const foo = typeof []\n")
  tree.replace(typeofOperatorReduction)
  assert.deepEqual(tree.source, 'const foo = "object";\n')

  var tree = new AbstractSyntaxTree("const foo = typeof {}\n")
  tree.replace(typeofOperatorReduction)
  assert.deepEqual(tree.source, 'const foo = "object";\n')

  var tree = new AbstractSyntaxTree("const foo = typeof Infinity\n")
  tree.replace(typeofOperatorReduction)
  assert.deepEqual(tree.source, 'const foo = "number";\n')

  var tree = new AbstractSyntaxTree("const foo = typeof NaN\n")
  tree.replace(typeofOperatorReduction)
  assert.deepEqual(tree.source, 'const foo = "number";\n')

  var tree = new AbstractSyntaxTree("const foo = typeof undefined\n")
  tree.replace(typeofOperatorReduction)
  assert.deepEqual(tree.source, 'const foo = "undefined";\n')

  var tree = new AbstractSyntaxTree("const foo = typeof null\n")
  tree.replace(typeofOperatorReduction)
  assert.deepEqual(tree.source, 'const foo = "object";\n')
})

test("typeofOperatorReduction: treats a null identifier as null", () => {
  const node = {
    type: "UnaryExpression",
    operator: "typeof",
    argument: { type: "Identifier", name: "null" },
  }
  assert.deepEqual(typeofOperatorReduction(node), { type: "Literal", value: "object" })
})
