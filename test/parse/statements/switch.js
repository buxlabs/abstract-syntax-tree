const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: switch (A) {default: B;}", () => {
  assert.deepStrictEqual(parse("switch (A) {default: B;}").body, [
    {
      type: "SwitchStatement",
      discriminant: { type: "Identifier", name: "A" },
      cases: [
        {
          type: "SwitchCase",
          test: null,
          consequent: [
            {
              type: "ExpressionStatement",
              expression: { type: "Identifier", name: "B" },
            },
          ],
        },
      ],
    },
  ])
})

test("parse: switch(a){case 1:default:}", () => {
  assert.deepStrictEqual(parse("switch(a){case 1:default:}").body, [
    {
      type: "SwitchStatement",
      discriminant: { type: "Identifier", name: "a" },
      cases: [
        {
          type: "SwitchCase",
          test: { type: "Literal", value: 1 },
          consequent: [],
        },
        { type: "SwitchCase", test: null, consequent: [] },
      ],
    },
  ])
})

test("parse: switch (a) { case b: let [x] = y }", () => {
  assert.deepStrictEqual(parse("switch (a) { case b: let [x] = y }").body, [
    {
      type: "SwitchStatement",
      discriminant: { type: "Identifier", name: "a" },
      cases: [
        {
          type: "SwitchCase",
          test: { type: "Identifier", name: "b" },
          consequent: [
            {
              type: "VariableDeclaration",
              kind: "let",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: {
                    type: "ArrayPattern",
                    elements: [{ type: "Identifier", name: "x" }],
                  },
                  init: { type: "Identifier", name: "y" },
                },
              ],
            },
          ],
        },
      ],
    },
  ])
})

test("parse: for (let i = 0; i < 1; ++i) { switch (a) { case 2: foo:a ...", () => {
  assert.deepStrictEqual(
    parse("for (let i = 0; i < 1; ++i) {\n    switch (a) {\n      case 2:\n          foo:a = 3;\n          break;\n    }\n}").body,
    [
      {
        type: "ForStatement",
        init: {
          type: "VariableDeclaration",
          kind: "let",
          declarations: [
            {
              type: "VariableDeclarator",
              id: { type: "Identifier", name: "i" },
              init: { type: "Literal", value: 0 },
            },
          ],
        },
        test: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "i" },
          right: { type: "Literal", value: 1 },
          operator: "<",
        },
        update: {
          type: "UpdateExpression",
          argument: { type: "Identifier", name: "i" },
          operator: "++",
          prefix: true,
        },
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "SwitchStatement",
              discriminant: { type: "Identifier", name: "a" },
              cases: [
                {
                  type: "SwitchCase",
                  test: { type: "Literal", value: 2 },
                  consequent: [
                    {
                      type: "LabeledStatement",
                      label: { type: "Identifier", name: "foo" },
                      body: {
                        type: "ExpressionStatement",
                        expression: {
                          type: "AssignmentExpression",
                          left: { type: "Identifier", name: "a" },
                          operator: "=",
                          right: { type: "Literal", value: 3 },
                        },
                      },
                    },
                    { type: "BreakStatement", label: null },
                  ],
                },
              ],
            },
          ],
        },
      },
    ]
  )
})

test("parse: rejects switch(x) { default: default: }", () => {
  assert.throws(() => parse("switch(x) { default: default: }"), {
    name: "SyntaxError",
    message: "[1:28-1:29]: More than one default clause in switch statement",
  })
})
