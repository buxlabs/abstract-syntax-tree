const test = require("node:test")
const assert = require("node:assert")
const { parse, find, first, last, has, count, match, each, reduce, equal } = require("../../..")

const tree = parse(`
  interface Foo { bar: Baz }
  type Qux = { quux: Corge }
  enum Grault { Garply }
  function waldo<Fred> (plugh: Fred): void {}
`, { typescript: true })

test("typescript: find takes a type of a node", () => {
  assert.strictEqual(find(tree, "TSTypeReference").length, 3)
})

test("typescript: find takes an attribute", () => {
  assert.strictEqual(find(tree, 'TSTypeReference[typeName.name="Corge"]').length, 1)
})

test("typescript: find takes an object", () => {
  assert.strictEqual(find(tree, { type: "TSEnumMember" }).length, 1)
})

test("typescript: find takes a relation", () => {
  assert.strictEqual(find(tree, "TSInterfaceDeclaration TSTypeReference").length, 1)
  assert.strictEqual(find(tree, "TSInterfaceBody > TSPropertySignature").length, 1)
})

test("typescript: first and last find types", () => {
  assert.strictEqual(first(tree, "TSTypeReference").typeName.name, "Baz")
  assert.strictEqual(last(tree, "TSTypeReference").typeName.name, "Fred")
})

test("typescript: has and count know types", () => {
  assert.ok(has(tree, "TSVoidKeyword"))
  assert.strictEqual(count(tree, "TSTypeParameter"), 1)
})

test("typescript: each visits types", () => {
  const names = []
  each(tree, "TSTypeReference", (node) => names.push(node.typeName.name))
  assert.deepStrictEqual(names, ["Baz", "Corge", "Fred"])
})

test("typescript: reduce visits types", () => {
  const total = reduce(tree, (sum, node) => node.type.endsWith("Keyword") ? sum + 1 : sum, 0)
  assert.strictEqual(total, 1)
})

test("typescript: match tells a type by a selector", () => {
  assert.ok(match(first(tree, "TSVoidKeyword"), "TSVoidKeyword"))
})

test("typescript: equal compares a type", () => {
  assert.ok(equal(first(tree, "TSTypeReference"), { typeName: { name: "Baz" } }))
  assert.ok(!equal(first(tree, "TSTypeReference"), { typeName: { name: "Qux" } }))
})

test("typescript: a type literal is not an expression", () => {
  assert.strictEqual(find(tree, "TSTypeLiteral:expression").length, 0)
})

test("typescript: a declaration of type parameters is not a statement", () => {
  assert.strictEqual(find(tree, "TSTypeParameterDeclaration:statement").length, 0)
  assert.strictEqual(find(tree, "TSTypeParameterDeclaration:declaration").length, 0)
})

test("typescript: a call signature is not a statement", () => {
  const signatures = parse("interface Foo { (): void; new (): Bar }", { typescript: true })
  assert.strictEqual(find(signatures, ":declaration").length, 1)
})

test("typescript: declarations of types are statements", () => {
  assert.strictEqual(find(tree, "Program > :statement").length, 4)
})

test("typescript: a declared function is a statement", () => {
  const declared = parse("declare function foo (): void", { typescript: true })
  assert.strictEqual(find(declared, "Program > :declaration").length, 1)
})
