const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: (++x, y);", () => {
  assert.deepStrictEqual(parse("(++x, y);").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "SequenceExpression",
        expressions: [
          {
            type: "UpdateExpression",
            argument: { type: "Identifier", name: "x" },
            operator: "++",
            prefix: true,
          },
          { type: "Identifier", name: "y" },
        ],
      },
    },
  ])
})

test("parse: (a,[b]=c) with preserveParens", () => {
  assert.deepStrictEqual(parse("(a,[b]=c)", { preserveParens: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ParenthesizedExpression",
        expression: {
          type: "SequenceExpression",
          expressions: [
            { type: "Identifier", name: "a" },
            {
              type: "AssignmentExpression",
              left: {
                type: "ArrayPattern",
                elements: [{ type: "Identifier", name: "b" }],
              },
              operator: "=",
              right: { type: "Identifier", name: "c" },
            },
          ],
        },
      },
    },
  ])
})

test("parse: ({} + 1);", () => {
  assert.deepStrictEqual(parse("({} + 1);").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: { type: "ObjectExpression", properties: [] },
        right: { type: "Literal", value: 1 },
        operator: "+",
      },
    },
  ])
})

test("parse: (a, 1, b);", () => {
  assert.deepStrictEqual(parse("(a, 1, b);").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "SequenceExpression",
        expressions: [
          { type: "Identifier", name: "a" },
          { type: "Literal", value: 1 },
          { type: "Identifier", name: "b" },
        ],
      },
    },
  ])
})

test("parse: ({*20(){}})", () => {
  assert.deepStrictEqual(parse("({*20(){}})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Literal", value: 20 },
            value: {
              type: "FunctionExpression",
              params: [],
              body: { type: "BlockStatement", body: [] },
              async: false,
              generator: true,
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

test("parse: new c(x)(y)", () => {
  assert.deepStrictEqual(parse("new c(x)(y)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: {
          type: "NewExpression",
          callee: { type: "Identifier", name: "c" },
          arguments: [{ type: "Identifier", name: "x" }],
        },
        arguments: [{ type: "Identifier", name: "y" }],
        optional: false,
      },
    },
  ])
})

test("parse: ((a,a),(a,a))", () => {
  assert.deepStrictEqual(parse("((a,a),(a,a))").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "SequenceExpression",
        expressions: [
          {
            type: "SequenceExpression",
            expressions: [
              { type: "Identifier", name: "a" },
              { type: "Identifier", name: "a" },
            ],
          },
          {
            type: "SequenceExpression",
            expressions: [
              { type: "Identifier", name: "a" },
              { type: "Identifier", name: "a" },
            ],
          },
        ],
      },
    },
  ])
})

test("parse: ({*[expr](){}})", () => {
  assert.deepStrictEqual(parse("({*[expr](){}})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Identifier", name: "expr" },
            value: {
              type: "FunctionExpression",
              params: [],
              body: { type: "BlockStatement", body: [] },
              async: false,
              generator: true,
              id: null,
            },
            kind: "init",
            computed: true,
            method: true,
            shorthand: false,
          },
        ],
      },
    },
  ])
})

test("parse: (delete /a/g.x);", () => {
  assert.deepStrictEqual(parse("(delete /a/g.x);").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "delete",
        argument: {
          type: "MemberExpression",
          object: {
            type: "Literal",
            value: /a/g,
            regex: { pattern: "a", flags: "g" },
          },
          computed: false,
          property: { type: "Identifier", name: "x" },
          optional: false,
        },
        prefix: true,
      },
    },
  ])
})

test("parse: ([a=[b.c]=d]) => e;", () => {
  assert.deepStrictEqual(parse("([a=[b.c]=d]) => e;").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrowFunctionExpression",
        params: [
          {
            type: "ArrayPattern",
            elements: [
              {
                type: "AssignmentPattern",
                left: { type: "Identifier", name: "a" },
                right: {
                  type: "AssignmentExpression",
                  left: {
                    type: "ArrayPattern",
                    elements: [
                      {
                        type: "MemberExpression",
                        object: { type: "Identifier", name: "b" },
                        computed: false,
                        property: { type: "Identifier", name: "c" },
                        optional: false,
                      },
                    ],
                  },
                  operator: "=",
                  right: { type: "Identifier", name: "d" },
                },
              },
            ],
          },
        ],
        body: { type: "Identifier", name: "e" },
        async: false,
        expression: true,
        generator: false,
      },
    },
  ])
})

test("parse: ([delete foo.bar]);", () => {
  assert.deepStrictEqual(parse("([delete foo.bar]);").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "UnaryExpression",
            operator: "delete",
            argument: {
              type: "MemberExpression",
              object: { type: "Identifier", name: "foo" },
              computed: false,
              property: { type: "Identifier", name: "bar" },
              optional: false,
            },
            prefix: true,
          },
        ],
      },
    },
  ])
})

test("parse: f = (argument1, [a,b,c])", () => {
  assert.deepStrictEqual(parse("f = (argument1, [a,b,c])").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "f" },
        operator: "=",
        right: {
          type: "SequenceExpression",
          expressions: [
            { type: "Identifier", name: "argument1" },
            {
              type: "ArrayExpression",
              elements: [
                { type: "Identifier", name: "a" },
                { type: "Identifier", name: "b" },
                { type: "Identifier", name: "c" },
              ],
            },
          ],
        },
      },
    },
  ])
})

