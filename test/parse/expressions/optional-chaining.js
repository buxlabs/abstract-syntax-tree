const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: a?.()", () => {
  assert.deepStrictEqual(parse("a?.()").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ChainExpression",
        expression: {
          type: "CallExpression",
          callee: { type: "Identifier", name: "a" },
          arguments: [],
          optional: true,
        },
      },
    },
  ])
})

test("parse: a?.[x]", () => {
  assert.deepStrictEqual(parse("a?.[x]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ChainExpression",
        expression: {
          type: "MemberExpression",
          object: { type: "Identifier", name: "a" },
          computed: true,
          optional: true,
          property: { type: "Identifier", name: "x" },
        },
      },
    },
  ])
})

test("parse: (obj?.aaa).bbb", () => {
  assert.deepStrictEqual(parse("(obj?.aaa).bbb").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "MemberExpression",
        object: {
          type: "ChainExpression",
          expression: {
            type: "MemberExpression",
            object: { type: "Identifier", name: "obj" },
            computed: false,
            optional: true,
            property: { type: "Identifier", name: "aaa" },
          },
        },
        computed: false,
        property: { type: "Identifier", name: "bbb" },
        optional: false,
      },
    },
  ])
})

test("parse: a?.b[3].c?.(x).d", () => {
  assert.deepStrictEqual(parse("a?.b[3].c?.(x).d").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ChainExpression",
        expression: {
          type: "MemberExpression",
          object: {
            type: "CallExpression",
            callee: {
              type: "MemberExpression",
              object: {
                type: "MemberExpression",
                object: {
                  type: "MemberExpression",
                  object: { type: "Identifier", name: "a" },
                  computed: false,
                  optional: true,
                  property: { type: "Identifier", name: "b" },
                },
                computed: true,
                property: { type: "Literal", value: 3 },
                optional: false,
              },
              computed: false,
              property: { type: "Identifier", name: "c" },
              optional: false,
            },
            arguments: [{ type: "Identifier", name: "x" }],
            optional: true,
          },
          computed: false,
          property: { type: "Identifier", name: "d" },
          optional: false,
        },
      },
    },
  ])
})

test("parse: a?.import(\"string\")?.import.meta??(a)", () => {
  assert.deepStrictEqual(parse("a?.import(\"string\")?.import.meta??(a)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "LogicalExpression",
        left: {
          type: "ChainExpression",
          expression: {
            type: "MemberExpression",
            object: {
              type: "MemberExpression",
              object: {
                type: "CallExpression",
                callee: {
                  type: "MemberExpression",
                  object: { type: "Identifier", name: "a" },
                  computed: false,
                  optional: true,
                  property: { type: "Identifier", name: "import" },
                },
                arguments: [{ type: "Literal", value: "string" }],
                optional: false,
              },
              computed: false,
              optional: true,
              property: { type: "Identifier", name: "import" },
            },
            computed: false,
            property: { type: "Identifier", name: "meta" },
            optional: false,
          },
        },
        right: { type: "Identifier", name: "a" },
        operator: "??",
      },
    },
  ])
})

test("parse: rejects new a[0]?.b", () => {
  assert.throws(() => parse("new a[0]?.b"), {
    name: "SyntaxError",
    message: "[1:8-1:10]: Invalid optional chain from new expression",
  })
})

test("parse: rejects new a`t`?.b", () => {
  assert.throws(() => parse("new a`t`?.b"), {
    name: "SyntaxError",
    message: "[1:8-1:10]: Invalid optional chain from new expression",
  })
})

test("parse: rejects a?.fn`hello`;", () => {
  assert.throws(() => parse("a?.fn`hello`;"), {
    name: "SyntaxError",
    message: "[1:5-1:12]: Invalid tagged template on optional chain",
  })
})

test("parse: rejects ({0: y?.a} = 0)", () => {
  assert.throws(() => parse("({0: y?.a} = 0)"), {
    name: "SyntaxError",
    message: "[1:13-1:14]: Invalid left-hand side in assignment",
  })
})

test("parse: rejects for (a?.b() in c);", () => {
  assert.throws(() => parse("for (a?.b() in c);"), {
    name: "SyntaxError",
    message: "[1:12-1:14]: Invalid left-hand side in for-in",
  })
})

test("parse: rejects class A{ b(){ return super?.b; } }", () => {
  assert.throws(() => parse("class A{ b(){ return super?.b; } }"), {
    name: "SyntaxError",
    message: "[1:26-1:28]: Invalid optional chain from super property",
  })
})

test("parse: rejects let obj = {x:x?.1}; [...obj[\"x\"]] = [10];", () => {
  assert.throws(() => parse("let obj = {x:x?.1}; [...obj[\"x\"]] = [10];"), {
    name: "SyntaxError",
    message: "[1:17-1:18]: Expected ':'",
  })
})

test("parse: rejects for ({ x: {set y(val) { }}?.y = 42} of [{x: 42}]) ;", () => {
  assert.throws(() => parse("for ({ x: {set y(val) { }}?.y = 42} of [{x: 42}]) ;"), {
    name: "SyntaxError",
    message: "[1:36-1:38]: Invalid left-hand side in for-of",
  })
})
