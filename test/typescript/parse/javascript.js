const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const path = require("node:path")
const { parse } = require("../../..")

const root = path.join(__dirname, "../../..")

const files = ["index.js", "fs.js"].concat(
  ["src", "test"].flatMap((directory) =>
    fs
      .readdirSync(path.join(root, directory), { recursive: true })
      .filter((name) => name.endsWith(".js"))
      .map((name) => path.join(directory, name))
  )
)

for (const file of files) {
  test(`typescript: parses ${file} to the same tree as without the option`, () => {
    const source = fs.readFileSync(path.join(root, file), "utf8")
    assert.deepStrictEqual(parse(source, { typescript: true, next: true }), parse(source, { next: true }))
  })
}
