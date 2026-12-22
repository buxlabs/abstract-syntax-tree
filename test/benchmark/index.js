const path = require("node:path")
const fs = require("node:fs")
const os = require("node:os")
const { execFileSync } = require("node:child_process")

const root = path.resolve(process.env.BENCHMARK_ROOT || path.join(__dirname, "../.."))
const library = require(root)
const { parse, generate, walk, find, scope, bundle, metrics } = library

const corpora = {
  small: "src/remove.js",
  medium: "src/generate/expressions.js",
  large: "src/parse/parseSource.js",
}

const base = "1a4c928"
const read = (file) =>
  execFileSync("git", ["show", `${base}:${file}`], { cwd: path.join(__dirname, "../.."), encoding: "utf8", maxBuffer: 1 << 28 })

function median(values) {
  const sorted = [...values].sort((left, right) => left - right)
  return sorted[Math.floor(sorted.length / 2)]
}

function time(run, samples, batch) {
  for (let index = 0; index < batch * 3; index++) run()
  const values = []
  for (let sample = 0; sample < samples; sample++) {
    if (global.gc) global.gc()
    const start = performance.now()
    for (let index = 0; index < batch; index++) run()
    values.push((performance.now() - start) / batch)
  }
  return median(values)
}

function retained(create) {
  if (!global.gc) return null
  const kept = []
  global.gc()
  const before = process.memoryUsage().heapUsed
  for (let index = 0; index < 5; index++) kept.push(create())
  global.gc()
  const after = process.memoryUsage().heapUsed
  return kept.length && (after - before) / kept.length / 1024 / 1024
}

const results = {}

function record(name, value) {
  results[name] = Math.round(value * 1000) / 1000
}

const onlyParsing = process.argv.includes("--parse")

const members = [
  (index) => `a${index}, b: c, d: 1, "e": f, 2: g, [h]: i`,
  (index) => `j: k.l, m: n(), o: p + 1, q: r ? 1 : 2, s: { t${index} }, u: [v]`,
  (index) => `"w": x.y, "z": { a${index}: b }, [c]: [d], [e]: f || g`,
  (index) => `h () {}, get i () { return ${index} }, set i (j) {}, async *k () {}, ...l`,
]

const objects = {
  "object literals": Array.from({ length: 1000 }, (_, index) => `x = { ${members[index % members.length](index)} }`).join("\n"),
  "object patterns": Array.from({ length: 1000 }, (_, index) => `var { a${index}, b: c${index}, d: { e${index} }, "f": g${index} = 1, [h]: i${index}, ...j${index} } = k`).join("\n"),
}

for (const [name, source] of Object.entries(objects)) {
  record(`${name} parse ms`, time(() => parse(source, { next: true }), 15, 20))
}

for (const [size, file] of Object.entries(corpora)) {
  const source = read(file)
  const batch = { small: 200, medium: 40, large: 3 }[size]
  const samples = 15
  const options = { next: true }
  const concrete = { next: true, whitespace: true }
  record(`${size} parse ms`, time(() => parse(source, options), samples, batch))
  record(`${size} parse cst ms`, time(() => parse(source, concrete), samples, batch))
  if (onlyParsing) continue
  const tree = parse(source, options)
  const concreteTree = parse(source, concrete)
  record(`${size} generate ms`, time(() => generate(tree), samples, batch))
  record(`${size} generate cst ms`, time(() => generate(concreteTree), samples, batch))
  record(`${size} walk ms`, time(() => walk(tree, () => {}), samples, batch))
  record(`${size} find ms`, time(() => find(tree, "Identifier"), samples, batch))
  record(`${size} scope ms`, time(() => scope(tree), samples, batch))
  record(`${size} metrics ms`, time(() => metrics(tree), samples, batch))
  if (size === "large") {
    const memory = retained(() => parse(source, options))
    const concreteMemory = retained(() => parse(source, concrete))
    if (memory !== null) {
      record("large tree MB", memory)
      record("large cst MB", concreteMemory)
    }
  }
}

if (!onlyParsing) {
  const modules = {
    "./foo.js": "import { bar } from './bar.js'\nexport const foo = (baz) => baz + bar\n".concat(
      Array.from({ length: 300 }, (_, index) => `export function foo${index} (baz) { return baz + ${index} }\n`).join("")
    ),
    "./bar.js": "export const bar = 1\n",
  }
  const entry = "import { foo } from './foo.js'\nimport { bar } from './bar.js'\nconsole.log(foo(bar))\n"
  record("bundle ms", time(() => bundle(entry, { modules }), 15, 10))
}

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(results))
} else {
  const file = path.join(__dirname, "baseline.json")
  if (process.argv.includes("--save")) {
    const environment = { node: process.version, machine: os.cpus()[0].model, commit: base }
    fs.writeFileSync(file, JSON.stringify({ environment, results }, null, 2) + "\n")
  }
  const baseline = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).results : {}
  for (const [name, value] of Object.entries(results)) {
    const before = baseline[name]
    const change = before ? `${before}  ${value}  ${(((value - before) / before) * 100).toFixed(1)}%` : `${value}`
    console.log(name.padEnd(26), change)
  }
}
