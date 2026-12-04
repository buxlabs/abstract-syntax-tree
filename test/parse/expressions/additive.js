const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: --a", () => {
  assert.deepStrictEqual(parse("--a").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UpdateExpression",
        argument: { type: "Identifier", name: "a" },
        operator: "--",
        prefix: true,
      },
    },
  ])
})

test("parse: rejects async = a + await; a = async++;", () => {
  assert.throws(() => parse("async = a + await;  a = async++;"), {
    name: "SyntaxError",
    message: "[1:12-1:17]: Can not use `await` as identifier in module or async func",
  })
})
