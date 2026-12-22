const path = require("node:path")
const fs = require("node:fs")
const os = require("node:os")
const { execFileSync } = require("node:child_process")

const root = path.join(__dirname, "../..")

function option(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : process.argv[index + 1]
}

const ref = option("ref", "HEAD")
const directory = option("directory", null)
const rounds = Number(option("rounds", 7))

function checkout() {
  const target = fs.mkdtempSync(path.join(os.tmpdir(), "benchmark-"))
  const archive = execFileSync("git", ["archive", ref, "index.js", "fs.js", "types.json", "package.json", "src"], { cwd: root, maxBuffer: 1 << 28 })
  execFileSync("tar", ["-x", "-C", target], { input: archive })
  return target
}

function measure(target) {
  const flags = ["--expose-gc", path.join(__dirname, "index.js"), "--json", "--parse"]
  return JSON.parse(execFileSync(process.execPath, flags, { env: { ...process.env, BENCHMARK_ROOT: target }, encoding: "utf8" }))
}

function median(values) {
  const sorted = [...values].sort((left, right) => left - right)
  return sorted[Math.floor(sorted.length / 2)]
}

const before = directory ? path.resolve(directory) : checkout()
const runs = { before: [], after: [] }

for (let round = 0; round < rounds; round++) {
  const order = round % 2 === 0 ? ["before", "after"] : ["after", "before"]
  for (const side of order) runs[side].push(measure(side === "before" ? before : root))
  process.stderr.write(".")
}
process.stderr.write("\n")

if (!directory) fs.rmSync(before, { recursive: true })

console.log("".padEnd(26), "before".padStart(9), "after".padStart(9), "change".padStart(8), " range of rounds")
for (const name of Object.keys(runs.after[0]).filter((key) => key.endsWith(" ms"))) {
  const old = median(runs.before.map((run) => run[name]))
  const current = median(runs.after.map((run) => run[name]))
  const changes = runs.after.map((run, index) => (run[name] / runs.before[index][name] - 1) * 100)
  const percent = (value) => `${value > 0 ? "+" : ""}${value.toFixed(1)}%`
  console.log(name.padEnd(26), String(old).padStart(9), String(current).padStart(9), percent(median(changes)).padStart(8), ` ${percent(Math.min(...changes))} to ${percent(Math.max(...changes))}`)
}
