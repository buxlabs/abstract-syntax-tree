const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects import \"module\" ++ }", () => {
  assert.throws(() => parse("import \"module\" ++ }"), {
    name: "SyntaxError",
    message: "[1:16-1:18]: Unexpected token: '++'",
  })
})
