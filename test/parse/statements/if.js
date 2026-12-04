const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: if (true) try {} finally {} else {}", () => {
  assert.deepStrictEqual(parse("if (true) try {} finally {} else {}").body, [
    {
      type: "IfStatement",
      test: { type: "Literal", value: true },
      consequent: {
        type: "TryStatement",
        block: { type: "BlockStatement", body: [] },
        handler: null,
        finalizer: { type: "BlockStatement", body: [] },
      },
      alternate: { type: "BlockStatement", body: [] },
    },
  ])
})

test("parse: if (true) if (false) {} else ; else {}", () => {
  assert.deepStrictEqual(parse("if (true) if (false) {} else ; else {}").body, [
    {
      type: "IfStatement",
      test: { type: "Literal", value: true },
      consequent: {
        type: "IfStatement",
        test: { type: "Literal", value: false },
        consequent: { type: "BlockStatement", body: [] },
        alternate: { type: "EmptyStatement" },
      },
      alternate: { type: "BlockStatement", body: [] },
    },
  ])
})

test("parse: rejects if (a) class A {}", () => {
  assert.throws(() => parse("if (a) class A {}"), {
    name: "SyntaxError",
    message: "[1:7-1:12]: Class declaration can't appear in single-statement context",
  })
})

test("parse: rejects if({1}) { ; }else { ; }", () => {
  assert.throws(() => parse("if({1})\n{\n  ;\n}else\n{\n  ;\n}"), {
    name: "SyntaxError",
    message: "[1:5-1:6]: Object literal keys that are strings or numbers must be a method or have a colon",
  })
})
