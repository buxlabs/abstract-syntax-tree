const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const path = require("node:path")
const { parse } = require("../../..")
const { parseSource } = require("../../../src/parse/parseSource")
const catalog = require("../../whitespace/catalog")

const root = path.join(__dirname, "../../..")

const files = ["index.js", "fs.js"].concat(
  fs
    .readdirSync(path.join(root, "src"), { recursive: true })
    .filter((name) => name.endsWith(".js"))
    .map((name) => path.join("src", name))
)

const cases = Object.entries(catalog.cases).map(([label, [text]]) => [label, catalog.numbered(text)])

const sources = [...cases, ...files.map((file) => [file, fs.readFileSync(path.join(root, file), "utf8")])]

function isSection(value) {
  return Array.isArray(value) && value.every((item) => item.type === "Whitespace" || item.type === "Comment")
}

function sectionsOf(spacing) {
  return Object.values(spacing).flatMap((value) => {
    if (isSection(value)) return [value]
    return value.flatMap((item) => (isSection(item) ? [item] : sectionsOf(item)))
  })
}

function read(source) {
  const tokens = []
  parseSource(source, { ...catalog.options, preserveParens: true, lexical: true }, tokens)
  const tree = parse(source, { ...catalog.options, whitespace: true, ranges: true })
  const nodes = catalog.nodesOf(tree).filter((node) => node.spacing)
  return { tokens, nodes }
}

function gapsOf(source, tokens) {
  const edges = [{ end: 0 }, ...tokens, { start: source.length }]
  return edges
    .slice(1)
    .map((token, index) => [edges[index].end, token.start])
    .filter(([start, end]) => start < end)
}

function spansOf(nodes) {
  return nodes
    .flatMap((node) => sectionsOf(node.spacing))
    .filter((section) => section.length > 0)
    .map((section) => [section[0].start, section[section.length - 1].end])
    .sort((left, right) => left[0] - right[0])
}

test("parse: the sources of the library are covered by the spacing invariants", () => {
  assert.ok(files.includes(path.join("src", "traverse", "index.js")))
})

test("parse: every gap between tokens is held by exactly one section", () => {
  for (const [label, source] of sources) {
    const { tokens, nodes } = read(source)
    assert.deepStrictEqual(spansOf(nodes), gapsOf(source, tokens), label)
  }
})

test("parse: the nodes of a section follow each other without a break", () => {
  for (const [label, source] of sources) {
    for (const node of read(source).nodes) {
      for (const section of sectionsOf(node.spacing)) {
        section.slice(1).forEach((item, index) => assert.strictEqual(item.start, section[index].end, label))
      }
    }
  }
})

test("parse: a section never holds two whitespace nodes in a row", () => {
  for (const [label, source] of sources) {
    for (const node of read(source).nodes) {
      for (const section of sectionsOf(node.spacing)) {
        section.slice(1).forEach((item, index) => {
          assert.ok(item.type === "Comment" || section[index].type === "Comment", label)
        })
      }
    }
  }
})

test("parse: a section belongs to the innermost node around it", () => {
  for (const [label, source] of cases) {
    const { nodes } = read(source)
    const holds = (node, [start, end]) => node.start <= start && end <= node.end
    const isSmaller = (other, node) => other.end - other.start < node.end - node.start
    for (const node of nodes) {
      for (const span of spansOf([node])) {
        const inner = nodes.filter((other) => isSmaller(other, node) && holds(node, [other.start, other.end]))
        assert.ok(holds(node, span), `${label}: ${node.type} at ${span[0]}`)
        assert.ok(!inner.some((other) => holds(other, span)), `${label}: ${node.type} at ${span[0]}`)
      }
    }
  }
})
