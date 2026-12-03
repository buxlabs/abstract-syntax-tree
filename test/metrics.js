const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("..")
const { parse, metrics } = AbstractSyntaxTree

const cyclomatic = (source) => metrics(source).complexity.cyclomatic
const cognitive = (source) => metrics(source).complexity.cognitive
const depth = (source) => metrics(source).depth
const cohesion = (source) => metrics(source).cohesion

// ---------------------------------------------------------------------------
// shape
// ---------------------------------------------------------------------------

test("metrics: returns the three metrics", () => {
  assert.deepEqual(Object.keys(metrics("const a = 1")), ["complexity", "depth", "cohesion"])
})

test("metrics: reports complexity both ways", () => {
  assert.deepEqual(Object.keys(metrics("a").complexity), ["cognitive", "cyclomatic"])
})

test("metrics: accepts a tree or a source string", () => {
  const source = "if (a) { b() }"
  assert.deepEqual(metrics(parse(source)), metrics(source))
})

test("metrics: is available as a static and an instance method", () => {
  const source = "if (a) { b() }"
  assert.deepEqual(new AbstractSyntaxTree(source).metrics(), metrics(source))
  assert.deepEqual(AbstractSyntaxTree.metrics(source), metrics(source))
})

test("metrics: handles an empty program", () => {
  const result = metrics("")
  assert.deepEqual(result.complexity, { cognitive: 0, cyclomatic: 1 })
  assert.equal(result.depth, 0)
  assert.equal(result.cohesion, 0)
})

// ---------------------------------------------------------------------------
// cyclomatic complexity
// ---------------------------------------------------------------------------

test("cyclomatic: starts at one", () => {
  assert.equal(cyclomatic("const a = 1; a + 1"), 1)
})

test("cyclomatic: counts branches", () => {
  assert.equal(cyclomatic("if (a) {}"), 2)
  assert.equal(cyclomatic("if (a) {} else {}"), 2)
  assert.equal(cyclomatic("if (a) {} else if (b) {}"), 3)
  assert.equal(cyclomatic("a ? b : c"), 2)
})

test("cyclomatic: counts loops", () => {
  assert.equal(cyclomatic("for (;;) {}"), 2)
  assert.equal(cyclomatic("for (const a in b) {}"), 2)
  assert.equal(cyclomatic("for (const a of b) {}"), 2)
  assert.equal(cyclomatic("while (a) {}"), 2)
  assert.equal(cyclomatic("do {} while (a)"), 2)
})

test("cyclomatic: counts the cases of a switch but not the default", () => {
  assert.equal(cyclomatic("switch (a) { case 1: break; case 2: break; default: break }"), 3)
})

test("cyclomatic: counts catch but not try or finally", () => {
  assert.equal(cyclomatic("try {} catch (e) {} finally {}"), 2)
})

test("cyclomatic: counts short circuit operators", () => {
  assert.equal(cyclomatic("a && b"), 2)
  assert.equal(cyclomatic("a || b"), 2)
  assert.equal(cyclomatic("a ?? b"), 2)
  assert.equal(cyclomatic("a && b || c"), 3)
  assert.equal(cyclomatic("a &&= b"), 2)
  assert.equal(cyclomatic("a ||= b"), 2)
  assert.equal(cyclomatic("a ??= b"), 2)
})

test("cyclomatic: ignores operators that do not branch", () => {
  assert.equal(cyclomatic("a += b + c * d"), 1)
})

test("cyclomatic: adds up across functions", () => {
  assert.equal(cyclomatic("function a () { if (x) {} } const b = () => { if (y) {} }"), 3)
})

// ---------------------------------------------------------------------------
// cognitive complexity
// ---------------------------------------------------------------------------

test("cognitive: starts at zero", () => {
  assert.equal(cognitive(""), 0)
  assert.equal(cognitive("const a = 1; a + 1; a += 2"), 0)
})

test("cognitive: counts an if and each else", () => {
  assert.equal(cognitive("if (a) {}"), 1)
  assert.equal(cognitive("if (a) {} else {}"), 2)
  assert.equal(cognitive("if (a) {} else if (b) {}"), 2)
  assert.equal(cognitive("if (a) {} else if (b) {} else {}"), 3)
})

test("cognitive: counts nesting", () => {
  assert.equal(cognitive("if (a) { if (b) {} }"), 3)
  assert.equal(cognitive("if (a) { if (b) { if (c) {} } }"), 6)
})

test("cognitive: nests an if inside an else block but not an else if", () => {
  assert.equal(cognitive("if (a) {} else { if (b) {} }"), 4)
  assert.equal(cognitive("if (a) {} else if (b) { if (c) {} }"), 1 + 1 + 2)
})

