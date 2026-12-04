const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: foo[ a + b / c ]", () => {
  assert.deepStrictEqual(parse("foo[ a + b / c ]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "MemberExpression",
        object: { type: "Identifier", name: "foo" },
        computed: true,
        property: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "a" },
          right: {
            type: "BinaryExpression",
            left: { type: "Identifier", name: "b" },
            right: { type: "Identifier", name: "c" },
            operator: "/",
          },
          operator: "+",
        },
        optional: false,
      },
    },
  ])
})

test("parse: a * x ? b : c ? d : e", () => {
  assert.deepStrictEqual(parse("a * x ? b : c ? d : e").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ConditionalExpression",
        test: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "a" },
          right: { type: "Identifier", name: "x" },
          operator: "*",
        },
        consequent: { type: "Identifier", name: "b" },
        alternate: {
          type: "ConditionalExpression",
          test: { type: "Identifier", name: "c" },
          consequent: { type: "Identifier", name: "d" },
          alternate: { type: "Identifier", name: "e" },
        },
      },
    },
  ])
})

test("parse: x, a instanceof b + c", () => {
  assert.deepStrictEqual(parse("x, a instanceof b + c").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "SequenceExpression",
        expressions: [
          { type: "Identifier", name: "x" },
          {
            type: "BinaryExpression",
            left: { type: "Identifier", name: "a" },
            right: {
              type: "BinaryExpression",
              left: { type: "Identifier", name: "b" },
              right: { type: "Identifier", name: "c" },
              operator: "+",
            },
            operator: "instanceof",
          },
        ],
      },
    },
  ])
})

test("parse: a ? b ? c ** x : d : e", () => {
  assert.deepStrictEqual(parse("a ? b ? c ** x : d : e").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ConditionalExpression",
        test: { type: "Identifier", name: "a" },
        consequent: {
          type: "ConditionalExpression",
          test: { type: "Identifier", name: "b" },
          consequent: {
            type: "BinaryExpression",
            left: { type: "Identifier", name: "c" },
            right: { type: "Identifier", name: "x" },
            operator: "**",
          },
          alternate: { type: "Identifier", name: "d" },
        },
        alternate: { type: "Identifier", name: "e" },
      },
    },
  ])
})
