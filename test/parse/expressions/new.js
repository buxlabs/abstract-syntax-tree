const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: new this", () => {
  assert.deepStrictEqual(parse("new this").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "NewExpression",
        callee: { type: "ThisExpression" },
        arguments: [],
      },
    },
  ])
})

test("parse: new new x", () => {
  assert.deepStrictEqual(parse("new new x").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "NewExpression",
        callee: {
          type: "NewExpression",
          callee: { type: "Identifier", name: "x" },
          arguments: [],
        },
        arguments: [],
      },
    },
  ])
})

test("parse: f(new /z/)", () => {
  assert.deepStrictEqual(parse("f(new /z/)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "f" },
        arguments: [
          {
            type: "NewExpression",
            callee: {
              type: "Literal",
              value: /z/,
              regex: { pattern: "z", flags: "" },
            },
            arguments: [],
          },
        ],
        optional: false,
      },
    },
  ])
})

test("parse: [...new A()]", () => {
  assert.deepStrictEqual(parse("[...new A()]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "SpreadElement",
            argument: {
              type: "NewExpression",
              callee: { type: "Identifier", name: "A" },
              arguments: [],
            },
          },
        ],
      },
    },
  ])
})

test("parse: new a ? b : c", () => {
  assert.deepStrictEqual(parse("new a ? b : c").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ConditionalExpression",
        test: {
          type: "NewExpression",
          callee: { type: "Identifier", name: "a" },
          arguments: [],
        },
        consequent: { type: "Identifier", name: "b" },
        alternate: { type: "Identifier", name: "c" },
      },
    },
  ])
})

test("parse: delete new x()", () => {
  assert.deepStrictEqual(parse("delete new x()").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "delete",
        argument: {
          type: "NewExpression",
          callee: { type: "Identifier", name: "x" },
          arguments: [],
        },
        prefix: true,
      },
    },
  ])
})

test("parse: new (await foo);", () => {
  assert.deepStrictEqual(parse("new (await foo);").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "NewExpression",
        callee: {
          type: "AwaitExpression",
          argument: { type: "Identifier", name: "foo" },
        },
        arguments: [],
      },
    },
  ])
})

test("parse: new function(){}", () => {
  assert.deepStrictEqual(parse("new function(){}").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "NewExpression",
        callee: {
          type: "FunctionExpression",
          id: null,
          params: [],
          body: { type: "BlockStatement", body: [] },
          async: false,
          generator: false,
        },
        arguments: [],
      },
    },
  ])
})

test("parse: x({[new A()]:y})", () => {
  assert.deepStrictEqual(parse("x({[new A()]:y})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "x" },
        arguments: [
          {
            type: "ObjectExpression",
            properties: [
              {
                type: "Property",
                key: {
                  type: "NewExpression",
                  callee: { type: "Identifier", name: "A" },
                  arguments: [],
                },
                value: { type: "Identifier", name: "y" },
                kind: "init",
                computed: true,
                method: false,
                shorthand: false,
              },
            ],
          },
        ],
        optional: false,
      },
    },
  ])
})

test("parse: new x(await foo);", () => {
  assert.deepStrictEqual(parse("new x(await foo);").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "NewExpression",
        callee: { type: "Identifier", name: "x" },
        arguments: [
          {
            type: "AwaitExpression",
            argument: { type: "Identifier", name: "foo" },
          },
        ],
      },
    },
  ])
})

test("parse: new class extends x{}", () => {
  assert.deepStrictEqual(parse("new class extends x{}").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "NewExpression",
        callee: {
          type: "ClassExpression",
          id: null,
          superClass: { type: "Identifier", name: "x" },
          body: { type: "ClassBody", body: [] },
        },
        arguments: [],
      },
    },
  ])
})

test("parse: typeof async function(){}", () => {
  assert.deepStrictEqual(parse("typeof async function(){}").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "typeof",
        argument: {
          type: "FunctionExpression",
          id: null,
          params: [],
          body: { type: "BlockStatement", body: [] },
          async: true,
          generator: false,
        },
        prefix: true,
      },
    },
  ])
})

test("parse: class x extends new A() {}", () => {
  assert.deepStrictEqual(parse("class x extends new A() {}").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "x" },
      superClass: {
        type: "NewExpression",
        callee: { type: "Identifier", name: "A" },
        arguments: [],
      },
      body: { type: "ClassBody", body: [] },
    },
  ])
})

test("parse: rejects class x extends y { constructor() { new super() }}", () => {
  assert.throws(() => parse("class x extends y { constructor() { new super() }}"), {
    name: "SyntaxError",
    description: "'super' cannot be called with new",
  })
})

test("parse: class x extends y { constructor() { new super.foo }}", () => {
  assert.deepStrictEqual(
    parse("class x extends y { constructor() { new super.foo }}").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "x" },
        superClass: { type: "Identifier", name: "y" },
        body: {
          type: "ClassBody",
          body: [
            {
              type: "MethodDefinition",
              kind: "constructor",
              static: false,
              computed: false,
              key: { type: "Identifier", name: "constructor" },
              value: {
                type: "FunctionExpression",
                params: [],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ExpressionStatement",
                      expression: {
                        type: "NewExpression",
                        callee: {
                          type: "MemberExpression",
                          object: { type: "Super" },
                          computed: false,
                          property: { type: "Identifier", name: "foo" },
                          optional: false,
                        },
                        arguments: [],
                      },
                    },
                  ],
                },
                async: false,
                generator: false,
                id: null,
              },
            },
          ],
        },
      },
    ]
  )
})

test("parse: rejects new ++x", () => {
  assert.throws(() => parse("new ++x"), {
    name: "SyntaxError",
    message: "[1:4-1:6]: Invalid use of `new` keyword on an increment/decrement expression",
  })
})

test("parse: rejects new void", () => {
  assert.throws(() => parse("new void"), {
    name: "SyntaxError",
    message: "[1:4-1:8]: Invalid use of 'void' inside new expression",
  })
})

test("parse: rejects new await x", () => {
  assert.throws(() => parse("new await x"), {
    name: "SyntaxError",
    message: "[1:4-1:9]: Unexpected token",
  })
})

test("parse: rejects new async => x", () => {
  assert.throws(() => parse("new async => x"), {
    name: "SyntaxError",
    message: "[1:10-1:12]: Async arrow can not be followed by new expression",
  })
})

test("parse: rejects new async x => x", () => {
  assert.throws(() => parse("new async x => x"), {
    name: "SyntaxError",
    message: "[1:12-1:14]: `=>` is an invalid assignment target",
  })
})

test("parse: rejects function *f(){ new yield }", () => {
  assert.throws(() => parse("function *f(){ new yield }"), {
    name: "SyntaxError",
    message: "[1:19-1:24]: Invalid left-hand side in assignment",
  })
})
