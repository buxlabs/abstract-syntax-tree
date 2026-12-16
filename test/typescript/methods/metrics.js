const test = require("node:test")
const assert = require("node:assert")
const { parse, metrics } = require("../../..")

const source = `
  function foo (bar: number): void
  function foo (bar: string): void
  function foo (bar: unknown) {
    if (bar) { return }
  }
`

test("typescript: metrics reads typescript with the option", () => {
  assert.strictEqual(metrics(source, { typescript: true }).complexity.cyclomatic, 2)
})

test("typescript: metrics does not read typescript without the option", () => {
  assert.throws(() => metrics(source))
})

test("typescript: metrics leaves out overloads", () => {
  const { functions } = metrics(source, { typescript: true, functions: true })
  assert.deepStrictEqual(functions.map((item) => [item.name, item.line]), [["foo", 4]])
})

test("typescript: metrics leaves out declared functions", () => {
  const { functions } = metrics("declare function foo (): void", { typescript: true, functions: true })
  assert.deepStrictEqual(functions, [])
})

test("typescript: metrics leaves out abstract methods and signatures of methods", () => {
  const code = "abstract class Foo { abstract bar (): void; baz (): void; baz () {} }\ninterface Qux { quux (): void }"
  const { functions } = metrics(code, { typescript: true, functions: true })
  assert.deepStrictEqual(functions.map((item) => item.name), ["baz"])
})

test("typescript: metrics names a function behind an assertion", () => {
  const { functions } = metrics("const foo = (() => {}) as Bar", { typescript: true, functions: true })
  assert.deepStrictEqual(functions.map((item) => item.name), ["foo"])
})

test("typescript: metrics does not count conditional types as branches", () => {
  const code = "type Foo<Bar> = Bar extends string ? 1 : 2"
  assert.deepStrictEqual(metrics(code, { typescript: true }).complexity, { cognitive: 0, cyclomatic: 1 })
})

test("typescript: metrics gives the same complexity with and without types", () => {
  const typed = "function foo (bar: Baz<Qux>): void { for (const quux of bar as Corge[]) { if (quux!) foo(quux) } }"
  const plain = "function foo (bar) { for (const quux of bar) { if (quux) foo(quux) } }"
  assert.deepStrictEqual(metrics(typed, { typescript: true }), metrics(plain))
})

test("typescript: metrics takes a tree", () => {
  const tree = parse(source, { typescript: true })
  assert.strictEqual(metrics(tree).complexity.cyclomatic, 2)
})
