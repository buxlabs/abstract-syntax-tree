const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const path = require("node:path")
const AbstractSyntaxTree = require("..")

const root = path.join(__dirname, "..")
const extensionless = path.join("src", "traverse", "estraverse")

function filesIn(directory) {
  return fs
    .readdirSync(path.join(root, directory), { recursive: true })
    .map((name) => path.join(directory, name))
    .filter((file) => /\.m?js$/.test(file) || file === extensionless)
}

function isAllowed(file, comment) {
  const isDirective = comment.value.trim().startsWith("node:coverage")
  const isLicense = file === extensionless && comment.start === 0 && comment.value.includes("Copyright")
  return isDirective || isLicense
}

function commentsIn(file) {
  const comments = []
  AbstractSyntaxTree.parse(fs.readFileSync(path.join(root, file), "utf8"), {
    next: true,
    jsx: true,
    loc: true,
    onComment: (type, value, start, end, location) => {
      comments.push({ value, start, line: location.start.line })
    },
  })
  return comments
    .filter((comment) => !isAllowed(file, comment))
    .map((comment) => `${file}:${comment.line}`)
}

function commentsInDeclarations(file) {
  const stringOrComment = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g
  const source = fs.readFileSync(path.join(root, file), "utf8")
  return [...source.matchAll(stringOrComment)]
    .filter((match) => match[1] === undefined)
    .map((match) => `${file}:${source.slice(0, match.index).split("\n").length}`)
}

const files = ["index.js", "fs.js", ...["src", "test", "docs"].flatMap(filesIn)]

test("comments: no javascript file of the library has them", () => {
  assert.ok(files.includes(extensionless))
  assert.deepStrictEqual(files.flatMap(commentsIn), [])
})

test("comments: no type declaration file has them", () => {
  assert.deepStrictEqual(["index.d.ts", "fs.d.ts"].flatMap(commentsInDeclarations), [])
})
