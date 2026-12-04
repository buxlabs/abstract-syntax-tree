const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: a=b?c:d", () => {
  assert.deepStrictEqual(parse("a=b?c:d").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "a" },
        operator: "=",
        right: {
          type: "ConditionalExpression",
          test: { type: "Identifier", name: "b" },
          consequent: { type: "Identifier", name: "c" },
          alternate: { type: "Identifier", name: "d" },
        },
      },
    },
  ])
})

test("parse: a ? !b : !c", () => {
  assert.deepStrictEqual(parse("a ? !b : !c").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ConditionalExpression",
        test: { type: "Identifier", name: "a" },
        consequent: {
          type: "UnaryExpression",
          operator: "!",
          argument: { type: "Identifier", name: "b" },
          prefix: true,
        },
        alternate: {
          type: "UnaryExpression",
          operator: "!",
          argument: { type: "Identifier", name: "c" },
          prefix: true,
        },
      },
    },
  ])
})

test("parse: x && y ? a : b", () => {
  assert.deepStrictEqual(parse("x && y ? a : b").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ConditionalExpression",
        test: {
          type: "LogicalExpression",
          left: { type: "Identifier", name: "x" },
          right: { type: "Identifier", name: "y" },
          operator: "&&",
        },
        consequent: { type: "Identifier", name: "a" },
        alternate: { type: "Identifier", name: "b" },
      },
    },
  ])
})

test("parse: a ? await x : c", () => {
  assert.deepStrictEqual(parse("a ? await x : c").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ConditionalExpression",
        test: { type: "Identifier", name: "a" },
        consequent: {
          type: "AwaitExpression",
          argument: { type: "Identifier", name: "x" },
        },
        alternate: { type: "Identifier", name: "c" },
      },
    },
  ])
})

test("parse: a ? b : await c", () => {
  assert.deepStrictEqual(parse("a ? b : await c").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ConditionalExpression",
        test: { type: "Identifier", name: "a" },
        consequent: { type: "Identifier", name: "b" },
        alternate: {
          type: "AwaitExpression",
          argument: { type: "Identifier", name: "c" },
        },
      },
    },
  ])
})

test("parse: Symbol() ? 1 : 2, 1", () => {
  assert.deepStrictEqual(parse("Symbol() ? 1 : 2, 1").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "SequenceExpression",
        expressions: [
          {
            type: "ConditionalExpression",
            test: {
              type: "CallExpression",
              callee: { type: "Identifier", name: "Symbol" },
              arguments: [],
              optional: false,
            },
            consequent: { type: "Literal", value: 1 },
            alternate: { type: "Literal", value: 2 },
          },
          { type: "Literal", value: 1 },
        ],
      },
    },
  ])
})

test("parse: a === b ? c : d % e", () => {
  assert.deepStrictEqual(parse("a === b ? c : d % e").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ConditionalExpression",
        test: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "a" },
          right: { type: "Identifier", name: "b" },
          operator: "===",
        },
        consequent: { type: "Identifier", name: "c" },
        alternate: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "d" },
          right: { type: "Identifier", name: "e" },
          operator: "%",
        },
      },
    },
  ])
})

test("parse: foo => bar ? zoo : doo", () => {
  assert.deepStrictEqual(parse("foo => bar ? zoo : doo").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrowFunctionExpression",
        params: [{ type: "Identifier", name: "foo" }],
        body: {
          type: "ConditionalExpression",
          test: { type: "Identifier", name: "bar" },
          consequent: { type: "Identifier", name: "zoo" },
          alternate: { type: "Identifier", name: "doo" },
        },
        async: false,
        expression: true,
        generator: false,
      },
    },
  ])
})

test("parse: rejects a ? b : yield c", () => {
  assert.throws(() => parse("a ? b : yield c"), {
    name: "SyntaxError",
    message: "[1:8-1:13]: 'yield' may not be used as an identifier in this context",
  })
})
