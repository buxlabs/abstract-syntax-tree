const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: x={ foo(a = super.foo){ }}", () => {
  assert.deepStrictEqual(parse("x={ foo(a = super.foo){ }}").body, [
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
              key: { type: "Identifier", name: "foo" },
              value: {
                type: "FunctionExpression",
                params: [
                  {
                    type: "AssignmentPattern",
                    left: { type: "Identifier", name: "a" },
                    right: {
                      type: "MemberExpression",
                      object: { type: "Super" },
                      computed: false,
                      property: { type: "Identifier", name: "foo" },
                      optional: false,
                    },
                  },
                ],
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
  ])
})

test("parse: x={ fo(){ return () => super.foo; }}", () => {
  assert.deepStrictEqual(parse("x={ fo(){ return () => super.foo; }}").body, [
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
              key: { type: "Identifier", name: "fo" },
              value: {
                type: "FunctionExpression",
                params: [],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ReturnStatement",
                      argument: {
                        type: "ArrowFunctionExpression",
                        params: [],
                        body: {
                          type: "MemberExpression",
                          object: { type: "Super" },
                          computed: false,
                          property: { type: "Identifier", name: "foo" },
                          optional: false,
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
  ])
})

test("parse: class x extends y { a = () => super.a(); }", () => {
  assert.deepStrictEqual(
    parse("class x extends y { a = () => super.a(); }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "x" },
        superClass: { type: "Identifier", name: "y" },
        body: {
          type: "ClassBody",
          body: [
            {
              type: "PropertyDefinition",
              key: { type: "Identifier", name: "a" },
              value: {
                type: "ArrowFunctionExpression",
                params: [],
                body: {
                  type: "CallExpression",
                  callee: {
                    type: "MemberExpression",
                    object: { type: "Super" },
                    computed: false,
                    property: { type: "Identifier", name: "a" },
                    optional: false,
                  },
                  arguments: [],
                  optional: false,
                },
                async: false,
                expression: true,
                generator: false,
              },
              static: false,
              computed: false,
            },
          ],
        },
      },
    ]
  )
})

test("parse: class x extends y { constructor(x = this) { super(); } }", () => {
  assert.deepStrictEqual(
    parse("class x extends y { constructor(x = this) { super(); } }").body,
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
                params: [
                  {
                    type: "AssignmentPattern",
                    left: { type: "Identifier", name: "x" },
                    right: { type: "ThisExpression" },
                  },
                ],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ExpressionStatement",
                      expression: {
                        type: "CallExpression",
                        callee: { type: "Super" },
                        arguments: [],
                        optional: false,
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

test("parse: class x extends y { constructor() { class z { *[super()](...", () => {
  assert.deepStrictEqual(
    parse("class x extends y { constructor() { class z { *[super()]() {} } } }").body,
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
                      type: "ClassDeclaration",
                      id: { type: "Identifier", name: "z" },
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
                              type: "CallExpression",
                              callee: { type: "Super" },
                              arguments: [],
                              optional: false,
                            },
                            value: {
                              type: "FunctionExpression",
                              params: [],
                              body: { type: "BlockStatement", body: [] },
                              async: false,
                              generator: true,
                              id: null,
                            },
                          },
                        ],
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

test("parse: class x extends y { static properties = { ...super.constr...", () => {
  assert.deepStrictEqual(
    parse("class x extends y { static properties = { ...super.constructor.properties }; }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "x" },
        superClass: { type: "Identifier", name: "y" },
        body: {
          type: "ClassBody",
          body: [
            {
              type: "PropertyDefinition",
              key: { type: "Identifier", name: "properties" },
              value: {
                type: "ObjectExpression",
                properties: [
                  {
                    type: "SpreadElement",
                    argument: {
                      type: "MemberExpression",
                      object: {
                        type: "MemberExpression",
                        object: { type: "Super" },
                        computed: false,
                        property: { type: "Identifier", name: "constructor" },
                        optional: false,
                      },
                      computed: false,
                      property: { type: "Identifier", name: "properties" },
                      optional: false,
                    },
                  },
                ],
              },
              static: true,
              computed: false,
            },
          ],
        },
      },
    ]
  )
})

test("parse: rejects super", () => {
  assert.throws(() => parse("super"), {
    name: "SyntaxError",
    message: "[1:0-1:5]: Unexpected token: 'super'",
  })
})

test("parse: rejects super[]", () => {
  assert.throws(() => parse("super[]"), {
    name: "SyntaxError",
    message: "[1:5-1:6]: Member access on super must be in a method",
  })
})

test("parse: rejects var gen = { async *method() { super(); } }", () => {
  assert.throws(() => parse("var gen = { async *method() { super(); } }"), {
    name: "SyntaxError",
    message: "[1:35-1:36]: Calls to super must be in the \"constructor\" method of a class expression or class declaration that has a superclass",
  })
})
