const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const os = require("node:os")
const path = require("node:path")
const AbstractSyntaxTree = require("..")
const { modules, resolve, resolver } = require("../fs")

const { generate, bundle, graph } = AbstractSyntaxTree

function project (files) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ast-fs-")))
  for (const name of Object.keys(files)) {
    const file = path.join(root, name)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, files[name])
  }
  test.after(() => fs.rmSync(root, { recursive: true, force: true }))
  return root
}

const output = (tree) => generate(tree).replace(/\s+/g, " ").trim()
const relative = (root, ids) => ids.map((id) => path.relative(root, id))

test("fs: reads a file", () => {
  const root = project({ "a.js": "const a = 1" })
  assert.equal(modules(path.join(root, "a.js")), "const a = 1")
})

test("fs: returns undefined for a file that does not exist", () => {
  const root = project({})
  assert.equal(modules(path.join(root, "nope.js")), undefined)
})

test("fs: returns undefined for a directory", () => {
  const root = project({ "lib/a.js": "const a = 1" })
  assert.equal(modules(path.join(root, "lib")), undefined)
})

test("fs: resolves a relative specifier against the importer", () => {
  const root = project({ "src/index.js": "", "src/a.js": "" })
  assert.equal(resolve("./a.js", path.join(root, "src/index.js")), path.join(root, "src/a.js"))
})

test("fs: resolves a parent directory specifier", () => {
  const root = project({ "src/lib/index.js": "", "src/a.js": "" })
  assert.equal(resolve("../a.js", path.join(root, "src/lib/index.js")), path.join(root, "src/a.js"))
})

test("fs: resolves an extensionless specifier", () => {
  const root = project({ "index.js": "", "a.js": "" })
  assert.equal(resolve("./a", path.join(root, "index.js")), path.join(root, "a.js"))
})

test("fs: resolves an mjs extension", () => {
  const root = project({ "index.js": "", "a.mjs": "" })
  assert.equal(resolve("./a", path.join(root, "index.js")), path.join(root, "a.mjs"))
})

test("fs: resolves a directory index", () => {
  const root = project({ "index.js": "", "a/index.js": "" })
  assert.equal(resolve("./a", path.join(root, "index.js")), path.join(root, "a/index.js"))
})

test("fs: returns null for a bare specifier", () => {
  const root = project({ "index.js": "" })
  assert.equal(resolve("library", path.join(root, "index.js")), null)
})

test("fs: returns null for a scheme specifier", () => {
  const root = project({ "index.js": "" })
  assert.equal(resolve("node:fs", path.join(root, "index.js")), null)
})

test("fs: returns undefined when nothing matches", () => {
  const root = project({ "index.js": "" })
  assert.equal(resolve("./nope.js", path.join(root, "index.js")), undefined)
})

test("fs: does not resolve against the working directory", () => {
  const root = project({ "src/index.js": "", "src/lib/a.js": "" })
  assert.equal(resolve("./lib/a.js", path.join(root, "src/index.js")), path.join(root, "src/lib/a.js"))
})

test("fs: graphs a project from disk", () => {
  const root = project({
    "src/index.js": 'import "./lib/a.js"',
    "src/lib/a.js": 'import "../b.js"',
    "src/b.js": "console.log(1)"
  })
  const entry = path.join(root, "src/index.js")
  const result = graph(modules(entry), { entry, modules, resolve })
  assert.deepEqual(relative(root, result.order), ["src/b.js", "src/lib/a.js", "src/index.js"])
})

test("fs: bundles a project from disk", () => {
  const root = project({
    "src/index.js": 'import { area } from "./lib/circle.js"\nconsole.log(area(2))',
    "src/lib/circle.js": 'import { PI } from "./constants.js"\nexport const area = (r) => PI * r * r\nexport const unused = 1',
    "src/lib/constants.js": "export const PI = 3.14"
  })
  const entry = path.join(root, "src/index.js")
  const tree = bundle(modules(entry), { entry, modules, resolve })
  assert.equal(output(tree), "const PI = 3.14; const area = r => PI * r * r; console.log(area(2));")
})

test("fs: reports a missing relative import rather than treating it as external", () => {
  const root = project({ "index.js": 'import "./nope.js"' })
  const entry = path.join(root, "index.js")
  assert.throws(
    () => graph(modules(entry), { entry, modules, resolve }),
    /Cannot resolve "\.\/nope\.js"/
  )
})

test("fs: keeps bare specifiers external", () => {
  const root = project({ "index.js": 'import Library from "library"\nimport f from "node:fs"\nconsole.log(Library, f)' })
  const entry = path.join(root, "index.js")
  const result = graph(modules(entry), { entry, modules, resolve })
  assert.deepEqual(result.externals, ["library", "node:fs"])
  assert.deepEqual(relative(root, result.order), ["index.js"])
})

test("fs: resolves a package specifier when a resolver is layered on top", () => {
  const root = project({
    "index.js": 'import { a } from "pkg"\nconsole.log(a)',
    "vendor/pkg.js": "export const a = 1"
  })
  const entry = path.join(root, "index.js")
  const tree = bundle(modules(entry), {
    entry,
    modules,
    resolve: (specifier, importer) =>
      specifier === "pkg" ? path.join(root, "vendor/pkg.js") : resolve(specifier, importer)
  })
  assert.equal(output(tree), "const a = 1; console.log(a);")
})

