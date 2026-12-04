const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: for (a of b=c);", () => {
  assert.deepStrictEqual(parse("for (a of b=c);").body, [
    {
      type: "ForOfStatement",
      left: { type: "Identifier", name: "a" },
      right: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "b" },
        operator: "=",
        right: { type: "Identifier", name: "c" },
      },
      body: { type: "EmptyStatement" },
      await: false,
    },
  ])
})

test("parse: for([{a=0}] of b);", () => {
  assert.deepStrictEqual(parse("for([{a=0}] of b);").body, [
    {
      type: "ForOfStatement",
      left: {
        type: "ArrayPattern",
        elements: [
          {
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
        ],
      },
      right: { type: "Identifier", name: "b" },
      body: { type: "EmptyStatement" },
      await: false,
    },
  ])
})

test("parse: function* g() { for(x of yield) {} }", () => {
  assert.deepStrictEqual(parse("function* g() { for(x of yield) {} }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "g" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ForOfStatement",
            left: { type: "Identifier", name: "x" },
            right: { type: "YieldExpression", argument: null, delegate: false },
            body: { type: "BlockStatement", body: [] },
            await: false,
          },
        ],
      },
      async: false,
      generator: true,
    },
  ])
})

test("parse: for ( var i = 0, list = items; i < list.length; i += 1 ) ...", () => {
  assert.deepStrictEqual(
    parse("for ( var i = 0, list = items; i < list.length; i += 1 ) {\n  var item = list[i];\n    if ( item.foo ) { continue; }\n}").body,
    [
      {
        type: "ForStatement",
        init: {
          type: "VariableDeclaration",
          kind: "var",
          declarations: [
            {
              type: "VariableDeclarator",
              id: { type: "Identifier", name: "i" },
              init: { type: "Literal", value: 0 },
            },
            {
              type: "VariableDeclarator",
              id: { type: "Identifier", name: "list" },
              init: { type: "Identifier", name: "items" },
            },
          ],
        },
        test: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "i" },
          right: {
            type: "MemberExpression",
            object: { type: "Identifier", name: "list" },
            computed: false,
            property: { type: "Identifier", name: "length" },
            optional: false,
          },
          operator: "<",
        },
        update: {
          type: "AssignmentExpression",
          left: { type: "Identifier", name: "i" },
          operator: "+=",
          right: { type: "Literal", value: 1 },
        },
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "VariableDeclaration",
              kind: "var",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name: "item" },
                  init: {
                    type: "MemberExpression",
                    object: { type: "Identifier", name: "list" },
                    computed: true,
                    property: { type: "Identifier", name: "i" },
                    optional: false,
                  },
                },
              ],
            },
            {
              type: "IfStatement",
              test: {
                type: "MemberExpression",
                object: { type: "Identifier", name: "item" },
                computed: false,
                property: { type: "Identifier", name: "foo" },
                optional: false,
              },
              consequent: {
                type: "BlockStatement",
                body: [{ type: "ContinueStatement", label: null }],
              },
              alternate: null,
            },
          ],
        },
      },
    ]
  )
})

test("parse: for (const puxdlkurdxjjhtxg of [, new (({a: () => { }, d}...", () => {
  assert.deepStrictEqual(
    parse("for (const puxdlkurdxjjhtxg of [, new (({a: () => {\n}, d}))(...\"ªZW\", (((this))), ((this)), ...(() => () => 2646) || function* () {\n  \"¡\u0015\u0001\";\n})]) {}").body,
    [
      {
        type: "ForOfStatement",
        left: {
          type: "VariableDeclaration",
          kind: "const",
          declarations: [
            {
              type: "VariableDeclarator",
              id: { type: "Identifier", name: "puxdlkurdxjjhtxg" },
              init: null,
            },
          ],
        },
        right: {
          type: "ArrayExpression",
          elements: [
            null,
            {
              type: "NewExpression",
              callee: {
                type: "ObjectExpression",
                properties: [
                  {
                    type: "Property",
                    key: { type: "Identifier", name: "a" },
                    value: {
                      type: "ArrowFunctionExpression",
                      params: [],
                      body: { type: "BlockStatement", body: [] },
                      async: false,
                      expression: false,
                      generator: false,
                    },
                    kind: "init",
                    computed: false,
                    method: false,
                    shorthand: false,
                  },
                  {
                    type: "Property",
                    key: { type: "Identifier", name: "d" },
                    value: { type: "Identifier", name: "d" },
                    kind: "init",
                    computed: false,
                    method: false,
                    shorthand: true,
                  },
                ],
              },
              arguments: [
                {
                  type: "SpreadElement",
                  argument: { type: "Literal", value: "ªZW" },
                },
                { type: "ThisExpression" },
                { type: "ThisExpression" },
                {
                  type: "SpreadElement",
                  argument: {
                    type: "LogicalExpression",
                    left: {
                      type: "ArrowFunctionExpression",
                      params: [],
                      body: {
                        type: "ArrowFunctionExpression",
                        params: [],
                        body: { type: "Literal", value: 2646 },
                        async: false,
                        expression: true,
                        generator: false,
                      },
                      async: false,
                      expression: true,
                      generator: false,
                    },
                    right: {
                      type: "FunctionExpression",
                      id: null,
                      params: [],
                      body: {
                        type: "BlockStatement",
                        body: [
                          {
                            type: "ExpressionStatement",
                            expression: {
                              type: "Literal",
                              value: "¡\u0015\u0001",
                            },
                            directive: "¡\u0015\u0001",
                          },
                        ],
                      },
                      async: false,
                      generator: true,
                    },
                    operator: "||",
                  },
                },
              ],
            },
          ],
        },
        body: { type: "BlockStatement", body: [] },
        await: false,
      },
    ]
  )
})

test("parse: rejects for (var i, j of {}) {}", () => {
  assert.throws(() => parse("for (var i, j of {}) {}"), {
    name: "SyntaxError",
    message: "[1:14-1:16]: Invalid left-hand side in for-of loop: Must have a single binding",
  })
})

test("parse: rejects for await (({x}) of [{x:1}]) {}", () => {
  assert.throws(() => parse("for await (({x}) of [{x:1}]) {}"), {
    name: "SyntaxError",
    message: "[1:17-1:19]: Invalid left-hand side in for-await",
  })
})

test("parse: rejects for(const {p: x = 0} = 0 of {});", () => {
  assert.throws(() => parse("for(const {p: x = 0} = 0 of {});"), {
    name: "SyntaxError",
    message: "[1:10-1:27]: 'for-of' loop head declarations can not have an initializer",
  })
})
