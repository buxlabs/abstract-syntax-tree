const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: function *a(){yield ~0}", () => {
  assert.deepStrictEqual(parse("function *a(){yield ~0}").body, [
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
              type: "YieldExpression",
              argument: {
                type: "UnaryExpression",
                operator: "~",
                argument: { type: "Literal", value: 0 },
                prefix: true,
              },
              delegate: false,
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function *a(){yield ++a;}", () => {
  assert.deepStrictEqual(parse("function *a(){yield ++a;}").body, [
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
              type: "YieldExpression",
              argument: {
                type: "UpdateExpression",
                argument: { type: "Identifier", name: "a" },
                operator: "++",
                prefix: true,
              },
              delegate: false,
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function* g() { yield +x }", () => {
  assert.deepStrictEqual(parse("function* g() { yield\n+x }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "g" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "YieldExpression",
              argument: null,
              delegate: false,
            },
          },
          {
            type: "ExpressionStatement",
            expression: {
              type: "UnaryExpression",
              operator: "+",
              argument: { type: "Identifier", name: "x" },
              prefix: true,
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function* g() { (yield).x }", () => {
  assert.deepStrictEqual(parse("function* g() { (yield).x }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "g" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "MemberExpression",
              object: {
                type: "YieldExpression",
                argument: null,
                delegate: false,
              },
              computed: false,
              property: { type: "Identifier", name: "x" },
              optional: false,
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function* gf() { yield, 10; }", () => {
  assert.deepStrictEqual(parse("function* gf() { yield, 10; }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "gf" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "SequenceExpression",
              expressions: [
                { type: "YieldExpression", argument: null, delegate: false },
                { type: "Literal", value: 10 },
              ],
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function *f(){ async (yield) }", () => {
  assert.deepStrictEqual(parse("function *f(){ async (yield) }").body, [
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
              type: "CallExpression",
              callee: { type: "Identifier", name: "async" },
              arguments: [
                { type: "YieldExpression", argument: null, delegate: false },
              ],
              optional: false,
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function *g(){ (x = [yield]) }", () => {
  assert.deepStrictEqual(parse("function *g(){ (x = [yield]) }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "g" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "AssignmentExpression",
              left: { type: "Identifier", name: "x" },
              operator: "=",
              right: {
                type: "ArrayExpression",
                elements: [
                  { type: "YieldExpression", argument: null, delegate: false },
                ],
              },
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function* a(){({[yield]:a}=0)}", () => {
  assert.deepStrictEqual(parse("function* a(){({[yield]:a}=0)}").body, [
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
              type: "AssignmentExpression",
              left: {
                type: "ObjectPattern",
                properties: [
                  {
                    type: "Property",
                    key: {
                      type: "YieldExpression",
                      argument: null,
                      delegate: false,
                    },
                    value: { type: "Identifier", name: "a" },
                    kind: "init",
                    computed: true,
                    method: false,
                    shorthand: false,
                  },
                ],
              },
              operator: "=",
              right: { type: "Literal", value: 0 },
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function* gf() { foo[yield]; }", () => {
  assert.deepStrictEqual(parse("function* gf() { foo[yield]; }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "gf" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "MemberExpression",
              object: { type: "Identifier", name: "foo" },
              computed: true,
              property: {
                type: "YieldExpression",
                argument: null,
                delegate: false,
              },
              optional: false,
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function* gf() { var a = yield; }", () => {
  assert.deepStrictEqual(parse("function* gf() { var a = yield; }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "gf" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "VariableDeclaration",
            kind: "var",
            declarations: [
              {
                type: "VariableDeclarator",
                id: { type: "Identifier", name: "a" },
                init: {
                  type: "YieldExpression",
                  argument: null,
                  delegate: false,
                },
              },
            ],
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function *f() { yield 1 ? 2 : 3; }", () => {
  assert.deepStrictEqual(parse("function *f() { yield 1 ? 2 : 3; }").body, [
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
              type: "YieldExpression",
              argument: {
                type: "ConditionalExpression",
                test: { type: "Literal", value: 1 },
                consequent: { type: "Literal", value: 2 },
                alternate: { type: "Literal", value: 3 },
              },
              delegate: false,
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function *g() { yield class x {} }", () => {
  assert.deepStrictEqual(parse("function *g() { yield class x {} }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "g" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "YieldExpression",
              argument: {
                type: "ClassExpression",
                id: { type: "Identifier", name: "x" },
                superClass: null,
                body: { type: "ClassBody", body: [] },
              },
              delegate: false,
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function *g() { yield {...(x,y),}}", () => {
  assert.deepStrictEqual(parse("function *g() { yield {...(x,y),}}").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "g" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "YieldExpression",
              argument: {
                type: "ObjectExpression",
                properties: [
                  {
                    type: "SpreadElement",
                    argument: {
                      type: "SequenceExpression",
                      expressions: [
                        { type: "Identifier", name: "x" },
                        { type: "Identifier", name: "y" },
                      ],
                    },
                  },
                ],
              },
              delegate: false,
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: ({ *g1() { return {x: yield} }})", () => {
  assert.deepStrictEqual(parse("({ *g1() {   return {x: yield}  }})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Identifier", name: "g1" },
            value: {
              type: "FunctionExpression",
              params: [],
              body: {
                type: "BlockStatement",
                body: [
                  {
                    type: "ReturnStatement",
                    argument: {
                      type: "ObjectExpression",
                      properties: [
                        {
                          type: "Property",
                          key: { type: "Identifier", name: "x" },
                          value: {
                            type: "YieldExpression",
                            argument: null,
                            delegate: false,
                          },
                          kind: "init",
                          computed: false,
                          method: false,
                          shorthand: false,
                        },
                      ],
                    },
                  },
                ],
              },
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

test("parse: function* g() { yield x => {} (y) }", () => {
  assert.deepStrictEqual(parse("function* g() { yield x => {}\n(y) }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "g" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ExpressionStatement",
            expression: {
              type: "YieldExpression",
              argument: {
                type: "ArrowFunctionExpression",
                params: [{ type: "Identifier", name: "x" }],
                body: { type: "BlockStatement", body: [] },
                async: false,
                expression: false,
                generator: false,
              },
              delegate: false,
            },
          },
          {
            type: "ExpressionStatement",
            expression: { type: "Identifier", name: "y" },
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: function* a(){(class {[yield](){}})};", () => {
  assert.deepStrictEqual(parse("function* a(){(class {[yield](){}})};").body, [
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
              type: "ClassExpression",
              id: null,
              superClass: null,
              body: {
                type: "ClassBody",
                body: [
                  {
                    type: "MethodDefinition",
                    kind: "method",
                    static: false,
                    computed: true,
                    key: {
                      type: "YieldExpression",
                      argument: null,
                      delegate: false,
                    },
                    value: {
                      type: "FunctionExpression",
                      params: [],
                      body: { type: "BlockStatement", body: [] },
                      async: false,
                      generator: false,
                      id: null,
                    },
                  },
                ],
              },
            },
          },
        ],
      },
      async: false,
      generator: true,
    },
    { type: "EmptyStatement" },
  ])
})

test("parse: (function* g(x) { yield x = yield 3; })", () => {
  assert.deepStrictEqual(parse("(function* g(x) { yield x = yield 3; })").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "FunctionExpression",
        id: { type: "Identifier", name: "g" },
        params: [{ type: "Identifier", name: "x" }],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ExpressionStatement",
              expression: {
                type: "YieldExpression",
                argument: {
                  type: "AssignmentExpression",
                  left: { type: "Identifier", name: "x" },
                  operator: "=",
                  right: {
                    type: "YieldExpression",
                    argument: { type: "Literal", value: 3 },
                    delegate: false,
                  },
                },
                delegate: false,
              },
            },
          ],
        },
        async: false,
        generator: true,
      },
    },
  ])
})

test("parse: function *f(){ class x extends (yield y){} }", () => {
  assert.deepStrictEqual(
    parse("function *f(){  class x extends (yield y){}  }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "f" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ClassDeclaration",
              id: { type: "Identifier", name: "x" },
              superClass: {
                type: "YieldExpression",
                argument: { type: "Identifier", name: "y" },
                delegate: false,
              },
              body: { type: "ClassBody", body: [] },
            },
          ],
        },
        async: false,
        generator: true,
      },
    ]
  )
})

test("parse: function * gen() { (yield * a) + (yield * b);; }", () => {
  assert.deepStrictEqual(
    parse("function * gen() { (yield * a) + (yield * b);; }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "gen" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ExpressionStatement",
              expression: {
                type: "BinaryExpression",
                left: {
                  type: "YieldExpression",
                  argument: { type: "Identifier", name: "a" },
                  delegate: true,
                },
                right: {
                  type: "YieldExpression",
                  argument: { type: "Identifier", name: "b" },
                  delegate: true,
                },
                operator: "+",
              },
            },
            { type: "EmptyStatement" },
          ],
        },
        async: false,
        generator: true,
      },
    ]
  )
})

test("parse: (function * () { x = class extends (yield) {} });", () => {
  assert.deepStrictEqual(
    parse("(function * () { x = class extends (yield) {} });").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "FunctionExpression",
          id: null,
          params: [],
          body: {
            type: "BlockStatement",
            body: [
              {
                type: "ExpressionStatement",
                expression: {
                  type: "AssignmentExpression",
                  left: { type: "Identifier", name: "x" },
                  operator: "=",
                  right: {
                    type: "ClassExpression",
                    id: null,
                    superClass: {
                      type: "YieldExpression",
                      argument: null,
                      delegate: false,
                    },
                    body: { type: "ClassBody", body: [] },
                  },
                },
              },
            ],
          },
          async: false,
          generator: true,
        },
      },
    ]
  )
})

test("parse: var o = { *gf() { switch (1) { case yield: break; } } }", () => {
  assert.deepStrictEqual(
    parse("var o = { *gf() { switch (1) { case yield: break; } } }").body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "o" },
            init: {
              type: "ObjectExpression",
              properties: [
                {
                  type: "Property",
                  key: { type: "Identifier", name: "gf" },
                  value: {
                    type: "FunctionExpression",
                    params: [],
                    body: {
                      type: "BlockStatement",
                      body: [
                        {
                          type: "SwitchStatement",
                          discriminant: { type: "Literal", value: 1 },
                          cases: [
                            {
                              type: "SwitchCase",
                              test: {
                                type: "YieldExpression",
                                argument: null,
                                delegate: false,
                              },
                              consequent: [
                                { type: "BreakStatement", label: null },
                              ],
                            },
                          ],
                        },
                      ],
                    },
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
        ],
      },
    ]
  )
})

test("parse: function foo() { function * gen() { (yield) ? yield : yie...", () => {
  assert.deepStrictEqual(
    parse("function foo() { function * gen() { (yield) ? yield : yield } }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "foo" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "FunctionDeclaration",
              id: { type: "Identifier", name: "gen" },
              params: [],
              body: {
                type: "BlockStatement",
                body: [
                  {
                    type: "ExpressionStatement",
                    expression: {
                      type: "ConditionalExpression",
                      test: {
                        type: "YieldExpression",
                        argument: null,
                        delegate: false,
                      },
                      consequent: {
                        type: "YieldExpression",
                        argument: null,
                        delegate: false,
                      },
                      alternate: {
                        type: "YieldExpression",
                        argument: null,
                        delegate: false,
                      },
                    },
                  },
                ],
              },
              async: false,
              generator: true,
            },
          ],
        },
        async: false,
        generator: false,
      },
    ]
  )
})

test("parse: function foo() { return ({ x: 42, g: function* (a) { yiel...", () => {
  assert.deepStrictEqual(
    parse("function foo() { return ({ x: 42, g: function* (a) { yield this.x } }).g(0); }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "foo" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ReturnStatement",
              argument: {
                type: "CallExpression",
                callee: {
                  type: "MemberExpression",
                  object: {
                    type: "ObjectExpression",
                    properties: [
                      {
                        type: "Property",
                        key: { type: "Identifier", name: "x" },
                        value: { type: "Literal", value: 42 },
                        kind: "init",
                        computed: false,
                        method: false,
                        shorthand: false,
                      },
                      {
                        type: "Property",
                        key: { type: "Identifier", name: "g" },
                        value: {
                          type: "FunctionExpression",
                          id: null,
                          params: [{ type: "Identifier", name: "a" }],
                          body: {
                            type: "BlockStatement",
                            body: [
                              {
                                type: "ExpressionStatement",
                                expression: {
                                  type: "YieldExpression",
                                  argument: {
                                    type: "MemberExpression",
                                    object: { type: "ThisExpression" },
                                    computed: false,
                                    property: { type: "Identifier", name: "x" },
                                    optional: false,
                                  },
                                  delegate: false,
                                },
                              },
                            ],
                          },
                          async: false,
                          generator: true,
                        },
                        kind: "init",
                        computed: false,
                        method: false,
                        shorthand: false,
                      },
                    ],
                  },
                  computed: false,
                  property: { type: "Identifier", name: "g" },
                  optional: false,
                },
                arguments: [{ type: "Literal", value: 0 }],
                optional: false,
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

test("parse: let foo = function*() { yield* (function*() { yield 42; }...", () => {
  assert.deepStrictEqual(
    parse("let foo = function*() {\n  yield* (function*() { yield 42; }());\n  assertUnreachable();\n}").body,
    [
      {
        type: "VariableDeclaration",
        kind: "let",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "foo" },
            init: {
              type: "FunctionExpression",
              id: null,
              params: [],
              body: {
                type: "BlockStatement",
                body: [
                  {
                    type: "ExpressionStatement",
                    expression: {
                      type: "YieldExpression",
                      argument: {
                        type: "CallExpression",
                        callee: {
                          type: "FunctionExpression",
                          id: null,
                          params: [],
                          body: {
                            type: "BlockStatement",
                            body: [
                              {
                                type: "ExpressionStatement",
                                expression: {
                                  type: "YieldExpression",
                                  argument: { type: "Literal", value: 42 },
                                  delegate: false,
                                },
                              },
                            ],
                          },
                          async: false,
                          generator: true,
                        },
                        arguments: [],
                        optional: false,
                      },
                      delegate: true,
                    },
                  },
                  {
                    type: "ExpressionStatement",
                    expression: {
                      type: "CallExpression",
                      callee: { type: "Identifier", name: "assertUnreachable" },
                      arguments: [],
                      optional: false,
                    },
                  },
                ],
              },
              async: false,
              generator: true,
            },
          },
        ],
      },
    ]
  )
})

test("parse: function* a(b, c, d) { \"use strict\"; if (yield null) for ...", () => {
  assert.deepStrictEqual(
    parse("function* a(b, c, d) { \"use strict\"; if (yield null) for (const o in null()) throw this; }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "a" },
        params: [
          { type: "Identifier", name: "b" },
          { type: "Identifier", name: "c" },
          { type: "Identifier", name: "d" },
        ],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ExpressionStatement",
              expression: { type: "Literal", value: "use strict" },
              directive: "use strict",
            },
            {
              type: "IfStatement",
              test: {
                type: "YieldExpression",
                argument: { type: "Literal", value: null },
                delegate: false,
              },
              consequent: {
                type: "ForInStatement",
                body: {
                  type: "ThrowStatement",
                  argument: { type: "ThisExpression" },
                },
                left: {
                  type: "VariableDeclaration",
                  kind: "const",
                  declarations: [
                    {
                      type: "VariableDeclarator",
                      id: { type: "Identifier", name: "o" },
                      init: null,
                    },
                  ],
                },
                right: {
                  type: "CallExpression",
                  callee: { type: "Literal", value: null },
                  arguments: [],
                  optional: false,
                },
              },
              alternate: null,
            },
          ],
        },
        async: false,
        generator: true,
      },
    ]
  )
})

test("parse: function* a(b, c, d) { throw `\\u0005_\":\\u0091${((yield* (...", () => {
  assert.deepStrictEqual(
    parse("function* a(b, c, d) { throw `\u0005_\":\u0091${((yield* (6002.22)))}¿Z${null}UâÑ?${([])}â.Ò÷${((`m`))}`; }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "a" },
        params: [
          { type: "Identifier", name: "b" },
          { type: "Identifier", name: "c" },
          { type: "Identifier", name: "d" },
        ],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ThrowStatement",
              argument: {
                type: "TemplateLiteral",
                expressions: [
                  {
                    type: "YieldExpression",
                    argument: { type: "Literal", value: 6002.22 },
                    delegate: true,
                  },
                  { type: "Literal", value: null },
                  { type: "ArrayExpression", elements: [] },
                  {
                    type: "TemplateLiteral",
                    expressions: [],
                    quasis: [
                      {
                        type: "TemplateElement",
                        value: { cooked: "m", raw: "m" },
                        tail: true,
                      },
                    ],
                  },
                ],
                quasis: [
                  {
                    type: "TemplateElement",
                    value: {
                      cooked: "\u0005_\":\u0091",
                      raw: "\u0005_\":\u0091",
                    },
                    tail: false,
                  },
                  {
                    type: "TemplateElement",
                    value: { cooked: "¿Z", raw: "¿Z" },
                    tail: false,
                  },
                  {
                    type: "TemplateElement",
                    value: { cooked: "UâÑ?", raw: "UâÑ?" },
                    tail: false,
                  },
                  {
                    type: "TemplateElement",
                    value: { cooked: "â.Ò÷", raw: "â.Ò÷" },
                    tail: false,
                  },
                  {
                    type: "TemplateElement",
                    value: { cooked: "", raw: "" },
                    tail: true,
                  },
                ],
              },
            },
          ],
        },
        async: false,
        generator: true,
      },
    ]
  )
})

