const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: x = function f([x],){}", () => {
  assert.deepStrictEqual(parse("x = function f([x],){}").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "x" },
        operator: "=",
        right: {
          type: "FunctionExpression",
          id: { type: "Identifier", name: "f" },
          params: [
            {
              type: "ArrayPattern",
              elements: [{ type: "Identifier", name: "x" }],
            },
          ],
          body: { type: "BlockStatement", body: [] },
          async: false,
          generator: false,
        },
      },
    },
  ])
})

test("parse: (function([cover = (function () {}), xCover = (0, functio...", () => {
  assert.deepStrictEqual(
    parse("(function([cover = (function () {}), xCover = (0, function() {})]) {})").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "FunctionExpression",
          id: null,
          params: [
            {
              type: "ArrayPattern",
              elements: [
                {
                  type: "AssignmentPattern",
                  left: { type: "Identifier", name: "cover" },
                  right: {
                    type: "FunctionExpression",
                    id: null,
                    params: [],
                    body: { type: "BlockStatement", body: [] },
                    async: false,
                    generator: false,
                  },
                },
                {
                  type: "AssignmentPattern",
                  left: { type: "Identifier", name: "xCover" },
                  right: {
                    type: "SequenceExpression",
                    expressions: [
                      { type: "Literal", value: 0 },
                      {
                        type: "FunctionExpression",
                        id: null,
                        params: [],
                        body: { type: "BlockStatement", body: [] },
                        async: false,
                        generator: false,
                      },
                    ],
                  },
                },
              ],
            },
          ],
          body: { type: "BlockStatement", body: [] },
          async: false,
          generator: false,
        },
      },
    ]
  )
})

test("parse: if (a && b) { c.d(this.e, (ctx) => a.b(this, void 0, void...", () => {
  assert.deepStrictEqual(
    parse("if (a && b) {\n  c.d(this.e, (ctx) => a.b(this, void 0, void 0, function* () {\n    return a\n  }));\n}").body,
    [
      {
        type: "IfStatement",
        test: {
          type: "LogicalExpression",
          left: { type: "Identifier", name: "a" },
          right: { type: "Identifier", name: "b" },
          operator: "&&",
        },
        consequent: {
          type: "BlockStatement",
          body: [
            {
              type: "ExpressionStatement",
              expression: {
                type: "CallExpression",
                callee: {
                  type: "MemberExpression",
                  object: { type: "Identifier", name: "c" },
                  computed: false,
                  property: { type: "Identifier", name: "d" },
                  optional: false,
                },
                arguments: [
                  {
                    type: "MemberExpression",
                    object: { type: "ThisExpression" },
                    computed: false,
                    property: { type: "Identifier", name: "e" },
                    optional: false,
                  },
                  {
                    type: "ArrowFunctionExpression",
                    params: [{ type: "Identifier", name: "ctx" }],
                    body: {
                      type: "CallExpression",
                      callee: {
                        type: "MemberExpression",
                        object: { type: "Identifier", name: "a" },
                        computed: false,
                        property: { type: "Identifier", name: "b" },
                        optional: false,
                      },
                      arguments: [
                        { type: "ThisExpression" },
                        {
                          type: "UnaryExpression",
                          operator: "void",
                          argument: { type: "Literal", value: 0 },
                          prefix: true,
                        },
                        {
                          type: "UnaryExpression",
                          operator: "void",
                          argument: { type: "Literal", value: 0 },
                          prefix: true,
                        },
                        {
                          type: "FunctionExpression",
                          id: null,
                          params: [],
                          body: {
                            type: "BlockStatement",
                            body: [
                              {
                                type: "ReturnStatement",
                                argument: { type: "Identifier", name: "a" },
                              },
                            ],
                          },
                          async: false,
                          generator: true,
                        },
                      ],
                      optional: false,
                    },
                    async: false,
                    expression: true,
                    generator: false,
                  },
                ],
                optional: false,
              },
            },
          ],
        },
        alternate: null,
      },
    ]
  )
})

test("parse: function test() { let ID = \"1|123456\"; return (([id, obj]...", () => {
  assert.deepStrictEqual(
    parse("function test() {\n    let ID = \"1|123456\";\n    return (([id, obj]) => ({[id = id.split('|')[1]]: {id: id}}))([ID, {}]);\n}").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "test" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "VariableDeclaration",
              kind: "let",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name: "ID" },
                  init: { type: "Literal", value: "1|123456" },
                },
              ],
            },
            {
              type: "ReturnStatement",
              argument: {
                type: "CallExpression",
                callee: {
                  type: "ArrowFunctionExpression",
                  params: [
                    {
                      type: "ArrayPattern",
                      elements: [
                        { type: "Identifier", name: "id" },
                        { type: "Identifier", name: "obj" },
                      ],
                    },
                  ],
                  body: {
                    type: "ObjectExpression",
                    properties: [
                      {
                        type: "Property",
                        key: {
                          type: "AssignmentExpression",
                          left: { type: "Identifier", name: "id" },
                          operator: "=",
                          right: {
                            type: "MemberExpression",
                            object: {
                              type: "CallExpression",
                              callee: {
                                type: "MemberExpression",
                                object: { type: "Identifier", name: "id" },
                                computed: false,
                                property: { type: "Identifier", name: "split" },
                                optional: false,
                              },
                              arguments: [{ type: "Literal", value: "|" }],
                              optional: false,
                            },
                            computed: true,
                            property: { type: "Literal", value: 1 },
                            optional: false,
                          },
                        },
                        value: {
                          type: "ObjectExpression",
                          properties: [
                            {
                              type: "Property",
                              key: { type: "Identifier", name: "id" },
                              value: { type: "Identifier", name: "id" },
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
                  async: false,
                  expression: true,
                  generator: false,
                },
                arguments: [
                  {
                    type: "ArrayExpression",
                    elements: [
                      { type: "Identifier", name: "ID" },
                      { type: "ObjectExpression", properties: [] },
                    ],
                  },
                ],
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

test("parse: rejects (function let(){})", () => {
  assert.throws(() => parse("(function let(){})"), {
    name: "SyntaxError",
    message: "[1:10-1:13]: Unexpected strict mode reserved word",
  })
})

test("parse: rejects function f(1, async = 1){}", () => {
  assert.throws(() => parse("function f(1, async = 1){}"), {
    name: "SyntaxError",
    message: "[1:11-1:12]: Unexpected token: 'number'",
  })
})

test("parse: rejects \"use strict\"; (function foo(){ 007 })", () => {
  assert.throws(() => parse("\"use strict\"; (function foo(){  007 })"), {
    name: "SyntaxError",
    message: "[1:32-1:33]: Octal escape sequences are not allowed in strict mode",
  })
})
