const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const path = require("node:path")
const { metrics } = require("..")

const root = path.join(__dirname, "..")

const limits = { cognitive: 30, cyclomatic: 20, depth: 5 }

const tooComplexAlready = {
  "src/equal.js compare": { cognitive: 37 },
  "src/graph/commonjs.js commonjs": { cognitive: 71, cyclomatic: 35 },
  "src/parse/lexer/identifier.js scanIdentifierSlowCase": { cognitive: 40, cyclomatic: 23 },
  "src/parse/lexer/numeric.js scanNumber": { cognitive: 138, cyclomatic: 50, depth: 6 },
  "src/parse/lexer/regexp.js scanRegularExpression": { cognitive: 52, cyclomatic: 33 },
  "src/parse/lexer/scan.js scanSingleToken": { cognitive: 232, cyclomatic: 99, depth: 6 },
  "src/parse/lexer/string.js parseEscape": { cognitive: 42, cyclomatic: 40 },
  "src/parse/lexer/template.js scanTemplate": { cognitive: 48, cyclomatic: 24 },
  "src/parse/parseSource.js parseStatementListItem": { cyclomatic: 23 },
  "src/parse/parseSource.js parseStatement": { cyclomatic: 21 },
  "src/parse/parseSource.js parseForStatement": { cognitive: 147, cyclomatic: 72, depth: 7 },
  "src/parse/parseSource.js parseImportDeclaration": { cognitive: 56, cyclomatic: 31, depth: 6 },
  "src/parse/parseSource.js parseExportDeclaration": { cognitive: 102, cyclomatic: 57 },
  "src/parse/parseSource.js parseMemberOrUpdateExpression": { cognitive: 44, cyclomatic: 25 },
  "src/parse/parseSource.js parsePrimaryExpression": { cognitive: 39, cyclomatic: 54 },
  "src/parse/parseSource.js parseFunctionDeclaration": { cognitive: 42, cyclomatic: 23 },
  "src/parse/parseSource.js parseArrayExpressionOrPattern": { cognitive: 172, cyclomatic: 51, depth: 6 },
  "src/parse/parseSource.js parseSpreadOrRestElement": { cognitive: 90, cyclomatic: 41 },
  "src/parse/parseSource.js parseParenthesizedExpression": { cognitive: 125, cyclomatic: 61 },
  "src/parse/parseSource.js parseArrowFunctionExpression": { cognitive: 36, cyclomatic: 27 },
  "src/parse/parseSource.js parseAsyncArrowOrCallExpression": { cognitive: 96, cyclomatic: 44 },
  "src/parse/parseSource.js parseClassDeclaration": { cognitive: 33, cyclomatic: 21 },
  "src/parse/parseSource.js parseClassElementList": { cognitive: 111, cyclomatic: 64 },
  "src/parse/typescript/declarations.js parseClassMember": { cognitive: 66, cyclomatic: 52 },
  "src/parse/typescript/expressions.js canFollowTypeArguments": { cyclomatic: 25 },
  "src/parse/typescript/types.js parsePrimaryType": { cyclomatic: 25 },
  "src/template/index.js toAST": { cognitive: 50, cyclomatic: 30 },
}

function filesIn(directory) {
  return fs
    .readdirSync(path.join(root, directory), { recursive: true })
    .map((name) => path.posix.join(directory, name.split(path.sep).join("/")))
    .filter((file) => file.endsWith(".js"))
}

function functionsIn(file) {
  const source = fs.readFileSync(path.join(root, file), "utf8")
  return metrics(source, { functions: true }).functions.map(({ name, complexity, depth }) => ({
    id: `${file} ${name}`,
    scores: { ...complexity, depth },
  }))
}

function scoresOverLimits(functions) {
  const found = {}
  for (const { id, scores } of functions) {
    for (const [measure, limit] of Object.entries(limits)) {
      if (scores[measure] <= limit) continue
      found[id] ??= {}
      found[id][measure] = Math.max(found[id][measure] ?? 0, scores[measure])
    }
  }
  return found
}

const found = scoresOverLimits(["index.js", "fs.js", ...filesIn("src")].flatMap(functionsIn))

test("complexity: no function goes over the limits or gets more complex than it was", () => {
  const worse = Object.entries(found).flatMap(([id, scores]) =>
    Object.entries(scores)
      .filter(([measure, score]) => score > (tooComplexAlready[id]?.[measure] ?? limits[measure]))
      .map(([measure, score]) => `${id}: ${measure} ${score}`)
  )
  assert.deepStrictEqual(worse, [])
})

test("complexity: the list of exceptions is lowered when a function gets simpler", () => {
  const outdated = Object.entries(tooComplexAlready).flatMap(([id, scores]) =>
    Object.entries(scores)
      .filter(([measure, score]) => score > (found[id]?.[measure] ?? 0))
      .map(([measure]) => `${id}: ${measure} is now ${found[id]?.[measure] ?? "within the limit"}`)
  )
  assert.deepStrictEqual(outdated, [])
})
