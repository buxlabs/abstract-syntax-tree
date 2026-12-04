const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: class A { a = b = c }", () => {
  assert.deepStrictEqual(parse("class A { a = b = c }").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "A" },
      superClass: null,
      body: {
        type: "ClassBody",
        body: [
          {
            type: "PropertyDefinition",
            key: { type: "Identifier", name: "a" },
            value: {
              type: "AssignmentExpression",
              left: { type: "Identifier", name: "b" },
              operator: "=",
              right: { type: "Identifier", name: "c" },
            },
            static: false,
            computed: false,
          },
        ],
      },
    },
  ])
})

test("parse: class A { set = get; }", () => {
  assert.deepStrictEqual(parse("class A { set = get; }").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "A" },
      superClass: null,
      body: {
        type: "ClassBody",
        body: [
          {
            type: "PropertyDefinition",
            key: { type: "Identifier", name: "set" },
            value: { type: "Identifier", name: "get" },
            static: false,
            computed: false,
          },
        ],
      },
    },
  ])
})

test("parse: class C { [await 1] = 1 }", () => {
  assert.deepStrictEqual(parse("class C { [await 1] = 1 }").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "C" },
      superClass: null,
      body: {
        type: "ClassBody",
        body: [
          {
            type: "PropertyDefinition",
            key: {
              type: "AwaitExpression",
              argument: { type: "Literal", value: 1 },
            },
            value: { type: "Literal", value: 1 },
            static: false,
            computed: true,
          },
        ],
      },
    },
  ])
})

test("parse: class C { static { arguments: ; } }", () => {
  assert.deepStrictEqual(parse("class C { static { arguments: ; } }").body, [
    {
      type: "ClassDeclaration",
      id: { type: "Identifier", name: "C" },
      superClass: null,
      body: {
        type: "ClassBody",
        body: [
          {
            type: "StaticBlock",
            body: [
              {
                type: "LabeledStatement",
                label: { type: "Identifier", name: "arguments" },
                body: { type: "EmptyStatement" },
              },
            ],
          },
        ],
      },
    },
  ])
})

test("parse: const createClass = (k) => class { [k()] = 2 };", () => {
  assert.deepStrictEqual(
    parse("const createClass = (k) => class { [k()] = 2 };").body,
    [
      {
        type: "VariableDeclaration",
        kind: "const",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "createClass" },
            init: {
              type: "ArrowFunctionExpression",
              params: [{ type: "Identifier", name: "k" }],
              body: {
                type: "ClassExpression",
                id: null,
                superClass: null,
                body: {
                  type: "ClassBody",
                  body: [
                    {
                      type: "PropertyDefinition",
                      key: {
                        type: "CallExpression",
                        callee: { type: "Identifier", name: "k" },
                        arguments: [],
                        optional: false,
                      },
                      value: { type: "Literal", value: 2 },
                      static: false,
                      computed: true,
                    },
                  ],
                },
              },
              async: false,
              expression: true,
              generator: false,
            },
          },
        ],
      },
    ]
  )
})

test("parse: class C { static { arguments: for (;;) break arguments; } }", () => {
  assert.deepStrictEqual(
    parse("class C { static { arguments: for (;;) break arguments; } }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "C" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "StaticBlock",
              body: [
                {
                  type: "LabeledStatement",
                  label: { type: "Identifier", name: "arguments" },
                  body: {
                    type: "ForStatement",
                    init: null,
                    test: null,
                    update: null,
                    body: {
                      type: "BreakStatement",
                      label: { type: "Identifier", name: "arguments" },
                    },
                  },
                },
              ],
            },
          ],
        },
      },
    ]
  )
})

test("parse: { class X { static p = function() { return arguments[0]; ...", () => {
  assert.deepStrictEqual(
    parse("{ class X { static p = function() { return arguments[0]; } } }").body,
    [
      {
        type: "BlockStatement",
        body: [
          {
            type: "ClassDeclaration",
            id: { type: "Identifier", name: "X" },
            superClass: null,
            body: {
              type: "ClassBody",
              body: [
                {
                  type: "PropertyDefinition",
                  key: { type: "Identifier", name: "p" },
                  value: {
                    type: "FunctionExpression",
                    id: null,
                    params: [],
                    body: {
                      type: "BlockStatement",
                      body: [
                        {
                          type: "ReturnStatement",
                          argument: {
                            type: "MemberExpression",
                            object: { type: "Identifier", name: "arguments" },
                            computed: true,
                            property: { type: "Literal", value: 0 },
                            optional: false,
                          },
                        },
                      ],
                    },
                    async: false,
                    generator: false,
                  },
                  static: true,
                  computed: false,
                },
              ],
            },
          },
        ],
      },
    ]
  )
})

test("parse: class C { static { x: arguments: for (;;) continue argume...", () => {
  assert.deepStrictEqual(
    parse("class C { static { x: arguments: for (;;) continue arguments; } }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "C" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "StaticBlock",
              body: [
                {
                  type: "LabeledStatement",
                  label: { type: "Identifier", name: "x" },
                  body: {
                    type: "LabeledStatement",
                    label: { type: "Identifier", name: "arguments" },
                    body: {
                      type: "ForStatement",
                      init: null,
                      test: null,
                      update: null,
                      body: {
                        type: "ContinueStatement",
                        label: { type: "Identifier", name: "arguments" },
                      },
                    },
                  },
                },
              ],
            },
          ],
        },
      },
    ]
  )
})

test("parse: class X { static p = eval(\"(function() { return arguments...", () => {
  assert.deepStrictEqual(
    parse("class X { static p = eval(\"(function() { return arguments[0]; })(1)\"); }").body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "X" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "PropertyDefinition",
              key: { type: "Identifier", name: "p" },
              value: {
                type: "CallExpression",
                callee: { type: "Identifier", name: "eval" },
                arguments: [
                  {
                    type: "Literal",
                    value: "(function() { return arguments[0]; })(1)",
                  },
                ],
                optional: false,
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

test("parse: rejects class C { async x }", () => {
  assert.throws(() => parse("class C { async x }"), {
    name: "SyntaxError",
    message: "[1:18-1:19]: Unexpected token: '}'",
  })
})

test("parse: rejects class A { \"x\" = arguments; }", () => {
  assert.throws(() => parse("class A { \"x\" = arguments; }"), {
    name: "SyntaxError",
    message: "[1:16-1:25]: Unexpected eval or arguments in strict mode",
  })
})

test("parse: rejects class C { 'constructor' x }", () => {
  assert.throws(() => parse("class C { 'constructor'\n x }"), {
    name: "SyntaxError",
    message: "[2:1-2:2]: Classes may not have a field called constructor",
  })
})

test("parse: rejects class C { x = { arguments }; }", () => {
  assert.throws(() => parse("class C { x = { arguments }; }"), {
    name: "SyntaxError",
    message: "[1:16-1:25]: A class field initializer or static block may not contain arguments",
  })
})

test("parse: rejects class C { static prototype x }", () => {
  assert.throws(() => parse("class C { static prototype\n x }"), {
    name: "SyntaxError",
    message: "[2:1-2:2]: Classes may not have a static property named 'prototype'",
  })
})
