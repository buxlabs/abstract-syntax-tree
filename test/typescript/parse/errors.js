const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")
const { done } = require("../cases")

const cases = [
  ["annotations", "let foo:", /Type expected/],
  ["annotations", "let foo: |", /Type expected/],
  ["structures", "let foo: { bar: }", /Type expected/],
  ["structures", "let foo: [Bar", /Expected/],
  ["aliases", "type Foo", /Expected '='/],
  ["aliases", "interface {}", /Expected|identifier|Unexpected/],
  ["generics", "function foo<> () {}", /Type parameter list cannot be empty/],
  ["generics", "let foo: Bar<>", /Type argument list cannot be empty/],
  ["generics", "function foo<Bar () {}", /Expected '>'/],
  ["assertions", "foo as", /Type expected/],
  ["advanced", "type Foo = Bar extends Baz ? Qux", /Expected ':'/],
  ["modules", "import foo =", /Expected|Unexpected/],
  ["classes", "class Foo implements {}", /Expected|Unexpected/],
  ["classes", "class Foo { public private bar }", /Accessibility modifier already seen/],
  ["classes", "class Foo { readonly readonly bar }", /Duplicate modifier: 'readonly'/],
  ["enums", "enum {}", /Expected|identifier|Unexpected/],
  ["enums", "enum Foo { Bar Baz }", /Expected/],
  ["namespaces", "namespace Foo {", /Expected|Unexpected/],
]

for (const [feature, source, message] of cases) {
  test(`typescript: rejects ${source}`, { todo: !done.parse.includes(feature) }, () => {
    assert.throws(() => parse(source, { typescript: true }), { name: "SyntaxError", message })
  })
}

const javascript = [
  "let foo: number = 1",
  "type Foo = Bar",
  "interface Foo {}",
  "foo as Bar",
  "enum Foo {}",
  "abstract class Foo {}",
  "namespace Foo {}",
]

for (const source of javascript) {
  test(`typescript: rejects ${source} without the option`, () => {
    assert.throws(() => parse(source), { name: "SyntaxError" })
  })
}

test("typescript: type arguments are comparisons without the option", () => {
  assert.strictEqual(parse("foo<bar>(baz)").body[0].expression.type, "BinaryExpression")
})
