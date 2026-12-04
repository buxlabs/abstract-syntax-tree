const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: () => {} +function(){}", () => {
  assert.deepStrictEqual(parse("() => {}\n+function(){}").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: {
          type: "ArrowFunctionExpression",
          params: [],
          body: { type: "BlockStatement", body: [] },
          async: false,
          expression: false,
          generator: false,
        },
        right: {
          type: "FunctionExpression",
          id: null,
          params: [],
          body: { type: "BlockStatement", body: [] },
          async: false,
          generator: false,
        },
        operator: "+",
      },
    },
  ])
})

test("parse: (a, b => {}, a => a + 1)", () => {
  assert.deepStrictEqual(parse("(a, b => {}, a => a + 1)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "SequenceExpression",
        expressions: [
          { type: "Identifier", name: "a" },
          {
            type: "ArrowFunctionExpression",
            params: [{ type: "Identifier", name: "b" }],
            body: { type: "BlockStatement", body: [] },
            async: false,
            expression: false,
            generator: false,
          },
          {
            type: "ArrowFunctionExpression",
            params: [{ type: "Identifier", name: "a" }],
            body: {
              type: "BinaryExpression",
              left: { type: "Identifier", name: "a" },
              right: { type: "Literal", value: 1 },
              operator: "+",
            },
            async: false,
            expression: true,
            generator: false,
          },
        ],
      },
    },
  ])
})

test("parse: (x) => ((y, z) => (x, y, z))", () => {
  assert.deepStrictEqual(parse("(x) => ((y, z) => (x, y, z))").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ArrowFunctionExpression",
        params: [{ type: "Identifier", name: "x" }],
        body: {
          type: "ArrowFunctionExpression",
          params: [
            { type: "Identifier", name: "y" },
            { type: "Identifier", name: "z" },
          ],
          body: {
            type: "SequenceExpression",
            expressions: [
              { type: "Identifier", name: "x" },
              { type: "Identifier", name: "y" },
              { type: "Identifier", name: "z" },
            ],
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
  ])
})

test("parse: (() => {}) || true; (() => {}) ? a : b;", () => {
  assert.deepStrictEqual(
    parse("(() => {}) || true;\n(() => {}) ? a : b;").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "LogicalExpression",
          left: {
            type: "ArrowFunctionExpression",
            params: [],
            body: { type: "BlockStatement", body: [] },
            async: false,
            expression: false,
            generator: false,
          },
          right: { type: "Literal", value: true },
          operator: "||",
        },
      },
      {
        type: "ExpressionStatement",
        expression: {
          type: "ConditionalExpression",
          test: {
            type: "ArrowFunctionExpression",
            params: [],
            body: { type: "BlockStatement", body: [] },
            async: false,
            expression: false,
            generator: false,
          },
          consequent: { type: "Identifier", name: "a" },
          alternate: { type: "Identifier", name: "b" },
        },
      },
    ]
  )
})

test("parse: class A { [\"1\"] = ()=>{} [\"2\"] = 3; };", () => {
  assert.deepStrictEqual(
    parse("class A {\n  [\"1\"] = ()=>{}\n  [\"2\"] = 3;\n};").body,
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
              key: { type: "Literal", value: "1" },
              value: {
                type: "ArrowFunctionExpression",
                params: [],
                body: { type: "BlockStatement", body: [] },
                async: false,
                expression: false,
                generator: false,
              },
              static: false,
              computed: true,
            },
            {
              type: "PropertyDefinition",
              key: { type: "Literal", value: "2" },
              value: { type: "Literal", value: 3 },
              static: false,
              computed: true,
            },
          ],
        },
      },
      { type: "EmptyStatement" },
    ]
  )
})

