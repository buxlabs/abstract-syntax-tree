const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: start: while (true) break start", () => {
  assert.deepStrictEqual(parse("start: while (true) break start").body, [
    {
      type: "LabeledStatement",
      label: { type: "Identifier", name: "start" },
      body: {
        type: "WhileStatement",
        test: { type: "Literal", value: true },
        body: {
          type: "BreakStatement",
          label: { type: "Identifier", name: "start" },
        },
      },
    },
  ])
})

test("parse: rejects a: { a: x }", () => {
  assert.throws(() => parse("a: { a: x }"), {
    name: "SyntaxError",
    message: "[1:6-1:7]: Label 'a' has already been declared",
  })
})
