const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: [z++]", () => {
  assert.deepStrictEqual(parse("[z++]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "UpdateExpression",
            argument: { type: "Identifier", name: "z" },
            operator: "++",
            prefix: false,
          },
        ],
      },
    },
  ])
})

test("parse: (x|y)^y", () => {
  assert.deepStrictEqual(parse("(x|y)^y").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "x" },
          right: { type: "Identifier", name: "y" },
          operator: "|",
        },
        right: { type: "Identifier", name: "y" },
        operator: "^",
      },
    },
  ])
})

test("parse: [this];", () => {
  assert.deepStrictEqual(parse("[this];").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [{ type: "ThisExpression" }],
      },
    },
  ])
})

test("parse: [() => {}]", () => {
  assert.deepStrictEqual(parse("[() => {}]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "ArrowFunctionExpression",
            params: [],
            body: { type: "BlockStatement", body: [] },
            async: false,
            expression: false,
            generator: false,
          },
        ],
      },
    },
  ])
})

test("parse: [...\"x\".y]", () => {
  assert.deepStrictEqual(parse("[...\"x\".y]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "SpreadElement",
            argument: {
              type: "MemberExpression",
              object: { type: "Literal", value: "x" },
              computed: false,
              property: { type: "Identifier", name: "y" },
              optional: false,
            },
          },
        ],
      },
    },
  ])
})

test("parse: [.../x/+y]", () => {
  assert.deepStrictEqual(parse("[.../x/+y]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "SpreadElement",
            argument: {
              type: "BinaryExpression",
              left: {
                type: "Literal",
                value: /x/,
                regex: { pattern: "x", flags: "" },
              },
              right: { type: "Identifier", name: "y" },
              operator: "+",
            },
          },
        ],
      },
    },
  ])
})

test("parse: [...this];", () => {
  assert.deepStrictEqual(parse("[...this];").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          { type: "SpreadElement", argument: { type: "ThisExpression" } },
        ],
      },
    },
  ])
})

test("parse: [...{x}=y];", () => {
  assert.deepStrictEqual(parse("[...{x}=y];").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "SpreadElement",
            argument: {
              type: "AssignmentExpression",
              left: {
                type: "ObjectPattern",
                properties: [
                  {
                    type: "Property",
                    key: { type: "Identifier", name: "x" },
                    value: { type: "Identifier", name: "x" },
                    kind: "init",
                    computed: false,
                    method: false,
                    shorthand: true,
                  },
                ],
              },
              operator: "=",
              right: { type: "Identifier", name: "y" },
            },
          },
        ],
      },
    },
  ])
})

test("parse: [...!a || b]", () => {
  assert.deepStrictEqual(parse("[...!a || b]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "SpreadElement",
            argument: {
              type: "LogicalExpression",
              left: {
                type: "UnaryExpression",
                operator: "!",
                argument: { type: "Identifier", name: "a" },
                prefix: true,
              },
              right: { type: "Identifier", name: "b" },
              operator: "||",
            },
          },
        ],
      },
    },
  ])
})

test("parse: [x=y]=await z", () => {
  assert.deepStrictEqual(parse("[x=y]=await z").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: {
          type: "ArrayPattern",
          elements: [
            {
              type: "AssignmentPattern",
              left: { type: "Identifier", name: "x" },
              right: { type: "Identifier", name: "y" },
            },
          ],
        },
        operator: "=",
        right: {
          type: "AwaitExpression",
          argument: { type: "Identifier", name: "z" },
        },
      },
    },
  ])
})

test("parse: [...(a).x = b]", () => {
  assert.deepStrictEqual(parse("[...(a).x = b]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "SpreadElement",
            argument: {
              type: "AssignmentExpression",
              left: {
                type: "MemberExpression",
                object: { type: "Identifier", name: "a" },
                computed: false,
                property: { type: "Identifier", name: "x" },
                optional: false,
              },
              operator: "=",
              right: { type: "Identifier", name: "b" },
            },
          },
        ],
      },
    },
  ])
})