test("parse: (expect, subject, typeName) => { typeName = /^reg(?:exp?|...", () => {
  assert.deepStrictEqual(
    parse("(expect, subject, typeName) => {\n  typeName = /^reg(?:exp?|ular expression)$/.test(typeName)\n    ? 'regexp'\n    : typeName;\n  expect.argsOutput[0] = output => {\n    output.jsString(typeName);\n  };\n  if (!expect.getType(typeName)) {\n    expect.errorMode = 'nested';\n    expect.fail(output => {\n      output\n        .error('Unknown type:')\n        .sp()\n        .jsString(typeName);\n    });\n  }\n}").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "ArrowFunctionExpression",
          params: [
            { type: "Identifier", name: "expect" },
            { type: "Identifier", name: "subject" },
            { type: "Identifier", name: "typeName" },
          ],
          body: {
            type: "BlockStatement",
            body: [
              {
                type: "ExpressionStatement",
                expression: {
                  type: "AssignmentExpression",
                  left: { type: "Identifier", name: "typeName" },
                  operator: "=",
                  right: {
                    type: "ConditionalExpression",
                    test: {
                      type: "CallExpression",
                      callee: {
                        type: "MemberExpression",
                        object: {
                          type: "Literal",
                          value: /^reg(?:exp?|ular expression)$/,
                          regex: {
                            pattern: "^reg(?:exp?|ular expression)$",
                            flags: "",
                          },
                        },
                        computed: false,
                        property: { type: "Identifier", name: "test" },
                        optional: false,
                      },
                      arguments: [{ type: "Identifier", name: "typeName" }],
                      optional: false,
                    },
                    consequent: { type: "Literal", value: "regexp" },
                    alternate: { type: "Identifier", name: "typeName" },
                  },
                },
              },
              {
                type: "ExpressionStatement",
                expression: {
                  type: "AssignmentExpression",
                  left: {
                    type: "MemberExpression",
                    object: {
                      type: "MemberExpression",
                      object: { type: "Identifier", name: "expect" },
                      computed: false,
                      property: { type: "Identifier", name: "argsOutput" },
                      optional: false,
                    },
                    computed: true,
                    property: { type: "Literal", value: 0 },
                    optional: false,
                  },
                  operator: "=",
                  right: {
                    type: "ArrowFunctionExpression",
                    params: [{ type: "Identifier", name: "output" }],
                    body: {
                      type: "BlockStatement",
                      body: [
                        {
                          type: "ExpressionStatement",
                          expression: {
                            type: "CallExpression",
                            callee: {
                              type: "MemberExpression",
                              object: { type: "Identifier", name: "output" },
                              computed: false,
                              property: {
                                type: "Identifier",
                                name: "jsString",
                              },
                              optional: false,
                            },
                            arguments: [
                              { type: "Identifier", name: "typeName" },
                            ],
                            optional: false,
                          },
                        },
                      ],
                    },
                    async: false,
                    expression: false,
                    generator: false,
                  },
                },
              },
              {
                type: "IfStatement",
                test: {
                  type: "UnaryExpression",
                  operator: "!",
                  argument: {
                    type: "CallExpression",
                    callee: {
                      type: "MemberExpression",
                      object: { type: "Identifier", name: "expect" },
                      computed: false,
                      property: { type: "Identifier", name: "getType" },
                      optional: false,
                    },
                    arguments: [{ type: "Identifier", name: "typeName" }],
                    optional: false,
                  },
                  prefix: true,
                },
                consequent: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ExpressionStatement",
                      expression: {
                        type: "AssignmentExpression",
                        left: {
                          type: "MemberExpression",
                          object: { type: "Identifier", name: "expect" },
                          computed: false,
                          property: { type: "Identifier", name: "errorMode" },
                          optional: false,
                        },
                        operator: "=",
                        right: { type: "Literal", value: "nested" },
                      },
                    },
                    {
                      type: "ExpressionStatement",
                      expression: {
                        type: "CallExpression",
                        callee: {
                          type: "MemberExpression",
                          object: { type: "Identifier", name: "expect" },
                          computed: false,
                          property: { type: "Identifier", name: "fail" },
                          optional: false,
                        },
                        arguments: [
                          {
                            type: "ArrowFunctionExpression",
                            params: [{ type: "Identifier", name: "output" }],
                            body: {
                              type: "BlockStatement",
                              body: [
                                {
                                  type: "ExpressionStatement",
                                  expression: {
                                    type: "CallExpression",
                                    callee: {
                                      type: "MemberExpression",
                                      object: {
                                        type: "CallExpression",
                                        callee: {
                                          type: "MemberExpression",
                                          object: {
                                            type: "CallExpression",
                                            callee: {
                                              type: "MemberExpression",
                                              object: {
                                                type: "Identifier",
                                                name: "output",
                                              },
                                              computed: false,
                                              property: {
                                                type: "Identifier",
                                                name: "error",
                                              },
                                              optional: false,
                                            },
                                            arguments: [
                                              {
                                                type: "Literal",
                                                value: "Unknown type:",
                                              },
                                            ],
                                            optional: false,
                                          },
                                          computed: false,
                                          property: {
                                            type: "Identifier",
                                            name: "sp",
                                          },
                                          optional: false,
                                        },
                                        arguments: [],
                                        optional: false,
                                      },
                                      computed: false,
                                      property: {
                                        type: "Identifier",
                                        name: "jsString",
                                      },
                                      optional: false,
                                    },
                                    arguments: [
                                      { type: "Identifier", name: "typeName" },
                                    ],
                                    optional: false,
                                  },
                                },
                              ],
                            },
                            async: false,
                            expression: false,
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
            ],
          },
          async: false,
          expression: false,
          generator: false,
        },
      },
    ]
  )
})

test("parse: rejects 1 + ()", () => {
  assert.throws(() => parse("1 + ()"), {
    name: "SyntaxError",
    message: "[1:5-1:6]: `=>` is an invalid assignment target",
  })
})

test("parse: rejects ()=>{}++", () => {
  assert.throws(() => parse("()=>{}++"), {
    name: "SyntaxError",
    message: "[1:6-1:8]: An arrow function can not have a postfix update operator",
  })
})

test("parse: rejects ()=>{}+a", () => {
  assert.throws(() => parse("()=>{}+a"), {
    name: "SyntaxError",
    message: "[1:6-1:7]: Unexpected token: '+'",
  })
})

test("parse: rejects -await => 1", () => {
  assert.throws(() => parse("-await => 1"), {
    name: "SyntaxError",
    message: "[1:7-1:9]: `=>` is an invalid assignment target",
  })
})

test("parse: rejects arguments => 42", () => {
  assert.throws(() => parse("arguments => 42"), {
    name: "SyntaxError",
    message: "[1:10-1:12]: Unexpected eval or arguments in strict mode",
  })
})

test("parse: rejects (b = (a,)) => {}", () => {
  assert.throws(() => parse("(b = (a,)) => {}"), {
    name: "SyntaxError",
    message: "[1:9-1:10]: Expected '=>'",
  })
})

test("parse: rejects (a,...a)/*\\u2028*/ => 0", () => {
  assert.throws(() => parse("(a,...a)/*\u2028*/ => 0"), {
    name: "SyntaxError",
    message: "[2:3-2:5]: No line break is allowed after '=>'",
  })
})

test("parse: rejects ([{\"foo\": y.z}]) => b", () => {
  assert.throws(() => parse("([{\"foo\": y.z}]) => b"), {
    name: "SyntaxError",
    message: "[1:17-1:19]: The left-hand side of the arrow can only be destructed through assignment",
  })
})

test("parse: rejects var af = async let => 1;", () => {
  assert.throws(() => parse("var af = async let => 1;"), {
    name: "SyntaxError",
    message: "[1:15-1:18]: Can not use `let` as variable name in strict mode",
  })
})

test("parse: rejects async (eval) => \"use strict\";", () => {
  assert.throws(() => parse("async (eval) => \"use strict\";"), {
    name: "SyntaxError",
    message: "[1:13-1:15]: Invalid left-hand side in async arrow",
  })
})

test("parse: rejects async (x = 1) => {\"use strict\"}", () => {
  assert.throws(() => parse("async (x = 1) => {\"use strict\"}"), {
    name: "SyntaxError",
    message: "[1:18-1:31]: Illegal 'use strict' directive in function with non-simple parameter list",
  })
})
