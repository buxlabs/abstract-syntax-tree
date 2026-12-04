const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: class A { static { this.a } }", () => {
  assert.deepStrictEqual(parse("class A { static { this.a } }").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "A" },
      superClass: null,
      body: {
        type: "ClassBody",
        body: [
          {
            type: "StaticBlock",
            body: [
              {
                type: "ExpressionStatement",
                expression: {
                  type: "MemberExpression",
                  object: { type: "ThisExpression" },
                  computed: false,
                  property: { type: "Identifier", name: "a" },
                  optional: false,
                },
              },
            ],
          },
        ],
      },
    },
  ])
})

test("parse: class A { static { function f() {} var f } }", () => {
  assert.deepStrictEqual(
    parse("class A { static { function f() {} var f } }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "A" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "StaticBlock",
              body: [
                {
                  type: "FunctionDeclaration",
                  id: { type: "Identifier", name: "f" },
                  params: [],
                  body: { type: "BlockStatement", body: [] },
                  async: false,
                  generator: false,
                },
                {
                  type: "VariableDeclaration",
                  kind: "var",
                  declarations: [
                    {
                      type: "VariableDeclarator",
                      id: { type: "Identifier", name: "f" },
                      init: null,
                    },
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

test("parse: rejects class A { static async {} }", () => {
  assert.throws(() => parse("class A { static async {} }"), {
    name: "SyntaxError",
    message: "[1:23-1:24]: Invalid key token",
  })
})

test("parse: rejects class A { static { for await (x of y); } }", () => {
  assert.throws(() => parse("class A { static { for await (x of y); } }"), {
    name: "SyntaxError",
    message: "[1:23-1:28]: cannot use \"await\" in static blocks",
  })
})

test("parse: rejects async function t() { class A { static { await 0 } } }", () => {
  assert.throws(() => parse("async function t() { class A { static { await 0 } } }"), {
    name: "SyntaxError",
    message: "[1:40-1:45]: cannot use \"await\" in static blocks",
  })
})
