const test = require("node:test")
const assert = require("node:assert")
const { parse, generate, first } = require("../../..")

function change(source, callback) {
  const tree = parse(source, { typescript: true, whitespace: true })
  callback(tree)
  return generate(tree)
}

const reference = (name) => ({ type: "TSTypeReference", typeName: { type: "Identifier", name } })
const annotation = (name) => ({ type: "TSTypeAnnotation", typeAnnotation: reference(name) })

const cases = [
  [
    "a renamed type reference",
    "let  foo :  Bar  // baz",
    (tree) => { first(tree, "TSTypeReference").typeName.name = "Qux" },
    "let  foo :  Qux  // baz",
  ],
  [
    "a replaced type",
    "let  foo :  /* bar */ Baz  =  1",
    (tree) => { first(tree, "TSTypeAnnotation").typeAnnotation = { type: "TSStringKeyword" } },
    "let  foo :  /* bar */ string  =  1",
  ],
  [
    "a member added to a union",
    "type Foo  =  Bar  |  Baz",
    (tree) => { first(tree, "TSUnionType").types.push(reference("Qux")) },
    "type Foo  =  Bar  |  Baz| Qux",
  ],
  [
    "a type argument added",
    "foo <  Bar  > ( baz )",
    (tree) => { first(tree, "TSTypeParameterInstantiation").params.push(reference("Qux")) },
    "foo <  Bar, Qux  > ( baz )",
  ],
  [
    "a return type added",
    "function  foo ( bar )  { return bar }",
    (tree) => { first(tree, "FunctionDeclaration").returnType = annotation("Baz") },
    "function  foo ( bar ): Baz  { return bar }",
  ],
  [
    "a renamed interface",
    "interface   Foo { bar :  Baz }",
    (tree) => { tree.body[0].id.name = "Qux" },
    "interface   Qux { bar :  Baz }",
  ],
  [
    "a renamed enum member",
    "enum Foo {  Bar  =  1 , Baz }",
    (tree) => { first(tree, "TSEnumMember").id.name = "Qux" },
    "enum Foo {  Qux  =  1 , Baz }",
  ],
]

for (const [name, source, callback, expected] of cases) {
  test(`typescript: keeps the formatting around ${name}`, () => {
    assert.strictEqual(change(source, callback), expected)
  })
}

for (const source of [
  'import { type /*x*/Foo } from "bar"',
  'import { type /*x*/Foo /*y*/ as /*z*/ Bar } from "bar"',
  'export { type /*x*/Foo } from "bar"',
  'export { type /*x*/Foo /*y*/ as /*z*/ Bar } from "bar"',
]) {
  test(`typescript: keeps comments after type in ${source}`, () => {
    assert.strictEqual(change(source, () => {}), source)
  })
}
