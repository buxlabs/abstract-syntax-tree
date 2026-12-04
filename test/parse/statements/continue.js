const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: a: do continue a; while(1);", () => {
  assert.deepStrictEqual(parse("a: do continue a; while(1);").body, [
    {
      type: "LabeledStatement",
      label: { type: "Identifier", name: "a" },
      body: {
        type: "DoWhileStatement",
        body: {
          type: "ContinueStatement",
          label: { type: "Identifier", name: "a" },
        },
        test: { type: "Literal", value: 1 },
      },
    },
  ])
})

test("parse: a: for (;;) b: for (;;) continue b;", () => {
  assert.deepStrictEqual(parse("a: for (;;) b: for (;;) continue b;").body, [
    {
      type: "LabeledStatement",
      label: { type: "Identifier", name: "a" },
      body: {
        type: "ForStatement",
        init: null,
        test: null,
        update: null,
        body: {
          type: "LabeledStatement",
          label: { type: "Identifier", name: "b" },
          body: {
            type: "ForStatement",
            init: null,
            test: null,
            update: null,
            body: {
              type: "ContinueStatement",
              label: { type: "Identifier", name: "b" },
            },
          },
        },
      },
    },
  ])
})

test("parse: a: while (x) { b: { continue a; } }", () => {
  assert.deepStrictEqual(parse("a: while (x) { b: { continue a; } }").body, [
    {
      type: "LabeledStatement",
      label: { type: "Identifier", name: "a" },
      body: {
        type: "WhileStatement",
        test: { type: "Identifier", name: "x" },
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "LabeledStatement",
              label: { type: "Identifier", name: "b" },
              body: {
                type: "BlockStatement",
                body: [
                  {
                    type: "ContinueStatement",
                    label: { type: "Identifier", name: "a" },
                  },
                ],
              },
            },
          ],
        },
      },
    },
  ])
})

test("parse: a: for (;;) { switch (x) { case 1: continue a; } }", () => {
  assert.deepStrictEqual(
    parse("a: for (;;) { switch (x) { case 1: continue a; } }").body,
    [
      {
        type: "LabeledStatement",
        label: { type: "Identifier", name: "a" },
        body: {
          type: "ForStatement",
          init: null,
          test: null,
          update: null,
          body: {
            type: "BlockStatement",
            body: [
              {
                type: "SwitchStatement",
                discriminant: { type: "Identifier", name: "x" },
                cases: [
                  {
                    type: "SwitchCase",
                    test: { type: "Literal", value: 1 },
                    consequent: [
                      {
                        type: "ContinueStatement",
                        label: { type: "Identifier", name: "a" },
                      },
                    ],
                  },
                ],
              },
            ],
          },
        },
      },
    ]
  )
})

test("parse: () => { do if (x) continue ; while(true);}", () => {
  assert.deepStrictEqual(
    parse("() => { do        if (x) continue   ; while(true);}").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "ArrowFunctionExpression",
          params: [],
          body: {
            type: "BlockStatement",
            body: [
              {
                type: "DoWhileStatement",
                body: {
                  type: "IfStatement",
                  test: { type: "Identifier", name: "x" },
                  consequent: { type: "ContinueStatement", label: null },
                  alternate: null,
                },
                test: { type: "Literal", value: true },
              },
            ],
          },
          async: false,
          expression: false,
          generator: false,
        },
      },
    ]
  )
})

test("parse: rejects continue", () => {
  assert.throws(() => parse("continue"), {
    name: "SyntaxError",
    message: "[1:0-1:8]: Illegal continue statement",
  })
})

test("parse: rejects for (;;) continue y", () => {
  assert.throws(() => parse("for (;;)    continue y "), {
    name: "SyntaxError",
    message: "[1:21-1:22]: Undefined label 'y'",
  })
})

test("parse: rejects a: { for (;;) { continue a; } }", () => {
  assert.throws(() => parse("a: { for (;;) { continue a; } }"), {
    name: "SyntaxError",
    message: "[1:25-1:26]: Label 'a' does not denote an iteration statement",
  })
})
