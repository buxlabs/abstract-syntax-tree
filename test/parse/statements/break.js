const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: this", () => {
  assert.deepStrictEqual(parse("this").body, [
    { type: "ExpressionStatement", expression: { type: "ThisExpression" } },
  ])
})

test("parse: switch (x) { case x: {break;} }", () => {
  assert.deepStrictEqual(parse("switch (x) { case x: {break;} }").body, [
    {
      type: "SwitchStatement",
      discriminant: { type: "Identifier", name: "x" },
      cases: [
        {
          type: "SwitchCase",
          test: { type: "Identifier", name: "x" },
          consequent: [
            {
              type: "BlockStatement",
              body: [{ type: "BreakStatement", label: null }],
            },
          ],
        },
      ],
    },
  ])
})

test("parse: function f(){ for (;;) if (x) break }", () => {
  assert.deepStrictEqual(
    parse("function f(){ for (;;)       if (x) break   }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "f" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ForStatement",
              init: null,
              test: null,
              update: null,
              body: {
                type: "IfStatement",
                test: { type: "Identifier", name: "x" },
                consequent: { type: "BreakStatement", label: null },
                alternate: null,
              },
            },
          ],
        },
        async: false,
        generator: false,
      },
    ]
  )
})

test("parse: foo: switch (x) { case x: if (foo) {break foo;} }", () => {
  assert.deepStrictEqual(
    parse("foo: switch (x) { case x: if (foo) {break foo;} }").body,
    [
      {
        type: "LabeledStatement",
        label: { type: "Identifier", name: "foo" },
        body: {
          type: "SwitchStatement",
          discriminant: { type: "Identifier", name: "x" },
          cases: [
            {
              type: "SwitchCase",
              test: { type: "Identifier", name: "x" },
              consequent: [
                {
                  type: "IfStatement",
                  test: { type: "Identifier", name: "foo" },
                  consequent: {
                    type: "BlockStatement",
                    body: [
                      {
                        type: "BreakStatement",
                        label: { type: "Identifier", name: "foo" },
                      },
                    ],
                  },
                  alternate: null,
                },
              ],
            },
          ],
        },
      },
    ]
  )
})

test("parse: function f(){ while (true) if (x) break }", () => {
  assert.deepStrictEqual(
    parse("function f(){ while (true)       if (x) break   }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "f" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "WhileStatement",
              test: { type: "Literal", value: true },
              body: {
                type: "IfStatement",
                test: { type: "Identifier", name: "x" },
                consequent: { type: "BreakStatement", label: null },
                alternate: null,
              },
            },
          ],
        },
        async: false,
        generator: false,
      },
    ]
  )
})

test("parse: a: if (true) b: { break a; break b; } else b: { break a; ...", () => {
  assert.deepStrictEqual(
    parse("a: if (true) b: { break a; break b; }\nelse b: { break a; break b; }").body,
    [
      {
        type: "LabeledStatement",
        label: { type: "Identifier", name: "a" },
        body: {
          type: "IfStatement",
          test: { type: "Literal", value: true },
          consequent: {
            type: "LabeledStatement",
            label: { type: "Identifier", name: "b" },
            body: {
              type: "BlockStatement",
              body: [
                {
                  type: "BreakStatement",
                  label: { type: "Identifier", name: "a" },
                },
                {
                  type: "BreakStatement",
                  label: { type: "Identifier", name: "b" },
                },
              ],
            },
          },
          alternate: {
            type: "LabeledStatement",
            label: { type: "Identifier", name: "b" },
            body: {
              type: "BlockStatement",
              body: [
                {
                  type: "BreakStatement",
                  label: { type: "Identifier", name: "a" },
                },
                {
                  type: "BreakStatement",
                  label: { type: "Identifier", name: "b" },
                },
              ],
            },
          },
        },
      },
    ]
  )
})

test("parse: rejects break", () => {
  assert.throws(() => parse("break"), {
    name: "SyntaxError",
    message: "[1:0-1:5]: Illegal break statement",
  })
})

test("parse: rejects x: foo; break x;", () => {
  assert.throws(() => parse("x: foo; break x;"), {
    name: "SyntaxError",
    message: "[1:14-1:15]: Undefined label 'x'",
  })
})
