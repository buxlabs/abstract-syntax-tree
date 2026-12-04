const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: using foo = null", () => {
  assert.deepStrictEqual(parse("using foo = null").body, [
    {
      type: "VariableDeclaration",
      kind: "using",
      declarations: [
        {
          type: "VariableDeclarator",
          id: { type: "Identifier", name: "foo" },
          init: { type: "Literal", value: null },
        },
      ],
    },
  ])
})

test("parse: rejects class X { static { return; } }", () => {
  assert.throws(() => parse("class X { static { return; } }"), {
    name: "SyntaxError",
    message: "[1:19-1:25]: Illegal return statement",
  })
})
