const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: ({eval});", () => {
  assert.deepStrictEqual(parse("({eval});").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Identifier", name: "eval" },
            value: { type: "Identifier", name: "eval" },
            kind: "init",
            computed: false,
            method: false,
            shorthand: true,
          },
        ],
      },
    },
  ])
})

test("parse: ({\"x\": y+z})", () => {
  assert.deepStrictEqual(parse("({\"x\": y+z})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Literal", value: "x" },
            value: {
              type: "BinaryExpression",
              left: { type: "Identifier", name: "y" },
              right: { type: "Identifier", name: "z" },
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

test("parse: ({...[a, b]})", () => {
  assert.deepStrictEqual(parse("({...[a, b]})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "SpreadElement",
            argument: {
              type: "ArrayExpression",
              elements: [
                { type: "Identifier", name: "a" },
                { type: "Identifier", name: "b" },
              ],
            },
          },
        ],
      },
    },
  ])
})

test("parse: ({\"x\": [y + x]})", () => {
  assert.deepStrictEqual(parse("({\"x\": [y + x]})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Literal", value: "x" },
            value: {
              type: "ArrayExpression",
              elements: [
                {
                  type: "BinaryExpression",
                  left: { type: "Identifier", name: "y" },
                  right: { type: "Identifier", name: "x" },
                  operator: "+",
                },
              ],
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

test("parse: ({653: [x].foo})", () => {
  assert.deepStrictEqual(parse("({653: [x].foo})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Literal", value: 653 },
            value: {
              type: "MemberExpression",
              object: {
                type: "ArrayExpression",
                elements: [{ type: "Identifier", name: "x" }],
              },
              computed: false,
              property: { type: "Identifier", name: "foo" },
              optional: false,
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

test("parse: ({async *5(){}})", () => {
  assert.deepStrictEqual(parse("({async *5(){}})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Literal", value: 5 },
            value: {
              type: "FunctionExpression",
              params: [],
              body: { type: "BlockStatement", body: [] },
              async: true,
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

test("parse: ({ [a]: {} [a] })", () => {
  assert.deepStrictEqual(parse("({ [a]: {} [a] })").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Identifier", name: "a" },
            value: {
              type: "MemberExpression",
              object: { type: "ObjectExpression", properties: [] },
              computed: true,
              property: { type: "Identifier", name: "a" },
              optional: false,
            },
            kind: "init",
            computed: true,
            method: false,
            shorthand: false,
          },
        ],
      },
    },
  ])
})

test("parse: s = {\"foo\": this}", () => {
  assert.deepStrictEqual(parse("s = {\"foo\": this}").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "s" },
        operator: "=",
        right: {
          type: "ObjectExpression",
          properties: [
            {
              type: "Property",
              key: { type: "Literal", value: "foo" },
              value: { type: "ThisExpression" },
              kind: "init",
              computed: false,
              method: false,
              shorthand: false,
            },
          ],
        },
      },
    },
  ])
})

test("parse: ({async *[x](){}})", () => {
  assert.deepStrictEqual(parse("({async *[x](){}})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Identifier", name: "x" },
            value: {
              type: "FunctionExpression",
              params: [],
              body: { type: "BlockStatement", body: [] },
              async: true,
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

test("parse: ({foo: typeof x});", () => {
  assert.deepStrictEqual(parse("({foo: typeof x});").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Identifier", name: "foo" },
            value: {
              type: "UnaryExpression",
              operator: "typeof",
              argument: { type: "Identifier", name: "x" },
              prefix: true,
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

test("parse: ({\"x\": {y: z}} = x)", () => {
  assert.deepStrictEqual(parse("({\"x\": {y: z}} = x)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: {
          type: "ObjectPattern",
          properties: [
            {
              type: "Property",
              key: { type: "Literal", value: "x" },
              value: {
                type: "ObjectPattern",
                properties: [
                  {
                    type: "Property",
                    key: { type: "Identifier", name: "y" },
                    value: { type: "Identifier", name: "z" },
                    kind: "init",
                    computed: false,
                    method: false,
                    shorthand: false,
                  },
                ],
              },
              kind: "init",
              computed: false,
              method: false,
              shorthand: false,
            },
          ],
        },
        operator: "=",
        right: { type: "Identifier", name: "x" },
      },
    },
  ])
})

test("parse: ({set [foo](a){}});", () => {
  assert.deepStrictEqual(parse("({set [foo](a){}});").body, [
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
              body: { type: "BlockStatement", body: [] },
              async: false,
              generator: false,
              id: null,
            },
            kind: "set",
            computed: true,
            method: false,
            shorthand: false,
          },
        ],
      },
    },
  ])
})

test("parse: ({y:y2} = {y:y2-2})", () => {
  assert.deepStrictEqual(parse("({y:y2} = {y:y2-2})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: {
          type: "ObjectPattern",
          properties: [
            {
              type: "Property",
              key: { type: "Identifier", name: "y" },
              value: { type: "Identifier", name: "y2" },
              kind: "init",
              computed: false,
              method: false,
              shorthand: false,
            },
          ],
        },
        operator: "=",
        right: {
          type: "ObjectExpression",
          properties: [
            {
              type: "Property",
              key: { type: "Identifier", name: "y" },
              value: {
                type: "BinaryExpression",
                left: { type: "Identifier", name: "y2" },
                right: { type: "Literal", value: 2 },
                operator: "-",
              },
              kind: "init",
              computed: false,
              method: false,
              shorthand: false,
            },
          ],
        },
      },
    },
  ])
})

