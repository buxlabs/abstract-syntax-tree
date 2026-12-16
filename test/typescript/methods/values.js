const test = require("node:test")
const assert = require("node:assert")
const { parse, generate, serialize, template } = require("../../..")
const sourcemap = require("../../../src/sourcemap")

const expression = (source) => parse(source, { typescript: true }).body[0].expression

for (const source of [
  "[1, 2] as const",
  "[1, 2] satisfies Foo",
  "[1, 2]!",
  "<Foo>[1, 2]",
  "[1 as Foo, 2 as Bar] as Baz",
]) {
  test(`typescript: serialize reads the value of ${source}`, () => {
    assert.deepStrictEqual(serialize(expression(source)), [1, 2])
  })
}

test("typescript: serialize reads the value of an object with assertions", () => {
  assert.deepStrictEqual(serialize(expression("({ foo: 1 as Bar }) as Baz")), { foo: 1 })
})

test("typescript: template reads typescript with the option", () => {
  const body = template("let foo: Bar = <%= baz %>", { baz: { type: "Literal", value: 1 } }, { typescript: true })
  assert.strictEqual(generate({ type: "Program", body }), "let foo: Bar = 1;\n")
})

test("typescript: template writes a node with types into the source", () => {
  const baz = expression("qux as Quux")
  const body = template("foo = <%= baz %>", { baz }, { typescript: true })
  assert.strictEqual(generate({ type: "Program", body }), "foo = qux as Quux;\n")
})

test("typescript: template does not read typescript without the option", () => {
  assert.throws(() => template("let foo: Bar"))
})

test("typescript: sourcemap writes the code with its types", () => {
  const tree = parse("let foo: Bar = baz", { typescript: true, loc: true })
  const { source, map } = sourcemap(tree)
  assert.strictEqual(source, "let foo: Bar = baz;\n")
  assert.deepStrictEqual(JSON.parse(map).names, ["foo", "Bar", "baz"])
})
