const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: foo(x,y,)", () => {
  assert.deepStrictEqual(parse("foo(x,y,)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "foo" },
        arguments: [
          { type: "Identifier", name: "x" },
          { type: "Identifier", name: "y" },
        ],
        optional: false,
      },
    },
  ])
})

test("parse: \"foo\", async", () => {
  assert.deepStrictEqual(parse("\"foo\", async").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "SequenceExpression",
        expressions: [
          { type: "Literal", value: "foo" },
          { type: "Identifier", name: "async" },
        ],
      },
    },
  ])
})

test("parse: foo()(1, 2, 3, ...{})", () => {
  assert.deepStrictEqual(parse("foo()(1, 2, 3, ...{})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: {
          type: "CallExpression",
          callee: { type: "Identifier", name: "foo" },
          arguments: [],
          optional: false,
        },
        arguments: [
          { type: "Literal", value: 1 },
          { type: "Literal", value: 2 },
          { type: "Literal", value: 3 },
          {
            type: "SpreadElement",
            argument: { type: "ObjectExpression", properties: [] },
          },
        ],
        optional: false,
      },
    },
  ])
})

test("parse: rejects foo().bar.", () => {
  assert.throws(() => parse("foo().bar."), {
    name: "SyntaxError",
    message: "[1:9-1:10]: Dot property must be an identifier",
  })
})

test("parse: rejects foo({a=1})", () => {
  assert.throws(() => parse("foo({a=1})"), {
    name: "SyntaxError",
    message: "[1:9-1:10]: Invalid shorthand property initializer",
  })
})

test("parse: rejects async({a=1})", () => {
  assert.throws(() => parse("async({a=1})"), {
    name: "SyntaxError",
    message: "[1:11-1:12]: Invalid shorthand property initializer",
  })
})

test("parse: rejects async({a=1}. {b=2}, {c=3} = {}))", () => {
  assert.throws(() => parse("async({a=1}. {b=2}, {c=3} = {}))"), {
    name: "SyntaxError",
    message: "[1:11-1:12]: Pattern can not have a tail",
  })
})
