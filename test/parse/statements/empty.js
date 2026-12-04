const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: ;;;;;;;;", () => {
  assert.deepStrictEqual(parse(";;;;;;;;").body, [
    { type: "EmptyStatement" },
    { type: "EmptyStatement" },
    { type: "EmptyStatement" },
    { type: "EmptyStatement" },
    { type: "EmptyStatement" },
    { type: "EmptyStatement" },
    { type: "EmptyStatement" },
    { type: "EmptyStatement" },
  ])
})
