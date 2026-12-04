const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: async(), x", () => {
  assert.deepStrictEqual(parse("async(), x").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "SequenceExpression",
        expressions: [
          {
            type: "CallExpression",
            callee: { type: "Identifier", name: "async" },
            arguments: [],
            optional: false,
          },
          { type: "Identifier", name: "x" },
        ],
      },
    },
  ])
})

test("parse: async: foo", () => {
  assert.deepStrictEqual(parse("async: foo").body, [
    {
      type: "LabeledStatement",
      label: { type: "Identifier", name: "async" },
      body: {
        type: "ExpressionStatement",
        expression: { type: "Identifier", name: "foo" },
      },
    },
  ])
})

test("parse: f(async ())", () => {
  assert.deepStrictEqual(parse("f(async ())").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "f" },
        arguments: [
          {
            type: "CallExpression",
            callee: { type: "Identifier", name: "async" },
            arguments: [],
            optional: false,
          },
        ],
        optional: false,
      },
    },
  ])
})

test("parse: f(async => x)", () => {
  assert.deepStrictEqual(parse("f(async => x)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "f" },
        arguments: [
          {
            type: "ArrowFunctionExpression",
            params: [{ type: "Identifier", name: "async" }],
            body: { type: "Identifier", name: "x" },
            async: false,
            expression: true,
            generator: false,
          },
        ],
        optional: false,
      },
    },
  ])
})

test("parse: f(async in {})", () => {
  assert.deepStrictEqual(parse("f(async in {})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "f" },
        arguments: [
          {
            type: "BinaryExpression",
            left: { type: "Identifier", name: "async" },
            right: { type: "ObjectExpression", properties: [] },
            operator: "in",
          },
        ],
        optional: false,
      },
    },
  ])
})

test("parse: async g => (x = [await y])", () => {
  assert.deepStrictEqual(parse("async g => (x = [await y])").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrowFunctionExpression",
        params: [{ type: "Identifier", name: "g" }],
        body: {
          type: "AssignmentExpression",
          left: { type: "Identifier", name: "x" },
          operator: "=",
          right: {
            type: "ArrayExpression",
            elements: [
              {
                type: "AwaitExpression",
                argument: { type: "Identifier", name: "y" },
              },
            ],
          },
        },
        async: true,
        expression: true,
        generator: false,
      },
    },
  ])
})

test("parse: true ? async.waterfall() : null;", () => {
  assert.deepStrictEqual(parse("true ? async.waterfall() : null;").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ConditionalExpression",
        test: { type: "Literal", value: true },
        consequent: {
          type: "CallExpression",
          callee: {
            type: "MemberExpression",
            object: { type: "Identifier", name: "async" },
            computed: false,
            property: { type: "Identifier", name: "waterfall" },
            optional: false,
          },
          arguments: [],
          optional: false,
        },
        alternate: { type: "Literal", value: null },
      },
    },
  ])
})

test("parse: async r => result = [...{ x = await x }] = y;", () => {
  assert.deepStrictEqual(
    parse("async r => result = [...{ x = await x }] = y;").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "ArrowFunctionExpression",
          params: [{ type: "Identifier", name: "r" }],
          body: {
            type: "AssignmentExpression",
            left: { type: "Identifier", name: "result" },
            operator: "=",
            right: {
              type: "AssignmentExpression",
              left: {
                type: "ArrayPattern",
                elements: [
                  {
                    type: "RestElement",
                    argument: {
                      type: "ObjectPattern",
                      properties: [
                        {
                          type: "Property",
                          key: { type: "Identifier", name: "x" },
                          value: {
                            type: "AssignmentPattern",
                            left: { type: "Identifier", name: "x" },
                            right: {
                              type: "AwaitExpression",
                              argument: { type: "Identifier", name: "x" },
                            },
                          },
                          kind: "init",
                          computed: false,
                          method: false,
                          shorthand: true,
                        },
                      ],
                    },
                  },
                ],
              },
              operator: "=",
              right: { type: "Identifier", name: "y" },
            },
          },
          async: true,
          expression: true,
          generator: false,
        },
      },
    ]
  )
})

test("parse: rejects await/x", () => {
  assert.throws(() => parse("await/x"), {
    name: "SyntaxError",
    message: "[1:5-1:7]: Unterminated regular expression",
  })
})

test("parse: rejects await / x", () => {
  assert.throws(() => parse("await \n / x"), {
    name: "SyntaxError",
    message: "[2:1-2:4]: Unterminated regular expression",
  })
})

test("parse: rejects async (a, ...true=b) => a;", () => {
  assert.throws(() => parse("async (a, ...true=b) => a;"), {
    name: "SyntaxError",
    message: "[1:17-1:18]: Invalid destructuring assignment target",
  })
})

test("parse: rejects async => await -async **= 1", () => {
  assert.throws(() => parse("async => await -async **= 1"), {
    name: "SyntaxError",
    message: "[1:9-1:14]: Await is only valid in async functions",
  })
})
