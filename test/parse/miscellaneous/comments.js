const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: //", () => {
  assert.deepStrictEqual(parse("//").body, [])
})

test("parse: while (i-->0) {}", () => {
  assert.deepStrictEqual(parse("while (i-->0) {}").body, [
    {
      type: "WhileStatement",
      test: {
        type: "BinaryExpression",
        left: {
          type: "UpdateExpression",
          argument: { type: "Identifier", name: "i" },
          operator: "--",
          prefix: false,
        },
        right: { type: "Literal", value: 0 },
        operator: ">",
      },
      body: { type: "BlockStatement", body: [] },
    },
  ])
})

test("parse: rejects </ with jsx", () => {
  assert.throws(() => parse("</", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:1-1:2]: Unexpected token: '/'",
  })
})

test("parse: rejects --> with webcompat", () => {
  assert.throws(() => parse("-->", { webcompat: true }), {
    name: "SyntaxError",
    message: "[1:0-1:3]: Unexpected token",
  })
})

test("parse: rejects <!- with jsx", () => {
  assert.throws(() => parse("<!-", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:1-1:2]: Unexpected token",
  })
})

test("parse: rejects /*FOO/", () => {
  assert.throws(() => parse("/*FOO/"), {
    name: "SyntaxError",
    message: "[1:0-1:6]: Multiline comment was not closed properly",
  })
})
