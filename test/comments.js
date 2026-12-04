const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const path = require("node:path")
const AbstractSyntaxTree = require("..")

const root = path.join(__dirname, "..")

function filesIn(directory) {
  return fs
    .readdirSync(path.join(root, directory), { recursive: true })
    .map((name) => path.join(directory, name))
    .filter((file) => /\.m?js$/.test(file))
}

function isAllowed(comment) {
  return comment.value.trim().startsWith("node:coverage")
}

function commentsIn(file) {
  const comments = []
  AbstractSyntaxTree.parse(fs.readFileSync(path.join(root, file), "utf8"), {
    next: true,
    jsx: true,
    loc: true,
    onComment: (type, value, start, end, location) => {
      comments.push({ value, line: location.start.line })
    },
  })
  return comments
    .filter((comment) => !isAllowed(comment))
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
  assert.ok(files.includes(path.join("src", "traverse", "index.js")))
  assert.deepStrictEqual(files.flatMap(commentsIn), [])
})

test("comments: no type declaration file has them", () => {
  assert.deepStrictEqual(["index.d.ts", "fs.d.ts"].flatMap(commentsInDeclarations), [])
})
