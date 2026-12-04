const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const path = require("node:path")
const { parse, generate } = require("../..")

const root = path.join(__dirname, "../..")

const files = ["index.js", "fs.js"].concat(
  ["src", "test"].flatMap((directory) =>
    fs
      .readdirSync(path.join(root, directory), { recursive: true })
      .filter((name) => name.endsWith(".js"))
      .map((name) => path.join(directory, name))
  )
)

test("roundtrip: the sources and tests of the library are covered", () => {
  assert.ok(files.includes(path.join("src", "traverse", "index.js")))
  assert.ok(files.includes(path.join("test", "parse", "roundtrip.js")))
})

test("roundtrip: generated code parses back to the same tree", () => {
  for (const file of files) {
    const tree = parse(fs.readFileSync(path.join(root, file), "utf8"), { next: true })
    assert.deepStrictEqual(parse(generate(tree), { next: true }), tree, file)
  }
})

test("roundtrip: code generated with preserved parentheses means the same", () => {
  for (const file of files) {
    const source = fs.readFileSync(path.join(root, file), "utf8")
    const preserved = parse(source, { next: true, preserveParens: true })
    assert.deepStrictEqual(
      parse(generate(preserved), { next: true }),
      parse(source, { next: true }),
      file
    )
  }
})
