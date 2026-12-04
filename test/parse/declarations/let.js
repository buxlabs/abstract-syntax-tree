const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: let b = async () => []; for (a in await b());", () => {
  assert.deepStrictEqual(
    parse("let b = async () => []; for (a in await b());").body,
    [
      {
        type: "VariableDeclaration",
        kind: "let",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "b" },
            init: {
              type: "ArrowFunctionExpression",
              params: [],
              body: { type: "ArrayExpression", elements: [] },
              async: true,
              expression: true,
              generator: false,
            },
          },
        ],
      },
      {
        type: "ForInStatement",
        body: { type: "EmptyStatement" },
        left: { type: "Identifier", name: "a" },
        right: {
          type: "AwaitExpression",
          argument: {
            type: "CallExpression",
            callee: { type: "Identifier", name: "b" },
            arguments: [],
            optional: false,
          },
        },
      },
    ]
  )
})

test("parse: rejects let {[x]};", () => {
  assert.throws(() => parse("let {[x]};"), {
    name: "SyntaxError",
    message: "[1:8-1:9]: A computed property name must be followed by a colon or paren",
  })
})

test("parse: rejects for (let;;);", () => {
  assert.throws(() => parse("for (let;;);"), {
    name: "SyntaxError",
    message: "[1:8-1:9]: Identifier \"let\" disallowed as left-hand side expression in strict mode",
  })
})

test("parse: rejects let [(x) = y] = [];", () => {
  assert.throws(() => parse("let [(x) = y] = [];"), {
    name: "SyntaxError",
    message: "[1:14-1:15]: The binding declaration is not destructible",
  })
})

test("parse: rejects let [[x].y = 1] = c", () => {
  assert.throws(() => parse("let [[x].y = 1] = c"), {
    name: "SyntaxError",
    message: "[1:16-1:17]: The binding declaration is not destructible",
  })
})

test("parse: rejects let {...(obj)} = foo", () => {
  assert.throws(() => parse("let {...(obj)} = foo"), {
    name: "SyntaxError",
    message: "[1:15-1:16]: The binding declaration is not destructible",
  })
})

test("parse: rejects let {\"a\": (b) = 1} = c", () => {
  assert.throws(() => parse("let {\"a\": (b) = 1} = c"), {
    name: "SyntaxError",
    message: "[1:19-1:20]: The binding declaration is not destructible",
  })
})

test("parse: rejects let {[a]: (b) = 1} = c", () => {
  assert.throws(() => parse("let {[a]: (b) = 1} = c"), {
    name: "SyntaxError",
    message: "[1:19-1:20]: The binding declaration is not destructible",
  })
})

test("parse: rejects for (let [/r/.x] of c);", () => {
  assert.throws(() => parse("for (let [/r/.x] of c);"), {
    name: "SyntaxError",
    message: "[1:17-1:19]: The binding declaration is not destructible",
  })
})

test("parse: rejects for (let foo, bar in x);", () => {
  assert.throws(() => parse("for (let foo, bar in x);"), {
    name: "SyntaxError",
    message: "[1:18-1:20]: Invalid left-hand side in for-in loop: Must have a single binding",
  })
})

test("parse: rejects let {[a]: b = 1} = c; let b with lexical", () => {
  assert.throws(() => parse("let {[a]: b = 1} = c; let b", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:26-1:27]: Duplicate binding 'b'",
  })
})
