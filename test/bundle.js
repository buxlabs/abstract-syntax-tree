const test = require("node:test")
const assert = require("node:assert")
const { execFileSync } = require("node:child_process")
const AbstractSyntaxTree = require("..")
const { parse, generate, bundle } = AbstractSyntaxTree
const { allocate } = require("../src/bundle/deconflict")

const output = (tree) => generate(tree).replace(/\s+/g, " ").trim()
const run = (modules, options) => output(bundle(modules.entry, { modules, ...options }))

// Reparsing does not reject duplicate declarations, so anything that renames is
// checked against a real engine as well.
const evaluate = (modules, options) => {
  const source = generate(bundle(modules.entry, { modules, ...options }))
  return execFileSync(process.execPath, ["--input-type=module", "--eval", source], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" }
  }).trim()
}

// ---------------------------------------------------------------------------
// basics
// ---------------------------------------------------------------------------

test("bundle: returns a module program", () => {
  const tree = bundle("const x = 1; x", { modules: {} })
  assert.equal(tree.type, "Program")
  assert.equal(tree.sourceType, "module")
})

test("bundle: is available as a static method", () => {
  assert.equal(typeof AbstractSyntaxTree.bundle, "function")
})

test("bundle: is available as an instance method", () => {
  const tree = new AbstractSyntaxTree('import { a } from "./a.js"; console.log(a)')
  tree.bundle({ modules: { "./a.js": "export const a = 1" } })
  assert.equal(output(tree._tree), "const a = 1; console.log(a);")
})

test("bundle: leaves a module without imports alone", () => {
  assert.equal(run({ entry: "const x = 1; console.log(x)" }), "const x = 1; console.log(x);")
})

test("bundle: accepts the entry as a tree", () => {
  const tree = bundle(parse('import { a } from "./a.js"; a'), {
    modules: { "./a.js": "export const a = 1" }
  })
  assert.equal(output(tree), "const a = 1; a;")
})

test("bundle: inlines a named import", () => {
  assert.equal(
    run({ entry: 'import { PI } from "./m.js"; console.log(PI)', "./m.js": "export const PI = 3.14" }),
    "const PI = 3.14; console.log(PI);"
  )
})

test("bundle: inlines a default import", () => {
  assert.equal(
    run({ entry: 'import f from "./m.js"; f()', "./m.js": "export default function f () {}" }),
    "function f() {} f();"
  )
})

test("bundle: inlines a default and a named import together", () => {
  assert.equal(
    run({
      entry: 'import multiply, { PI } from "./m.js"; console.log(multiply(PI, 2))',
      "./m.js": "export const PI = 3.14; export default function multiply (a, b) { return a * b }"
    }),
    "const PI = 3.14; function multiply(a, b) { return a * b; } console.log(multiply(PI, 2));"
  )
})

test("bundle: renames an aliased import to its target", () => {
  assert.equal(
    run({ entry: 'import { a as b } from "./a.js"; console.log(b)', "./a.js": "export const a = 1" }),
    "const a = 1; console.log(a);"
  )
})

test("bundle: keeps a side effect only import", () => {
  assert.equal(
    run({ entry: 'import "./a.js"; console.log(1)', "./a.js": "console.log(0)" }),
    "console.log(0); console.log(1);"
  )
})

// ---------------------------------------------------------------------------
// ordering
// ---------------------------------------------------------------------------

test("bundle: places a dependency before its importer", () => {
  assert.equal(
    run({ entry: 'import "./a.js"; console.log(2)', "./a.js": "console.log(1)" }),
    "console.log(1); console.log(2);"
  )
})

test("bundle: includes a shared dependency once", () => {
  assert.equal(
    run({
      entry: 'import "./a.js"; import "./b.js"',
      "./a.js": 'import "./c.js"',
      "./b.js": 'import "./c.js"',
      "./c.js": "console.log(1)"
    }),
    "console.log(1);"
  )
})

// ---------------------------------------------------------------------------
// deconflicting
// ---------------------------------------------------------------------------

test("bundle: renames a binding that collides with a dependency", () => {
  assert.equal(
    run({
      entry: 'import { PI as P } from "./m.js"; const PI = 3; console.log(P, PI)',
      "./m.js": "export const PI = 3.14"
    }),
    "const PI = 3.14; const PI$1 = 3; console.log(PI, PI$1);"
  )
})

test("bundle: keeps the meaning of a collision", () => {
  assert.equal(
    evaluate({
      entry: 'import { PI as P } from "./m.js"; const PI = 3; console.log(P, PI)',
      "./m.js": "export const PI = 3.14"
    }),
    "3.14 3"
  )
})

test("bundle: does not let a binding capture another module's global", () => {
  assert.equal(
    evaluate({
      entry: 'import { f } from "./a.js"; f()',
      "./a.js": 'const fetch = () => "local"; export function f () { console.log(fetch()) }'
    }),
    "local"
  )
})

