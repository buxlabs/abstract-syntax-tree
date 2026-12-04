const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects async function fn() { for await (var [...[ x ] = []] of (...", () => {
  assert.throws(() => parse("async function fn() { for await (var [...[ x ] = []] of (async function*() { yield* [[]]; })()) {}}"), {
    name: "SyntaxError",
    message: "[1:53-1:55]: The binding declaration is not destructible",
  })
})
