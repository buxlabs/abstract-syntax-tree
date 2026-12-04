const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: new async()", () => {
  assert.deepStrictEqual(parse("new async()").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "NewExpression",
        callee: { type: "Identifier", name: "async" },
        arguments: [],
      },
    },
  ])
})

test("parse: async x => delete (\"x\"[(await x)])", () => {
  assert.deepStrictEqual(parse("async x => delete (\"x\"[(await x)])").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrowFunctionExpression",
        params: [{ type: "Identifier", name: "x" }],
        body: {
          type: "UnaryExpression",
          operator: "delete",
          argument: {
            type: "MemberExpression",
            object: { type: "Literal", value: "x" },
            computed: true,
            property: {
              type: "AwaitExpression",
              argument: { type: "Identifier", name: "x" },
            },
            optional: false,
          },
          prefix: true,
        },
        async: true,
        expression: true,
        generator: false,
      },
    },
  ])
})

test("parse: f(a, async (b, c) => await [b, c], d)", () => {
  assert.deepStrictEqual(parse("f(a, async (b, c) => await [b, c], d)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "f" },
        arguments: [
          { type: "Identifier", name: "a" },
          {
            type: "ArrowFunctionExpression",
            params: [
              { type: "Identifier", name: "b" },
              { type: "Identifier", name: "c" },
            ],
            body: {
              type: "AwaitExpression",
              argument: {
                type: "ArrayExpression",
                elements: [
                  { type: "Identifier", name: "b" },
                  { type: "Identifier", name: "c" },
                ],
              },
            },
            async: true,
            expression: true,
            generator: false,
          },
          { type: "Identifier", name: "d" },
        ],
        optional: false,
      },
    },
  ])
})

test("parse: var f = cond ? x=>{x.foo } : x=>x + x + x + x + x + x + (...", () => {
  assert.deepStrictEqual(
    parse("var f = cond ? x=>{x.foo } : x=>x + x + x + x + x + x + (async x =>x)").body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "f" },
            init: {
              type: "ConditionalExpression",
              test: { type: "Identifier", name: "cond" },
              consequent: {
                type: "ArrowFunctionExpression",
                params: [{ type: "Identifier", name: "x" }],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ExpressionStatement",
                      expression: {
                        type: "MemberExpression",
                        object: { type: "Identifier", name: "x" },
                        computed: false,
                        property: { type: "Identifier", name: "foo" },
                        optional: false,
                      },
                    },
                  ],
                },
                async: false,
                expression: false,
                generator: false,
              },
              alternate: {
                type: "ArrowFunctionExpression",
                params: [{ type: "Identifier", name: "x" }],
                body: {
                  type: "BinaryExpression",
                  left: {
                    type: "BinaryExpression",
                    left: {
                      type: "BinaryExpression",
                      left: {
                        type: "BinaryExpression",
                        left: {
                          type: "BinaryExpression",
                          left: {
                            type: "BinaryExpression",
                            left: { type: "Identifier", name: "x" },
                            right: { type: "Identifier", name: "x" },
                            operator: "+",
                          },
                          right: { type: "Identifier", name: "x" },
                          operator: "+",
                        },
                        right: { type: "Identifier", name: "x" },
                        operator: "+",
                      },
                      right: { type: "Identifier", name: "x" },
                      operator: "+",
                    },
                    right: { type: "Identifier", name: "x" },
                    operator: "+",
                  },
                  right: {
                    type: "ArrowFunctionExpression",
                    params: [{ type: "Identifier", name: "x" }],
                    body: { type: "Identifier", name: "x" },
                    async: true,
                    expression: true,
                    generator: false,
                  },
                  operator: "+",
                },
                async: false,
                expression: true,
                generator: false,
              },
            },
          },
        ],
      },
    ]
  )
})

test("parse: rejects async (x) => x", () => {
  assert.throws(() => parse("async \n (x) => x"), {
    name: "SyntaxError",
    message: "[2:5-2:7]: No line break is allowed after '=>'",
  })
})

test("parse: rejects async a => {} ()", () => {
  assert.throws(() => parse("async a => {} ()"), {
    name: "SyntaxError",
    message: "[1:14-1:15]: Block body arrows can not be immediately invoked without a group",
  })
})

test("parse: rejects async(1, a) => x", () => {
  assert.throws(() => parse("async(1, a) => x"), {
    name: "SyntaxError",
    message: "[1:12-1:14]: Unexpected token: '=>'",
  })
})

test("parse: rejects ({ async f(){} })", () => {
  assert.throws(() => parse("({ async\nf(){} })"), {
    name: "SyntaxError",
    message: "[2:0-2:1]: Async methods are a restricted production and cannot have a newline following it",
  })
})

test("parse: rejects async (a++) => {}", () => {
  assert.throws(() => parse("async (a++) => {}"), {
    name: "SyntaxError",
    message: "[1:12-1:14]: Invalid left-hand side in async arrow",
  })
})

test("parse: rejects async yield => 1;", () => {
  assert.throws(() => parse("async yield => 1;"), {
    name: "SyntaxError",
    message: "[1:6-1:11]: Yield expression not allowed in formal parameter",
  })
})

test("parse: rejects async a => await await", () => {
  assert.throws(() => parse("async a => await await"), {
    name: "SyntaxError",
    message: "[1:17-1:22]: cannot use \"await\" as identifier inside an async function",
  })
})

test("parse: rejects (async(...a, ...b) => x)", () => {
  assert.throws(() => parse("(async(...a, ...b) => x)"), {
    name: "SyntaxError",
    message: "[1:19-1:21]: Invalid left-hand side in async arrow",
  })
})

test("parse: rejects async ([a=await 1]) => 1", () => {
  assert.throws(() => parse("async ([a=await 1]) => 1"), {
    name: "SyntaxError",
    message: "[1:10-1:15]: Await expression not allowed in formal parameter",
  })
})

test("parse: rejects async ({a=await 1}) => 1", () => {
  assert.throws(() => parse("async ({a=await 1}) => 1"), {
    name: "SyntaxError",
    message: "[1:10-1:15]: Await expression not allowed in formal parameter",
  })
})

test("parse: rejects async(x = await(0)) => 1", () => {
  assert.throws(() => parse("async(x = await(0)) => 1"), {
    name: "SyntaxError",
    message: "[1:10-1:15]: Await expression not allowed in formal parameter",
  })
})

test("parse: rejects async ({x: {x: y}.length}) => {}", () => {
  assert.throws(() => parse("async ({x: {x: y}.length})  => {}"), {
    name: "SyntaxError",
    message: "[1:28-1:30]: Invalid left-hand side in async arrow",
  })
})

test("parse: rejects function* g() { async yield => X }", () => {
  assert.throws(() => parse("function* g() { async yield => X }"), {
    name: "SyntaxError",
    message: "[1:22-1:27]: Unexpected token: 'yield'",
  })
})

test("parse: rejects async function f() { O = { async [await](a, a) {} } }", () => {
  assert.throws(() => parse("async function f() { O = { async [await](a, a) {} } }"), {
    name: "SyntaxError",
    message: "[1:34-1:39]: cannot use \"await\" as identifier inside an async function",
  })
})

test("parse: rejects function* g(){ async (a = yield, b = (c) => 1) => 1; }", () => {
  assert.throws(() => parse("function* g(){ async (a = yield, b = (c) => 1) => 1; }"), {
    name: "SyntaxError",
    message: "[1:26-1:31]: Yield expression not allowed in formal parameter",
  })
})