test("bundle: skips a name that is a global somewhere else", () => {
  const result = run({
    entry: 'import { f } from "./a.js"; f(); format()',
    "./a.js": "const format = () => 1; export function f () { return format() }"
  })
  assert.ok(result.includes("format$1"), result)
})

test("bundle: renames a class together with its self reference", () => {
  assert.equal(
    evaluate({
      entry: 'import A from "./a.js"; import B from "./b.js"; console.log(new A().id, new B().id)',
      "./a.js": 'export default class Item { get id () { return "a:" + Item.name } }',
      "./b.js": 'export default class Item { get id () { return "b:" + Item.name } }'
    }),
    "a:Item b:Item$1"
  )
})

test("bundle: expands a shorthand property when the local is renamed", () => {
  assert.equal(
    run({
      entry: 'import { x as y } from "./a.js"; const x = 2; console.log({ x, y })',
      "./a.js": "export const x = 1"
    }),
    "const x = 1; const x$1 = 2; console.log({ x: x$1, y: x });"
  )
})

test("bundle: leaves nested scopes alone", () => {
  assert.equal(
    run({
      entry: 'import { a } from "./a.js"; function f () { const a = 2; return a } console.log(a, f())',
      "./a.js": "export const a = 1"
    }),
    "const a = 1; function f() { const a = 2; return a; } console.log(a, f());"
  )
})

// ---------------------------------------------------------------------------
// default exports
// ---------------------------------------------------------------------------

test("bundle: names an anonymous default function", () => {
  assert.equal(
    run({ entry: 'import f from "./a.js"; f()', "./a.js": "export default function () {}" }),
    "function a_default() {} a_default();"
  )
})

test("bundle: names an anonymous default class", () => {
  assert.equal(
    run({ entry: 'import C from "./a.js"; new C()', "./a.js": "export default class {}" }),
    "class a_default {} new a_default();"
  )
})

test("bundle: binds a default expression to a constant", () => {
  assert.equal(
    run({ entry: 'import v from "./a.js"; console.log(v)', "./a.js": "export default 1 + 2" }),
    "const a_default = 1 + 2; console.log(a_default);"
  )
})

test("bundle: keeps the name of a named default export", () => {
  assert.equal(
    run({ entry: 'import f from "./a.js"; f()', "./a.js": "export default function named () {}" }),
    "function named() {} named();"
  )
})

test("bundle: sanitizes a module id used for a default name", () => {
  assert.equal(
    run({ entry: 'import v from "./lib/3d.js"; v', "./lib/3d.js": "export default 42" }),
    "const _3d_default = 42; _3d_default;"
  )
})

// ---------------------------------------------------------------------------
// namespaces
// ---------------------------------------------------------------------------

test("bundle: dissolves a namespace used only for static reads", () => {
  assert.equal(
    run({
      entry: 'import * as m from "./m.js"; console.log(m.PI, m.E)',
      "./m.js": "export const PI = 3.14; export const E = 2.71"
    }),
    "const PI = 3.14; const E = 2.71; console.log(PI, E);"
  )
})

test("bundle: builds a namespace object when it is used as a value", () => {
  const result = run({
    entry: 'import * as m from "./m.js"; console.log(m)',
    "./m.js": "export const a = 1"
  })
  assert.ok(result.includes("Object.freeze"), result)
  assert.ok(result.includes("get a()"), result)
})

test("bundle: builds a namespace object for a computed access", () => {
  const result = run({
    entry: 'import * as m from "./m.js"; console.log(m[key])',
    "./m.js": "export const a = 1"
  })
  assert.ok(result.includes("Object.freeze"), result)
})

test("bundle: builds a namespace object when asked to", () => {
  const result = run(
    { entry: 'import * as m from "./m.js"; console.log(m.a)', "./m.js": "export const a = 1" },
    { namespace: "object" }
  )
  assert.ok(result.includes("Object.freeze"), result)
})

test("bundle: keeps a namespace object live and frozen", () => {
  assert.equal(
    evaluate({
      entry: 'import * as m from "./m.js"; m.inc(); console.log(m.count, Object.isFrozen(m), Object.getPrototypeOf(m))',
      "./m.js": "export let count = 0; export function inc () { count++ }"
    }),
    "1 true null"
  )
})

test("bundle: includes a default export in a namespace", () => {
  assert.equal(
    run({
      entry: 'import * as m from "./a.js"; console.log(m.default, m.x)',
      "./a.js": "export default 1; export const x = 2"
    }),
    "const a_default = 1; const x = 2; console.log(a_default, x);"
  )
})

test("bundle: throws for a namespace read that is not exported", () => {
  assert.throws(
    () => run({ entry: 'import * as m from "./m.js"; m.nope', "./m.js": "export const a = 1" }),
    /"nope" is not exported by "\.\/m\.js"/
  )
})

// ---------------------------------------------------------------------------
// re-exports
// ---------------------------------------------------------------------------

