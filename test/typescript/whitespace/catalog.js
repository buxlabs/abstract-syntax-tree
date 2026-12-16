const test = require("node:test")
const assert = require("node:assert")
const { parse, generate } = require("../../..")
const { features, done } = require("../cases")

for (const { name, options, sources } of features) {
  for (const source of sources) {
    const todo = !done.generate.includes(name)
    test(`typescript: writes back as it was ${JSON.stringify(source)}`, { todo }, () => {
      const concrete = { ...options, whitespace: true }
      for (const text of [source, source + "\n", source.replaceAll("\n", "\r\n")]) {
        assert.strictEqual(generate(parse(text, concrete)), text)
      }
    })
  }
}
