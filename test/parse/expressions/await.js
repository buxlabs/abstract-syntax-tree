const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: await - 25", () => {
  assert.deepStrictEqual(parse("await - 25").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AwaitExpression",
        argument: {
          type: "UnaryExpression",
          operator: "-",
          argument: { type: "Literal", value: 25 },
          prefix: true,
        },
      },
    },
  ])
})

test("parse: await o.p;", () => {
  assert.deepStrictEqual(parse("await o.p;").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AwaitExpression",
        argument: {
          type: "MemberExpression",
          object: { type: "Identifier", name: "o" },
          computed: false,
          property: { type: "Identifier", name: "p" },
          optional: false,
        },
      },
    },
  ])
})

test("parse: await p + await q;", () => {
  assert.deepStrictEqual(parse("await p + await q;").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: {
          type: "AwaitExpression",
          argument: { type: "Identifier", name: "p" },
        },
        right: {
          type: "AwaitExpression",
          argument: { type: "Identifier", name: "q" },
        },
        operator: "+",
      },
    },
  ])
})

test("parse: const foo = (await bar)", () => {
  assert.deepStrictEqual(parse("const foo = (await bar)").body, [
    {
      type: "VariableDeclaration",
      kind: "const",
      declarations: [
        {
          type: "VariableDeclarator",
          id: { type: "Identifier", name: "foo" },
          init: {
            type: "AwaitExpression",
            argument: { type: "Identifier", name: "bar" },
          },
        },
      ],
    },
  ])
})

test("parse: async function f(){ await await foo; }", () => {
  assert.deepStrictEqual(parse("async function f(){ await await foo; }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "f" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "AwaitExpression",
              argument: {
                type: "AwaitExpression",
                argument: { type: "Identifier", name: "foo" },
              },
            },
          },
        ],
      },
      async: true,
      generator: false,
    },
  ])
})

test("parse: async function f(){ if (await x) {} }", () => {
  assert.deepStrictEqual(
    parse("async function f(){ if (await \n x) {} }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "f" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "IfStatement",
              test: {
                type: "AwaitExpression",
                argument: { type: "Identifier", name: "x" },
              },
              consequent: { type: "BlockStatement", body: [] },
              alternate: null,
            },
          ],
        },
        async: true,
        generator: false,
      },
    ]
  )
})

test("parse: async function a(){ async ([y] = [{m: 5 + t(await bar)}]); }", () => {
  assert.deepStrictEqual(
    parse("async function a(){     async ([y] = [{m: 5 + t(await bar)}]);     }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "a" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ExpressionStatement",
              expression: {
                type: "CallExpression",
                callee: { type: "Identifier", name: "async" },
                arguments: [
                  {
                    type: "AssignmentExpression",
                    left: {
                      type: "ArrayPattern",
                      elements: [{ type: "Identifier", name: "y" }],
                    },
                    operator: "=",
                    right: {
                      type: "ArrayExpression",
                      elements: [
                        {
                          type: "ObjectExpression",
                          properties: [
                            {
                              type: "Property",
                              key: { type: "Identifier", name: "m" },
                              value: {
                                type: "BinaryExpression",
                                left: { type: "Literal", value: 5 },
                                right: {
                                  type: "CallExpression",
                                  callee: { type: "Identifier", name: "t" },
                                  arguments: [
                                    {
                                      type: "AwaitExpression",
                                      argument: {
                                        type: "Identifier",
                                        name: "bar",
                                      },
                                    },
                                  ],
                                  optional: false,
                                },
                                operator: "+",
                              },
                              kind: "init",
                              computed: false,
                              method: false,
                              shorthand: false,
                            },
                          ],
                        },
                      ],
                    },
                  },
                ],
                optional: false,
              },
            },
          ],
        },
        async: true,
        generator: false,
      },
    ]
  )
})

test("parse: rejects await => 1;", () => {
  assert.throws(() => parse("await => 1;"), {
    name: "SyntaxError",
    message: "[1:0-1:10]: Can not use `await` as identifier in module or async func",
  })
})

test("parse: rejects label: await/x", () => {
  assert.throws(() => parse("label: await/x"), {
    name: "SyntaxError",
    message: "[1:12-1:14]: Unterminated regular expression",
  })
})

test("parse: rejects (a = await 1, b = (c) => 1) => 1", () => {
  assert.throws(() => parse("(a = await 1, b = (c) => 1) => 1"), {
    name: "SyntaxError",
    message: "[1:5-1:10]: Await expression not allowed in formal parameter",
  })
})

test("parse: rejects async function f(){ (fail = class A {[await foo](){}; \"x\"...", () => {
  assert.throws(() => parse("async function f(){ (fail = class A {[await foo](){}; \"x\"(){}}) => {}    }"), {
    name: "SyntaxError",
    message: "[1:64-1:66]: Await expression not allowed in formal parameter",
  })
})