test("bundle: follows a named re-export", () => {
  assert.equal(
    run({
      entry: 'import { a } from "./r.js"; console.log(a)',
      "./r.js": 'export { a } from "./a.js"',
      "./a.js": "export const a = 1"
    }),
    "const a = 1; console.log(a);"
  )
})

test("bundle: follows an aliased re-export", () => {
  assert.equal(
    run({
      entry: 'import { b } from "./r.js"; console.log(b)',
      "./r.js": 'export { a as b } from "./a.js"',
      "./a.js": "export const a = 1"
    }),
    "const a = 1; console.log(a);"
  )
})

test("bundle: follows a star re-export", () => {
  assert.equal(
    run({
      entry: 'import { a } from "./r.js"; console.log(a)',
      "./r.js": 'export * from "./a.js"',
      "./a.js": "export const a = 1"
    }),
    "const a = 1; console.log(a);"
  )
})

test("bundle: follows a chain of re-exports", () => {
  assert.equal(
    evaluate({
      entry: 'import { z } from "./a.js"; console.log(z)',
      "./a.js": 'export { z } from "./b.js"',
      "./b.js": 'export { y as z } from "./c.js"',
      "./c.js": 'export const y = "deep"'
    }),
    "deep"
  )
})

test("bundle: follows an import that is re-exported", () => {
  assert.equal(
    run({
      entry: 'import { a } from "./r.js"; console.log(a)',
      "./r.js": 'import { a } from "./a.js"; export { a }',
      "./a.js": "export const a = 1"
    }),
    "const a = 1; console.log(a);"
  )
})

test("bundle: builds an object for a namespace re-export", () => {
  const result = run({
    entry: 'import { m } from "./r.js"; console.log(m.a)',
    "./r.js": 'export * as m from "./a.js"',
    "./a.js": "export const a = 1"
  })
  assert.ok(result.includes("Object.freeze"), result)
})

test("bundle: does not carry a default through a star", () => {
  assert.throws(
    () =>
      run({
        entry: 'import d from "./r.js"; d',
        "./r.js": 'export * from "./a.js"',
        "./a.js": "export default 1"
      }),
    /"default" is not exported by "\.\/r\.js"/
  )
})

test("bundle: throws for a name two stars both provide", () => {
  assert.throws(
    () =>
      run({
        entry: 'import { x } from "./r.js"; x',
        "./r.js": 'export * from "./a.js"; export * from "./b.js"',
        "./a.js": "export const x = 1",
        "./b.js": "export const x = 2"
      }),
    /exported by more than one module/
  )
})

// ---------------------------------------------------------------------------
// entry exports
// ---------------------------------------------------------------------------

test("bundle: keeps the entry's own exports", () => {
  assert.equal(run({ entry: "export const answer = 42" }), "const answer = 42; export {answer};")
})

test("bundle: keeps an entry export under its public name after a rename", () => {
  assert.equal(
    run({ entry: 'import { PI } from "./m.js"; export const PI2 = PI', "./m.js": "export const PI = 3.14" }),
    "const PI = 3.14; const PI2 = PI; export {PI2};"
  )
})

test("bundle: keeps an entry default export", () => {
  assert.equal(run({ entry: "export default function main () {}" }), "function main() {} export {main as default};")
})

test("bundle: keeps an entry default expression export", () => {
  assert.equal(
    run({ entry: "export default 1 + 2" }),
    "const entry_default = 1 + 2; export {entry_default as default};"
  )
})

test("bundle: keeps entry exports forwarded by a star", () => {
  assert.equal(
    run({ entry: 'export * from "./a.js"', "./a.js": "export const a = 1; export const b = 2" }),
    "const a = 1; const b = 2; export {a, b};"
  )
})

test("bundle: keeps an entry export from being pruned", () => {
  assert.equal(
    run({ entry: 'import { a } from "./a.js"; export { a }', "./a.js": "export const a = 1" }),
    "const a = 1; export {a};"
  )
})

// ---------------------------------------------------------------------------
// externals
// ---------------------------------------------------------------------------

test("bundle: keeps a bare specifier as an import", () => {
  assert.equal(
    run({ entry: 'import Library from "library"; console.log(Library)' }),
    'import Library from "library"; console.log(Library);'
  )
})

test("bundle: keeps named external specifiers", () => {
  assert.equal(
    run({ entry: 'import { first, second } from "library"; first(second())' }),
    'import {first, second} from "library"; first(second());'
  )
})

test("bundle: shares one local for the same external binding", () => {
  const result = run({
    entry: 'import L from "library"; import { f } from "./a.js"; L; f()',
    "./a.js": 'import L from "library"; export function f () { return L }'
  })
  assert.equal(result.match(/import/g).length, 1)
  assert.ok(!result.includes("L$1"), result)
})

test("bundle: accepts external as an array", () => {
  const result = run({ entry: 'import { a } from "./a.js"; a', "./a.js": "export const a = 1" }, {
    external: ["./a.js"]
  })
  assert.equal(result, 'import {a} from "./a.js"; a;')
})

