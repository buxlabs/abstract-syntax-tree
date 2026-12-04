const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: L: var a /b/g", () => {
  assert.deepStrictEqual(parse("L: var a\n/b/g").body, [
    {
      type: "LabeledStatement",
      label: { type: "Identifier", name: "L" },
      body: {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "a" },
            init: null,
          },
        ],
      },
    },
    {
      type: "ExpressionStatement",
      expression: {
        type: "Literal",
        value: /b/g,
        regex: { pattern: "b", flags: "g" },
      },
    },
  ])
})

test("parse: for (;;) { continue /b/g }", () => {
  assert.deepStrictEqual(parse("for (;;) { continue\n/b/g }").body, [
    {
      type: "ForStatement",
      init: null,
      test: null,
      update: null,
      body: {
        type: "BlockStatement",
        body: [
          { type: "ContinueStatement", label: null },
          {
            type: "ExpressionStatement",
            expression: {
              type: "Literal",
              value: /b/g,
              regex: { pattern: "b", flags: "g" },
            },
          },
        ],
      },
    },
  ])
})

test("parse: rejects \"USE STRICT\"; var public = 1;", () => {
  assert.throws(() => parse("\"USE STRICT\";  var public = 1;"), {
    name: "SyntaxError",
    message: "[1:19-1:25]: Unexpected strict mode reserved word",
  })
})
