const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const os = require("node:os")
const path = require("node:path")
const { generate, bundle, graph } = require("../../..")
const files = require("../../../fs")

const output = (tree) => generate(tree).replace(/\s+/g, " ").trim()
const run = (modules, options) => output(bundle(modules.entry, { modules, typescript: true, treeshake: false, ...options }))

test("typescript: graph follows imports of typescript files", () => {
  const modules = { "./foo.ts": "export const foo: number = 1" }
  const result = graph('import { foo } from "./foo.ts"', { modules, typescript: true })
  assert.deepStrictEqual(result.order, ["./foo.ts", "entry"])
})

test("typescript: graph tells a typescript file by its extension", () => {
  const result = graph("let foo: Bar", { entry: "entry.ts" })
  assert.strictEqual(result.modules.get("entry.ts").tree.type, "Program")
})

test("typescript: graph reads a tsx file with jsx", () => {
  const modules = { "./foo.tsx": "export const foo = (bar: Baz) => <div>{bar}</div>" }
  const result = graph('import { foo } from "./foo.tsx"', { modules })
  assert.deepStrictEqual(result.order, ["./foo.tsx", "entry"])
})

for (const [specifier, id] of [["./foo", "./foo.ts"], ["./foo", "./foo.tsx"], ["./foo", "./foo/index.ts"], ["./foo.js", "./foo.ts"], ["./foo.jsx", "./foo.tsx"], ["./foo.mjs", "./foo.mts"]]) {
  test(`typescript: graph resolves ${specifier} to ${id}`, () => {
    const result = graph(`import "${specifier}"`, { modules: { [id]: "let bar: Baz" } })
    assert.deepStrictEqual(result.order, [id, "entry"])
  })
}

test("typescript: graph prefers a javascript file that exists", () => {
  const modules = { "./foo.js": "", "./foo.ts": "" }
  const result = graph('import "./foo.js"', { modules })
  assert.deepStrictEqual(result.order, ["./foo.js", "entry"])
})

for (const source of [
  'import type { Foo } from "./foo"',
  'import type Foo from "./foo"',
  'import type * as Foo from "./foo"',
  'import { type Foo, type Bar } from "./foo"',
  'export type { Foo } from "./foo"',
  'export type * from "./foo"',
  'export { type Foo } from "./foo"',
]) {
  test(`typescript: graph does not depend on ${source}`, () => {
    const result = graph(source, { typescript: true, modules: {} })
    assert.deepStrictEqual(result.order, ["entry"])
    assert.deepStrictEqual(result.missing, [])
    assert.deepStrictEqual(result.externals, [])
  })
}

test("typescript: graph depends on an import that mixes a type and a value", () => {
  const modules = { "./foo.ts": "export const bar = 1; export type Baz = string" }
  const result = graph('import { bar, type Baz } from "./foo"', { typescript: true, modules })
  assert.deepStrictEqual(result.order, ["./foo.ts", "entry"])
})

test("typescript: bundle joins typed values", () => {
  assert.strictEqual(
    run({ entry: 'import { foo } from "./foo"; console.log(foo)', "./foo.ts": "export const foo: number = 1" }),
    "const foo: number = 1; console.log(foo);"
  )
})

test("typescript: bundle joins an exported interface", () => {
  assert.strictEqual(
    run({ entry: 'import { foo, type Bar } from "./foo"; let baz: Bar = foo', "./foo.ts": "export interface Bar {}\nexport const foo = {}" }),
    "interface Bar {} const foo = {}; let baz: Bar = foo;"
  )
})

test("typescript: bundle joins a type alias imported with import type", () => {
  assert.strictEqual(
    run({ entry: 'import { foo } from "./foo"; import type { Bar } from "./foo"; let baz: Bar = foo', "./foo.ts": "export type Bar = number\nexport const foo = 1" }),
    "type Bar = number; const foo = 1; let baz: Bar = foo;"
  )
})

test("typescript: bundle renames a type that collides", () => {
  assert.strictEqual(
    run({ entry: 'import { foo } from "./foo"; type Bar = string; let baz: Bar = foo', "./foo.ts": "type Bar = number\nexport const foo: Bar = 1" }),
    "type Bar = number; const foo: Bar = 1; type Bar$1 = string; let baz: Bar$1 = foo;"
  )
})

test("typescript: bundle links a type imported under another name", () => {
  assert.strictEqual(
    run({ entry: 'import { foo, type Bar as Qux } from "./foo"; let baz: Qux = foo', "./foo.ts": "export type Bar = number\nexport const foo = 1" }),
    "type Bar = number; const foo = 1; let baz: Bar = foo;"
  )
})

test("typescript: bundle joins an exported enum", () => {
  assert.strictEqual(
    run({ entry: 'import { Foo } from "./foo"; console.log(Foo.Bar)', "./foo.ts": "export enum Foo { Bar }" }),
    "enum Foo { Bar } console.log(Foo.Bar);"
  )
})

test("typescript: bundle joins an exported namespace", () => {
  assert.strictEqual(
    run({ entry: 'import { Foo } from "./foo"; console.log(Foo.bar)', "./foo.ts": "export namespace Foo { export const bar = 1 }" }),
    "namespace Foo { export const bar = 1; } console.log(Foo.bar);"
  )
})

test("typescript: bundle joins an exported function with overloads", () => {
  assert.strictEqual(
    run({ entry: 'import { foo } from "./foo"; foo()', "./foo.ts": "export function foo (): void\nexport function foo () {}" }),
    "function foo(): void; function foo() {} foo();"
  )
})

test("typescript: bundle keeps a type import from a package", () => {
  assert.strictEqual(
    run({ entry: 'import type { Foo } from "bar"; let baz: Foo' }),
    'import type {Foo} from "bar"; let baz: Foo;'
  )
})

test("typescript: bundle renames a type import from a package that collides", () => {
  assert.strictEqual(
    run({ entry: 'import { qux } from "./qux"; import type { Foo } from "bar"; let baz: Foo = qux', "./qux.ts": "type Foo = number\nexport const qux: Foo = 1" }),
    'import type {Foo as Foo$1} from "bar"; type Foo = number; const qux: Foo = 1; let baz: Foo$1 = qux;'
  )
})

function project (contents) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ast-typescript-")))
  for (const name of Object.keys(contents)) {
    const file = path.join(root, name)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, contents[name])
  }
  test.after(() => fs.rmSync(root, { recursive: true, force: true }))
  return root
}

for (const [specifier, name] of [["./foo", "foo.ts"], ["./foo", "foo.tsx"], ["./foo", "foo/index.ts"], ["./foo.js", "foo.ts"]]) {
  test(`typescript: fs resolves ${specifier} to ${name}`, () => {
    const root = project({ [name]: "" })
    assert.strictEqual(files.resolve(specifier, path.join(root, "entry.ts")), path.join(root, name))
  })
}