test("parse: [...-a ? b : c]", () => {
  assert.deepStrictEqual(parse("[...-a ? b : c]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "SpreadElement",
            argument: {
              type: "ConditionalExpression",
              test: {
                type: "UnaryExpression",
                operator: "-",
                argument: { type: "Identifier", name: "a" },
                prefix: true,
              },
              consequent: { type: "Identifier", name: "b" },
              alternate: { type: "Identifier", name: "c" },
            },
          },
        ],
      },
    },
  ])
})

test("parse: [...[x].map(y, z)];", () => {
  assert.deepStrictEqual(parse("[...[x].map(y, z)];").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrayExpression",
        elements: [
          {
            type: "SpreadElement",
            argument: {
              type: "CallExpression",
              callee: {
                type: "MemberExpression",
                object: {
                  type: "ArrayExpression",
                  elements: [{ type: "Identifier", name: "x" }],
                },
                computed: false,
                property: { type: "Identifier", name: "map" },
                optional: false,
              },
              arguments: [
                { type: "Identifier", name: "y" },
                { type: "Identifier", name: "z" },
              ],
              optional: false,
            },
          },
        ],
      },
    },
  ])
})

test("parse: [a[x.y] = a + b] = z", () => {
  assert.deepStrictEqual(parse("[a[x.y] = a + b] = z").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: {
          type: "ArrayPattern",
          elements: [
            {
              type: "AssignmentPattern",
              left: {
                type: "MemberExpression",
                object: { type: "Identifier", name: "a" },
                computed: true,
                property: {
                  type: "MemberExpression",
                  object: { type: "Identifier", name: "x" },
                  computed: false,
                  property: { type: "Identifier", name: "y" },
                  optional: false,
                },
                optional: false,
              },
              right: {
                type: "BinaryExpression",
                left: { type: "Identifier", name: "a" },
                right: { type: "Identifier", name: "b" },
                operator: "+",
              },
            },
          ],
        },
        operator: "=",
        right: { type: "Identifier", name: "z" },
      },
    },
  ])
})

test("parse: [function(){}.length] = x", () => {
  assert.deepStrictEqual(parse("[function(){}.length] = x").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: {
          type: "ArrayPattern",
          elements: [
            {
              type: "MemberExpression",
              object: {
                type: "FunctionExpression",
                id: null,
                params: [],
                body: { type: "BlockStatement", body: [] },
                async: false,
                generator: false,
              },
              computed: false,
              property: { type: "Identifier", name: "length" },
              optional: false,
            },
          ],
        },
        operator: "=",
        right: { type: "Identifier", name: "x" },
      },
    },
  ])
})

test("parse: for([a,b[a],{c,d=e,[f]:[g,h().a,(0).k,...i[0]]}] in 0);", () => {
  assert.deepStrictEqual(
    parse("for([a,b[a],{c,d=e,[f]:[g,h().a,(0).k,...i[0]]}] in 0);").body,
    [
      {
        type: "ForInStatement",
        body: { type: "EmptyStatement" },
        left: {
          type: "ArrayPattern",
          elements: [
            { type: "Identifier", name: "a" },
            {
              type: "MemberExpression",
              object: { type: "Identifier", name: "b" },
              computed: true,
              property: { type: "Identifier", name: "a" },
              optional: false,
            },
            {
              type: "ObjectPattern",
              properties: [
                {
                  type: "Property",
                  key: { type: "Identifier", name: "c" },
                  value: { type: "Identifier", name: "c" },
                  kind: "init",
                  computed: false,
                  method: false,
                  shorthand: true,
                },
                {
                  type: "Property",
                  key: { type: "Identifier", name: "d" },
                  value: {
                    type: "AssignmentPattern",
                    left: { type: "Identifier", name: "d" },
                    right: { type: "Identifier", name: "e" },
                  },
                  kind: "init",
                  computed: false,
                  method: false,
                  shorthand: true,
                },
                {
                  type: "Property",
                  key: { type: "Identifier", name: "f" },
                  value: {
                    type: "ArrayPattern",
                    elements: [
                      { type: "Identifier", name: "g" },
                      {
                        type: "MemberExpression",
                        object: {
                          type: "CallExpression",
                          callee: { type: "Identifier", name: "h" },
                          arguments: [],
                          optional: false,
                        },
                        computed: false,
                        property: { type: "Identifier", name: "a" },
                        optional: false,
                      },
                      {
                        type: "MemberExpression",
                        object: { type: "Literal", value: 0 },
                        computed: false,
                        property: { type: "Identifier", name: "k" },
                        optional: false,
                      },
                      {
                        type: "RestElement",
                        argument: {
                          type: "MemberExpression",
                          object: { type: "Identifier", name: "i" },
                          computed: true,
                          property: { type: "Literal", value: 0 },
                          optional: false,
                        },
                      },
                    ],
                  },
                  kind: "init",
                  computed: true,
                  method: false,
                  shorthand: false,
                },
              ],
            },
          ],
        },
        right: { type: "Literal", value: 0 },
      },
    ]
  )
})