test("parse: function* g25() { try { throw (yield (1 + (yield 2) + 3))...", () => {
  assert.deepStrictEqual(
    parse("function* g25() {\n  try {\n    throw (yield (1 + (yield 2) + 3))\n  } catch (e) {\n    if (typeof e == 'object') throw e;\n    return e + (yield (4 + (yield 5) + 6));\n  }\n}").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "g25" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "TryStatement",
              block: {
                type: "BlockStatement",
                body: [
                  {
                    type: "ThrowStatement",
                    argument: {
                      type: "YieldExpression",
                      argument: {
                        type: "BinaryExpression",
                        left: {
                          type: "BinaryExpression",
                          left: { type: "Literal", value: 1 },
                          right: {
                            type: "YieldExpression",
                            argument: { type: "Literal", value: 2 },
                            delegate: false,
                          },
                          operator: "+",
                        },
                        right: { type: "Literal", value: 3 },
                        operator: "+",
                      },
                      delegate: false,
                    },
                  },
                ],
              },
              handler: {
                type: "CatchClause",
                param: { type: "Identifier", name: "e" },
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "IfStatement",
                      test: {
                        type: "BinaryExpression",
                        left: {
                          type: "UnaryExpression",
                          operator: "typeof",
                          argument: { type: "Identifier", name: "e" },
                          prefix: true,
                        },
                        right: { type: "Literal", value: "object" },
                        operator: "==",
                      },
                      consequent: {
                        type: "ThrowStatement",
                        argument: { type: "Identifier", name: "e" },
                      },
                      alternate: null,
                    },
                    {
                      type: "ReturnStatement",
                      argument: {
                        type: "BinaryExpression",
                        left: { type: "Identifier", name: "e" },
                        right: {
                          type: "YieldExpression",
                          argument: {
                            type: "BinaryExpression",
                            left: {
                              type: "BinaryExpression",
                              left: { type: "Literal", value: 4 },
                              right: {
                                type: "YieldExpression",
                                argument: { type: "Literal", value: 5 },
                                delegate: false,
                              },
                              operator: "+",
                            },
                            right: { type: "Literal", value: 6 },
                            operator: "+",
                          },
                          delegate: false,
                        },
                        operator: "+",
                      },
                    },
                  ],
                },
              },
              finalizer: null,
            },
          ],
        },
        async: false,
        generator: true,
      },
    ]
  )
})

