const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: (class x{}())", () => {
  assert.deepStrictEqual(parse("(class x{}())").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "CallExpression",
        callee: {
          type: "ClassExpression",
          id: { type: "Identifier", name: "x" },
          superClass: null,
          body: { type: "ClassBody", body: [] },
        },
        arguments: [],
        optional: false,
      },
    },
  ])
})

test("parse: (class x{}.foo)", () => {
  assert.deepStrictEqual(parse("(class x{}.foo)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "MemberExpression",
        object: {
          type: "ClassExpression",
          id: { type: "Identifier", name: "x" },
          superClass: null,
          body: { type: "ClassBody", body: [] },
        },
        computed: false,
        property: { type: "Identifier", name: "foo" },
        optional: false,
      },
    },
  ])
})

test("parse: x = class{} / x", () => {
  assert.deepStrictEqual(parse("x = class{} / x").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "x" },
        operator: "=",
        right: {
          type: "BinaryExpression",
          left: {
            type: "ClassExpression",
            id: null,
            superClass: null,
            body: { type: "ClassBody", body: [] },
          },
          right: { type: "Identifier", name: "x" },
          operator: "/",
        },
      },
    },
  ])
})

test("parse: class v extends.9 {}", () => {
  assert.deepStrictEqual(parse("class v extends.9 {}").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "v" },
      superClass: { type: "Literal", value: 0.9 },
      body: { type: "ClassBody", body: [] },
    },
  ])
})

test("parse: class x extends {} {}", () => {
  assert.deepStrictEqual(parse("class x extends {} {}").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "x" },
      superClass: { type: "ObjectExpression", properties: [] },
      body: { type: "ClassBody", body: [] },
    },
  ])
})

test("parse: (class A extends {} {})", () => {
  assert.deepStrictEqual(parse("(class A extends {} {})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ClassExpression",
        id: { type: "Identifier", name: "A" },
        superClass: { type: "ObjectExpression", properties: [] },
        body: { type: "ClassBody", body: [] },
      },
    },
  ])
})

test("parse: (class A extends foo() {})", () => {
  assert.deepStrictEqual(parse("(class A extends foo() {})").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ClassExpression",
        id: { type: "Identifier", name: "A" },
        superClass: {
          type: "CallExpression",
          callee: { type: "Identifier", name: "foo" },
          arguments: [],
          optional: false,
        },
        body: { type: "ClassBody", body: [] },
      },
    },
  ])
})

test("parse: rejects class x extends await y { }", () => {
  assert.throws(() => parse("class x extends await y { }"), { name: "SyntaxError" })
})

test("parse: class x extends feh(await y) { }", () => {
  assert.deepStrictEqual(parse("class x extends feh(await y) { }").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "x" },
      superClass: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "feh" },
        arguments: [
          {
            type: "AwaitExpression",
            argument: { type: "Identifier", name: "y" },
          },
        ],
        optional: false,
      },
      body: { type: "ClassBody", body: [] },
    },
  ])
})

