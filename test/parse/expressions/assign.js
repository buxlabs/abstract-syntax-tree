const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: a &&= b", () => {
  assert.deepStrictEqual(parse("a &&= b").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "a" },
        operator: "&&=",
        right: { type: "Identifier", name: "b" },
      },
    },
  ])
})

test("parse: a ??= b", () => {
  assert.deepStrictEqual(parse("a ??= b").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "a" },
        operator: "??=",
        right: { type: "Identifier", name: "b" },
      },
    },
  ])
})

test("parse: a ||= b", () => {
  assert.deepStrictEqual(parse("a ||= b").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "a" },
        operator: "||=",
        right: { type: "Identifier", name: "b" },
      },
    },
  ])
})

test("parse: async ([`t`.x])", () => {
  assert.deepStrictEqual(parse("async ([`t`.x])").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "async" },
        arguments: [
          {
            type: "ArrayExpression",
            elements: [
              {
                type: "MemberExpression",
                object: {
                  type: "TemplateLiteral",
                  expressions: [],
                  quasis: [
                    {
                      type: "TemplateElement",
                      value: { cooked: "t", raw: "t" },
                      tail: true,
                    },
                  ],
                },
                computed: false,
                property: { type: "Identifier", name: "x" },
                optional: false,
              },
            ],
          },
        ],
        optional: false,
      },
    },
  ])
})

test("parse: [[a()].b, {c: d()}.e] = f", () => {
  assert.deepStrictEqual(parse("[[a()].b, {c: d()}.e] = f").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: {
          type: "ArrayPattern",
          elements: [
            {
              type: "MemberExpression",
              object: {
                type: "ArrayExpression",
                elements: [
                  {
                    type: "CallExpression",
                    callee: { type: "Identifier", name: "a" },
                    arguments: [],
                    optional: false,
                  },
                ],
              },
              computed: false,
              property: { type: "Identifier", name: "b" },
              optional: false,
            },
            {
              type: "MemberExpression",
              object: {
                type: "ObjectExpression",
                properties: [
                  {
                    type: "Property",
                    key: { type: "Identifier", name: "c" },
                    value: {
                      type: "CallExpression",
                      callee: { type: "Identifier", name: "d" },
                      arguments: [],
                      optional: false,
                    },
                    kind: "init",
                    computed: false,
                    method: false,
                    shorthand: false,
                  },
                ],
              },
              computed: false,
              property: { type: "Identifier", name: "e" },
              optional: false,
            },
          ],
        },
        operator: "=",
        right: { type: "Identifier", name: "f" },
      },
    },
  ])
})

test("parse: async ([(a) = 1], {a: (b) = 1})", () => {
  assert.deepStrictEqual(parse("async ([(a) = 1], {a: (b) = 1})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "async" },
        arguments: [
          {
            type: "ArrayExpression",
            elements: [
              {
                type: "AssignmentExpression",
                left: { type: "Identifier", name: "a" },
                operator: "=",
                right: { type: "Literal", value: 1 },
              },
            ],
          },
          {
            type: "ObjectExpression",
            properties: [
              {
                type: "Property",
                key: { type: "Identifier", name: "a" },
                value: {
                  type: "AssignmentExpression",
                  left: { type: "Identifier", name: "b" },
                  operator: "=",
                  right: { type: "Literal", value: 1 },
                },
                kind: "init",
                computed: false,
                method: false,
                shorthand: false,
              },
            ],
          },
        ],
        optional: false,
      },
    },
  ])
})

test("parse: ({a: (b) = 1, \"c\": d.e = 2, [f]: [g].h = 3} = i)", () => {
  assert.deepStrictEqual(
    parse("({a: (b) = 1, \"c\": d.e = 2, [f]: [g].h = 3} = i)").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "AssignmentExpression",
          left: {
            type: "ObjectPattern",
            properties: [
              {
                type: "Property",
                key: { type: "Identifier", name: "a" },
                value: {
                  type: "AssignmentPattern",
                  left: { type: "Identifier", name: "b" },
                  right: { type: "Literal", value: 1 },
                },
                kind: "init",
                computed: false,
                method: false,
                shorthand: false,
              },
              {
                type: "Property",
                key: { type: "Literal", value: "c" },
                value: {
                  type: "AssignmentPattern",
                  left: {
                    type: "MemberExpression",
                    object: { type: "Identifier", name: "d" },
                    computed: false,
                    property: { type: "Identifier", name: "e" },
                    optional: false,
                  },
                  right: { type: "Literal", value: 2 },
                },
                kind: "init",
                computed: false,
                method: false,
                shorthand: false,
              },
              {
                type: "Property",
                key: { type: "Identifier", name: "f" },
                value: {
                  type: "AssignmentPattern",
                  left: {
                    type: "MemberExpression",
                    object: {
                      type: "ArrayExpression",
                      elements: [{ type: "Identifier", name: "g" }],
                    },
                    computed: false,
                    property: { type: "Identifier", name: "h" },
                    optional: false,
                  },
                  right: { type: "Literal", value: 3 },
                },
                kind: "init",
                computed: true,
                method: false,
                shorthand: false,
              },
            ],
          },
          operator: "=",
          right: { type: "Identifier", name: "i" },
        },
      },
    ]
  )
})

test("parse: rejects x + y = 1", () => {
  assert.throws(() => parse("x + y = 1"), {
    name: "SyntaxError",
    message: "[1:0-1:5]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects x = function() {} = 1", () => {
  assert.throws(() => parse("x = function() {} = 1"), {
    name: "SyntaxError",
    message: "[1:4-1:17]: Invalid left-hand side in assignment",
  })
})
