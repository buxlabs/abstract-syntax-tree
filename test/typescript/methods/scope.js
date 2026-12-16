const test = require("node:test")
const assert = require("node:assert")
const { parse, scope } = require("../../..")

const analyze = (source) => scope(parse(source, { typescript: true }))
const names = (list) => list.map((item) => item.name)
const child = (parent, type) => parent.children.find((item) => item.type === type)

test("typescript: scope keeps a type alias apart from values", () => {
  const root = analyze("type Foo = Bar")
  assert.deepStrictEqual(names(root.bindings), [])
  assert.deepStrictEqual(names(root.typeBindings), ["Foo"])
  assert.strictEqual(root.getTypeBinding("Foo").kind, "type")
})

test("typescript: scope keeps an interface apart from values", () => {
  const root = analyze("interface Foo {}")
  assert.deepStrictEqual(names(root.bindings), [])
  assert.strictEqual(root.getTypeBinding("Foo").kind, "interface")
})

test("typescript: scope has no type bindings for javascript", () => {
  const root = analyze("let foo = 1")
  assert.deepStrictEqual(root.typeBindings, [])
  assert.deepStrictEqual(root.typeGlobals, [])
})

test("typescript: scope resolves a type reference to a type", () => {
  const root = analyze("type Foo = string\nlet bar: Foo")
  assert.strictEqual(root.getTypeBinding("Foo").references.length, 1)
  assert.strictEqual(root.getTypeBinding("Foo").references[0].space, "type")
})

test("typescript: scope resolves a type reference before the declaration", () => {
  const root = analyze("let bar: Foo\ninterface Foo {}")
  assert.strictEqual(root.getTypeBinding("Foo").references.length, 1)
})

test("typescript: scope does not resolve a type reference to a variable", () => {
  const root = analyze("const Foo = 1\nlet bar: Foo")
  assert.strictEqual(root.getBinding("Foo").references.length, 0)
  assert.deepStrictEqual(names(root.typeGlobals), ["Foo"])
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope does not resolve a value reference to a type", () => {
  const root = analyze("type Foo = string\nFoo")
  assert.strictEqual(root.getTypeBinding("Foo").references.length, 0)
  assert.deepStrictEqual(names(root.globals), ["Foo"])
})

test("typescript: scope allows a type and a value of the same name", () => {
  const root = analyze("type Foo = string\nconst Foo = 1\nlet bar: Foo = Foo")
  assert.strictEqual(root.getTypeBinding("Foo").references.length, 1)
  assert.strictEqual(root.getBinding("Foo").references.length, 1)
})

test("typescript: scope resolves typeof to a value", () => {
  const root = analyze("const foo = 1\ntype Bar = typeof foo")
  assert.strictEqual(root.getBinding("foo").references.length, 1)
})

test("typescript: scope resolves the start of a qualified typeof", () => {
  const root = analyze("const foo = {}\ntype Bar = typeof foo.baz.qux")
  assert.strictEqual(root.getBinding("foo").references.length, 1)
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope resolves a class in both spaces", () => {
  const root = analyze("class Foo {}\nlet bar: Foo = new Foo()")
  assert.strictEqual(root.getBinding("Foo").references.length, 2)
  assert.deepStrictEqual(names(root.typeGlobals), [])
})

test("typescript: scope merges an interface into a class declared before it", () => {
  const root = analyze("class Foo {}\ninterface Foo {}")
  assert.strictEqual(root.getBinding("Foo").declarations.length, 2)
  assert.deepStrictEqual(root.typeBindings, [])
})

test("typescript: scope merges interfaces", () => {
  const root = analyze("interface Foo {}\ninterface Foo {}")
  assert.strictEqual(root.getTypeBinding("Foo").declarations.length, 2)
})

test("typescript: scope merges overloads of a function", () => {
  const root = analyze("function foo (): void\nfunction foo (bar: number): void\nfunction foo () {}")
  assert.deepStrictEqual(names(root.bindings), ["foo"])
  assert.strictEqual(root.getBinding("foo").kind, "function")
  assert.strictEqual(root.getBinding("foo").declarations.length, 3)
})

test("typescript: scope gives type parameters of a function to the function", () => {
  const root = analyze("function foo<Bar> (baz: Bar): Bar { let qux: Bar }")
  const inner = child(root, "function")
  assert.deepStrictEqual(names(inner.typeBindings), ["Bar"])
  assert.strictEqual(inner.getTypeBinding("Bar").kind, "type-parameter")
  assert.strictEqual(inner.getTypeBinding("Bar").references.length, 3)
})

test("typescript: scope gives type parameters of an arrow function to the function", () => {
  const root = analyze("let foo = <Bar>(baz: Bar) => baz")
  assert.strictEqual(child(root, "function").getTypeBinding("Bar").references.length, 1)
})

test("typescript: scope gives type parameters of a class to the class", () => {
  const root = analyze("class Foo<Bar> extends Baz<Bar> implements Qux<Bar> { quux: Bar }")
  assert.strictEqual(child(root, "class").getTypeBinding("Bar").references.length, 3)
  assert.deepStrictEqual(names(root.typeGlobals), ["Qux"])
  assert.deepStrictEqual(names(root.globals), ["Baz"])
})

