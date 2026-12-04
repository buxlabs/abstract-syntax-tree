const test = require("node:test")
const assert = require("node:assert")
const { parse, generate } = require("../..")

const line = (value) => ({ type: "Line", value })
const block = (value) => ({ type: "Block", value })
const write = (tree) => generate(tree, { comments: true })

test("generate: writes the comments of a program and its statements", () => {
  const tree = parse("a")
  tree.comments = [line(" b ")]
  tree.body[0].comments = [block(" c ")]
  tree.trailingComments = [line("d")]
  assert.strictEqual(write(tree), "// b\n/*c*/\na;\n// d\n")
})

test("generate: indents the lines of a block comment", () => {
  const tree = parse("{ a }")
  tree.body[0].body[0].comments = [block("*\n      * b\n      * c\n   ")]
  assert.strictEqual(write(tree), "{\n  /**\n  * b\n  * c\n  */\n  a;\n}\n")
})

test("generate: writes the comments of a block", () => {
  const tree = parse("{ a }")
  tree.body[0].comments = [line("b")]
  tree.body[0].trailingComments = [line("c")]
  assert.strictEqual(write(tree.body[0]), "{\n  // b\n  a;\n  // c\n}")
})

test("generate: writes the comments of an empty block", () => {
  const commented = { type: "BlockStatement", body: [], comments: [line("a")] }
  assert.strictEqual(write(commented), "{\n  // a\n}")
  const trailing = { type: "BlockStatement", body: [], trailingComments: [line("a")] }
  assert.strictEqual(write(trailing), "{  // a\n}")
})

test("generate: writes the comments of switch cases and their statements", () => {
  const tree = parse("switch (a) { case 1: b }")
  tree.body[0].cases[0].comments = [line("c")]
  tree.body[0].cases[0].consequent[0].comments = [line("d")]
  assert.strictEqual(write(tree), "switch (a) {\n  // c\n  case 1:\n    // d\n    b;\n}\n")
})

test("generate: writes the comments of an object and its properties", () => {
  const tree = parse("x = { a: 1 }")
  const object = tree.body[0].expression.right
  object.comments = [line("b")]
  object.properties[0].comments = [line("c")]
  object.trailingComments = [line("d")]
  assert.strictEqual(write(tree), "x = {\n  // b\n  // c\n  a: 1\n  // d\n};\n")
})

test("generate: writes the comments of an empty object", () => {
  const object = (properties) => ({ type: "ObjectExpression", properties: [], ...properties })
  assert.strictEqual(write(object({})), "{}")
  assert.strictEqual(write(object({ comments: [line("a")] })), "{\n  // a\n}")
  assert.strictEqual(write(object({ trailingComments: [line("a")] })), "{\n  // a\n}")
  assert.strictEqual(write(object({ comments: [line("a")], trailingComments: [line("b")] })), "{\n  // a\n  // b\n}")
})
