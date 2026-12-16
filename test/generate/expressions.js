const test = require("node:test")
const assert = require("node:assert")
const { parse, generate } = require("../..")

function assertPrinted(source, expected = source, options) {
  const tree = parse(source, { next: true, ...options })
  assert.strictEqual(generate(tree).trimEnd(), expected)
}

const cases = {
  "literals": ["x = [1, 'a', \"b\", true, null, 0x10, 1n, /a+/gi];", "x = [1, \"a\", \"b\", true, null, 16, 1n, /a+/gi];"],
  "arrays with holes": ["x = [];\nx = [, a];\nx = [a, , b];\nx = [a, , ];"],
  "an array with a trailing comma": ["x = [a, ];", "x = [a];"],
  "an empty object": ["x = {};"],
  "object properties": ["x = {a: 1, \"b\": 2, [c]: 3, d, ...e};", "x = {\n  a: 1,\n  \"b\": 2,\n  [c]: 3,\n  d,\n  ...e\n};"],
  "nested objects": ["x = {a: {b: 1}};", "x = {\n  a: {\n    b: 1\n  }\n};"],
  "object methods": [
    "x = {a() {}, *b() {}, async c() {}, async *d() {}, get e() {}, set e(f) {}, [g]() {}};",
    "x = {\n  a() {},\n  *b() {},\n  async c() {},\n  async *d() {},\n  get e() {},\n  set e(f) {},\n  [g]() {}\n};"
  ],
  "functions": ["x = function () {};\nx = function a(b, c) {};\nx = async function () {};\nx = function* () {};", "x = function () {};\nx = function a(b, c) {};\nx = async function () {};\nx = function* () {};"],
  "arrow functions": ["x = () => 1;\nx = a => a;\nx = (a, b) => a;\nx = async a => await a;\nx = ({a}) => a;\nx = (...a) => a;\nx = (a = 1) => a;"],
  "an arrow function returning an object": ["x = () => ({});"],
  "an arrow function with a block": ["x = () => {};"],
  "classes": ["x = class {};\nx = class A extends B {};"],
  "a class extending an expression": ["x = class extends (a || b) {};\nx = class extends a.b {};\nx = class extends b() {};\nx = class extends class {} {};\nx = class extends (function () {}) {};"],
  "unary operators": ["!a;\n-a;\n+a;\n~a;\ntypeof a;\nvoid 0;\ndelete a.b;"],
  "repeated signs": ["- -a;\n+ +a;\n- --a;\n+ ++a;\n-+a;\n!!a;"],
  "a unary operator before a looser expression": ["!(a && b);\ntypeof (a + b);\n-(a ** 2);"],
  "update operators": ["a++;\n--a;"],
  "assignments": ["a = b;\na += b;\na ??= b;\n[a, b] = c;"],
  "an assignment to an object pattern": ["({a} = b);"],
  "binary operators by precedence": ["a + b * c;\n(a + b) * c;\na - (b - c);\na - b - c;"],
  "exponentiation": ["a ** b ** c;\n(a ** b) ** c;\n(-a) ** b;\na ** -b;"],
  "logical operators": ["a && b || c;\na && (b || c);\n(a ?? b) || c;\na ?? (b && c);"],
  "operands that always need parentheses": ["x = (() => a) + {} + (function () {});", "x = (() => a) + ({}) + (function () {});"],
  "the in operator": ["x = a in b;", "x = (a in b);"],
  "conditionals": ["a ? b : c;\n(a ? b : c) ? d : e;\n(a = b) ? c : d;\n(() => a) ? b : c;\na ? b : c ? d : e;"],
  "sequences": ["a, b;\nf((a, b));", "(a, b);\nf((a, b));"],
  "calls": ["f();\nf(a, ...b);\nf?.(a);\n(a || b)();\n(() => {})();"],
  "a called function expression": ["(function () {})();"],
  "new": ["new A();\nnew A(b);\nnew a.b();\nnew (a())();\nnew (a().b)();\nnew (a || b)();"],
  "new without parentheses": ["new A;", "new A();"],
  "members": ["a.b;\na[b];\na?.b;\na?.[b];\n(a || b).c;"],
  "a member of a literal": ["\"a\".length;\n1..toString();", "(\"a\").length;\n(1).toString();"],
  "private fields": ["class A {\n  #b;\n  c() {\n    return this.#b;\n  }\n}"],
  "this and super": ["class A extends B {\n  constructor() {\n    super();\n    this.a = super.b;\n  }\n}"],
  "meta properties": ["function f() {\n  new.target;\n}"],
  "parentheses that end an optional chain": ["(a?.b).c;\n(a?.b)();\n(a?.())[b];\n(a?.b)?.c;\n(a?.b)`c`;"],
  "an optional chain being constructed": ["new (a?.b)();\nnew (a?.b).c();"],
  "an arrow function returning an assignment to an object pattern": ["x = a => ({} = a);\nx = a => ({b} = a);\nx = a => [b] = a;\nx = a => b = a;"],
  "a dynamic import with options": ["import(\"a\", b);\nimport(\"c\", (d, e));"],
  "templates": ["x = ``;\nx = `a${b}c${d}`;\nx = a`b`;\nx = a.b`c${d}`;\nx = (a || b)`c`;", "x = ``;\nx = `a${b}c${d}`;\nx = a`b`;\nx = (a.b)`c${d}`;\nx = (a || b)`c`;"],
  "yield": ["function* f() {\n  yield;\n  yield a;\n  yield* b;\n}"],
  "await": ["await a;\nawait (a || b);\n(await a)();\nawait a();"],
  "a dynamic import": ["import(\"a\");"],
  "expression statements that would read as declarations": ["({});\n(function () {});\n(class {});"]
}