test("typescript: scope gives type parameters of a method to the method", () => {
  const root = analyze("class Foo { bar<Baz> (qux: Baz): Baz { return qux } }")
  const inner = child(child(root, "class"), "function")
  assert.strictEqual(inner.getTypeBinding("Baz").references.length, 2)
})

test("typescript: scope gives type parameters of an interface a scope", () => {
  const root = analyze("interface Foo<Bar> { baz: Bar }")
  assert.strictEqual(child(root, "type").getTypeBinding("Bar").references.length, 1)
  assert.deepStrictEqual(names(root.typeGlobals), [])
})

test("typescript: scope gives type parameters of an alias a scope", () => {
  const root = analyze("type Foo<Bar> = Bar[]")
  assert.strictEqual(child(root, "type").getTypeBinding("Bar").references.length, 1)
})

test("typescript: scope gives type parameters of a function type a scope", () => {
  const root = analyze("let foo: <Bar>(baz: Bar) => Bar")
  assert.strictEqual(child(root, "type").getTypeBinding("Bar").references.length, 2)
  assert.deepStrictEqual(names(root.typeGlobals), [])
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope gives type parameters of a signature a scope", () => {
  const root = analyze("interface Foo { bar<Baz> (qux: Baz): Baz }")
  assert.deepStrictEqual(names(root.typeGlobals), [])
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope resolves a type predicate to a parameter", () => {
  const root = analyze("function foo (bar: unknown): bar is string {}")
  assert.strictEqual(child(root, "function").getBinding("bar").references.length, 1)
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope resolves the parameters of a predicate in a function type", () => {
  const root = analyze("type Foo = (bar: unknown) => bar is string")
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope does not treat the keys of members as references", () => {
  const root = analyze("type Foo = { bar: string; baz (): void; readonly qux?: number }")
  assert.deepStrictEqual(names(root.globals), [])
  assert.deepStrictEqual(names(root.typeGlobals), [])
})

test("typescript: scope treats a computed key of a member as a reference", () => {
  const root = analyze("const bar = 'baz'\ntype Foo = { [bar]: string }")
  assert.strictEqual(root.getBinding("bar").references.length, 1)
})

test("typescript: scope does not treat the name in an index signature as a reference", () => {
  const root = analyze("type Foo = { [bar: string]: number }")
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope does not treat tuple labels as references", () => {
  const root = analyze("type Foo = [bar: string, baz?: number]")
  assert.deepStrictEqual(names(root.globals), [])
  assert.deepStrictEqual(names(root.typeGlobals), [])
})

test("typescript: scope gives the key of a mapped type a scope", () => {
  const root = analyze("type Foo = { [Bar in Baz as Bar]: Bar }")
  assert.deepStrictEqual(names(root.typeGlobals), ["Baz"])
  assert.strictEqual(child(root, "type").getTypeBinding("Bar").references.length, 2)
})

test("typescript: scope gives an inferred type to the conditional type", () => {
  const root = analyze("type Foo = Bar extends Array<infer Baz> ? Baz : never")
  assert.deepStrictEqual(names(root.typeGlobals), ["Bar", "Array"])
})

test("typescript: scope declares an enum in both spaces", () => {
  const root = analyze("enum Foo { Bar }\nlet baz: Foo = Foo.Bar")
  assert.strictEqual(root.getBinding("Foo").kind, "enum")
  assert.strictEqual(root.getBinding("Foo").references.length, 2)
})

test("typescript: scope resolves members of an enum inside the enum", () => {
  const root = analyze("enum Foo { Bar = 1, Baz = Bar }")
  assert.deepStrictEqual(names(root.globals), [])
  assert.strictEqual(child(root, "enum").getBinding("Bar").references.length, 1)
})

test("typescript: scope declares a namespace", () => {
  const root = analyze("namespace Foo { export type Bar = string }\nlet baz: Foo.Bar")
  assert.strictEqual(root.getBinding("Foo").kind, "namespace")
  assert.strictEqual(root.getBinding("Foo").references.length, 1)
  assert.deepStrictEqual(names(root.typeGlobals), [])
})

test("typescript: scope gives a namespace a scope of its own", () => {
  const root = analyze("namespace Foo { var bar = 1 }")
  assert.deepStrictEqual(names(root.bindings), ["Foo"])
  assert.deepStrictEqual(names(child(root, "namespace").bindings), ["bar"])
})

test("typescript: scope declares the first part of a dotted namespace", () => {
  const root = analyze("namespace Foo.Bar {}")
  assert.deepStrictEqual(names(root.bindings), ["Foo"])
})

test("typescript: scope declares nothing for an ambient module", () => {
  const root = analyze('declare module "foo" { export const bar: number }')
  assert.deepStrictEqual(root.bindings, [])
})

test("typescript: scope merges a namespace into a function", () => {
  const root = analyze("function foo () {}\nnamespace foo {}")
  assert.strictEqual(root.getBinding("foo").declarations.length, 2)
})

