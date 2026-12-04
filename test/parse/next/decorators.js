const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: @ x.y class D {} with next", () => {
  assert.deepStrictEqual(parse("@\n x.y class D {}", { next: true }).body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "D" },
      superClass: null,
      body: { type: "ClassBody", body: [] },
      decorators: [
        {
          type: "Decorator",
          expression: {
            type: "MemberExpression",
            object: { type: "Identifier", name: "x" },
            computed: false,
            property: { type: "Identifier", name: "y" },
            optional: false,
          },
        },
      ],
    },
  ])
})

test("parse: @ (x.y) class D {} with next and preserveParens", () => {
  assert.deepStrictEqual(
    parse("@\n (x.y) class D {}", { next: true, preserveParens: true }).body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "D" },
        superClass: null,
        body: { type: "ClassBody", body: [] },
        decorators: [
          {
            type: "Decorator",
            expression: {
              type: "ParenthesizedExpression",
              expression: {
                type: "MemberExpression",
                object: { type: "Identifier", name: "x" },
                computed: false,
                property: { type: "Identifier", name: "y" },
                optional: false,
              },
            },
          },
        ],
      },
    ]
  )
})

test("parse: (@ dec() class C {}) with next", () => {
  assert.deepStrictEqual(parse("(@\n dec() class C {})", { next: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ClassExpression",
        id: { type: "Identifier", name: "C" },
        superClass: null,
        body: { type: "ClassBody", body: [] },
        decorators: [
          {
            type: "Decorator",
            expression: {
              type: "CallExpression",
              callee: { type: "Identifier", name: "dec" },
              arguments: [],
              optional: false,
            },
          },
        ],
      },
    },
  ])
})

test("parse: @ (dec()) class C {} with next and preserveParens", () => {
  assert.deepStrictEqual(
    parse("@\n (dec()) class C {}", { next: true, preserveParens: true }).body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "C" },
        superClass: null,
        body: { type: "ClassBody", body: [] },
        decorators: [
          {
            type: "Decorator",
            expression: {
              type: "ParenthesizedExpression",
              expression: {
                type: "CallExpression",
                callee: { type: "Identifier", name: "dec" },
                arguments: [],
                optional: false,
              },
            },
          },
        ],
      },
    ]
  )
})

test("parse: @dec export class E {}; with next", () => {
  assert.deepStrictEqual(parse("@dec export class E {};", { next: true }).body, [
    {
      type: "ExportNamedDeclaration",
      declaration: {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "E" },
        superClass: null,
        body: { type: "ClassBody", body: [] },
        decorators: [
          {
            type: "Decorator",
            expression: { type: "Identifier", name: "dec" },
          },
        ],
      },
      specifiers: [],
      source: null,
      attributes: [],
    },
    { type: "EmptyStatement" },
  ])
})

test("parse: export @dec class E {}; with next", () => {
  assert.deepStrictEqual(parse("export @dec class E {};", { next: true }).body, [
    {
      type: "ExportNamedDeclaration",
      declaration: {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "E" },
        superClass: null,
        body: { type: "ClassBody", body: [] },
        decorators: [
          {
            type: "Decorator",
            expression: { type: "Identifier", name: "dec" },
          },
        ],
      },
      specifiers: [],
      source: null,
      attributes: [],
    },
    { type: "EmptyStatement" },
  ])
})

test("parse: class A { @dec accessor a } with next", () => {
  assert.deepStrictEqual(
    parse("class A { @dec accessor a }", { next: true }).body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "A" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "AccessorProperty",
              key: { type: "Identifier", name: "a" },
              value: null,
              static: false,
              computed: false,
              decorators: [
                {
                  type: "Decorator",
                  expression: { type: "Identifier", name: "dec" },
                },
              ],
            },
          ],
        },
        decorators: [],
      },
    ]
  )
})

test("parse: var Foo = @foo class Foo {} with next", () => {
  assert.deepStrictEqual(
    parse("var Foo = @foo class Foo {}", { next: true }).body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "Foo" },
            init: {
              type: "ClassExpression",
              id: { type: "Identifier", name: "Foo" },
              superClass: null,
              body: { type: "ClassBody", body: [] },
              decorators: [
                {
                  type: "Decorator",
                  expression: { type: "Identifier", name: "foo" },
                },
              ],
            },
          },
        ],
      },
    ]
  )
})

test("parse: class A { @dec accessor #a } with next", () => {
  assert.deepStrictEqual(
    parse("class A { @dec accessor #a }", { next: true }).body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "A" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "AccessorProperty",
              key: { type: "PrivateIdentifier", name: "a" },
              value: null,
              static: false,
              computed: false,
              decorators: [
                {
                  type: "Decorator",
                  expression: { type: "Identifier", name: "dec" },
                },
              ],
            },
          ],
        },
        decorators: [],
      },
    ]
  )
})