test("parse: function f({...a}){}", () => {
  assert.deepStrictEqual(parse("function f({...a}){}").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "f" },
      params: [
        {
          type: "ObjectPattern",
          properties: [
            {
              type: "RestElement",
              argument: { type: "Identifier", name: "a" },
            },
          ],
        },
      ],
      body: { type: "BlockStatement", body: [] },
      async: false,
      generator: false,
    },
  ])
})

test("parse: ({\"x\": [y].slice(0)})", () => {
  assert.deepStrictEqual(parse("({\"x\": [y].slice(0)})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ObjectExpression",
        properties: [
          {
            type: "Property",
            key: { type: "Literal", value: "x" },
            value: {
              type: "CallExpression",
              callee: {
                type: "MemberExpression",
                object: {
                  type: "ArrayExpression",
                  elements: [{ type: "Identifier", name: "y" }],
                },
                computed: false,
                property: { type: "Identifier", name: "slice" },
                optional: false,
              },
              arguments: [{ type: "Literal", value: 0 }],
              optional: false,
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

test("parse: (({a = 0} = {}) => a)({})", () => {
  assert.deepStrictEqual(parse("(({a = 0} = {}) => a)({})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: {
          type: "ArrowFunctionExpression",
          params: [
            {
              type: "AssignmentPattern",
              left: {
                type: "ObjectPattern",
                properties: [
                  {
                    type: "Property",
                    key: { type: "Identifier", name: "a" },
                    value: {
                      type: "AssignmentPattern",
                      left: { type: "Identifier", name: "a" },
                      right: { type: "Literal", value: 0 },
                    },
                    kind: "init",
                    computed: false,
                    method: false,
                    shorthand: true,
                  },
                ],
              },
              right: { type: "ObjectExpression", properties: [] },
            },
          ],
          body: { type: "Identifier", name: "a" },
          async: false,
          expression: true,
          generator: false,
        },
        arguments: [{ type: "ObjectExpression", properties: [] }],
        optional: false,
      },
    },
  ])
})

test("parse: ({get [foo](){}, [bar](){}});", () => {
  assert.deepStrictEqual(parse("({get [foo](){}, [bar](){}});").body, [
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
              params: [],
              body: { type: "BlockStatement", body: [] },
              async: false,
              generator: false,
              id: null,
            },
            kind: "get",
            computed: true,
            method: false,
            shorthand: false,
          },
          {
            type: "Property",
            key: { type: "Identifier", name: "bar" },
            value: {
              type: "FunctionExpression",
              params: [],
              body: { type: "BlockStatement", body: [] },
              async: false,
              generator: false,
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

test("parse: var b = { [\"__proto__\"]: { abc: 123 }};", () => {
  assert.deepStrictEqual(
    parse("var b = { [\"__proto__\"]: { abc: 123 }};").body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "b" },
            init: {
              type: "ObjectExpression",
              properties: [
                {
                  type: "Property",
                  key: { type: "Literal", value: "__proto__" },
                  value: {
                    type: "ObjectExpression",
                    properties: [
                      {
                        type: "Property",
                        key: { type: "Identifier", name: "abc" },
                        value: { type: "Literal", value: 123 },
                        kind: "init",
                        computed: false,
                        method: false,
                        shorthand: false,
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
          },
        ],
      },
    ]
  )
})

test("parse: ({[sourceKey()]: target()[targetKey()]} = source());", () => {
  assert.deepStrictEqual(
    parse("({[sourceKey()]: target()[targetKey()]} = source());").body,
    [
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
                  type: "CallExpression",
                  callee: { type: "Identifier", name: "sourceKey" },
                  arguments: [],
                  optional: false,
                },
                value: {
                  type: "MemberExpression",
                  object: {
                    type: "CallExpression",
                    callee: { type: "Identifier", name: "target" },
                    arguments: [],
                    optional: false,
                  },
                  computed: true,
                  property: {
                    type: "CallExpression",
                    callee: { type: "Identifier", name: "targetKey" },
                    arguments: [],
                    optional: false,
                  },
                  optional: false,
                },
                kind: "init",
                computed: true,
                method: false,
                shorthand: false,
              },
            ],
          },
          operator: "=",
          right: {
            type: "CallExpression",
            callee: { type: "Identifier", name: "source" },
            arguments: [],
            optional: false,
          },
        },
      },
    ]
  )
})

test("parse: x = {.9(){}, 0x84(){}, 0b1(){}, 0o27(){}, 1e234(){}}", () => {
  assert.deepStrictEqual(
    parse("x = {.9(){}, 0x84(){}, 0b1(){}, 0o27(){}, 1e234(){}}").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "AssignmentExpression",
          left: { type: "Identifier", name: "x" },
          operator: "=",
          right: {
            type: "ObjectExpression",
            properties: [
              {
                type: "Property",
                key: { type: "Literal", value: 0.9 },
                value: {
                  type: "FunctionExpression",
                  params: [],
                  body: { type: "BlockStatement", body: [] },
                  async: false,
                  generator: false,
                  id: null,
                },
                kind: "init",
                computed: false,
                method: true,
                shorthand: false,
              },
              {
                type: "Property",
                key: { type: "Literal", value: 132 },
                value: {
                  type: "FunctionExpression",
                  params: [],
                  body: { type: "BlockStatement", body: [] },
                  async: false,
                  generator: false,
                  id: null,
                },
                kind: "init",
                computed: false,
                method: true,
                shorthand: false,
              },
              {
                type: "Property",
                key: { type: "Literal", value: 1 },
                value: {
                  type: "FunctionExpression",
                  params: [],
                  body: { type: "BlockStatement", body: [] },
                  async: false,
                  generator: false,
                  id: null,
                },
                kind: "init",
                computed: false,
                method: true,
                shorthand: false,
              },
              {
                type: "Property",
                key: { type: "Literal", value: 23 },
                value: {
                  type: "FunctionExpression",
                  params: [],
                  body: { type: "BlockStatement", body: [] },
                  async: false,
                  generator: false,
                  id: null,
                },
                kind: "init",
                computed: false,
                method: true,
                shorthand: false,
              },
              {
                type: "Property",
                key: { type: "Literal", value: 1e+234 },
                value: {
                  type: "FunctionExpression",
                  params: [],
                  body: { type: "BlockStatement", body: [] },
                  async: false,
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
      },
    ]
  )
})

test("parse: var { a, \"b\": b1, [`c`]: c1, [d + \"e\"]: d1, [`${d}e`]: d2...", () => {
  assert.deepStrictEqual(
    parse("var {  a, \"b\": b1, [`c`]: c1, [d + \"e\"]: d1, [`${d}e`]: d2, ...e1 } = e;").body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: {
              type: "ObjectPattern",
              properties: [
                {
                  type: "Property",
                  key: { type: "Identifier", name: "a" },
                  value: { type: "Identifier", name: "a" },
                  kind: "init",
                  computed: false,
                  method: false,
                  shorthand: true,
                },
                {
                  type: "Property",
                  key: { type: "Literal", value: "b" },
                  value: { type: "Identifier", name: "b1" },
                  kind: "init",
                  computed: false,
                  method: false,
                  shorthand: false,
                },
                {
                  type: "Property",
                  key: {
                    type: "TemplateLiteral",
                    expressions: [],
                    quasis: [
                      {
                        type: "TemplateElement",
                        value: { cooked: "c", raw: "c" },
                        tail: true,
                      },
                    ],
                  },
                  value: { type: "Identifier", name: "c1" },
                  kind: "init",
                  computed: true,
                  method: false,
                  shorthand: false,
                },
                {
                  type: "Property",
                  key: {
                    type: "BinaryExpression",
                    left: { type: "Identifier", name: "d" },
                    right: { type: "Literal", value: "e" },
                    operator: "+",
                  },
                  value: { type: "Identifier", name: "d1" },
                  kind: "init",
                  computed: true,
                  method: false,
                  shorthand: false,
                },
                {
                  type: "Property",
                  key: {
                    type: "TemplateLiteral",
                    expressions: [{ type: "Identifier", name: "d" }],
                    quasis: [
                      {
                        type: "TemplateElement",
                        value: { cooked: "", raw: "" },
                        tail: false,
                      },
                      {
                        type: "TemplateElement",
                        value: { cooked: "e", raw: "e" },
                        tail: true,
                      },
                    ],
                  },
                  value: { type: "Identifier", name: "d2" },
                  kind: "init",
                  computed: true,
                  method: false,
                  shorthand: false,
                },
                {
                  type: "RestElement",
                  argument: { type: "Identifier", name: "e1" },
                },
              ],
            },
            init: { type: "Identifier", name: "e" },
          },
        ],
      },
    ]
  )
})

test("parse: rejects ({)", () => {
  assert.throws(() => parse("({)"), {
    name: "SyntaxError",
    message: "[1:2-1:3]: Unexpected token: ')'",
  })
})

test("parse: rejects ({x+=y})", () => {
  assert.throws(() => parse("({x+=y})"), {
    name: "SyntaxError",
    message: "[1:3-1:5]: Unexpected character after object literal property name",
  })
})

test("parse: rejects ({*x: 0})", () => {
  assert.throws(() => parse("({*x: 0})"), {
    name: "SyntaxError",
    message: "[1:4-1:5]: 'identifier' can not be generator method",
  })
})

test("parse: rejects ({ x*(){} })", () => {
  assert.throws(() => parse("({ x*(){} })"), {
    name: "SyntaxError",
    message: "[1:4-1:5]: Unexpected token: '*'",
  })
})

test("parse: rejects ({*: x(){}})", () => {
  assert.throws(() => parse("({*: x(){}})"), {
    name: "SyntaxError",
    message: "[1:3-1:4]: Invalid object literal key character after generator star",
  })
})

test("parse: rejects ({get 8(){})", () => {
  assert.throws(() => parse("({get 8(){})"), {
    name: "SyntaxError",
    message: "[1:11-1:12]: Expected '}'",
  })
})

test("parse: rejects ({set 8(){});", () => {
  assert.throws(() => parse("({set 8(){});"), {
    name: "SyntaxError",
    message: "[1:8-1:9]: Setter functions must have exactly one argument",
  })
})

test("parse: rejects ({*get x(){}})", () => {
  assert.throws(() => parse("({*get x(){}})"), {
    name: "SyntaxError",
    message: "[1:7-1:8]: Getters and setters can not be generators",
  })
})

test("parse: rejects ({async 8(){})", () => {
  assert.throws(() => parse("({async 8(){})"), {
    name: "SyntaxError",
    message: "[1:13-1:14]: Expected '}'",
  })
})

test("parse: rejects ({get *5(){}})", () => {
  assert.throws(() => parse("({get *5(){}})"), {
    name: "SyntaxError",
    message: "[1:6-1:7]: A getter cannot be a generator",
  })
})

test("parse: rejects ({get a(a) {}})", () => {
  assert.throws(() => parse("({get a(a) {}})"), {
    name: "SyntaxError",
    message: "[1:8-1:9]: Getter functions must have exactly no arguments",
  })
})

test("parse: rejects ({static x: 0})", () => {
  assert.throws(() => parse("({static x: 0})"), {
    name: "SyntaxError",
    message: "[1:9-1:10]: Unexpected token",
  })
})

test("parse: rejects \"use\\\\040strict\";", () => {
  assert.throws(() => parse("\"use\\040strict\";"), {
    name: "SyntaxError",
    message: "[1:0-1:5]: Octal escape sequences are not allowed in strict mode",
  })
})

test("parse: rejects ({*async x(){}})", () => {
  assert.throws(() => parse("({*async x(){}})"), {
    name: "SyntaxError",
    message: "[1:9-1:10]: Found `* async x(){}` but this should be `async * x(){}`",
  })
})

test("parse: rejects x = {await} = x", () => {
  assert.throws(() => parse("x = {await}  = x"), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Can not use `await` as identifier in module or async func",
  })
})