test("bundle: accepts external as a predicate", () => {
  const result = run({ entry: 'import { a } from "./a.js"; a', "./a.js": "export const a = 1" }, {
    external: (specifier) => specifier === "./a.js"
  })
  assert.equal(result, 'import {a} from "./a.js"; a;')
})

test("bundle: treats a null from resolve as external", () => {
  assert.equal(
    run({ entry: 'import { a } from "./a.js"; a', "./a.js": "export const a = 1" }, { resolve: () => null }),
    'import {a} from "./a.js"; a;'
  )
})

// ---------------------------------------------------------------------------
// errors
// ---------------------------------------------------------------------------

test("bundle: throws for a module that cannot be resolved", () => {
  assert.throws(() => run({ entry: 'import "./nope.js"' }), /Cannot resolve "\.\/nope\.js" from "entry"/)
})

test("bundle: throws for a name a module does not export", () => {
  assert.throws(
    () => run({ entry: 'import { nope } from "./a.js"; nope', "./a.js": "export const a = 1" }),
    /"nope" is not exported by "\.\/a\.js"/
  )
})

test("bundle: throws for a missing default export", () => {
  assert.throws(
    () => run({ entry: 'import d from "./a.js"; d', "./a.js": "export const a = 1" }),
    /"default" is not exported by "\.\/a\.js"/
  )
})

// ---------------------------------------------------------------------------
// cycles
// ---------------------------------------------------------------------------

test("bundle: terminates on a cycle", () => {
  assert.equal(
    run({
      entry: 'import "./a.js"; console.log(1)',
      "./a.js": 'import "./b.js"; console.log(2)',
      "./b.js": 'import "./a.js"; console.log(3)'
    }),
    "console.log(3); console.log(2); console.log(1);"
  )
})

test("bundle: keeps mutually recursive functions working across a cycle", () => {
  assert.equal(
    evaluate({
      entry: 'import { even } from "./a.js"; console.log(even(4))',
      "./a.js": 'import { odd } from "./b.js"; export function even (n) { return n === 0 ? true : odd(n - 1) }',
      "./b.js": 'import { even } from "./a.js"; export function odd (n) { return n === 0 ? false : even(n - 1) }'
    }),
    "true"
  )
})

test("bundle: throws on a cycle when asked to", () => {
  assert.throws(
    () => run({ entry: 'import "./a.js"', "./a.js": 'import "./a.js"' }, { cycles: "throw" }),
    /Circular dependency/
  )
})

test("bundle: allows cycles by default", () => {
  assert.doesNotThrow(() => run({ entry: 'import "./a.js"', "./a.js": 'import "./a.js"' }))
})

// ---------------------------------------------------------------------------
// tree shaking
// ---------------------------------------------------------------------------

test("bundle: removes an export nothing imports", () => {
  assert.equal(
    run({
      entry: 'import { used } from "./m.js"; console.log(used)',
      "./m.js": "export const used = 1; export const unused = 2"
    }),
    "const used = 1; console.log(used);"
  )
})

test("bundle: cascades through a removed export", () => {
  assert.equal(
    run({
      entry: 'import { used } from "./m.js"; console.log(used)',
      "./m.js": "const helper = 2; export const unused = helper; export const used = 1"
    }),
    "const used = 1; console.log(used);"
  )
})

test("bundle: keeps a dependency with side effects", () => {
  assert.equal(
    run({
      entry: 'import { used } from "./m.js"; console.log(used)',
      "./m.js": 'console.log("side effect"); export const used = 1'
    }),
    'console.log("side effect"); const used = 1; console.log(used);'
  )
})

test("bundle: keeps everything when tree shaking is off", () => {
  assert.equal(
    run(
      {
        entry: 'import { used } from "./m.js"; console.log(used)',
        "./m.js": "export const used = 1; export const unused = 2"
      },
      { treeshake: false }
    ),
    "const used = 1; const unused = 2; console.log(used);"
  )
})

// ---------------------------------------------------------------------------
// live bindings
// ---------------------------------------------------------------------------

test("bundle: keeps an exported binding live", () => {
  assert.equal(
    evaluate({
      entry: 'import { count, inc } from "./c.js"; inc(); inc(); console.log(count)',
      "./c.js": "export let count = 0; export function inc () { count++ }"
    }),
    "2"
  )
})

// ---------------------------------------------------------------------------
// passed through untouched
// ---------------------------------------------------------------------------

test("bundle: leaves import.meta alone", () => {
  assert.equal(run({ entry: "console.log(import.meta.url)" }), "console.log(import.meta.url);")
})

test("bundle: leaves a dynamic import alone", () => {
  assert.equal(run({ entry: 'import("./a.js").then(f)' }), 'import("./a.js").then(f);')
})

