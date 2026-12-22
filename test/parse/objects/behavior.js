const test = require("node:test")
const assert = require("node:assert")
const { hashes } = require("./outcomes")
const expected = require("./hashes.json")

const actual = hashes()

test("parse: covers every recorded group of object literals", () => {
  assert.deepStrictEqual(Object.keys(actual), Object.keys(expected))
})

for (const [name, hash] of Object.entries(expected)) {
  test(`parse: reads object literals and patterns as recorded, ${name}`, () => {
    assert.strictEqual(actual[name], hash)
  })
}
