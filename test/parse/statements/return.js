const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: // function a() { return; };", () => {
  assert.deepStrictEqual(parse("//\nfunction a() {\n    return;\n};").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "a" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [{ type: "ReturnStatement", argument: null }],
      },
      async: false,
      generator: false,
    },
    { type: "EmptyStatement" },
  ])
})

test("parse: function a() { return a, b, c; }", () => {
  assert.deepStrictEqual(parse("function a() { return a, b, c; }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "a" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ReturnStatement",
            argument: {
              type: "SequenceExpression",
              expressions: [
                { type: "Identifier", name: "a" },
                { type: "Identifier", name: "b" },
                { type: "Identifier", name: "c" },
              ],
            },
          },
        ],
      },
      async: false,
      generator: false,
    },
  ])
})

test("parse: rejects {return}", () => {
  assert.throws(() => parse("{return}"), {
    name: "SyntaxError",
    message: "[1:1-1:7]: Illegal return statement",
  })
})
