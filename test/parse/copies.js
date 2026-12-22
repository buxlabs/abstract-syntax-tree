const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../..")

const options = { loc: true, ranges: true, source: "file.js" }

const cases = [
  ["a shorthand property", "({ a })", (tree) => tree.body[0].expression.properties[0], "key", "value"],
  ["a shorthand import", "import { a } from 'b'", (tree) => tree.body[0].specifiers[0], "imported", "local"],
  ["a shorthand export", "const a = 1; export { a }", (tree) => tree.body[1].specifiers[0], "local", "exported"],
  ["a shorthand export of a string", "export { 'a' } from 'b'", (tree) => tree.body[0].specifiers[0], "local", "exported"],
]

for (const [name, source, select, original, copy] of cases) {
  test(`parse: copies the name of ${name} without sharing anything`, () => {
    const node = select(parse(source, options))
    assert.deepStrictEqual(node[copy], node[original])
    assert.notStrictEqual(node[copy], node[original])
    assert.notStrictEqual(node[copy].loc.start, node[original].loc.start)
    assert.notStrictEqual(node[copy].range, node[original].range)
  })
}
