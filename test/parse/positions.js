const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const path = require("node:path")
const { parse } = require("../..")

const root = path.join(__dirname, "../..")

const files = ["index.js", "fs.js"].concat(
  fs
    .readdirSync(path.join(root, "src"), { recursive: true })
    .filter((name) => name.endsWith(".js"))
    .map((name) => path.join("src", name))
)

function childrenOf(node) {
  return Object.values(node)
    .flat()
    .filter((child) => typeof child?.type === "string")
}

function nodesOf(node) {
  return [node, ...childrenOf(node).flatMap(nodesOf)]
}

function lineStartsOf(source) {
  return [0, ...[...source.matchAll(/\n/g)].map((match) => match.index + 1)]
}

const trees = files.map((file) => {
  const source = fs.readFileSync(path.join(root, file), "utf8")
  const tree = parse(source, { ranges: true, loc: true, next: true })
  return { file, source, nodes: nodesOf(tree) }
})

test("positions: the sources of the library are covered", () => {
  assert.ok(files.includes(path.join("src", "traverse", "index.js")))
})

test("positions: range repeats start and end", () => {
  for (const { file, nodes } of trees) {
    for (const node of nodes) {
      assert.deepStrictEqual(node.range, [node.start, node.end], file)
      assert.ok(node.start <= node.end, file)
    }
  }
})

test("positions: every node holds its children", () => {
  for (const { file, nodes } of trees) {
    for (const node of nodes) {
      for (const child of childrenOf(node)) {
        assert.ok(node.start <= child.start && child.end <= node.end, `${file}:${child.start}`)
      }
    }
  }
})

test("positions: list items follow each other", () => {
  for (const { file, nodes } of trees) {
    for (const node of nodes) {
      for (const list of Object.values(node).filter(Array.isArray)) {
        const items = list.filter((item) => typeof item?.type === "string")
        for (let index = 1; index < items.length; index++) {
          assert.ok(items[index - 1].end <= items[index].start, `${file}:${items[index].start}`)
        }
      }
    }
  }
})

test("positions: an identifier spans its name", () => {
  for (const { file, source, nodes } of trees) {
    for (const node of nodes.filter((node) => node.type === "Identifier")) {
      assert.strictEqual(source.slice(node.start, node.end), node.name, file)
    }
  }
})

test("positions: lines and columns agree with offsets", () => {
  for (const { file, source, nodes } of trees) {
    const lines = lineStartsOf(source)
    const offset = ({ line, column }) => lines[line - 1] + column
    for (const node of nodes) {
      assert.deepStrictEqual(
        [offset(node.loc.start), offset(node.loc.end)],
        node.range,
        file
      )
    }
  }
})
