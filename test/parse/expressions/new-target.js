const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: _ => function(){ new.target }", () => {
  assert.deepStrictEqual(parse("_ => function(){ new.target }").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrowFunctionExpression",
        params: [{ type: "Identifier", name: "_" }],
        body: {
          type: "FunctionExpression",
          id: null,
          params: [],
          body: {
            type: "BlockStatement",
            body: [
              {
                type: "ExpressionStatement",
                expression: {
                  type: "MetaProperty",
                  meta: { type: "Identifier", name: "new" },
                  property: { type: "Identifier", name: "target" },
                },
              },
            ],
          },
          async: false,
          generator: false,
        },
        async: false,
        expression: true,
        generator: false,
      },
    },
  ])
})

test("parse: function f(){ foo + new.target }", () => {
  assert.deepStrictEqual(parse("function f(){ foo + new.target }").body, [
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
              type: "BinaryExpression",
              left: { type: "Identifier", name: "foo" },
              right: {
                type: "MetaProperty",
                meta: { type: "Identifier", name: "new" },
                property: { type: "Identifier", name: "target" },
              },
              operator: "+",
            },
          },
        ],
      },
      async: false,
      generator: false,
    },
  ])
})

test("parse: function f(){ new new .target; }", () => {
  assert.deepStrictEqual(parse("function f(){ new new .target; }").body, [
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
              type: "NewExpression",
              callee: {
                type: "MetaProperty",
                meta: { type: "Identifier", name: "new" },
                property: { type: "Identifier", name: "target" },
              },
              arguments: [],
            },
          },
        ],
      },
      async: false,
      generator: false,
    },
  ])
})

test("parse: function f(){ x({[new.target]:y}) }", () => {
  assert.deepStrictEqual(parse("function f(){ x({[new.target]:y}) }").body, [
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
              callee: { type: "Identifier", name: "x" },
              arguments: [
                {
                  type: "ObjectExpression",
                  properties: [
                    {
                      type: "Property",
                      key: {
                        type: "MetaProperty",
                        meta: { type: "Identifier", name: "new" },
                        property: { type: "Identifier", name: "target" },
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
        ],
      },
      async: false,
      generator: false,
    },
  ])
})

test("parse: function f(){ _ => _ => new.target }", () => {
  assert.deepStrictEqual(parse("function f(){ _ => _ => new.target }").body, [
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
              type: "ArrowFunctionExpression",
              params: [{ type: "Identifier", name: "_" }],
              body: {
                type: "ArrowFunctionExpression",
                params: [{ type: "Identifier", name: "_" }],
                body: {
                  type: "MetaProperty",
                  meta: { type: "Identifier", name: "new" },
                  property: { type: "Identifier", name: "target" },
                },
                async: false,
                expression: true,
                generator: false,
              },
              async: false,
              expression: true,
              generator: false,
            },
          },
        ],
      },
      async: false,
      generator: false,
    },
  ])
})

test("parse: class A {constructor(x=new.target){}}", () => {
  assert.deepStrictEqual(parse("class A {constructor(x=new.target){}}").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "A" },
      superClass: null,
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
              params: [
                {
                  type: "AssignmentPattern",
                  left: { type: "Identifier", name: "x" },
                  right: {
                    type: "MetaProperty",
                    meta: { type: "Identifier", name: "new" },
                    property: { type: "Identifier", name: "target" },
                  },
                },
              ],
              body: { type: "BlockStatement", body: [] },
              async: false,
              generator: false,
              id: null,
            },
          },
        ],
      },
    },
  ])
})

test("parse: function f(){ class x extends new.target {} }", () => {
  assert.deepStrictEqual(
    parse("function f(){ class x extends new.target {} }").body,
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
                type: "MetaProperty",
                meta: { type: "Identifier", name: "new" },
                property: { type: "Identifier", name: "target" },
              },
              body: { type: "ClassBody", body: [] },
            },
          ],
        },
        async: false,
        generator: false,
      },
    ]
  )
})

test("parse: rejects function foo(){with({}) {new.target;}}", () => {
  assert.throws(() => parse("function foo(){with({}) {new.target;}}"), {
    name: "SyntaxError",
    message: "[1:19-1:20]: Strict mode code may not include a with statement",
  })
})