test("parse: export default @dec class {}; with next", () => {
  assert.deepStrictEqual(
    parse("export default @dec class {};", { next: true }).body,
    [
      {
        type: "ExportDefaultDeclaration",
        declaration: {
          type: "ClassDeclaration",
          id: null,
          superClass: null,
          body: { type: "ClassBody", body: [] },
          decorators: [
            {
              type: "Decorator",
              expression: { type: "Identifier", name: "dec" },
            },
          ],
        },
      },
      { type: "EmptyStatement" },
    ]
  )
})

test("parse: @foo(class Bar{}) class Foo {} with next", () => {
  assert.deepStrictEqual(
    parse("@foo(class Bar{})\nclass Foo {}", { next: true }).body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "Foo" },
        superClass: null,
        body: { type: "ClassBody", body: [] },
        decorators: [
          {
            type: "Decorator",
            expression: {
              type: "CallExpression",
              callee: { type: "Identifier", name: "foo" },
              arguments: [
                {
                  type: "ClassExpression",
                  id: { type: "Identifier", name: "Bar" },
                  superClass: null,
                  body: { type: "ClassBody", body: [] },
                  decorators: [],
                },
              ],
              optional: false,
            },
          },
        ],
      },
    ]
  )
})

test("parse: class A { @dec static m() {} static {} } with next", () => {
  assert.deepStrictEqual(
    parse("class A { @dec static m() {} static {} }", { next: true }).body,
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
              key: { type: "Identifier", name: "m" },
              value: {
                type: "FunctionExpression",
                params: [],
                body: { type: "BlockStatement", body: [] },
                async: false,
                generator: false,
                id: null,
              },
              decorators: [
                {
                  type: "Decorator",
                  expression: { type: "Identifier", name: "dec" },
                },
              ],
            },
            { type: "StaticBlock", body: [] },
          ],
        },
        decorators: [],
      },
    ]
  )
})

test("parse: export default (@decorator class Foo {}) with next", () => {
  assert.deepStrictEqual(
    parse("export default (@decorator class Foo {})", { next: true }).body,
    [
      {
        type: "ExportDefaultDeclaration",
        declaration: {
          type: "ClassExpression",
          id: { type: "Identifier", name: "Foo" },
          superClass: null,
          body: { type: "ClassBody", body: [] },
          decorators: [
            {
              type: "Decorator",
              expression: { type: "Identifier", name: "decorator" },
            },
          ],
        },
      },
    ]
  )
})

test("parse: class A { @(_ => el = _) static foo() {} } with next", () => {
  assert.deepStrictEqual(
    parse("class A {\n  @(_ => el = _)\n  static foo() {}\n}", { next: true }).body,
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
              key: { type: "Identifier", name: "foo" },
              value: {
                type: "FunctionExpression",
                params: [],
                body: { type: "BlockStatement", body: [] },
                async: false,
                generator: false,
                id: null,
              },
              decorators: [
                {
                  type: "Decorator",
                  expression: {
                    type: "ArrowFunctionExpression",
                    params: [{ type: "Identifier", name: "_" }],
                    body: {
                      type: "AssignmentExpression",
                      left: { type: "Identifier", name: "el" },
                      operator: "=",
                      right: { type: "Identifier", name: "_" },
                    },
                    async: false,
                    expression: true,
                    generator: false,
                  },
                },
              ],
            },
          ],
        },
        decorators: [],
      },
    ]
  )
})

