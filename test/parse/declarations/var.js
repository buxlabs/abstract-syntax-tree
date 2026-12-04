const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: var [x, x] = [4, 5];", () => {
  assert.deepStrictEqual(parse("var [x, x] = [4, 5];").body, [
    {
      type: "VariableDeclaration",
      kind: "var",
      declarations: [
        {
          type: "VariableDeclarator",
          id: {
            type: "ArrayPattern",
            elements: [
              { type: "Identifier", name: "x" },
              { type: "Identifier", name: "x" },
            ],
          },
          init: {
            type: "ArrayExpression",
            elements: [
              { type: "Literal", value: 4 },
              { type: "Literal", value: 5 },
            ],
          },
        },
      ],
    },
  ])
})

test("parse: var idx = reverse ? --to : from++;", () => {
  assert.deepStrictEqual(parse("var idx = reverse ? --to : from++;").body, [
    {
      type: "VariableDeclaration",
      kind: "var",
      declarations: [
        {
          type: "VariableDeclarator",
          id: { type: "Identifier", name: "idx" },
          init: {
            type: "ConditionalExpression",
            test: { type: "Identifier", name: "reverse" },
            consequent: {
              type: "UpdateExpression",
              argument: { type: "Identifier", name: "to" },
              operator: "--",
              prefix: true,
            },
            alternate: {
              type: "UpdateExpression",
              argument: { type: "Identifier", name: "from" },
              operator: "++",
              prefix: false,
            },
          },
        },
      ],
    },
  ])
})

test("parse: var x; try {} catch (x) { x = 5; }", () => {
  assert.deepStrictEqual(parse("var x; try {} catch (x) { x = 5; }").body, [
    {
      type: "VariableDeclaration",
      kind: "var",
      declarations: [
        {
          type: "VariableDeclarator",
          id: { type: "Identifier", name: "x" },
          init: null,
        },
      ],
    },
    {
      type: "TryStatement",
      block: { type: "BlockStatement", body: [] },
      handler: {
        type: "CatchClause",
        param: { type: "Identifier", name: "x" },
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ExpressionStatement",
              expression: {
                type: "AssignmentExpression",
                left: { type: "Identifier", name: "x" },
                operator: "=",
                right: { type: "Literal", value: 5 },
              },
            },
          ],
        },
      },
      finalizer: null,
    },
  ])
})

test("parse: rejects var var", () => {
  assert.throws(() => parse("var var"), {
    name: "SyntaxError",
    message: "[1:4-1:7]: Invalid keyword",
  })
})

test("parse: rejects var [a, b", () => {
  assert.throws(() => parse("var [a, b"), {
    name: "SyntaxError",
    message: "[1:8-1:9]: Expected ']'",
  })
})

test("parse: rejects var x>>1;", () => {
  assert.throws(() => parse("var x>>1;"), {
    name: "SyntaxError",
    message: "[1:5-1:7]: Unexpected token: '>>'",
  })
})

test("parse: rejects var _𖫵 = 11;", () => {
  assert.throws(() => parse("var _𖫵 = 11;"), {
    name: "SyntaxError",
    message: "[1:4-1:5]: Illegal character '𖫵'",
  })
})

test("parse: rejects var \\ud87f\\udffe_ = 12;", () => {
  assert.throws(() => parse("var \ud87f\udffe_ = 12;"), {
    name: "SyntaxError",
    message: "[1:4-1:4]: Illegal character '\ud87f\udffe'",
  })
})

test("parse: rejects function var() { }", () => {
  assert.throws(() => parse("function var() { }"), {
    name: "SyntaxError",
    message: "[1:9-1:12]: Invalid keyword",
  })
})
