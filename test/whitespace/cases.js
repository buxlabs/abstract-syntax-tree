const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../..")
const visitorKeys = require("../../src/traverse/visitorKeys")
const catalog = require("./catalog")

const typesOutsideTheTree = [
  "Whitespace",
  "Comment",
  "ComprehensionBlock",
  "ComprehensionExpression",
  "DirectiveStatement",
  "GeneratorExpression",
  "ModuleSpecifier",
  "WithStatement",
]

const cases = Object.entries(catalog.cases)

function typesOf(text) {
  const tree = parse(catalog.plain(text), { ...catalog.options, ranges: true })
  return catalog.nodesOf(tree).map((node) => node.type)
}

function numbersIn(shape) {
  if (typeof shape === "number") return [shape]
  if (typeof shape === "string") return []
  return Object.values(shape).flatMap(numbersIn)
}

test("whitespace: the cases hold every node type the parser makes", () => {
  const expected = Object.keys(visitorKeys)
    .filter((type) => !typesOutsideTheTree.includes(type) && !type.startsWith("TS"))
    .concat("ImportAttribute")
  const found = new Set(cases.flatMap(([, [text]]) => typesOf(text)))
  assert.deepStrictEqual([...found].sort(), expected.sort())
})

test("whitespace: the cases hold every gap that may not break a line", () => {
  const texts = cases.map(([, [text]]) => text).join(" ")
  for (const word of ["return", "throw", "break", "continue", "yield", "async", "accessor", "using"]) {
    assert.ok(texts.includes(`${word} [sameLine]`), word)
  }
  assert.ok(texts.includes("[sameLine] =>"))
  assert.ok(texts.includes("[sameLine] --"))
})

for (const [label, [text, shapes]] of cases) {
  test(`whitespace: ${label} names a section for every gap`, () => {
    const described = numbersIn(catalog.shapesOf(text, shapes)).sort((left, right) => left - right)
    assert.deepStrictEqual(described, catalog.numbersOf(text))
  })

  test(`whitespace: ${label} names a shape for every node of a type`, () => {
    const types = typesOf(text)
    for (const [type, shape] of Object.entries(catalog.shapesOf(text, shapes))) {
      assert.ok(!catalog.typesWithoutSpacing.includes(type), type)
      assert.strictEqual([shape].flat().length, types.filter((found) => found === type).length, type)
    }
  })

  test(`whitespace: ${label} means the same with anything in its gaps`, () => {
    const tree = parse(catalog.plain(text), catalog.options)
    const sources = [{ label: "numbers", source: catalog.numbered(text) }, ...catalog.variantsOf(text)]
    for (const { label: gap, source } of sources) {
      assert.deepStrictEqual(parse(source, catalog.options), tree, `${gap}: ${JSON.stringify(source)}`)
    }
  })
}