test("parse: class a extends [] { static set [a] ({w=a}) { for (;;) a } }", () => {
  assert.deepStrictEqual(
    parse("class a extends [] { static set [a] ({w=a}) { for (;;) a } }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "a" },
        superClass: { type: "ArrayExpression", elements: [] },
        body: {
          type: "ClassBody",
          body: [
            {
              type: "MethodDefinition",
              kind: "set",
              static: true,
              computed: true,
              key: { type: "Identifier", name: "a" },
              value: {
                type: "FunctionExpression",
                params: [
                  {
                    type: "ObjectPattern",
                    properties: [
                      {
                        type: "Property",
                        key: { type: "Identifier", name: "w" },
                        value: {
                          type: "AssignmentPattern",
                          left: { type: "Identifier", name: "w" },
                          right: { type: "Identifier", name: "a" },
                        },
                        kind: "init",
                        computed: false,
                        method: false,
                        shorthand: true,
                      },
                    ],
                  },
                ],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ForStatement",
                      init: null,
                      test: null,
                      update: null,
                      body: {
                        type: "ExpressionStatement",
                        expression: { type: "Identifier", name: "a" },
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

test("parse: class C { static accessor = 42; static set = 42; static g...", () => {
  assert.deepStrictEqual(
    parse("class C {\nstatic accessor = 42;\nstatic set = 42;\nstatic get = 42;\nstatic async = 42;\nstatic static = 42;}").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "C" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "PropertyDefinition",
              key: { type: "Identifier", name: "accessor" },
              value: { type: "Literal", value: 42 },
              static: true,
              computed: false,
            },
            {
              type: "PropertyDefinition",
              key: { type: "Identifier", name: "set" },
              value: { type: "Literal", value: 42 },
              static: true,
              computed: false,
            },
            {
              type: "PropertyDefinition",
              key: { type: "Identifier", name: "get" },
              value: { type: "Literal", value: 42 },
              static: true,
              computed: false,
            },
            {
              type: "PropertyDefinition",
              key: { type: "Identifier", name: "async" },
              value: { type: "Literal", value: 42 },
              static: true,
              computed: false,
            },
            {
              type: "PropertyDefinition",
              key: { type: "Identifier", name: "static" },
              value: { type: "Literal", value: 42 },
              static: true,
              computed: false,
            },
          ],
        },
      },
    ]
  )
})

test("parse: class c { static *[false]() { \"use strict\"; } set [this] ...", () => {
  assert.deepStrictEqual(
    parse("class c { static *[false]() { \"use strict\"; } set [this] (q) { \"use strict\"; } set [true] (u) { \"use strict\"; } }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "c" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "MethodDefinition",
              kind: "method",
              static: true,
              computed: true,
              key: { type: "Literal", value: false },
              value: {
                type: "FunctionExpression",
                params: [],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ExpressionStatement",
                      expression: { type: "Literal", value: "use strict" },
                      directive: "use strict",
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
              kind: "set",
              static: false,
              computed: true,
              key: { type: "ThisExpression" },
              value: {
                type: "FunctionExpression",
                params: [{ type: "Identifier", name: "q" }],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ExpressionStatement",
                      expression: { type: "Literal", value: "use strict" },
                      directive: "use strict",
                    },
                  ],
                },
                async: false,
                generator: false,
                id: null,
              },
            },
            {
              type: "MethodDefinition",
              kind: "set",
              static: false,
              computed: true,
              key: { type: "Literal", value: true },
              value: {
                type: "FunctionExpression",
                params: [{ type: "Identifier", name: "u" }],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ExpressionStatement",
                      expression: { type: "Literal", value: "use strict" },
                      directive: "use strict",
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

test("parse: rejects (class b {)", () => {
  assert.throws(() => parse("(class b {)"), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Unexpected token: ')'",
  })
})

test("parse: rejects class await {}", () => {
  assert.throws(() => parse("class await {}"), {
    name: "SyntaxError",
    message: "[1:6-1:11]: Can not use `await` as identifier in module or async func",
  })
})

test("parse: rejects class eval { }", () => {
  assert.throws(() => parse("class eval { }"), {
    name: "SyntaxError",
    message: "[1:6-1:10]: Unexpected eval or arguments in strict mode",
  })
})

test("parse: rejects (class b {#a:})", () => {
  assert.throws(() => parse("(class b {#a:})"), {
    name: "SyntaxError",
    message: "[1:12-1:13]: Unexpected token: ':'",
  })
})

test("parse: rejects class yield { }", () => {
  assert.throws(() => parse("class yield { }"), {
    name: "SyntaxError",
    message: "[1:6-1:11]: Unexpected strict mode reserved word",
  })
})

test("parse: rejects C = class let {};", () => {
  assert.throws(() => parse("C = class let {};"), {
    name: "SyntaxError",
    message: "[1:10-1:13]: Unexpected strict mode reserved word",
  })
})

test("parse: rejects (class eval {a:0})", () => {
  assert.throws(() => parse("(class eval {a:0})"), {
    name: "SyntaxError",
    message: "[1:7-1:11]: Unexpected eval or arguments in strict mode",
  })
})

test("parse: rejects class C extends --x {}", () => {
  assert.throws(() => parse("class C extends --x {}"), {
    name: "SyntaxError",
    message: "[1:16-1:18]: Unexpected token",
  })
})

test("parse: rejects (class A {* get 8(){}})", () => {
  assert.throws(() => parse("(class A {* get 8(){}})"), {
    name: "SyntaxError",
    message: "[1:16-1:17]: Unexpected token",
  })
})

test("parse: rejects (class x{get *foo(){}})", () => {
  assert.throws(() => parse("(class x{get *foo(){}})"), {
    name: "SyntaxError",
    message: "[1:13-1:14]: Invalid key token",
  })
})

test("parse: rejects (class x{set *foo(a){})", () => {
  assert.throws(() => parse("(class x{set *foo(a){})"), {
    name: "SyntaxError",
    message: "[1:13-1:14]: Invalid key token",
  })
})

test("parse: rejects class C extends a => b {}", () => {
  assert.throws(() => parse("class C extends a => b {}"), {
    name: "SyntaxError",
    message: "[1:18-1:20]: Unexpected token",
  })
})

test("parse: rejects class C extends void x {}", () => {
  assert.throws(() => parse("class C extends void x {}"), {
    name: "SyntaxError",
    message: "[1:16-1:20]: Unexpected token",
  })
})

test("parse: rejects class x{[x](a=await y){}}", () => {
  assert.throws(() => parse("class x{[x](a=await y){}}"), {
    name: "SyntaxError",
    message: "[1:14-1:19]: Await expression not allowed in formal parameter",
  })
})

test("parse: rejects class C extends async a => b {}", () => {
  assert.throws(() => parse("class C extends async a => b {}"), {
    name: "SyntaxError",
    message: "[1:22-1:23]: Unexpected token",
  })
})

test("parse: rejects (class A {get \"constructor\"(){}})", () => {
  assert.throws(() => parse("(class A {get \"constructor\"(){}})"), {
    name: "SyntaxError",
    message: "[1:27-1:28]: Class constructor may not be a accessor",
  })
})

test("parse: rejects (class A {constructor(){}; constructor(){}})", () => {
  assert.throws(() => parse("(class A {constructor(){}; constructor(){}})"), {
    name: "SyntaxError",
    message: "[1:38-1:39]: Duplicate constructor method in class",
  })
})
