const test = require("node:test")
const assert = require("node:assert")
const { parse, generate, walk, traverse, replace, remove } = require("../../..")

const options = { typescript: true }
const concrete = { typescript: true, whitespace: true }

test("typescript: walk visits types in source order", () => {
  const types = []
  walk(parse("let foo: Bar<Baz> = qux as Quux", options), (node) => {
    types.push(node.type === "Identifier" ? node.name : node.type)
  })
  assert.deepStrictEqual(types, [
    "Program",
    "VariableDeclaration",
    "VariableDeclarator",
    "foo",
    "TSTypeAnnotation",
    "TSTypeReference",
    "Bar",
    "TSTypeParameterInstantiation",
    "TSTypeReference",
    "Baz",
    "TSAsExpression",
    "qux",
    "TSTypeReference",
    "Quux",
  ])
})

test("typescript: walk visits type parameters before parameters and the return type before the body", () => {
  const names = []
  walk(parse("function foo<Bar> (baz: Qux): Quux { corge }", options), (node) => {
    if (node.type === "Identifier") names.push(node.name)
  })
  assert.deepStrictEqual(names, ["foo", "Bar", "baz", "Qux", "Quux", "corge"])
})

test("typescript: walk visits the members of an interface", () => {
  const names = []
  walk(parse("interface Foo extends Bar { baz: Qux; quux (corge: Grault): Garply }", options), (node) => {
    if (node.type === "Identifier") names.push(node.name)
  })
  assert.deepStrictEqual(names, ["Foo", "Bar", "baz", "Qux", "quux", "corge", "Grault", "Garply"])
})

test("typescript: traverse enters and leaves type nodes", () => {
  const entered = []
  const left = []
  traverse(parse("type Foo = Bar | Baz", options), {
    enter (node) { entered.push(node.type) },
    leave (node) { left.push(node.type) },
  })
  assert.ok(entered.includes("TSUnionType"))
  assert.deepStrictEqual([...entered].sort(), [...left].sort())
})

test("typescript: replace changes a type", () => {
  const tree = parse("let foo: Bar", options)
  replace(tree, (node) => node.type === "TSTypeReference" ? { type: "TSStringKeyword" } : node)
  assert.strictEqual(generate(tree), "let foo: string;\n")
})

test("typescript: replace changes a type in a concrete syntax tree", () => {
  const tree = parse("let   foo :  Bar  // baz", concrete)
  replace(tree, (node) => node.type === "TSTypeReference" ? { type: "TSStringKeyword" } : node)
  assert.strictEqual(generate(tree), "let   foo :  string  // baz")
})

test("typescript: remove takes out a declaration of a type", () => {
  const tree = parse("interface Foo {}\nlet bar", options)
  remove(tree, "TSInterfaceDeclaration")
  assert.strictEqual(generate(tree), "let bar;\n")
})

test("typescript: remove takes out a member of a union", () => {
  const tree = parse("type Foo = Bar | Baz | Qux", options)
  remove(tree, 'TSTypeReference[typeName.name="Baz"]')
  assert.strictEqual(generate(tree), "type Foo = Bar | Qux;\n")
})

test("typescript: remove takes out a type annotation", () => {
  const tree = parse("let foo: Bar = 1", options)
  remove(tree, "TSTypeAnnotation")
  assert.strictEqual(generate(tree), "let foo = 1;\n")
})

test("typescript: remove takes out a type annotation from a concrete syntax tree", () => {
  const tree = parse("let   foo: Bar =  1", concrete)
  remove(tree, "TSTypeAnnotation")
  assert.strictEqual(generate(tree), "let   foo =  1")
})
