const test = require("node:test")
const assert = require("node:assert")
const { Whitespace } = require("../..")

test("it sets a correct type", () => {
  const node = new Whitespace()
  assert.deepEqual(node.type, "Whitespace")
})

test("it assigns additional properties", () => {
  const node = new Whitespace({ value: "\n" })
  assert.deepEqual(node.value, "\n")
})

test("it supports the shorthand syntax for strings", () => {
  const node = new Whitespace("  ")
  assert.deepEqual({ ...node }, { type: "Whitespace", value: "  " })
})
