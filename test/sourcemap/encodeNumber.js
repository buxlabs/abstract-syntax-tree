const test = require("node:test")
const assert = require("node:assert")
const encodeNumber = require("../../src/sourcemap/encodeNumber")

function assertEncodings(expectations) {
  for (const [number, encoded] of expectations) {
    assert.strictEqual(encodeNumber(number), encoded, `encoding of ${number}`)
  }
}

test("it encodes zero as a single character", () => {
  assertEncodings([[0, "A"], [-0, "A"]])
})

test("it keeps the sign in the lowest bit", () => {
  assertEncodings([[1, "C"], [-1, "D"], [7, "O"], [-7, "P"]])
})

test("it fits magnitudes up to fifteen in one character", () => {
  assertEncodings([[15, "e"], [-15, "f"]])
})

test("it continues into a second character from sixteen on", () => {
  assertEncodings([[16, "gB"], [-16, "hB"], [511, "+f"], [-511, "/f"]])
})

test("it uses as many characters as a large number needs", () => {
  assertEncodings([[512, "ggB"], [-512, "hgB"], [123456, "gkxH"]])
})

test("it does not overflow on very large numbers", () => {
  assertEncodings([[2147483647, "+/////D"], [-2147483647, "//////D"]])
})
