const test = require("node:test")
const assert = require("node:assert")
const { Comment, generate } = require("../..")

test("it sets a correct type", () => {
  const node = new Comment()
  assert.deepEqual(node.type, "Comment")
})

test("it assigns additional properties", () => {
  const node = new Comment({ kind: "line", value: " a" })
  assert.deepEqual({ ...node }, { type: "Comment", kind: "line", value: " a" })
})

test("it supports the shorthand syntax for block comments", () => {
  const node = new Comment(" a ")
  assert.deepEqual({ ...node }, { type: "Comment", kind: "block", value: " a " })
})

test("it writes the comment it describes", () => {
  assert.deepEqual(generate(new Comment(" a ")), "/* a */")
  assert.deepEqual(generate(new Comment({ kind: "line", value: " a" })), "// a")
})