test("bundle: moves a nested binding that would capture an import", () => {
  assert.equal(
    run({
      entry: 'import { x as y } from "./a.js"; function f () { const x = 1; return [x, y] } f()',
      "./a.js": "export const x = 99"
    }),
    "const x = 99; function f() { const x$1 = 1; return [x$1, x]; } f();"
  )
})

test("bundle: keeps the meaning of a moved nested binding", () => {
  assert.equal(
    evaluate({
      entry: 'import { x as y } from "./a.js"; function f () { const x = 1; return [x, y] } console.log(f().join(","))',
      "./a.js": "export const x = 99"
    }),
    "1,99"
  )
})

// ---------------------------------------------------------------------------
// less common shapes
// ---------------------------------------------------------------------------

test("bundle: exports the names declared by a destructuring pattern", () => {
  assert.equal(
    run({
      entry: 'export const [, a = 1, ...b] = c; export const { d, e: [f], ...g } = h'
    }, { treeshake: false }),
    "const [, a = 1, ...b] = c; const {d, e: [f], ...g} = h; export {a, b, d, f, g};"
  )
})

test("bundle: keeps export names that are not identifiers", () => {
  assert.equal(
    run({ entry: 'const a = 1; export { a as "a b" }' }),
    'const a = 1; export {a as "a b"};'
  )
})

test("bundle: quotes a namespace key that is not an identifier", () => {
  assert.match(
    run({
      entry: 'import * as ns from "./a.js"; console.log(ns)',
      "./a.js": 'const a = 1; export { a as "a b" }'
    }),
    /"a b"/
  )
})

test("bundle: keeps an external import of a name that is not an identifier", () => {
  assert.equal(
    run({ entry: 'import { "a b" as c } from "pkg"; c' }),
    'import {"a b" as c} from "pkg"; c;'
  )
})

test("bundle: keeps an external namespace import", () => {
  assert.equal(
    run({ entry: 'import * as ns from "pkg"; ns.a()' }),
    'import * as ns from "pkg"; ns.a();'
  )
})

test("bundle: finds a free name for a namespace re-export", () => {
  assert.match(
    run({
      entry: 'const ns = 1; const ns$1 = 2; export * as ns from "./a.js"; console.log(ns, ns$1)',
      "./a.js": "export const a = 1"
    }),
    /export \{ns\$2 as ns\}/
  )
})

test("bundle: resolves a name that two stars take from the same module", () => {
  assert.equal(
    run({
      entry: 'import { x } from "./a.js"; x',
      "./a.js": 'export * from "./b.js"; export * from "./c.js"',
      "./b.js": 'export * from "./d.js"',
      "./c.js": 'export * from "./d.js"',
      "./d.js": "export const x = 1"
    }),
    "const x = 1; x;"
  )
})

test("bundle: rejects a name that is only re-exported in a circle", () => {
  assert.throws(
    () => run({
      entry: 'import { x } from "./a.js"; x',
      "./a.js": 'export { x } from "./b.js"',
      "./b.js": 'export { x } from "./a.js"'
    }),
    /"x" is not exported by "\.\/a\.js"/
  )
})

test("bundle: lists the names of modules that star each other once", () => {
  assert.match(
    run({
      entry: 'export * from "./a.js"',
      "./a.js": 'export const a = 1; export * from "./b.js"',
      "./b.js": 'export const b = 2; export * from "./a.js"'
    }),
    /export \{a, b\}/
  )
})

test("bundle: rejects an export of a binding that does not exist", () => {
  assert.throws(
    () => run({ entry: 'import { a } from "./a.js"; a', "./a.js": "export { a }" }),
    /Cannot resolve "a" from "\.\/a\.js"/
  )
})

test("bundle: allocates past suffixes that are already taken", () => {
  const used = new Set(["a", "a$1"])
  assert.equal(allocate("a", used, new Set(["a$2"])), "a$3")
})

test("bundle: resolves two aliases of one binding offered by two stars", () => {
  assert.equal(
    run({
      entry: 'import { x } from "./a.js"; x',
      "./a.js": 'export * from "./b.js"; export * from "./c.js"',
      "./b.js": 'export { y as x } from "./d.js"',
      "./c.js": 'export { z as x } from "./d.js"',
      "./d.js": "const v = 1; export { v as y, v as z }"
    }),
    "const v = 1; v;"
  )
})

test("bundle: looks past an external star for a name", () => {
  assert.equal(
    run({
      entry: 'import { x } from "./a.js"; x',
      "./a.js": 'export * from "pkg"; export * from "./b.js"',
      "./b.js": "export const x = 1"
    }),
    'import "pkg"; const x = 1; x;'
  )
})

test("bundle: exports nothing for a hand built declaration without a name", () => {
  const tree = parse("export function f () {}")
  tree.body[0].declaration.id = null
  const result = bundle(tree, { modules: {}, treeshake: false })
  assert.deepEqual(result.body.map((node) => node.type), ["FunctionDeclaration"])
})

// ---------------------------------------------------------------------------
// re-exports from packages
// ---------------------------------------------------------------------------

