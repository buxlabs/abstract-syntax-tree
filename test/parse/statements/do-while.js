const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: do;while(0) 0;", () => {
  assert.deepStrictEqual(parse("do;while(0) 0;").body, [
    {
      type: "DoWhileStatement",
      body: { type: "EmptyStatement" },
      test: { type: "Literal", value: 0 },
    },
    { type: "ExpressionStatement", expression: { type: "Literal", value: 0 } },
  ])
})

test("parse: do if(x=>{});else n while(y)", () => {
  assert.deepStrictEqual(parse("do if(x=>{});else n\nwhile(y)").body, [
    {
      type: "DoWhileStatement",
      body: {
        type: "IfStatement",
        test: {
          type: "ArrowFunctionExpression",
          params: [{ type: "Identifier", name: "x" }],
          body: { type: "BlockStatement", body: [] },
          async: false,
          expression: false,
          generator: false,
        },
        consequent: { type: "EmptyStatement" },
        alternate: {
          type: "ExpressionStatement",
          expression: { type: "Identifier", name: "n" },
        },
      },
      test: { type: "Identifier", name: "y" },
    },
  ])
})

test("parse: do while (x) continue while (x);", () => {
  assert.deepStrictEqual(parse("do while (x) continue \n while (x);").body, [
    {
      type: "DoWhileStatement",
      body: {
        type: "WhileStatement",
        test: { type: "Identifier", name: "x" },
        body: { type: "ContinueStatement", label: null },
      },
      test: { type: "Identifier", name: "x" },
    },
  ])
})

test("parse: do for((function(){});;)x while(x);", () => {
  assert.deepStrictEqual(parse("do\n  for((function(){});;)x\nwhile(x);").body, [
    {
      type: "DoWhileStatement",
      body: {
        type: "ForStatement",
        init: {
          type: "FunctionExpression",
          id: null,
          params: [],
          body: { type: "BlockStatement", body: [] },
          async: false,
          generator: false,
        },
        test: null,
        update: null,
        body: {
          type: "ExpressionStatement",
          expression: { type: "Identifier", name: "x" },
        },
      },
      test: { type: "Identifier", name: "x" },
    },
  ])
})

test("parse: do x while ({ [y]: {} ? null : false })", () => {
  assert.deepStrictEqual(
    parse("do x\nwhile ({ [y]: {} ? null : false  })").body,
    [
      {
        type: "DoWhileStatement",
        body: {
          type: "ExpressionStatement",
          expression: { type: "Identifier", name: "x" },
        },
        test: {
          type: "ObjectExpression",
          properties: [
            {
              type: "Property",
              key: { type: "Identifier", name: "y" },
              value: {
                type: "ConditionalExpression",
                test: { type: "ObjectExpression", properties: [] },
                consequent: { type: "Literal", value: null },
                alternate: { type: "Literal", value: false },
              },
              kind: "init",
              computed: true,
              method: false,
              shorthand: false,
            },
          ],
        },
      },
    ]
  )
})

test("parse: rejects do async () => x; while(y)", () => {
  assert.throws(() => parse("do async \n () => x; while(y)"), {
    name: "SyntaxError",
    message: "[2:4-2:6]: No line break is allowed after '=>'",
  })
})
