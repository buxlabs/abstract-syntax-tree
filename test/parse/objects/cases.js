const keys = ["a", "await", "yield", "async", "get", "set", "static", "let", "eval", "arguments", "__proto__", "if", "enum", "\\u0061", "\\u0069f", "\\u0079ield", "\"a\"", "\"__proto__\"", "1", "1n", "[a]", "[await b]", "[yield]", "[a = 1]"]

const values = ["b", "b.c", "b[0]", "b()", "b = 1", "b += 1", "b == 1", "b + 1", "b ? 1 : 2", "b && c", "b, c: d", "b => 1", "async b => 1", "eval", "arguments", "await", "await 1", "yield", "yield 1", "this", "1", "1 + 1", "1 = 1", "\"s\"", "(b)", "(b) = 1", "(1)", "{}", "{b}", "{b = 1}", "{b = 1}.c", "[{b = 1}].c", "b.c = 1", "b[0] = 1", "b() = 1", "{b: 1}", "{b} = c", "{b}.c", "{b}.c = 1", "{b}()", "{b} + 1", "{b} ? 1 : 2", "{b} += 1", "[]", "[b]", "[b] = c", "[b].c", "[b].c = 1", "[1]", "[b] + 1", "[b] ? 1 : 2", "[b] += 1", "function () {}", "class {}", "-b", "++b", "b++", "new b", "`t`", "/r/", "import(b)", "...b"]

const members = [
  "a", "a = 1", "a += 1", "...b", "...b = 1", "...[b]", "...{b}", "a()", "a () {}", "a (b, b) {}", "\"a\" () {}", "1 () {}", "[a] () {}",
  "get a () {}", "set a (b) {}", "get \"a\" () {}", "set 1 (b) {}", "get [a] () {}", "set [a] (b) {}", "get a (b) {}", "set a () {}", "set a (...b) {}",
  "async a () {}", "async \"a\" () {}", "async 1 () {}", "async [a] () {}", "async\na () {}", "*a () {}", "*\"a\" () {}", "*[a] () {}", "* () {}", "*a: 1", "*a",
  "async *a () {}", "async *\"a\" () {}", "async *[a] () {}", "async *() {}", "async\n*a () {}", "get *a () {}", "set *a () {}", "foo *a () {}",
  "async: 1", "get: 1", "set: 1", "async", "get", "set", "get a", "a b", "1", "\"a\"", "[a]", "1 b", "[a] b", "=", "?", "a () { super.a() }", "a () { super() }",
  "__proto__: 1, __proto__: 2", "arguments", "eval", "yield", "\\u0079ield", "a: b.c = 1", "[a]: {b = 1}.c", "\"a\": {b = 1}.c", "__proto__: a, \"__proto__\": b", "__proto__, __proto__: 1", "a: 1, a: 2", "a, a", "b: c, d: c", "\"b\": c, \"d\": c", "[b]: c, [d]: c",
]

const contexts = {
  expression: (object) => `(${object})`,
  assignment: (object) => `(${object} = x)`,
  variable: (object) => `var ${object} = x`,
  lexical: (object) => `let ${object} = x; let b`,
  constant: (object) => `const ${object} = x; b`,
  parameter: (object) => `function f (${object}) { let b }`,
  arrow: (object) => `(${object}) => 1`,
  asynchronous: (object) => `async (${object}) => 1`,
  call: (object) => `async(${object})`,
  generator: (object) => `function* g () { (${object}) }`,
  awaiting: (object) => `async function f () { (${object}) }`,
  strict: (object) => `"use strict"; (${object} = x)`,
  loop: (object) => `for (${object} of x) {}`,
  field: (object) => `class A { b = ${object} }`,
}

function objects () {
  const pairs = keys.flatMap((key) => values.map((value) => `${key}: ${value}`))
  return [...pairs, ...members].flatMap((member) => [`{ ${member} }`, `{ ${member}, z }`, `{ z: { ${member} } }`])
}

module.exports = { contexts, objects }