test("parse: rejects (...)", () => {
  assert.throws(() => parse("(...)"), {
    name: "SyntaxError",
    message: "[1:4-1:5]: The rest operator is missing an argument",
  })
})

test("parse: rejects [/[/]", () => {
  assert.throws(() => parse("[/[/]"), {
    name: "SyntaxError",
    message: "[1:1-1:5]: Unterminated regular expression",
  })
})

test("parse: rejects [this=x]", () => {
  assert.throws(() => parse("[this=x]"), {
    name: "SyntaxError",
    message: "[1:5-1:6]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects [x] += 0", () => {
  assert.throws(() => parse("[x] += 0"), {
    name: "SyntaxError",
    message: "[1:4-1:6]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects [.../x/ y]", () => {
  assert.throws(() => parse("[.../x/ y]"), {
    name: "SyntaxError",
    message: "[1:8-1:9]: Encountered invalid input after spread/rest argument",
  })
})

test("parse: rejects [...1 = a]", () => {
  assert.throws(() => parse("[...1 = a]"), {
    name: "SyntaxError",
    message: "[1:6-1:7]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects [...{a=0},]", () => {
  assert.throws(() => parse("[...{a=0},]"), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Invalid shorthand property initializer",
  })
})

test("parse: rejects ({a([a.b]){}}", () => {
  assert.throws(() => parse("({a([a.b]){}}"), {
    name: "SyntaxError",
    message: "[1:9-1:10]: The binding declaration is not destructible",
  })
})

test("parse: rejects ({x:true = 5})", () => {
  assert.throws(() => parse("({x:true = 5})"), {
    name: "SyntaxError",
    message: "[1:4-1:8]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects [...[a].1] = 3", () => {
  assert.throws(() => parse("[...[a].1] = 3"), {
    name: "SyntaxError",
    message: "[1:7-1:9]: Unexpected token: 'number'",
  })
})

test("parse: rejects [...{a: 0} = c]", () => {
  assert.throws(() => parse("[...{a: 0} = c]"), {
    name: "SyntaxError",
    message: "[1:13-1:14]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects [...[1], ...1.a]", () => {
  assert.throws(() => parse("[...[1], ...1.a]"), {
    name: "SyntaxError",
    message: "[1:12-1:14]: No identifiers allowed directly after numeric literal",
  })
})

test("parse: rejects [[foo].food()] = x", () => {
  assert.throws(() => parse("[[foo].food()] = x"), {
    name: "SyntaxError",
    message: "[1:17-1:18]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects [...{a = 0}.x] = []", () => {
  assert.throws(() => parse("[...{a = 0}.x] = []"), {
    name: "SyntaxError",
    message: "[1:11-1:12]: Invalid destructuring assignment target",
  })
})

test("parse: rejects [...[x ? y : z] += a]", () => {
  assert.throws(() => parse("[...[x ? y : z] += a]"), {
    name: "SyntaxError",
    message: "[1:4-1:15]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects [ c.d === (...[e] ? f : g )]", () => {
  assert.throws(() => parse("[ c.d === (...[e] ? f : g )]"), {
    name: "SyntaxError",
    message: "[1:26-1:27]: Invalid rest argument",
  })
})