test("parse: rejects ({set *5(ident){}})", () => {
  assert.throws(() => parse("({set *5(ident){}})"), {
    name: "SyntaxError",
    message: "[1:6-1:7]: A setter cannot be a generator",
  })
})

test("parse: rejects s = {\"foo\": true = x}", () => {
  assert.throws(() => parse("s = {\"foo\": true = x}"), {
    name: "SyntaxError",
    message: "[1:12-1:16]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects ({[a]: b => []} = [2])", () => {
  assert.throws(() => parse("({[a]: b => []} = [2])"), {
    name: "SyntaxError",
    message: "[1:18-1:19]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects x = [{__proto__: 1, __proto__: 2}]", () => {
  assert.throws(() => parse("x = [{__proto__: 1, __proto__: 2}]"), {
    name: "SyntaxError",
    message: "[1:33-1:34]: Property name __proto__ appears more than once in object literal",
  })
})

test("parse: rejects x = {__proto__: 1, \"__proto__\": 2}", () => {
  assert.throws(() => parse("x = {__proto__: 1, \"__proto__\": 2}"), {
    name: "SyntaxError",
    message: "[1:33-1:34]: Property name __proto__ appears more than once in object literal",
  })
})

test("parse: rejects ({web: false, __proto__: a, __proto__: b});", () => {
  assert.throws(() => parse("({web: false, __proto__: a, __proto__: b});"), {
    name: "SyntaxError",
    message: "[1:42-1:43]: Property name __proto__ appears more than once in object literal",
  })
})
