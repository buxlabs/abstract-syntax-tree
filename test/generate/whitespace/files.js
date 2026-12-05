const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const path = require("node:path")
const { parse, generate } = require("../../..")

const root = path.join(__dirname, "../../..")

const files = ["index.js", "fs.js"].concat(
  ["src", "test"].flatMap((directory) =>
    fs
      .readdirSync(path.join(root, directory), { recursive: true })
      .filter((name) => name.endsWith(".js"))
      .map((name) => path.join(directory, name))
  )
)

const options = { next: true, jsx: true, whitespace: true }

test("generate: the sources and tests of the library are covered by the whitespace roundtrip", () => {
  assert.ok(files.includes(path.join("src", "parse", "parseSource.js")))
  assert.ok(files.includes(path.join("test", "generate", "whitespace", "files.js")))
})

for (const file of files) {
  test(`generate: writes ${file} back as it was`, () => {
    const source = fs.readFileSync(path.join(root, file), "utf8")
    assert.strictEqual(generate(parse(source, options)), source)
  })
}

test("generate: writes the files back as they were with windows line endings", () => {
  for (const file of files) {
    const source = fs.readFileSync(path.join(root, file), "utf8").replaceAll("\n", "\r\n")
    assert.strictEqual(generate(parse(source, options)), source, file)
  }
})
