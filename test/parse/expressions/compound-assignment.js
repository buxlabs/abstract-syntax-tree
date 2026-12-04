const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: var z = (x %= y);", () => {
  assert.deepStrictEqual(parse("var z = (x %= y);").body, [
    {
      type: "VariableDeclaration",
      kind: "var",
      declarations: [
        {
          type: "VariableDeclarator",
          id: { type: "Identifier", name: "z" },
          init: {
            type: "AssignmentExpression",
            left: { type: "Identifier", name: "x" },
            operator: "%=",
            right: { type: "Identifier", name: "y" },
          },
        },
      ],
    },
  ])
})

test("parse: null && (x += null)", () => {
  assert.deepStrictEqual(parse("null && (x += null)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "LogicalExpression",
        left: { type: "Literal", value: null },
        right: {
          type: "AssignmentExpression",
          left: { type: "Identifier", name: "x" },
          operator: "+=",
          right: { type: "Literal", value: null },
        },
        operator: "&&",
      },
    },
  ])
})

test("parse: x ^= new String(\"1\");", () => {
  assert.deepStrictEqual(parse("x ^= new String(\"1\");").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "x" },
        operator: "^=",
        right: {
          type: "NewExpression",
          callee: { type: "Identifier", name: "String" },
          arguments: [{ type: "Literal", value: "1" }],
        },
      },
    },
  ])
})

test("parse: rejects arguments &= 20;", () => {
  assert.throws(() => parse("arguments &= 20;"), {
    name: "SyntaxError",
    message: "[1:0-1:9]: Invalid left-hand side in assignment",
  })
})
