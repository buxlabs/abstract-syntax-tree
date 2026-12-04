const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: {debugger;}", () => {
  assert.deepStrictEqual(parse("{debugger;}").body, [
    { type: "BlockStatement", body: [{ type: "DebuggerStatement" }] },
  ])
})

test("parse: rejects { let {} }", () => {
  assert.throws(() => parse("{ let {} }"), {
    name: "SyntaxError",
    message: "[1:9-1:10]: Missing initializer in destructuring declaration",
  })
})
