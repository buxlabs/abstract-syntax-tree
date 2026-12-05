const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")
const catalog = require("../../whitespace/catalog")

const options = { ...catalog.options, whitespace: true, ranges: true }

for (const [label, [text, shapes]] of Object.entries(catalog.cases)) {
  const source = catalog.numbered(text)

  test(`parse: describes the spacing of ${label}`, () => {
    const nodes = catalog.nodesOf(parse(source, options))
    for (const [type, shape] of Object.entries(catalog.shapesOf(text, shapes))) {
      const found = nodes.filter((node) => node.type === type).map((node) => catalog.render(node.spacing))
      assert.deepStrictEqual(found, catalog.expected(text, [shape].flat()), type)
    }
  })

  test(`parse: gives spacing only to the nodes of ${label} that have gaps`, () => {
    for (const node of catalog.nodesOf(parse(source, options))) {
      const expected = catalog.typesWithoutSpacing.includes(node.type) ? "undefined" : "object"
      assert.strictEqual(typeof node.spacing, expected, node.type)
    }
  })

  test(`parse: reads the same tree with the spacing of ${label}`, () => {
    const plain = parse(source, { ...catalog.options, raw: true, ranges: true })
    assert.deepStrictEqual(catalog.withoutSpacing(parse(source, options)), plain)
  })
}