test("typescript: scope declares a type import", () => {
  const root = analyze('import type { Foo } from "bar"\nlet baz: Foo')
  assert.strictEqual(root.getBinding("Foo").kind, "import")
  assert.strictEqual(root.getBinding("Foo").references.length, 1)
})

test("typescript: scope resolves an import in both spaces", () => {
  const root = analyze('import { Foo } from "bar"\nlet baz: Foo = Foo')
  assert.strictEqual(root.getBinding("Foo").references.length, 2)
})

test("typescript: scope declares an import assignment", () => {
  const root = analyze('import foo = require("bar")\nfoo')
  assert.strictEqual(root.getBinding("foo").kind, "import")
})

test("typescript: scope resolves the start of an aliased name", () => {
  const root = analyze("namespace Foo { export const bar = 1 }\nimport baz = Foo.bar")
  assert.strictEqual(root.getBinding("Foo").references.length, 1)
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope resolves an export of a type", () => {
  const root = analyze("interface Foo {}\nexport { Foo }")
  assert.strictEqual(root.getTypeBinding("Foo").references.length, 1)
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope resolves a type export", () => {
  const root = analyze("type Foo = string\nexport type { Foo }")
  assert.strictEqual(root.getTypeBinding("Foo").references.length, 1)
})

test("typescript: scope resolves an export assignment", () => {
  const root = analyze("const foo = 1\nexport = foo")
  assert.strictEqual(root.getBinding("foo").references.length, 1)
})

test("typescript: scope does not treat a namespace export as a reference", () => {
  const root = analyze("export as namespace Foo")
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope does not treat as const as a reference", () => {
  const root = analyze("let foo = 1 as const")
  assert.deepStrictEqual(names(root.typeGlobals), [])
})

test("typescript: scope does not declare the this parameter", () => {
  const root = analyze("function foo (this: Bar, baz: Qux) {}")
  assert.deepStrictEqual(names(child(root, "function").bindings), ["arguments", "baz"])
})

test("typescript: scope declares a parameter property", () => {
  const root = analyze("class Foo { constructor (private bar: Baz = qux) { bar } }")
  const inner = child(child(root, "class"), "function")
  assert.strictEqual(inner.getBinding("bar").kind, "param")
  assert.strictEqual(inner.getBinding("bar").references.length, 1)
  assert.deepStrictEqual(names(root.globals), ["qux"])
  assert.deepStrictEqual(names(root.typeGlobals), ["Baz"])
})

test("typescript: scope resolves decorators of parameters", () => {
  const root = analyze("import { foo } from 'bar'\nclass Baz { qux (@foo quux) {} }")
  assert.strictEqual(root.getBinding("foo").references.length, 1)
})

test("typescript: scope reads annotations of patterns", () => {
  const root = analyze("let { foo }: Bar = baz\nfunction qux ([quux]: Corge, ...grault: Garply[]) {}")
  assert.deepStrictEqual(names(root.typeGlobals), ["Bar", "Corge", "Garply"])
  assert.deepStrictEqual(names(root.globals), ["baz"])
})

test("typescript: scope reads the annotation of a catch parameter", () => {
  const root = analyze("type Foo = unknown\ntry {} catch (bar: Foo) {}")
  assert.strictEqual(root.getTypeBinding("Foo").references.length, 1)
})

test("typescript: scope reads annotations of class fields", () => {
  const root = analyze("abstract class Foo { bar: Baz; abstract qux: Quux; accessor corge: Grault }")
  assert.deepStrictEqual(names(root.typeGlobals), ["Baz", "Quux", "Grault"])
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope does not treat the keys of abstract methods as references", () => {
  const root = analyze("abstract class Foo { abstract bar (baz: Qux): void }")
  assert.deepStrictEqual(names(root.globals), [])
  assert.deepStrictEqual(names(root.typeGlobals), ["Qux"])
})

test("typescript: scope does not treat an index signature of a class as a reference", () => {
  const root = analyze("class Foo { [bar: string]: Baz }")
  assert.deepStrictEqual(names(root.globals), [])
  assert.deepStrictEqual(names(root.typeGlobals), ["Baz"])
})

test("typescript: scope reads type arguments of calls", () => {
  const root = analyze("foo<Bar>()\nnew baz<Qux>()")
  assert.deepStrictEqual(names(root.typeGlobals), ["Bar", "Qux"])
})

test("typescript: scope reads an import type without a reference to the qualifier", () => {
  const root = analyze('type Foo = import("bar").Baz<Qux>')
  assert.deepStrictEqual(names(root.typeGlobals), ["Qux"])
  assert.deepStrictEqual(names(root.globals), [])
})

test("typescript: scope finds the reference of an identifier in a type", () => {
  const tree = parse("type Foo = string\nlet bar: Foo", { typescript: true })
  const root = scope(tree)
  const identifier = tree.body[1].declarations[0].id.typeAnnotation.typeAnnotation.typeName
  assert.strictEqual(root.getReference(identifier).binding, root.getTypeBinding("Foo"))
})
