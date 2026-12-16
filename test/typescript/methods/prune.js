const test = require("node:test")
const assert = require("node:assert")
const { parse, generate, prune } = require("../../..")

function pruned (source) {
  const tree = parse(source, { typescript: true })
  prune(tree)
  return generate(tree).replace(/\s+/g, " ").trim()
}

const cases = [
  ["removes an unused variable with a type", "let foo: Bar = 1", ""],
  ["removes an unused function with types", "function foo (bar: Baz): void {}", ""],
  ["keeps a variable used in typeof", "const foo = 1\nexport type Bar = typeof foo", "const foo = 1; export type Bar = typeof foo;"],
  ["keeps a function used in typeof", "function foo () {}\nexport type Bar = ReturnType<typeof foo>", "function foo() {} export type Bar = ReturnType<typeof foo>;"],
  ["removes a variable that only shares a name with a type", "const foo = 1\ntype foo = string\nexport let bar: foo", "type foo = string; export let bar: foo;"],
  ["keeps a type alias", "type Foo = string", "type Foo = string;"],
  ["keeps an interface", "interface Foo {}", "interface Foo {}"],
  ["keeps an enum", "enum Foo { Bar }", "enum Foo { Bar }"],
  ["keeps a namespace", "namespace Foo { export let bar = 1 }", "namespace Foo { export let bar = 1; }"],
  ["keeps a declared variable", "declare const foo: number", "declare const foo: number;"],
  ["keeps a declared function", "declare function foo (): void", "declare function foo(): void;"],
  ["keeps variables of an ambient namespace", "declare global { var foo: number }", "declare global { var foo: number; }"],
  ["keeps a used function with overloads", "function foo (): void\nfunction foo () {}\nfoo()", "function foo(): void; function foo() {} foo();"],
  ["removes an unused function together with its overloads", "function foo (): void\nfunction foo (bar: number): void\nfunction foo () {}", ""],
  ["keeps an exported function with overloads", "export function foo (): void\nexport function foo () {}", "export function foo(): void; export function foo() {}"],
  ["keeps a function that is exported after its overloads", "function foo (): void\nexport function foo () {}", "function foo(): void; export function foo() {}"],
]

for (const [name, source, expected] of cases) {
  test(`typescript: prune ${name}`, () => {
    assert.strictEqual(pruned(source), expected)
  })
}
