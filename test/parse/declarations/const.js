const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: const { [({ ...rest }) => { let { ...b } = {}; }]: a, [({...", () => {
  assert.deepStrictEqual(
    parse("const {\n  [({ ...rest }) => {\n    let { ...b } = {};\n  }]: a,\n  [({ ...d } = {})]: c,\n} = {};").body,
    [
      {
        type: "VariableDeclaration",
        kind: "const",
        declarations: [
          {
            type: "VariableDeclarator",
            id: {
              type: "ObjectPattern",
              properties: [
                {
                  type: "Property",
                  key: {
                    type: "ArrowFunctionExpression",
                    params: [
                      {
                        type: "ObjectPattern",
                        properties: [
                          {
                            type: "RestElement",
                            argument: { type: "Identifier", name: "rest" },
                          },
                        ],
                      },
                    ],
                    body: {
                      type: "BlockStatement",
                      body: [
                        {
                          type: "VariableDeclaration",
                          kind: "let",
                          declarations: [
                            {
                              type: "VariableDeclarator",
                              id: {
                                type: "ObjectPattern",
                                properties: [
                                  {
                                    type: "RestElement",
                                    argument: { type: "Identifier", name: "b" },
                                  },
                                ],
                              },
                              init: {
                                type: "ObjectExpression",
                                properties: [],
                              },
                            },
                          ],
                        },
                      ],
                    },
                    async: false,
                    expression: false,
                    generator: false,
                  },
                  value: { type: "Identifier", name: "a" },
                  kind: "init",
                  computed: true,
                  method: false,
                  shorthand: false,
                },
                {
                  type: "Property",
                  key: {
                    type: "AssignmentExpression",
                    left: {
                      type: "ObjectPattern",
                      properties: [
                        {
                          type: "RestElement",
                          argument: { type: "Identifier", name: "d" },
                        },
                      ],
                    },
                    operator: "=",
                    right: { type: "ObjectExpression", properties: [] },
                  },
                  value: { type: "Identifier", name: "c" },
                  kind: "init",
                  computed: true,
                  method: false,
                  shorthand: false,
                },
              ],
            },
            init: { type: "ObjectExpression", properties: [] },
          },
        ],
      },
    ]
  )
})

test("parse: rejects const", () => {
  assert.throws(() => parse("const"), {
    name: "SyntaxError",
    message: "[1:0-1:5]: Unexpected token: 'end of source'",
  })
})

test("parse: rejects const {[x]: y = z};", () => {
  assert.throws(() => parse("const {[x]: y = z};"), {
    name: "SyntaxError",
    message: "[1:18-1:19]: Missing initializer in const declaration",
  })
})

test("parse: rejects const [[(a)], ((((((([b])))))))] = [[],[]];", () => {
  assert.throws(() => parse("const [[(a)], ((((((([b])))))))] = [[],[]];"), {
    name: "SyntaxError",
    message: "[1:33-1:34]: The binding declaration is not destructible",
  })
})
