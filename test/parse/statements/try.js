const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: try {try { } catch { } finally { }} catch ({e}) { }", () => {
  assert.deepStrictEqual(
    parse("try {try { } catch { } finally { }} catch ({e}) { }").body,
    [
      {
        type: "TryStatement",
        block: {
          type: "BlockStatement",
          body: [
            {
              type: "TryStatement",
              block: { type: "BlockStatement", body: [] },
              handler: {
                type: "CatchClause",
                param: null,
                body: { type: "BlockStatement", body: [] },
              },
              finalizer: { type: "BlockStatement", body: [] },
            },
          ],
        },
        handler: {
          type: "CatchClause",
          param: {
            type: "ObjectPattern",
            properties: [
              {
                type: "Property",
                key: { type: "Identifier", name: "e" },
                value: { type: "Identifier", name: "e" },
                kind: "init",
                computed: false,
                method: false,
                shorthand: true,
              },
            ],
          },
          body: { type: "BlockStatement", body: [] },
        },
        finalizer: null,
      },
    ]
  )
})

test("parse: try { var x = 2; probeTry = function() { return x; }; thr...", () => {
  assert.deepStrictEqual(
    parse("try {\n  var x = 2;\n  probeTry = function() { return x; };\n  throw [];\n} catch ([_ = (eval('var x = 3;'), probeParam = function() { return x; })]) {\n  var x = 4;\n  probeBlock = function() { return x; };\n}").body,
    [
      {
        type: "TryStatement",
        block: {
          type: "BlockStatement",
          body: [
            {
              type: "VariableDeclaration",
              kind: "var",
              declarations: [
                {
                  type: "VariableDeclarator",
                  id: { type: "Identifier", name: "x" },
                  init: { type: "Literal", value: 2 },
                },
              ],
            },
            {
              type: "ExpressionStatement",
              expression: {
                type: "AssignmentExpression",
                left: { type: "Identifier", name: "probeTry" },
                operator: "=",
                right: {
                  type: "FunctionExpression",
                  id: null,
                  params: [],
                  body: {
                    type: "BlockStatement",
                    body: [
                      {
                        type: "ReturnStatement",
                        argument: { type: "Identifier", name: "x" },
                      },
                    ],
                  },
                  async: false,
                  generator: false,
                },
              },
            },
            {
              type: "ThrowStatement",
              argument: { type: "ArrayExpression", elements: [] },
            },
          ],
        },
        handler: {
          type: "CatchClause",
          param: {
            type: "ArrayPattern",
            elements: [
              {
                type: "AssignmentPattern",
                left: { type: "Identifier", name: "_" },
                right: {
                  type: "SequenceExpression",
                  expressions: [
                    {
                      type: "CallExpression",
                      callee: { type: "Identifier", name: "eval" },
                      arguments: [{ type: "Literal", value: "var x = 3;" }],
                      optional: false,
                    },
                    {
                      type: "AssignmentExpression",
                      left: { type: "Identifier", name: "probeParam" },
                      operator: "=",
                      right: {
                        type: "FunctionExpression",
                        id: null,
                        params: [],
                        body: {
                          type: "BlockStatement",
                          body: [
                            {
                              type: "ReturnStatement",
                              argument: { type: "Identifier", name: "x" },
                            },
                          ],
                        },
                        async: false,
                        generator: false,
                      },
                    },
                  ],
                },
              },
            ],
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
                    id: { type: "Identifier", name: "x" },
                    init: { type: "Literal", value: 4 },
                  },
                ],
              },
              {
                type: "ExpressionStatement",
                expression: {
                  type: "AssignmentExpression",
                  left: { type: "Identifier", name: "probeBlock" },
                  operator: "=",
                  right: {
                    type: "FunctionExpression",
                    id: null,
                    params: [],
                    body: {
                      type: "BlockStatement",
                      body: [
                        {
                          type: "ReturnStatement",
                          argument: { type: "Identifier", name: "x" },
                        },
                      ],
                    },
                    async: false,
                    generator: false,
                  },
                },
              },
            ],
          },
        },
        finalizer: null,
      },
    ]
  )
})

test("parse: rejects try { }", () => {
  assert.throws(() => parse("try { }"), {
    name: "SyntaxError",
    message: "[1:6-1:7]: Missing catch or finally after try",
  })
})

test("parse: rejects try {} catch(x,){}", () => {
  assert.throws(() => parse("try {} catch(x,){}"), {
    name: "SyntaxError",
    message: "[1:14-1:15]: Catch clause requires exactly one parameter, not more (and no trailing comma)",
  })
})

test("parse: rejects try {} catch(e=x){}", () => {
  assert.throws(() => parse("try {} catch(e=x){}"), {
    name: "SyntaxError",
    message: "[1:14-1:15]: Catch clause parameter does not support default values",
  })
})

test("parse: rejects try { } catch (eval) { }", () => {
  assert.throws(() => parse("try { } catch (eval) { }"), {
    name: "SyntaxError",
    message: "[1:15-1:19]: Unexpected eval or arguments in strict mode",
  })
})
