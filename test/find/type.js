const test = require("node:test")
const assert = require("node:assert")
const { parse, find } = require("../..")

test("find: by type (Program)", async () => {
  const tree = parse("const foo = 'bar'")
  const [node] = find(tree, "Program")
  assert.deepEqual(node.type, "Program")
})

test("find: by type (Identifier)", async () => {
  const tree = parse("const foo = 'bar'")
  const [node] = find(tree, "Identifier")
  assert.deepEqual(node.name, "foo")
})

test("find: by type (Literal)", async () => {
  const tree = parse("const foo = 'bar'")
  const [node] = find(tree, "Literal")
  assert.deepEqual(node.value, "bar")
})

test("find: by type (ArrowFunctionExpression)", async () => {
  const tree = parse("(() => {})")
  const [node] = find(tree, "ArrowFunctionExpression")
  assert.deepEqual(node.type, "ArrowFunctionExpression")
})

test("find: knows every node type that can be traversed", () => {
  const types = require("../../types.json")
  const visitorKeys = require("../../src/traverse/visitorKeys")
  assert.deepStrictEqual(Object.keys(visitorKeys).filter((type) => !types.includes(type)), [])
})