test("bundle: imports a name that a module re-exports from a package", () => {
  assert.equal(
    run({ entry: 'import { b } from "./a.js"; b', "./a.js": 'export { b } from "pkg"' }),
    'import {b} from "pkg"; b;'
  )
})

test("bundle: keeps the local name of an import re-exported under another name", () => {
  assert.equal(
    run({ entry: 'import { b as c } from "./a.js"; c', "./a.js": 'export { x as b } from "pkg"' }),
    'import {x as c} from "pkg"; c;'
  )
})

test("bundle: imports a default that a module re-exports from a package", () => {
  assert.equal(
    run({ entry: 'import { d } from "./a.js"; d', "./a.js": 'export { default as d } from "pkg"' }),
    'import d from "pkg"; d;'
  )
})

test("bundle: follows a chain of re-exports to a package", () => {
  assert.equal(
    run({
      entry: 'import { c } from "./a.js"; c',
      "./a.js": 'export { b as c } from "./b.js"',
      "./b.js": 'export { b } from "pkg"'
    }),
    'import {b as c} from "pkg"; c;'
  )
})

test("bundle: shares one import between a re-export and a direct import", () => {
  assert.equal(
    run({
      entry: 'import "./c.js"; import { b } from "./a.js"; b',
      "./a.js": 'export { b } from "pkg"',
      "./c.js": 'import { b as c } from "pkg"; c'
    }),
    'import {b as c} from "pkg"; c; c;'
  )
})

test("bundle: reads a re-exported package name through a namespace", () => {
  assert.equal(
    run({
      entry: 'import * as ns from "./a.js"; ns.b; ns.default',
      "./a.js": 'export { b, c as default } from "pkg"'
    }),
    'import {b, c as _default} from "pkg"; b; _default;'
  )
})

test("bundle: declares a namespace and named imports of a package separately", () => {
  assert.equal(
    run({ entry: 'import d, * as ns from "pkg"; import { a } from "pkg"; d; ns; a' }),
    'import * as ns from "pkg"; import d, {a} from "pkg"; d; ns; a;'
  )
})

test("bundle: runs a re-export from a package", () => {
  assert.equal(
    evaluate({
      entry: 'import * as path from "node:path"; import { join } from "./a.js"; console.log(join("a", "b") === path.join("a", "b"))',
      "./a.js": 'export { join } from "node:path"'
    }),
    "true"
  )
})

// ---------------------------------------------------------------------------
// names that nested declarations also use
// ---------------------------------------------------------------------------

test("bundle: does not let a parameter capture a namespace read", () => {
  assert.equal(
    evaluate({
      entry: 'import * as ns from "./x.js"; function f (x) { return ns.x + x } console.log(f(2))',
      "./x.js": "export const x = 1"
    }),
    "3"
  )
})

test("bundle: does not let enclosing declarations capture a namespace read", () => {
  assert.equal(
    evaluate({
      entry: [
        'import * as ns from "./x.js"',
        "function f ({ x }) { const g = () => { let y = 10; return ns.x + ns.y + x + y }; return g() }",
        "const h = function x () { return [ns.x, typeof x].join() }",
        "console.log(f({ x: 100 }), h())"
      ].join("\n"),
      "./x.js": "export const x = 1; export const y = 2"
    }),
    "113 1,function"
  )
})

test("bundle: does not let a parameter capture a namespace read from a package", () => {
  assert.equal(
    evaluate({
      entry: 'import * as ns from "./a.js"; function f (sep) { return ns.sep + sep } console.log(f("!").length)',
      "./a.js": 'export { sep } from "node:path"'
    }),
    "2"
  )
})

// ---------------------------------------------------------------------------
// imports that land on one name or trade names
// ---------------------------------------------------------------------------

test("bundle: imports one export under two names", () => {
  assert.equal(
    run({ entry: 'import { a } from "./x.js"; import { a as b } from "./x.js"; a; b', "./x.js": "export const a = 1" }),
    "const a = 1; a; a;"
  )
})

test("bundle: imports one export of a package under two names", () => {
  assert.equal(
    run({ entry: 'import { b as c } from "pkg"; import { b } from "pkg"; c; b' }),
    'import {b as c} from "pkg"; c; c;'
  )
})

test("bundle: takes a name that a later import still has", () => {
  assert.equal(
    evaluate({
      entry: 'import { a as c } from "./y.js"; import { b as a } from "./x.js"; console.log(a, c)',
      "./x.js": "export const b = 1",
      "./y.js": "export const a = 2"
    }),
    "1 2"
  )
})

test("bundle: lets two imports swap names", () => {
  assert.equal(
    evaluate({
      entry: 'import { a as b, b as a } from "./x.js"; const o = { a, b }; console.log(o.a, o.b)',
      "./x.js": "export const a = 1; export const b = 2"
    }),
    "2 1"
  )
})