for (const [label, [source, expected]] of Object.entries(cases)) {
  test(`generate: writes ${label}`, () => {
    assertPrinted(source, expected, { module: true })
  })
}

const identifier = (name) => ({ type: "Identifier", name })

test("generate: writes literals that have no raw text", () => {
  const literal = (properties) => ({ type: "Literal", ...properties })
  assert.strictEqual(generate(literal({ value: "a\n\"" })), "\"a\\n\\\"\"")
  assert.strictEqual(generate(literal({ value: 1.5 })), "1.5")
  assert.strictEqual(generate(literal({ value: null })), "null")
  assert.strictEqual(generate(literal({ regex: { pattern: "a", flags: "g" } })), "/a/g")
  assert.strictEqual(generate(literal({ bigint: "12" })), "12n")
})

test("generate: writes a regular expression literal and a template element on their own", () => {
  assert.strictEqual(generate({ type: "RegExpLiteral", regex: { pattern: "a", flags: "" } }), "/a/")
  assert.strictEqual(generate({ type: "TemplateElement", value: { raw: "a" } }), "a")
})

test("generate: writes an arrow function that has no parameter list", () => {
  assert.strictEqual(generate({ type: "ArrowFunctionExpression", body: identifier("a") }), " => a")
})

test("generate: writes a unary operator that follows its argument", () => {
  assert.strictEqual(generate({ type: "UnaryExpression", prefix: false, operator: "!", argument: identifier("a") }), "a!")
})

test("generate: fails on a node type it does not know", () => {
  assert.throws(() => generate({ type: "Unknown" }), TypeError)
})

test("generate: writes infinite numbers that have no raw text", () => {
  const literal = (value) => ({ type: "Literal", value })
  assert.strictEqual(generate(literal(Infinity)), "1e999")
  assert.strictEqual(generate(literal(-Infinity)), "-1e999")
})

test("generate: keeps the value of a number too large for a double", () => {
  for (const source of [`foo = 0b${"1".repeat(1100)}`, `foo = 0o${"7".repeat(400)}`, `foo = 0x${"f".repeat(300)}`, "foo = 2e308", "foo = 1e999"]) {
    assert.strictEqual(generate(parse(source)), "foo = 1e999;\n", source)
  }
  assert.strictEqual(generate(parse("foo = -2e308")), "foo = -1e999;\n")
  assert.strictEqual(generate(parse("foo = { 2e308: bar }")), "foo = {\n  1e999: bar\n};\n")
  assert.strictEqual(generate(parse("foo = 2e308.bar")), "foo = (1e999).bar;\n")
})
