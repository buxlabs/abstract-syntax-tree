const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: ({async foo(a) { await a }})", () => {
  assert.deepStrictEqual(parse("({async foo(a) { await a }})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Identifier", name: "foo" },
            value: {
              type: "FunctionExpression",
              params: [{ type: "Identifier", name: "a" }],
              body: {
                type: "BlockStatement",
                body: [
                  {
                    type: "ExpressionStatement",
                    expression: {
                      type: "AwaitExpression",
                      argument: { type: "Identifier", name: "a" },
                    },
                  },
                ],
              },
              async: true,
              generator: false,
              id: null,
            },
            kind: "init",
            computed: false,
            method: true,
            shorthand: false,
          },
        ],
      },
    },
  ])
})

test("parse: rejects ({async foo(await) { }})", () => {
  assert.throws(() => parse("({async foo(await) { }})"), {
    name: "SyntaxError",
    message: "[1:12-1:17]: cannot use \"await\" as identifier inside an async function",
  })
})

test("parse: rejects async function a(){ (foo = [{m: 5 + t(+await bar)}]) => {} }", () => {
  assert.throws(() => parse("async function a(){  (foo = [{m: 5 + t(+await bar)}]) => {}     }"), {
    name: "SyntaxError",
    message: "[1:40-1:45]: Await expression not allowed in formal parameter",
  })
})