test("bundle: re-exports imports that trade names", () => {
  assert.equal(
    evaluate({
      entry: 'import { p, q } from "./m.js"; console.log(p, q)',
      "./m.js": 'import { a as b, b as a } from "./x.js"; export { b as p, a as q }',
      "./x.js": "export const a = 1; export const b = 2"
    }),
    "1 2"
  )
})

// ---------------------------------------------------------------------------
// entry exports that come from packages
// ---------------------------------------------------------------------------

// Imports the bundle itself, so what it exports is checked by a real engine.
const load = (modules) => {
  const source = generate(bundle(modules.entry, { modules }))
  return import("data:text/javascript," + encodeURIComponent(source))
}

test("bundle: keeps a star from a package in the entry", () => {
  assert.equal(
    run({ entry: 'export * from "pkg"; export const a = 1' }),
    'const a = 1; export * from "pkg"; export {a};'
  )
})

test("bundle: keeps names the entry re-exports from a package", () => {
  assert.equal(
    run({ entry: 'export { a, b as c, default as d, default } from "pkg"' }),
    'export {a, b as c, default as d, default} from "pkg";'
  )
})

test("bundle: keeps string names the entry re-exports from a package", () => {
  assert.equal(
    run({ entry: 'export { "a b" as c, d as "e f" } from "pkg"' }),
    'export {"a b" as c, d as "e f"} from "pkg";'
  )
})

test("bundle: forwards a package re-export that passes through modules", () => {
  assert.equal(
    run({
      entry: 'export * from "./a.js"; export { c as d } from "./b.js"',
      "./a.js": 'export { a } from "pkg"; export * from "./b.js"',
      "./b.js": 'export * from "other"; export const c = 1'
    }),
    'const c = 1; export {a} from "pkg"; export * from "other"; export {c as d, c};'
  )
})

test("bundle: forwards a package star once however it is reached", () => {
  assert.equal(
    run({
      entry: 'export * from "./a.js"; export * from "./b.js"; export * from "pkg"',
      "./a.js": 'export * from "pkg"; export * from "./b.js"',
      "./b.js": 'export * from "pkg"; export * from "./a.js"'
    }),
    'export * from "pkg";'
  )
})

test("bundle: exports what a package provides", async () => {
  const result = await load({
    entry: 'export * from "node:path"; export { readFileSync as read } from "./a.js"; export const own = 1',
    "./a.js": 'export { readFileSync } from "node:fs"'
  })
  const path = await import("node:path")
  const fs = await import("node:fs")
  assert.equal(result.join, path.join)
  assert.equal(result.read, fs.readFileSync)
  assert.equal(result.own, 1)
})

test("bundle: rejects an entry export that leads nowhere", () => {
  assert.throws(
    () => run({ entry: 'export { nope } from "./a.js"', "./a.js": "export const a = 1" }),
    /Cannot resolve "nope" exported by "entry"/
  )
})

test("bundle: rejects an entry export of a binding that does not exist", () => {
  assert.throws(() => run({ entry: "export { nope }" }), /Cannot resolve "nope" exported by "entry"/)
})

test("bundle: exports a binding whose name is not ascii", () => {
  assert.equal(run({ entry: "const café = 1; export { café as coffee }" }), "const café = 1; export {café as coffee};")
})

// ---------------------------------------------------------------------------
// packages loaded for their side effects
// ---------------------------------------------------------------------------

test("bundle: keeps a side effect import of a package", () => {
  assert.equal(run({ entry: 'import "pkg"; a()' }), 'import "pkg"; a();')
})

test("bundle: keeps a package that only a dependency loads", () => {
  for (const source of ['import "pkg"', 'export { b } from "pkg"', 'export * from "pkg"', 'require("pkg")']) {
    assert.equal(run({ entry: 'import "./a.js"', "./a.js": source }), 'import "pkg";')
  }
})

test("bundle: loads packages in the order the modules ask for them", () => {
  assert.equal(
    run({
      entry: 'import "first"; import "./a.js"; import { d } from "fourth"; d',
      "./a.js": 'import { b } from "second"; export * from "third"; b'
    }),
    'import "first"; import {b} from "second"; import "third"; import {d} from "fourth"; b; d;'
  )
})

test("bundle: loads a forwarded package ahead of one asked for later", () => {
  assert.equal(
    run({ entry: 'export * from "first"; import "second"' }),
    'import "first"; import "second"; export * from "first";'
  )
})

test("bundle: forwards packages in the order they are asked for", () => {
  assert.equal(
    run({ entry: 'export { a } from "first"; export * from "second"' }),
    'export {a} from "first"; export * from "second";'
  )
})

test("bundle: keeps a re-export from a module that was not found", () => {
  assert.equal(
    run({ entry: 'import { b } from "./a.js"; b', "./a.js": 'export { b } from "./nope.js"' }, { missing: "collect" }),
    'import {b} from "./nope.js"; b;'
  )
})

// ---------------------------------------------------------------------------
// namespaces that include a package
// ---------------------------------------------------------------------------

const data = (source) => "data:text/javascript," + source

