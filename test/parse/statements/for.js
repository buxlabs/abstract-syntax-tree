const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: for (a;b;c);", () => {
  assert.deepStrictEqual(parse("for (a;b;c);").body, [
    {
      type: "ForStatement",
      init: { type: "Identifier", name: "a" },
      test: { type: "Identifier", name: "b" },
      update: { type: "Identifier", name: "c" },
      body: { type: "EmptyStatement" },
    },
  ])
})

test("parse: for( a=1, b=2;;);", () => {
  assert.deepStrictEqual(parse("for(\na=1,\nb=2;;);").body, [
    {
      type: "ForStatement",
      init: {
        type: "SequenceExpression",
        expressions: [
          {
            type: "AssignmentExpression",
            left: { type: "Identifier", name: "a" },
            operator: "=",
            right: { type: "Literal", value: 1 },
          },
          {
            type: "AssignmentExpression",
            left: { type: "Identifier", name: "b" },
            operator: "=",
            right: { type: "Literal", value: 2 },
          },
        ],
      },
      test: null,
      update: null,
      body: { type: "EmptyStatement" },
    },
  ])
})

test("parse: for (true ? a in b : {}; false; ) ;", () => {
  assert.deepStrictEqual(parse("for (true ? a in b : {}; false; ) ;").body, [
    {
      type: "ForStatement",
      init: {
        type: "ConditionalExpression",
        test: { type: "Literal", value: true },
        consequent: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "a" },
          right: { type: "Identifier", name: "b" },
          operator: "in",
        },
        alternate: { type: "ObjectExpression", properties: [] },
      },
      test: { type: "Literal", value: false },
      update: null,
      body: { type: "EmptyStatement" },
    },
  ])
})

test("parse: for (`<${new arguments(++r.function[eval], () => {}, func...", () => {
  assert.deepStrictEqual(
    parse("for (`<${new arguments(++r.function[eval], () => {}, function () {\"\"}, (a)in this, true)}`; x ^= arguments;) {}").body,
    [
      {
        type: "ForStatement",
        init: {
          type: "TemplateLiteral",
          expressions: [
            {
              type: "NewExpression",
              callee: { type: "Identifier", name: "arguments" },
              arguments: [
                {
                  type: "UpdateExpression",
                  argument: {
                    type: "MemberExpression",
                    object: {
                      type: "MemberExpression",
                      object: { type: "Identifier", name: "r" },
                      computed: false,
                      property: { type: "Identifier", name: "function" },
                      optional: false,
                    },
                    computed: true,
                    property: { type: "Identifier", name: "eval" },
                    optional: false,
                  },
                  operator: "++",
                  prefix: true,
                },
                {
                  type: "ArrowFunctionExpression",
                  params: [],
                  body: { type: "BlockStatement", body: [] },
                  async: false,
                  expression: false,
                  generator: false,
                },
                {
                  type: "FunctionExpression",
                  id: null,
                  params: [],
                  body: {
                    type: "BlockStatement",
                    body: [
                      {
                        type: "ExpressionStatement",
                        expression: { type: "Literal", value: "" },
                        directive: "",
                      },
                    ],
                  },
                  async: false,
                  generator: false,
                },
                {
                  type: "BinaryExpression",
                  left: { type: "Identifier", name: "a" },
                  right: { type: "ThisExpression" },
                  operator: "in",
                },
                { type: "Literal", value: true },
              ],
            },
          ],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: "<", raw: "<" },
              tail: false,
            },
            {
              type: "TemplateElement",
              value: { cooked: "", raw: "" },
              tail: true,
            },
          ],
        },
        test: {
          type: "AssignmentExpression",
          left: { type: "Identifier", name: "x" },
          operator: "^=",
          right: { type: "Identifier", name: "arguments" },
        },
        update: null,
        body: { type: "BlockStatement", body: [] },
      },
    ]
  )
})

test("parse: rejects for({a=0};;);", () => {
  assert.throws(() => parse("for({a=0};;);"), {
    name: "SyntaxError",
    message: "[1:9-1:10]: Invalid left-hand side in for-loop",
  })
})

test("parse: rejects for (x=>{}.x of y);", () => {
  assert.throws(() => parse("for (x=>{}.x of y);"), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Block body arrows can not be immediately accessed without a group",
  })
})

test("parse: rejects for ({__proto__: 1, __proto__: 2};;);", () => {
  assert.throws(() => parse("for ({__proto__: 1, __proto__: 2};;);"), {
    name: "SyntaxError",
    message: "[1:33-1:34]: Property name __proto__ appears more than once in object literal",
  })
})