test("fs: leaves a package external by default", () => {
  const root = project({
    "index.js": 'import { a } from "pkg"\na',
    "node_modules/pkg/package.json": JSON.stringify({ name: "pkg", main: "index.js" }),
    "node_modules/pkg/index.js": "exports.a = 1"
  })
  const entry = path.join(root, "index.js")
  const result = graph(modules(entry), { entry, modules, resolve })
  assert.deepEqual(result.externals, ["pkg"])
  assert.deepEqual(relative(root, result.order), ["index.js"])
})

test("fs: resolves a package when packages is on", () => {
  const root = project({
    "index.js": 'import { a } from "pkg"\nconsole.log(a)',
    "node_modules/pkg/package.json": JSON.stringify({ name: "pkg", main: "index.js" }),
    "node_modules/pkg/index.js": "exports.a = 1"
  })
  const entry = path.join(root, "index.js")
  const packages = resolver({ packages: true })
  const tree = bundle(modules(entry), { entry, modules, resolve: packages })
  assert.equal(output(tree), "const a = 1; console.log(a);")
})

test("fs: resolves a package subpath", () => {
  const root = project({
    "index.js": 'import v from "pkg/lib/util.js"\nconsole.log(v)',
    "node_modules/pkg/package.json": JSON.stringify({ name: "pkg", main: "index.js" }),
    "node_modules/pkg/index.js": "module.exports = 1",
    "node_modules/pkg/lib/util.js": "module.exports = 2"
  })
  const entry = path.join(root, "index.js")
  const tree = bundle(modules(entry), { entry, modules, resolve: resolver({ packages: true }) })
  assert.equal(output(tree), "const util_default = 2; console.log(util_default);")
})

test("fs: follows a package's own dependencies", () => {
  const root = project({
    "index.js": 'import v from "pkg"\nconsole.log(v)',
    "node_modules/pkg/package.json": JSON.stringify({ name: "pkg", main: "index.js" }),
    "node_modules/pkg/index.js": 'const helper = require("./helper.js")\nmodule.exports = helper',
    "node_modules/pkg/helper.js": "module.exports = 42"
  })
  const entry = path.join(root, "index.js")
  const result = graph(modules(entry), { entry, modules, resolve: resolver({ packages: true }) })
  assert.deepEqual(relative(root, result.order), [
    "node_modules/pkg/helper.js",
    "node_modules/pkg/index.js",
    "index.js"
  ])
})

test("fs: keeps a node builtin external even when packages is on", () => {
  const root = project({ "index.js": 'import fs from "node:fs"\nconsole.log(fs)' })
  const entry = path.join(root, "index.js")
  const result = graph(modules(entry), { entry, modules, resolve: resolver({ packages: true }) })
  assert.deepEqual(result.externals, ["node:fs"])
})

test("fs: reports a package that is not installed", () => {
  const root = project({ "index.js": 'import "missing-package"' })
  const entry = path.join(root, "index.js")
  assert.throws(
    () => graph(modules(entry), { entry, modules, resolve: resolver({ packages: true }) }),
    /Cannot resolve "missing-package"/
  )
})

test("fs: keeps the resolved path when it cannot be made real", (t) => {
  const root = project({ "a.js": "" })
  t.mock.method(fs, "realpathSync", () => {
    throw new Error("EACCES")
  })
  assert.equal(resolve("./a.js", path.join(root, "entry.js")), path.join(root, "a.js"))
})

test("fs: leaves a builtin without the node: prefix as an import", () => {
  const resolve = resolver({ packages: true })
  for (const specifier of ["path", "fs/promises", "node:path"]) {
    assert.equal(resolve(specifier, "entry.js"), null)
  }
})

test("fs: bundles a module that imports a builtin without the node: prefix", () => {
  const root = project({ "entry.js": 'import path from "path"; path' })
  const entry = path.join(root, "entry.js")
  const tree = bundle(modules(entry), { entry, modules, resolve: resolver({ packages: true }) })
  assert.equal(output(tree), 'import path from "path"; path;')
})

test("fs: takes a symlink and its target for one module", () => {
  const root = project({ "index.js": 'import "./a.js"\nimport "./link.js"', "a.js": "" })
  fs.symlinkSync(path.join(root, "a.js"), path.join(root, "link.js"))
  const entry = path.join(root, "index.js")
  const result = graph(modules(entry), { entry, modules, resolve })
  assert.deepEqual(relative(root, result.order), ["a.js", "index.js"])
})

test("fs: resolves a directory with an mjs index", () => {
  const root = project({ "index.js": "", "a/index.mjs": "" })
  assert.equal(resolve("./a", path.join(root, "index.js")), path.join(root, "a/index.mjs"))
})

test("fs: follows the exports map of a scoped package", () => {
  const root = project({
    "index.js": "",
    "node_modules/@scope/pkg/package.json": JSON.stringify({ name: "@scope/pkg", exports: { "./util": "./lib/util.js" } }),
    "node_modules/@scope/pkg/lib/util.js": ""
  })
  const find = resolver({ packages: true })
  assert.equal(find("@scope/pkg/util", path.join(root, "index.js")), path.join(root, "node_modules/@scope/pkg/lib/util.js"))
})
