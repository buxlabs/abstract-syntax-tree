const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: export default null;", () => {
  assert.deepStrictEqual(parse("export default null;").body, [
    {
      type: "ExportDefaultDeclaration",
      declaration: { type: "Literal", value: null },
    },
  ])
})

test("parse: rejects () => { new.target; };", () => {
  assert.throws(() => parse("() => { new.target; };"), {
    name: "SyntaxError",
    message: "[1:12-1:18]: new.target only allowed within functions or static blocks",
  })
})
