const path = require("node:path")
const fs = require("node:fs")
const { createHash } = require("node:crypto")
const { execFileSync } = require("node:child_process")
const { parse, generate } = require("../..")

const cwd = path.join(__dirname, "../..")
const base = "1a4c928"
const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 1 << 28 })
const files = git("ls-tree", "-r", "--name-only", base, "index.js", "fs.js", "src", "test")
  .split("\n")
  .filter((file) => file.endsWith(".js") && !file.endsWith(".d.ts"))

const serialize = (tree) =>
  JSON.stringify(tree, (key, value) => (typeof value === "bigint" || value instanceof RegExp ? String(value) : value))

const hashes = { tree: createHash("sha256"), code: createHash("sha256"), cst: createHash("sha256") }
for (const file of files) {
  const source = git("show", `${base}:${file}`)
  const tree = parse(source, { next: true, loc: true, ranges: true })
  hashes.tree.update(serialize(tree))
  hashes.code.update(generate(tree))
  hashes.cst.update(serialize(parse(source, { next: true, jsx: true, whitespace: true })))
}

const result = { files: files.length }
for (const [name, hash] of Object.entries(hashes)) result[name] = hash.digest("hex")

const file = path.join(__dirname, "hashes.json")
if (process.argv.includes("--save")) fs.writeFileSync(file, JSON.stringify(result, null, 2) + "\n")
const expected = JSON.parse(fs.readFileSync(file, "utf8"))
let same = true
for (const [name, value] of Object.entries(result)) {
  const matches = expected[name] === value
  same &&= matches
  console.log(name.padEnd(6), matches ? "identical" : `DIFFERENT ${value}`)
}
process.exitCode = same ? 0 : 1
