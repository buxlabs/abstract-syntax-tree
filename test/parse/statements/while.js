const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: while (1) /foo/", () => {
  assert.deepStrictEqual(parse("while (1) /foo/").body, [
    {
      type: "WhileStatement",
      test: { type: "Literal", value: 1 },
      body: {
        type: "ExpressionStatement",
        expression: {
          type: "Literal",
          value: /foo/,
          regex: { pattern: "foo", flags: "" },
        },
      },
    },
  ])
})

test("parse: while (this) try {} catch (h) {}", () => {
  assert.deepStrictEqual(parse("while (this) try {} catch (h) {}").body, [
    {
      type: "WhileStatement",
      test: { type: "ThisExpression" },
      body: {
        type: "TryStatement",
        block: { type: "BlockStatement", body: [] },
        handler: {
          type: "CatchClause",
          param: { type: "Identifier", name: "h" },
          body: { type: "BlockStatement", body: [] },
        },
        finalizer: null,
      },
    },
  ])
})

test("parse: rejects while (false) let // ASI {}", () => {
  assert.throws(() => parse("while (false) let // ASI\n{}"), {
    name: "SyntaxError",
    message: "[2:0-2:1]: `let` declaration not allowed here and `let` cannot be a regular var name in strict mode",
  })
})
