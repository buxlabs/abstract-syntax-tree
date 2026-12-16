const test = require("node:test")
const assert = require("node:assert")
const { parse, generate, rename, scope } = require("../../..")

const output = (tree) => generate(tree).replace(/\s+/g, " ").trim()

function renamed (source, from = "foo", to = "bar", options) {
  const tree = parse(source, { typescript: true })
  rename(tree, from, to, options)
  return output(tree)
}

const cases = [
  ["a type alias", "type Foo = string; let baz: Foo", "type Bar = string; let baz: Bar;"],
  ["an interface", "interface Foo {} let baz: Foo", "interface Bar {} let baz: Bar;"],
  ["merged interfaces", "interface Foo {} interface Foo {}", "interface Bar {} interface Bar {}"],
  ["a class with an interface", "interface Foo {} class Foo {} let baz: Foo = new Foo()", "interface Bar {} class Bar {} let baz: Bar = new Bar();"],
  ["an enum", "enum Foo { Baz } let qux: Foo = Foo.Baz", "enum Bar { Baz } let qux: Bar = Bar.Baz;"],
  ["a type parameter", "type Baz<Foo> = Foo[]", "type Baz<Bar> = Bar[];"],
  ["a type and a value of the same name", "type Foo = string; const Foo = 1; export { Foo }", "type Bar = string; const Bar = 1; export {Bar as Foo};"],
  ["a type export", "type Foo = string; export type { Foo }", "type Bar = string; export type {Bar as Foo};"],
]

for (const [name, source, expected] of cases) {
  test(`typescript: rename changes ${name}`, () => {
    assert.strictEqual(renamed(source, "Foo", "Bar"), expected)
  })
}

test("typescript: rename changes a value used in typeof", () => {
  assert.strictEqual(renamed("const foo = 1; type Baz = typeof foo"), "const bar = 1; type Baz = typeof bar;")
})

test("typescript: rename changes a parameter used in a predicate", () => {
  assert.strictEqual(
    renamed("function baz (foo: unknown): foo is string {}"),
    "function baz(bar: unknown): bar is string {}"
  )
})

test("typescript: rename changes the overloads of a function", () => {
  assert.strictEqual(
    renamed("function foo (): void; function foo () {}"),
    "function bar(): void; function bar() {}"
  )
})

test("typescript: rename changes a namespace", () => {
  assert.strictEqual(
    renamed("namespace foo { export type Baz = string } let qux: foo.Baz"),
    "namespace bar { export type Baz = string; } let qux: bar.Baz;"
  )
})

test("typescript: rename leaves keys of members", () => {
  assert.strictEqual(
    renamed("const foo = 1; type Baz = { foo: string }"),
    "const bar = 1; type Baz = { foo: string; };"
  )
})

test("typescript: rename leaves members of an enum", () => {
  assert.strictEqual(renamed("enum Baz { foo = 1, qux = foo }"), "enum Baz { foo = 1, qux = foo }")
})

test("typescript: rename leaves the names of parameters in a function type", () => {
  assert.strictEqual(renamed("type Baz = (foo: string) => void"), "type Baz = (foo: string) => void;")
})

test("typescript: rename of a value does not collide with a type", () => {
  assert.strictEqual(renamed("type bar = string; const foo = 1; foo"), "type bar = string; const bar = 1; bar;")
})

test("typescript: rename of a type does not collide with a value", () => {
  assert.strictEqual(renamed("const bar = 1; type foo = string"), "const bar = 1; type bar = string;")
})

test("typescript: rename of a type refuses the name of another type", () => {
  assert.throws(() => renamed("type foo = string; type bar = number"), {
    message: 'Cannot rename "foo" to "bar": "bar" is already declared in the same scope',
  })
})

test("typescript: rename of a class refuses the name of a type", () => {
  assert.throws(() => renamed("class foo {} type bar = number"), {
    message: 'Cannot rename "foo" to "bar": "bar" is already declared in the same scope',
  })
})

test("typescript: rename of a type refuses to be captured by a type parameter", () => {
  assert.throws(() => renamed("type foo = string; type Baz<bar> = [foo, bar]", "foo", "bar", { scope: "top" }), {
    message: /would be captured by "bar"/,
  })
})

test("typescript: rename of a type refuses to shadow a type in use", () => {
  assert.throws(() => renamed("type foo = string; let baz: bar"), {
    message: /an existing reference to "bar" would be shadowed/,
  })
})

test("typescript: rename refuses a parameter property", () => {
  assert.throws(() => renamed("class Baz { constructor (private foo: string) {} }"), {
    message: 'Cannot rename "foo" to "bar": "foo" is a parameter property, so the name is also the name of a class member',
  })
})

test("typescript: rename changes a type in the given scope only", () => {
  const tree = parse("type foo = string; namespace Baz { type foo = number; let qux: foo } let quux: foo", { typescript: true })
  rename(tree, "foo", "bar", { scope: scope(tree) })
  assert.strictEqual(output(tree), "type bar = string; namespace Baz { type foo = number; let qux: foo; } let quux: bar;")
})

test("typescript: rename keeps the formatting of a concrete syntax tree", () => {
  const source = "type   foo = string  // baz\nlet qux :  foo"
  const tree = parse(source, { typescript: true, whitespace: true })
  rename(tree, "foo", "bar")
  assert.strictEqual(generate(tree), "type   bar = string  // baz\nlet qux :  bar")
})
