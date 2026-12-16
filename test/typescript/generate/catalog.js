const test = require("node:test")
const assert = require("node:assert")
const { parse, generate } = require("../../..")
const { features, done } = require("../cases")

for (const { name, options, sources } of features) {
  const todo = !done.generate.includes(name)
  for (const source of sources) {
    test(`typescript: generates ${JSON.stringify(source)}`, { todo }, () => {
      const tree = parse(source, options)
      assert.deepStrictEqual(parse(generate(tree), options), tree)
    })
  }
}