test("parse: function* testGenerator(arg1) { var i = 100; var j = 1000...", () => {
  assert.deepStrictEqual(
    parse("function* testGenerator(arg1) {\n    var i = 100;\n    var j = 1000;\n    var k = 10000;\n    yield { arg1: arg1++, i: ++i, j: j++, k: k++, p: ++p };\n    yield { arg1: arg1++, i: ++i, j: j++, k: k++, p: ++p };\n    yield { arg1: arg1++, i: ++i, j: j++, k: k++, p: ++p };\n    yield { arg1: arg1++, i: ++i, j: j++, k: k++, p: ++p };\n}\n\nvar gen = testGenerator(10);\n\nfunction yieldOne() {\n    var v1 = gen.next();\n    var val = JSON.stringify(v1.value, undefined, '');\n}").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "testGenerator" },
        params: [{ type: "Identifier", name: "arg1" }],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "VariableDeclaration",
              kind: "var",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name: "i" },
                  init: { type: "Literal", value: 100 },
                },
              ],
            },
            {
              type: "VariableDeclaration",
              kind: "var",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name: "j" },
                  init: { type: "Literal", value: 1000 },
                },
              ],
            },
            {
              type: "VariableDeclaration",
              kind: "var",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name: "k" },
                  init: { type: "Literal", value: 10000 },
                },
              ],
            },
            {
              type: "ExpressionStatement",
              expression: {
                type: "YieldExpression",
                argument: {
                  type: "ObjectExpression",
                  properties: [
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "arg1" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "arg1" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "i" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "i" },
                        operator: "++",
                        prefix: true,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "j" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "j" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "k" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "k" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "p" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "p" },
                        operator: "++",
                        prefix: true,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                  ],
                },
                delegate: false,
              },
            },
            {
              type: "ExpressionStatement",
              expression: {
                type: "YieldExpression",
                argument: {
                  type: "ObjectExpression",
                  properties: [
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "arg1" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "arg1" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "i" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "i" },
                        operator: "++",
                        prefix: true,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "j" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "j" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "k" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "k" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "p" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "p" },
                        operator: "++",
                        prefix: true,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                  ],
                },
                delegate: false,
              },
            },
            {
              type: "ExpressionStatement",
              expression: {
                type: "YieldExpression",
                argument: {
                  type: "ObjectExpression",
                  properties: [
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "arg1" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "arg1" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "i" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "i" },
                        operator: "++",
                        prefix: true,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "j" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "j" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "k" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "k" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "p" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "p" },
                        operator: "++",
                        prefix: true,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                  ],
                },
                delegate: false,
              },
            },
            {
              type: "ExpressionStatement",
              expression: {
                type: "YieldExpression",
                argument: {
                  type: "ObjectExpression",
                  properties: [
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "arg1" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "arg1" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "i" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "i" },
                        operator: "++",
                        prefix: true,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "j" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "j" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "k" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "k" },
                        operator: "++",
                        prefix: false,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "p" },
                      value: {
                        type: "UpdateExpression",
                        argument: { type: "Identifier", name: "p" },
                        operator: "++",
                        prefix: true,
                      },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                  ],
                },
                delegate: false,
              },
            },
          ],
        },
        async: false,
        generator: true,
      },
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "gen" },
            init: {
              type: "CallExpression",
              callee: { type: "Identifier", name: "testGenerator" },
              arguments: [{ type: "Literal", value: 10 }],
              optional: false,
            },
          },
        ],
      },
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "yieldOne" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "VariableDeclaration",
              kind: "var",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name: "v1" },
                  init: {
                    type: "CallExpression",
                    callee: {
                      type: "MemberExpression",
                      object: { type: "Identifier", name: "gen" },
                      computed: false,
                      property: { type: "Identifier", name: "next" },
                      optional: false,
                    },
                    arguments: [],
                    optional: false,
                  },
                },
              ],
            },
            {
              type: "VariableDeclaration",
              kind: "var",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name: "val" },
                  init: {
                    type: "CallExpression",
                    callee: {
                      type: "MemberExpression",
                      object: { type: "Identifier", name: "JSON" },
                      computed: false,
                      property: { type: "Identifier", name: "stringify" },
                      optional: false,
                    },
                    arguments: [
                      {
                        type: "MemberExpression",
                        object: { type: "Identifier", name: "v1" },
                        computed: false,
                        property: { type: "Identifier", name: "value" },
                        optional: false,
                      },
                      { type: "Identifier", name: "undefined" },
                      { type: "Literal", value: "" },
                    ],
                    optional: false,
                  },
                },
              ],
            },
          ],
        },
        async: false,
        generator: false,
      },
    ]
  )
})

