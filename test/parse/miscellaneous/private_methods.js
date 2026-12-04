const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: class a {#𐌭}", () => {
  assert.deepStrictEqual(parse("class a {#𐌭}").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "a" },
      superClass: null,
      body: {
        type: "ClassBody",
        body: [
          {
            type: "PropertyDefinition",
            key: { type: "PrivateIdentifier", name: "𐌭" },
            value: null,
            static: false,
            computed: false,
          },
        ],
      },
    },
  ])
})

test("parse: class A { #yield = b[c]; }", () => {
  assert.deepStrictEqual(parse("class A { #yield = b[c]; }").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "A" },
      superClass: null,
      body: {
        type: "ClassBody",
        body: [
          {
            type: "PropertyDefinition",
            key: { type: "PrivateIdentifier", name: "yield" },
            value: {
              type: "MemberExpression",
              object: { type: "Identifier", name: "b" },
              computed: true,
              property: { type: "Identifier", name: "c" },
              optional: false,
            },
            static: false,
            computed: false,
          },
        ],
      },
    },
  ])
})

test("parse: class A { #yield = foo + bar; }", () => {
  assert.deepStrictEqual(parse("class A { #yield = foo + bar; }").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "A" },
      superClass: null,
      body: {
        type: "ClassBody",
        body: [
          {
            type: "PropertyDefinition",
            key: { type: "PrivateIdentifier", name: "yield" },
            value: {
              type: "BinaryExpression",
              left: { type: "Identifier", name: "foo" },
              right: { type: "Identifier", name: "bar" },
              operator: "+",
            },
            static: false,
            computed: false,
          },
        ],
      },
    },
  ])
})

test("parse: class A { m() { class B { [#x in a]() {} } } #x; }", () => {
  assert.deepStrictEqual(
    parse("class A { m() { class B { [#x in a]() {} } } #x; }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "A" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "MethodDefinition",
              kind: "method",
              static: false,
              computed: false,
              key: { type: "Identifier", name: "m" },
              value: {
                type: "FunctionExpression",
                params: [],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ClassDeclaration",
                      id: { type: "Identifier", name: "B" },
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
                              type: "BinaryExpression",
                              left: { type: "PrivateIdentifier", name: "x" },
                              right: { type: "Identifier", name: "a" },
                              operator: "in",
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
                  ],
                },
                async: false,
                generator: false,
                id: null,
              },
            },
            {
              type: "PropertyDefinition",
              key: { type: "PrivateIdentifier", name: "x" },
              value: null,
              static: false,
              computed: false,
            },
          ],
        },
      },
    ]
  )
})

test("parse: class A { static async #_(value) { return await value;} }", () => {
  assert.deepStrictEqual(
    parse("class A { static async #_(value) { return await value;} }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "A" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "MethodDefinition",
              kind: "method",
              static: true,
              computed: false,
              key: { type: "PrivateIdentifier", name: "_" },
              value: {
                type: "FunctionExpression",
                params: [{ type: "Identifier", name: "value" }],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ReturnStatement",
                      argument: {
                        type: "AwaitExpression",
                        argument: { type: "Identifier", name: "value" },
                      },
                    },
                  ],
                },
                async: true,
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

test("parse: class C { static *#gen() { yield [...yield yield]; } stat...", () => {
  assert.deepStrictEqual(
    parse("class C { static *#gen() { yield [...yield yield]; } static get gen() { return this.#gen; } }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "C" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "MethodDefinition",
              kind: "method",
              static: true,
              computed: false,
              key: { type: "PrivateIdentifier", name: "gen" },
              value: {
                type: "FunctionExpression",
                params: [],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ExpressionStatement",
                      expression: {
                        type: "YieldExpression",
                        argument: {
                          type: "ArrayExpression",
                          elements: [
                            {
                              type: "SpreadElement",
                              argument: {
                                type: "YieldExpression",
                                argument: {
                                  type: "YieldExpression",
                                  argument: null,
                                  delegate: false,
                                },
                                delegate: false,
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
                id: null,
              },
            },
            {
              type: "MethodDefinition",
              kind: "get",
              static: true,
              computed: false,
              key: { type: "Identifier", name: "gen" },
              value: {
                type: "FunctionExpression",
                params: [],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ReturnStatement",
                      argument: {
                        type: "MemberExpression",
                        object: { type: "ThisExpression" },
                        computed: false,
                        property: { type: "PrivateIdentifier", name: "gen" },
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

test("parse: rejects class A { #constructor = 4 }", () => {
  assert.throws(() => parse("class A { #constructor = 4 }"), {
    name: "SyntaxError",
    message: "[1:11-1:22]: Classes may not have a private element named constructor",
  })
})

test("parse: rejects class C { #x = () => arguments; }", () => {
  assert.throws(() => parse("class C { #x = () => arguments; }"), {
    name: "SyntaxError",
    message: "[1:21-1:30]: A class field initializer or static block may not contain arguments",
  })
})

test("parse: rejects class A { get #x() {} get #x() {} } with lexical", () => {
  assert.throws(() => parse("class A { get #x() {} get #x() {} }", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:27-1:28]: Duplicate private identifier #x",
  })
})

test("parse: rejects class A { #x; x = delete (this.#m); }", () => {
  assert.throws(() => parse("class A {  #x; x = delete (this.#m); }"), {
    name: "SyntaxError",
    message: "[1:35-1:36]: Private fields can not be deleted",
  })
})

test("parse: rejects class A { #x; fn() { return this.#y } } with lexical", () => {
  assert.throws(() => parse("class A { #x; fn() { return this.#y } }", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:34-1:35]: Private identifier #y is not defined",
  })
})

test("parse: rejects class A { #x } function fn() { return this.#y } with lexical", () => {
  assert.throws(() => parse("class A { #x } function fn() { return this.#y }", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:44-1:45]: Private identifier #y is not defined",
  })
})

test("parse: rejects class A { m() { class B { [this.#x]() {} } } } #x with lexical", () => {
  assert.throws(() => parse("class A { m() { class B { [this.#x]() {} } } } #x", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:33-1:34]: Private identifier #x is not defined",
  })
})

test("parse: rejects class A extends B { #x() {} method() { super.#x() } }", () => {
  assert.throws(() => parse("class A extends B { #x() {} method() { super.#x() }  }"), {
    name: "SyntaxError",
    message: "[1:45-1:46]: Private fields can't be accessed on super",
  })
})