test("parse: @({ store: @inner class Foo {} }) class Bar { } with next", () => {
  assert.deepStrictEqual(
    parse("@({\n  store: @inner class Foo {}\n})\nclass Bar {\n\n}", { next: true }).body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "Bar" },
        superClass: null,
        body: { type: "ClassBody", body: [] },
        decorators: [
          {
            type: "Decorator",
            expression: {
              type: "ObjectExpression",
              properties: [
                {
                  type: "Property",
                  key: { type: "Identifier", name: "store" },
                  value: {
                    type: "ClassExpression",
                    id: { type: "Identifier", name: "Foo" },
                    superClass: null,
                    body: { type: "ClassBody", body: [] },
                    decorators: [
                      {
                        type: "Decorator",
                        expression: { type: "Identifier", name: "inner" },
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
        ],
      },
    ]
  )
})

test("parse: class A { @deco #prop; #foo = 2; test() { this.#foo; }} with next", () => {
  assert.deepStrictEqual(
    parse("class A {  @deco #prop; #foo = 2; test() {  this.#foo; }}", { next: true }).body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "A" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "PropertyDefinition",
              key: { type: "PrivateIdentifier", name: "prop" },
              value: null,
              static: false,
              computed: false,
              decorators: [
                {
                  type: "Decorator",
                  expression: { type: "Identifier", name: "deco" },
                },
              ],
            },
            {
              type: "PropertyDefinition",
              key: { type: "PrivateIdentifier", name: "foo" },
              value: { type: "Literal", value: 2 },
              static: false,
              computed: false,
              decorators: [],
            },
            {
              type: "MethodDefinition",
              kind: "method",
              static: false,
              computed: false,
              key: { type: "Identifier", name: "test" },
              value: {
                type: "FunctionExpression",
                params: [],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ExpressionStatement",
                      expression: {
                        type: "MemberExpression",
                        object: { type: "ThisExpression" },
                        computed: false,
                        property: { type: "PrivateIdentifier", name: "foo" },
                        optional: false,
                      },
                    },
                  ],
                },
                async: false,
                generator: false,
                id: null,
              },
              decorators: [],
            },
          ],
        },
        decorators: [],
      },
    ]
  )
})

test("parse: @pushElement({ kind: \"initializer\", placement: \"own\", ini... with next", () => {
  assert.deepStrictEqual(
    parse("@pushElement({\n  kind: \"initializer\",\n  placement: \"own\",\n  initializer() {\n    self = this;\n  }\n})\nclass A {}\nnew A();", { next: true }).body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "A" },
        superClass: null,
        body: { type: "ClassBody", body: [] },
        decorators: [
          {
            type: "Decorator",
            expression: {
              type: "CallExpression",
              callee: { type: "Identifier", name: "pushElement" },
              arguments: [
                {
                  type: "ObjectExpression",
                  properties: [
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "kind" },
                      value: { type: "Literal", value: "initializer" },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "placement" },
                      value: { type: "Literal", value: "own" },
                      kind: "init",
                      computed: false,
                      method: false,
                      shorthand: false,
                    },
                    {
                      type: "Property",
                      key: { type: "Identifier", name: "initializer" },
                      value: {
                        type: "FunctionExpression",
                        params: [],
                        body: {
                          type: "BlockStatement",
                          body: [
                            {
                              type: "ExpressionStatement",
                              expression: {
                                type: "AssignmentExpression",
                                left: { type: "Identifier", name: "self" },
                                operator: "=",
                                right: { type: "ThisExpression" },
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
              ],
              optional: false,
            },
          },
        ],
      },
      {
        type: "ExpressionStatement",
        expression: {
          type: "NewExpression",
          callee: { type: "Identifier", name: "A" },
          arguments: [],
        },
      },
    ]
  )
})

test("parse: rejects @bar(); with next", () => {
  assert.throws(() => parse("@bar();", { next: true }), {
    name: "SyntaxError",
    message: "[1:6-1:7]: Leading decorators must be attached to a class declaration",
  })
})

test("parse: rejects class A { @dec } with next", () => {
  assert.throws(() => parse("class A { @dec }", { next: true }), {
    name: "SyntaxError",
    message: "[1:15-1:16]: Trailing decorator may be followed by method",
  })
})

test("parse: rejects class A { @dec ;} with next", () => {
  assert.throws(() => parse("class A { @dec ;}", { next: true }), {
    name: "SyntaxError",
    message: "[1:16-1:17]: Decorators must not be followed by a semicolon",
  })
})

test("parse: rejects @bar export {Foo}; with next", () => {
  assert.throws(() => parse("@bar export {Foo};", { next: true }), {
    name: "SyntaxError",
    message: "[1:12-1:13]: Leading decorators must be attached to a class declaration",
  })
})

test("parse: rejects @this.x class A {} with next", () => {
  assert.throws(() => parse("@this.x class A {}", { next: true }), {
    name: "SyntaxError",
    message: "[1:1-1:5]: Unexpected token: 'this'",
  })
})

test("parse: rejects class A { @dec static {} } with next", () => {
  assert.throws(() => parse("class A { @dec static {} }", { next: true }), {
    name: "SyntaxError",
    message: "[1:22-1:23]: Decorators can't be used with a static block",
  })
})

test("parse: rejects class Foo {@abc constructor(){} with next", () => {
  assert.throws(() => parse("class Foo {@abc constructor(){}", { next: true }), {
    name: "SyntaxError",
    message: "[1:16-1:27]: Decorators can't be used with a constructor",
  })
})

test("parse: rejects export default @decorator class Foo {}", () => {
  assert.throws(() => parse("export default @decorator class Foo {}"), {
    name: "SyntaxError",
    message: "[1:15-1:16]: Unexpected token: '@'",
  })
})
