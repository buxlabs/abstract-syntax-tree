const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: async function* f([[x]] = [null]) {}", () => {
  assert.deepStrictEqual(parse("async function* f([[x]] = [null]) {}").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "f" },
      params: [
        {
          type: "AssignmentPattern",
          left: {
            type: "ArrayPattern",
            elements: [
              {
                type: "ArrayPattern",
                elements: [{ type: "Identifier", name: "x" }],
              },
            ],
          },
          right: {
            type: "ArrayExpression",
            elements: [{ type: "Literal", value: null }],
          },
        },
      ],
      body: { type: "BlockStatement", body: [] },
      async: true,
      generator: true,
    },
  ])
})

test("parse: async function* f([arrow = () => {}]) { }", () => {
  assert.deepStrictEqual(
    parse("async function* f([arrow = () => {}]) {  }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "f" },
        params: [
          {
            type: "ArrayPattern",
            elements: [
              {
                type: "AssignmentPattern",
                left: { type: "Identifier", name: "arrow" },
                right: {
                  type: "ArrowFunctionExpression",
                  params: [],
                  body: { type: "BlockStatement", body: [] },
                  async: false,
                  expression: false,
                  generator: false,
                },
              },
            ],
          },
        ],
        body: { type: "BlockStatement", body: [] },
        async: true,
        generator: true,
      },
    ]
  )
})

test("parse: class A { async* f() { await a; yield b; } }", () => {
  assert.deepStrictEqual(
    parse("class A { async* f() { await a; yield b; } }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "A" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "MethodDefinition",
              kind: "method",
              static: false,
              computed: false,
              key: { type: "Identifier", name: "f" },
              value: {
                type: "FunctionExpression",
                params: [],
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
                    {
                      type: "ExpressionStatement",
                      expression: {
                        type: "YieldExpression",
                        argument: { type: "Identifier", name: "b" },
                        delegate: false,
                      },
                    },
                  ],
                },
                async: true,
                generator: true,
                id: null,
              },
            },
          ],
        },
      },
    ]
  )
})

test("parse: async function* f([[] = function() {}()]) { }", () => {
  assert.deepStrictEqual(
    parse("async function* f([[] = function() {}()]) { }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "f" },
        params: [
          {
            type: "ArrayPattern",
            elements: [
              {
                type: "AssignmentPattern",
                left: { type: "ArrayPattern", elements: [] },
                right: {
                  type: "CallExpression",
                  callee: {
                    type: "FunctionExpression",
                    id: null,
                    params: [],
                    body: { type: "BlockStatement", body: [] },
                    async: false,
                    generator: false,
                  },
                  arguments: [],
                  optional: false,
                },
              },
            ],
          },
        ],
        body: { type: "BlockStatement", body: [] },
        async: true,
        generator: true,
      },
    ]
  )
})

test("parse: rejects async function* f([...{ x }, y]) {}", () => {
  assert.throws(() => parse("async function* f([...{ x }, y]) {}"), {
    name: "SyntaxError",
    message: "[1:31-1:32]: The binding declaration is not destructible",
  })
})
