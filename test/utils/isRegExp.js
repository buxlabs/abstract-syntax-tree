const test = require("node:test")
const assert = require("node:assert")
const isRegExp = require("../../src/utils/isRegExp")

test("it returns true for a regexp literal", () => {
  assert.strictEqual(isRegExp(/foo/), true)
})

test("it returns true for a regexp created with a constructor", () => {
  assert.strictEqual(isRegExp(new RegExp("foo")), true)
})

test("it returns false for a string", () => {
  assert.strictEqual(isRegExp("foo"), false)
})

test("it returns false for an object that looks like a regexp", () => {
  assert.strictEqual(isRegExp({ source: "foo", flags: "g" }), false)
})

test("it returns false for null and undefined", () => {
  assert.strictEqual(isRegExp(null), false)
  assert.strictEqual(isRegExp(undefined), false)
})