test("parse: ({ident: [foo, bar] + x})", () => {
  assert.deepStrictEqual(parse("({ident: [foo, bar] + x})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Identifier", name: "ident" },
            value: {
              type: "BinaryExpression",
              left: {
                type: "ArrayExpression",
                elements: [
                  { type: "Identifier", name: "foo" },
                  { type: "Identifier", name: "bar" },
                ],
              },
              right: { type: "Identifier", name: "x" },
              operator: "+",
            },
            kind: "init",
            computed: false,
            method: false,
            shorthand: false,
          },
        ],
      },
    },
  ])
})

test("parse: (++/[^\\\\x0f+-\\\\x6d+$-)-]/giuy[(0[true] = {})])", () => {
  assert.deepStrictEqual(
    parse("(++/[^\\x0f+-\\x6d+$-)-]/giuy[(0[true] = {})])").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "UpdateExpression",
          argument: {
            type: "MemberExpression",
            object: {
              type: "Literal",
              value: /[^\x0f+-\x6d+$-)-]/giuy,
              regex: { pattern: "[^\\x0f+-\\x6d+$-)-]", flags: "giuy" },
            },
            computed: true,
            property: {
              type: "AssignmentExpression",
              left: {
                type: "MemberExpression",
                object: { type: "Literal", value: 0 },
                computed: true,
                property: { type: "Literal", value: true },
                optional: false,
              },
              operator: "=",
              right: { type: "ObjectExpression", properties: [] },
            },
            optional: false,
          },
          operator: "++",
          prefix: true,
        },
      },
    ]
  )
})

test("parse: (true ? { x = true } = {} : { x = false } = {})", () => {
  assert.deepStrictEqual(
    parse("(true ? { x = true } = {} : { x = false } = {})").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "ConditionalExpression",
          test: { type: "Literal", value: true },
          consequent: {
            type: "AssignmentExpression",
            left: {
              type: "ObjectPattern",
              properties: [
                {
                  type: "Property",
                  key: { type: "Identifier", name: "x" },
                  value: {
                    type: "AssignmentPattern",
                    left: { type: "Identifier", name: "x" },
                    right: { type: "Literal", value: true },
                  },
                  kind: "init",
                  computed: false,
                  method: false,
                  shorthand: true,
                },
              ],
            },
            operator: "=",
            right: { type: "ObjectExpression", properties: [] },
          },
          alternate: {
            type: "AssignmentExpression",
            left: {
              type: "ObjectPattern",
              properties: [
                {
                  type: "Property",
                  key: { type: "Identifier", name: "x" },
                  value: {
                    type: "AssignmentPattern",
                    left: { type: "Identifier", name: "x" },
                    right: { type: "Literal", value: false },
                  },
                  kind: "init",
                  computed: false,
                  method: false,
                  shorthand: true,
                },
              ],
            },
            operator: "=",
            right: { type: "ObjectExpression", properties: [] },
          },
        },
      },
    ]
  )
})

test("parse: rejects ({x = y}.z)", () => {
  assert.throws(() => parse("({x = y}.z)"), {
    name: "SyntaxError",
    message: "[1:8-1:9]: Pattern can not have a tail",
  })
})

test("parse: rejects ([{x = y}.z])", () => {
  assert.throws(() => parse("([{x = y}.z])"), {
    name: "SyntaxError",
    message: "[1:9-1:10]: Invalid destructuring assignment target",
  })
})

test("parse: rejects ({a: {x = y}.z})", () => {
  assert.throws(() => parse("({a: {x = y}.z})"), {
    name: "SyntaxError",
    message: "[1:12-1:13]: Invalid destructuring assignment target",
  })
})

test("parse: rejects (x={a:await f})=>x", () => {
  assert.throws(() => parse("(x={a:await f})=>x"), {
    name: "SyntaxError",
    message: "[1:6-1:11]: Await expression not allowed in formal parameter",
  })
})

test("parse: rejects ({a: b += 0} = {})", () => {
  assert.throws(() => parse("({a: b += 0} = {})"), {
    name: "SyntaxError",
    message: "[1:15-1:16]: Invalid destructuring assignment target",
  })
})

test("parse: rejects ([[].length]) => x;", () => {
  assert.throws(() => parse("([[].length]) => x;"), {
    name: "SyntaxError",
    message: "[1:14-1:16]: The left-hand side of the arrow can only be destructed through assignment",
  })
})

test("parse: rejects ({set p(...[]) {}})", () => {
  assert.throws(() => parse("({set p(...[]) {}})"), {
    name: "SyntaxError",
    message: "[1:8-1:11]: Setter function argument must not be a rest parameter",
  })
})

test("parse: rejects async ({} + 1) => x;", () => {
  assert.throws(() => parse("async ({} + 1) => x;"), {
    name: "SyntaxError",
    message: "[1:15-1:17]: Invalid left-hand side in async arrow",
  })
})

test("parse: rejects ({[foo]: a + b} = baz)", () => {
  assert.throws(() => parse("({[foo]: a + b} = baz)"), {
    name: "SyntaxError",
    message: "[1:18-1:21]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects ({[foo]: bar()} = baz)", () => {
  assert.throws(() => parse("({[foo]: bar()} = baz)"), {
    name: "SyntaxError",
    message: "[1:18-1:21]: Invalid left-hand side in assignment",
  })
})