test("parse: rejects function*g([yield]){}", () => {
  assert.throws(() => parse("function*g([yield]){}"), {
    name: "SyntaxError",
    message: "[1:12-1:17]: Yield expression not allowed in formal parameter",
  })
})

test("parse: rejects function *a(){yield *a}", () => {
  assert.throws(() => parse("function *a(){yield\n*a}"), {
    name: "SyntaxError",
    message: "[2:0-2:1]: Unexpected token: '*'",
  })
})

test("parse: rejects function* g() { yield?.x }", () => {
  assert.throws(() => parse("function* g() { yield?.x }"), {
    name: "SyntaxError",
    message: "[1:21-1:23]: Unexpected token: '?.'",
  })
})

test("parse: rejects function *f() { yield ? 1 : 1 ; }", () => {
  assert.throws(() => parse("function *f() { yield ? 1 : 1 ; }"), {
    name: "SyntaxError",
    message: "[1:22-1:23]: Can not have a `yield` expression on the left side of a ternary",
  })
})

test("parse: rejects function *g() { (x = yield) => {}; }", () => {
  assert.throws(() => parse("function *g() { (x = yield) => {}; }"), {
    name: "SyntaxError",
    message: "[1:21-1:26]: Yield expression not allowed in formal parameter",
  })
})

test("parse: rejects function *g(){ async (x = {[yield]: 1}) => z }", () => {
  assert.throws(() => parse("function *g(){ async (x = {[yield]: 1}) => z }"), {
    name: "SyntaxError",
    message: "[1:28-1:33]: Yield expression not allowed in formal parameter",
  })
})
