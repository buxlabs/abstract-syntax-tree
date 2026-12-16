const test = require("node:test")
const assert = require("node:assert")
const { parse, walk } = require("../../..")
const visitorKeys = require("../../../src/traverse/visitorKeys")
const { features } = require("../cases")

test("typescript: the cases hold every node type the parser makes", () => {
  const found = new Set()
  for (const { options, sources } of features) {
    for (const source of sources) {
      walk(parse(source, { ...options, preserveParens: true }), (node) => {
        if (node.type.startsWith("TS")) found.add(node.type)
      })
    }
  }
  const expected = Object.keys(visitorKeys).filter((type) => type.startsWith("TS"))
  assert.deepStrictEqual([...found].sort(), expected.sort())
})
