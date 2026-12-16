const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")
const { features, done } = require("../cases")

for (const { name, options, sources } of features) {
  const todo = !done.parse.includes(name)
  for (const source of sources) {
    test(`typescript: parses ${JSON.stringify(source)}`, { todo }, () => {
      assert.strictEqual(parse(source, options).type, "Program")
    })
    test(`typescript: parses with a concrete syntax tree ${JSON.stringify(source)}`, { todo }, () => {
      assert.strictEqual(parse(source, { ...options, whitespace: true }).type, "Program")
    })
  }
}