test("cognitive: counts loops", () => {
  assert.equal(cognitive("for (;;) {}"), 1)
  assert.equal(cognitive("for (const a in b) {}"), 1)
  assert.equal(cognitive("for (const a of b) {}"), 1)
  assert.equal(cognitive("while (a) {}"), 1)
  assert.equal(cognitive("do {} while (a)"), 1)
  assert.equal(cognitive("for (;;) { while (a) { if (b) {} } }"), 1 + 2 + 3)
})

test("cognitive: counts a switch once however many cases it has", () => {
  assert.equal(cognitive("switch (a) { case 1: break; case 2: break; default: break }"), 1)
  assert.equal(cognitive("if (a) { switch (b) { case 1: break } }"), 1 + 2)
  assert.equal(cognitive("switch (a) { case 1: if (b) {} }"), 1 + 2)
})

test("cognitive: counts a ternary and nests the ones inside it", () => {
  assert.equal(cognitive("a ? b : c"), 1)
  assert.equal(cognitive("a ? (b ? 1 : 2) : 3"), 1 + 2)
  assert.equal(cognitive("a ? 1 : b ? 2 : 3"), 1 + 2)
})

test("cognitive: counts catch, and nests what is inside it but not try", () => {
  assert.equal(cognitive("try {} catch (e) {}"), 1)
  assert.equal(cognitive("try {} finally {}"), 0)
  assert.equal(cognitive("try { if (a) {} } catch (e) { if (b) {} }"), 1 + 1 + 2)
})

test("cognitive: counts a run of the same logical operator once", () => {
  assert.equal(cognitive("a && b"), 1)
  assert.equal(cognitive("a && b && c"), 1)
  assert.equal(cognitive("a || b || c"), 1)
  assert.equal(cognitive("a ?? b"), 1)
})

test("cognitive: counts every change of logical operator", () => {
  assert.equal(cognitive("a && b || c"), 2)
  assert.equal(cognitive("a || b && c"), 2)
  assert.equal(cognitive("a && b || c && d"), 3)
  assert.equal(cognitive("a && (b || c)"), 2)
})

test("cognitive: scores logical operators the same at any depth", () => {
  assert.equal(cognitive("if (a && b) {}"), 1 + 1)
  assert.equal(cognitive("if (a) { if (b && c) {} }"), 1 + 2 + 1)
})

test("cognitive: counts a labeled break or continue but not a bare one", () => {
  assert.equal(cognitive("for (;;) { break }"), 1)
  assert.equal(cognitive("a: for (;;) { for (;;) { break a } }"), 1 + 2 + 1)
  assert.equal(cognitive("a: for (;;) { for (;;) { continue a } }"), 1 + 2 + 1)
})

test("cognitive: does not count a function, optional chaining or recursion", () => {
  assert.equal(cognitive("function a () { return a?.b }"), 0)
  assert.equal(cognitive("function a () { return a() }"), 0)
})

test("cognitive: scores a top level function as if it stood alone", () => {
  assert.equal(cognitive("function f () { if (a) {} }"), 1)
  assert.equal(cognitive("class A { a () { if (x) {} } }"), 1)
})

test("cognitive: nests a function inside another function", () => {
  assert.equal(cognitive("function f () { function g () { if (a) {} } }"), 2)
  assert.equal(cognitive("function f () { items.forEach(x => { if (x) {} }) }"), 2)
  assert.equal(cognitive("function f () { items.forEach(x => { items.forEach(y => { if (y) {} }) }) }"), 3)
})

test("cognitive: scores a top level callback like the code around it", () => {
  assert.equal(cognitive("items.forEach(x => { if (x) {} })"), 1)
  assert.equal(cognitive("for (;;) { items.forEach(x => { if (x) {} }) }"), 1 + 2)
})

test("cognitive: adds up across functions", () => {
  assert.equal(cognitive("function a () { if (x) {} } function b () { if (y) {} }"), 2)
})

test("cognitive: matches the SonarSource worked example", () => {
  const source = `function sumOfPrimes (max) {
    let total = 0
    OUT: for (let i = 1; i <= max; ++i) {
      for (let j = 2; j < i; ++j) {
        if (i % j === 0) {
          continue OUT
        }
      }
      total += i
    }
    return total
  }`
  assert.equal(cognitive(source), 7)
})

test("cognitive: ranks a flat switch below the same branches nested", () => {
  const flat = "switch (a) { case 1: x(); break; case 2: x(); break; case 3: x(); break; case 4: x(); break }"
  const nested = "if (a) { if (b) { if (c) { if (d) {} } } }"
  assert.equal(cyclomatic(flat), cyclomatic(nested))
  assert.ok(cognitive(flat) < cognitive(nested))
})

// ---------------------------------------------------------------------------
// depth
// ---------------------------------------------------------------------------

test("depth: is zero without control flow", () => {
  assert.equal(depth("function a () { return 1 }"), 0)
})