test("bundle: reads a name a package provides through a namespace", () => {
  assert.equal(
    evaluate({
      entry: 'import * as ns from "./a.js"; console.log(ns.basename("a/b"), ns.own)',
      "./a.js": 'export * from "node:path"; export const own = 1'
    }),
    "b 1"
  )
})

test("bundle: includes the names of a package in a namespace object", () => {
  assert.equal(
    evaluate({
      entry: 'import * as ns from "./a.js"; console.log(ns.sep, "join" in ns, "default" in ns, Object.isFrozen(ns))',
      "./a.js": 'export * from "./b.js"; export const sep = "mine"',
      "./b.js": 'export * from "node:path"'
    }),
    "mine true false true"
  )
})

test("bundle: leaves out a name that two packages disagree on", () => {
  const first = data("export const a = 1, shared = 1, same = 0")
  const second = data("export const b = 2, shared = 2, same = 0")
  assert.equal(
    evaluate({
      entry: 'import * as ns from "./a.js"; console.log(Object.keys(ns).sort().join())',
      "./a.js": `export * from "${first}"; export * from "${second}"`
    }),
    "a,b,same"
  )
})

test("bundle: keeps a namespace dissolved when every name is declared", () => {
  assert.equal(
    run({
      entry: 'import * as ns from "./a.js"; console.log(ns.own)',
      "./a.js": 'export * from "pkg"; export const own = 1'
    }),
    'import "pkg"; const own = 1; console.log(own);'
  )
})

test("bundle: shares a package namespace with a direct import of it", () => {
  assert.equal(
    evaluate({
      entry: 'import * as path from "node:path"; import * as ns from "./a.js"; console.log(ns.join === path.join)',
      "./a.js": 'export * from "node:path"'
    }),
    "true"
  )
})

// ---------------------------------------------------------------------------
// names that come through a package star
// ---------------------------------------------------------------------------

test("bundle: imports a name through a package star", () => {
  assert.equal(
    run({ entry: 'import { b } from "./a.js"; b', "./a.js": 'export * from "pkg"' }),
    'import {b} from "pkg"; b;'
  )
})

test("bundle: runs a named import through a package star", () => {
  assert.equal(
    evaluate({
      entry: 'import { join as j } from "./a.js"; console.log(j("a", "b").length)',
      "./a.js": 'export * from "node:path"'
    }),
    "3"
  )
})

test("bundle: follows re-exports on the way to a package star", () => {
  assert.equal(
    run({
      entry: 'import { c } from "./a.js"; c',
      "./a.js": 'export { b as c } from "./b.js"',
      "./b.js": 'export * from "./c.js"',
      "./c.js": 'export * from "pkg"'
    }),
    'import {b as c} from "pkg"; c;'
  )
})

test("bundle: prefers a declaration over what a package might provide", () => {
  assert.equal(
    run({
      entry: 'import { x } from "./a.js"; x',
      "./a.js": 'export * from "./b.js"; export * from "./c.js"',
      "./b.js": 'export * from "pkg"',
      "./c.js": "export const x = 1"
    }),
    'import "pkg"; const x = 1; x;'
  )
})

test("bundle: asks a package once however many ways lead to it", () => {
  assert.equal(
    run({
      entry: 'import { x } from "./a.js"; x',
      "./a.js": 'export * from "./b.js"; export * from "./c.js"; export * from "pkg"',
      "./b.js": 'export * from "pkg"',
      "./c.js": 'export * from "pkg"'
    }),
    'import {x} from "pkg"; x;'
  )
})

test("bundle: rejects a name that several packages may provide", () => {
  const modules = { "./a.js": 'export * from "one"; export * from "./b.js"', "./b.js": 'export * from "two"' }
  for (const entry of [
    'import { x } from "./a.js"; x',
    'export { x } from "./a.js"',
    'import * as ns from "./c.js"; ns.x'
  ]) {
    assert.throws(
      () => run({ entry, ...modules, "./c.js": 'export { x } from "./a.js"' }),
      /Cannot tell which package provides "x": "one", "two"/
    )
  }
})

test("bundle: rejects a name that stars take from different packages", () => {
  assert.throws(
    () => run({
      entry: 'import { x } from "./a.js"; x',
      "./a.js": 'export * from "./b.js"; export * from "./c.js"',
      "./b.js": 'export { x } from "one"',
      "./c.js": 'export { x } from "two"'
    }),
    /"x" is exported by more than one module/
  )
})

test("bundle: never takes a default through a package star", () => {
  assert.throws(
    () => run({ entry: 'import d from "./a.js"; d', "./a.js": 'export * from "pkg"' }),
    /"default" is not exported by "\.\/a\.js"/
  )
})

test("bundle: forwards a name the entry re-exports through a package star", () => {
  assert.equal(
    run({ entry: 'export { b, c as d } from "./a.js"', "./a.js": 'export * from "pkg"' }),
    'export {b, c as d} from "pkg";'
  )
})