test("depth: counts nested control flow", () => {
  assert.equal(depth("if (a) {}"), 1)
  assert.equal(depth("if (a) { if (b) {} }"), 2)
  assert.equal(depth("for (;;) { while (a) { if (b) {} } }"), 3)
  assert.equal(depth("switch (a) { case 1: if (b) {} }"), 2)
  assert.equal(depth("try { if (a) {} } catch (e) { for (;;) {} }"), 2)
})

test("depth: keeps an else if chain flat", () => {
  assert.equal(depth("if (a) {} else if (b) {} else if (c) {} else {}"), 1)
})

test("depth: nests an if inside an else block", () => {
  assert.equal(depth("if (a) {} else { if (b) {} }"), 2)
})

test("depth: reports the deepest branch", () => {
  assert.equal(depth("if (a) {} if (b) { if (c) { if (d) {} } } if (e) {}"), 3)
})

test("depth: sees through functions", () => {
  assert.equal(depth("for (;;) { items.forEach(function () { if (a) {} }) }"), 2)
})

// ---------------------------------------------------------------------------
// cohesion
// ---------------------------------------------------------------------------

test("cohesion: is zero without classes", () => {
  assert.equal(cohesion("function a () { return this.b }"), 0)
})

test("cohesion: is zero for a class without methods", () => {
  assert.equal(cohesion("class A {}"), 0)
  assert.equal(cohesion("class A { constructor () { this.a = 1 } }"), 0)
})

test("cohesion: is one for a single method", () => {
  assert.equal(cohesion("class A { a () { return 1 } }"), 1)
})

test("cohesion: is one when methods share a field", () => {
  assert.equal(cohesion("class A { a () { return this.x } b () { this.x = 1 } }"), 1)
})

test("cohesion: counts groups of methods that share nothing", () => {
  assert.equal(cohesion("class A { a () { return this.x } b () { return this.y } }"), 2)
  assert.equal(cohesion("class A { a () { return this.x } b () { return this.y } c () { return 1 } }"), 3)
})

test("cohesion: joins methods through a call", () => {
  assert.equal(cohesion("class A { a () { return this.b() } b () { return this.x } c () { return this.x } }"), 1)
  assert.equal(cohesion("class A { a () { return this.b() } b () { return 1 } }"), 1)
})

test("cohesion: joins methods transitively", () => {
  assert.equal(cohesion("class A { a () { this.x; this.y } b () { this.y; this.z } c () { this.z } }"), 1)
})

test("cohesion: treats a getter and a setter as one property", () => {
  assert.equal(cohesion("class A { get a () { return 1 } set a (v) {} }"), 1)
})

test("cohesion: ignores the constructor and static methods", () => {
  assert.equal(cohesion("class A { constructor () { this.x = 1; this.y = 2 } a () { return this.x } static b () { return this.y } }"), 1)
})

test("cohesion: reads private names", () => {
  assert.equal(cohesion("class A { #x = 1; a () { return this.#x } b () { return this.#x } c () { return 1 } }"), 2)
})

test("cohesion: reads string keys and destructuring", () => {
  assert.equal(cohesion('class A { a () { return this["x"] } b () { return this.x } }'), 1)
  assert.equal(cohesion("class A { a () { const { x } = this; return x } b () { return this.x } }"), 1)
  assert.equal(cohesion("class A { a () { let x; ({ x } = this); return x } b () { return this.x } }"), 1)
})

test("cohesion: follows this into arrow functions but not other functions", () => {
  assert.equal(cohesion("class A { a () { return () => this.x } b () { return this.x } }"), 1)
  assert.equal(cohesion("class A { a () { return function () { return this.x } } b () { return this.x } }"), 2)
})

test("cohesion: counts methods written as class fields", () => {
  assert.equal(cohesion("class A { a = () => this.x; b () { return this.x } }"), 1)
  assert.equal(cohesion("class A { a = () => this.x; b () { return this.y } }"), 2)
  assert.equal(cohesion("class A { a = 1; b () { return this.a } }"), 1)
})

test("cohesion: keeps a nested class to itself", () => {
  const source = "class A { a () { return this.x } b () { class B { c () { return this.x } d () { return this.x } } return 1 } }"
  assert.equal(cohesion(source), 2)
})

test("cohesion: reports the worst class", () => {
  const source = "class A { a () { return this.x } b () { return this.x } } class B { a () { return this.x } b () { return this.y } }"
  assert.equal(cohesion(source), 2)
})

test("cohesion: measures class expressions", () => {
  assert.equal(cohesion("const A = class { a () { return this.x } b () { return this.y } }"), 2)
})

test("metrics: ignores computed keys when relating methods", () => {
  assert.equal(cohesion("class A { [a] () {} [b] () {} }"), 2)
})

test("metrics: reads string keys as method names", () => {
  assert.equal(cohesion('class A { "a b" () {} c () { this["a b"]() } }'), 1)
})

test("metrics: only counts instance properties holding functions as methods", () => {
  assert.equal(cohesion("class A { static a = () => {}; b; c = 1 }"), 0)
})
