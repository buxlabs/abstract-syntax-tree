const test = require("node:test")
const assert = require("node:assert")
const { parse, generate } = require("../..")

function assertPrinted(source, expected = source, options) {
  const tree = parse(source, { next: true, ...options })
  assert.strictEqual(generate(tree).trimEnd(), expected)
}

const script = {
  "an empty program": [""],
  "variable declarations": ["var a;\nlet b = 1, c;\nconst d = 2;"],
  "patterns": ["const {a, b: c, [d]: e, f = 1, ...g} = h;"],
  "an array pattern": ["const [a, , b = 1, ...c] = d;"],
  "an empty object pattern": ["const {} = a;"],
  "blocks": ["{}\n{\n  a;\n  {\n    b;\n  }\n}", "{}\n{\n  a;\n  {\n    b;\n  }\n}"],
  "an empty statement": [";"],
  "if": ["if (a) b;\nif (a) b; else c;\nif (a) {} else if (b) {} else {}"],
  "labels, break and continue": ["a: for (;;) {\n  break;\n  break a;\n  continue;\n  continue a;\n}", "a: for (; ; ) {\n  break;\n  break a;\n  continue;\n  continue a;\n}"],
  "switch": ["switch (a) {\n  case 1:\n    b;\n    break;\n  default:\n    c;\n}"],
  "an empty switch": ["switch (a) {}", "switch (a) {\n}"],
  "return": ["function f() {\n  return;\n  return a;\n}"],
  "throw": ["throw a;"],
  "try": ["try {} catch {}\ntry {} catch (a) {}\ntry {} finally {}\ntry {} catch ({a}) {} finally {}"],
  "loops": ["while (a) b;\ndo b; while (a);"],
  "for": ["for (;;) ;\nfor (var i = 0, j; i < 1; i++) {}\nfor (i = 0; ; ) {}", "for (; ; ) ;\nfor (var i = 0, j; i < 1; i++) {}\nfor (i = 0; ; ) {}"],
  "for in and for of": ["for (const a in b) {}\nfor (a of b) {}\nfor (a.b in c) ;\nasync function f() {\n  for await (const d of e) {}\n}"],
  "debugger": ["debugger;"],
  "function declarations": ["function a() {}\nasync function b(c, d = 1, ...e) {}\nfunction* f() {}\nasync function* g() {}"],
  "class declarations": ["class A {}\nclass B extends A {}"],
  "class members": [
    "class A {\n  constructor() {}\n  static b() {}\n  get c() {}\n  static set c(d) {}\n  async *e() {}\n  [f]() {}\n  g;\n  static h = 1;\n  [i] = 2;\n}"
  ],
  "accessors": ["class A {\n  accessor b;\n  static accessor c = 1;\n  accessor [d];\n  accessor #e = 2;\n}"],
  "decorated classes": ["@a @b.c @d() @e.f(g) class H {}\nx = @i class {};"],
  "decorated class members": ["class A {\n  @b c() {}\n  @d static get e() {}\n  @f g;\n  @h static i = 1;\n  @j accessor k;\n  @l [m]() {}\n}"],
  "decorators that need parentheses": ["@(a[0]) @(b()()) @(c?.d) @(e || f) @(g[0]()) @(h?.()) class I {}"],
  "static blocks": ["class A {\n  static {\n    a;\n  }\n}"]
}

for (const [label, [source, expected]] of Object.entries(script)) {
  test(`generate: writes ${label}`, () => {
    assertPrinted(source, expected)
  })
}

const modules = {
  "a bare import": ["import \"a\";"],
  "imports": ["import a from \"b\";\nimport * as c from \"d\";\nimport {e, f as g} from \"h\";\nimport i, {j} from \"k\";\nimport l, * as m from \"n\";"],
  "an import with no names": ["import {} from \"a\";"],
  "an import with no names and attributes": ["import {} from \"a\" with {type: \"json\"};", "import {} from \"a\" with { type: \"json\" };"],
  "a default import with no other names": ["import a, {} from \"b\";", "import a from \"b\";"],
  "import attributes with quoted names": ["import a from \"b\" with {\"type\": \"json\"};\nexport * from \"c\" with {\"d-e\": \"f\"};", "import a from \"b\" with { \"type\": \"json\" };\nexport * from \"c\" with { \"d-e\": \"f\" };"],
  "exported decorated classes": ["export @a class B {}\nexport default @c class {}"],
  "import phases": ["import source a from \"b\";\nimport defer * as c from \"d\";\nimport source from \"e\";\nimport defer from \"f\";"],
  "dynamic import phases": ["import.source(\"a\");\nimport.defer(\"b\", c);"],
  "import attributes": ["import a from \"b\" with {type: \"json\", c: \"d\"};", "import a from \"b\" with { type: \"json\", c: \"d\" };"],
  "named exports": ["const a = 1, b = 2;\nexport {};\nexport {a, b as c};\nexport {d} from \"e\";"],
  "export attributes": ["export {a} from \"b\" with {type: \"json\", c: \"d\"};\nexport * from \"e\" with {type: \"json\", f: \"g\"};", "export {a} from \"b\" with { type: \"json\", c: \"d\" };\nexport * from \"e\" with { type: \"json\", f: \"g\" };"],
  "exported declarations": ["export const a = 1;\nexport function b() {}\nexport class C {}"],
  "a default expression": ["export default a;"],
  "a default object": ["export default {};"],
  "a default function": ["export default function () {}"],
  "a default class": ["export default class {}"],
  "export all": ["export * from \"a\";\nexport * as b from \"c\";"]
}

for (const [label, [source, expected]] of Object.entries(modules)) {
  test(`generate: writes ${label}`, () => {
    assertPrinted(source, expected, { module: true })
  })
}

test("generate: writes with", () => {
  const identifier = (name) => ({ type: "Identifier", name })
  const body = { type: "ExpressionStatement", expression: identifier("b") }
  assert.strictEqual(generate({ type: "WithStatement", object: identifier("a"), body }), "with (a) b;")
})

test("generate: writes a block and a class body that have no list", () => {
  assert.strictEqual(generate({ type: "BlockStatement" }), "{}")
  assert.strictEqual(generate({ type: "ClassBody" }), "{}")
})

test("generate: leaves out the semicolon after a field keyed by a function", () => {
  const key = { type: "FunctionExpression", params: [], body: { type: "BlockStatement", body: [] } }
  assert.strictEqual(generate({ type: "PropertyDefinition", computed: true, key, value: null }), "[function () {}]")
})

test("generate: keeps the braces of an import with no names only where they were written", () => {
  assert.strictEqual(parse('import {} from "foo"').body[0].braces, true)
  for (const source of ['import "foo"', 'import foo from "bar"', 'import foo, {} from "bar"', 'import { foo } from "bar"', 'import * as foo from "bar"']) {
    assert.strictEqual("braces" in parse(source).body[0], false, source)
  }
  for (const options of [{}, { typescript: true }]) {
    assert.strictEqual(generate(parse('import {} from "foo"', options)), 'import {} from "foo";\n')
    assert.strictEqual(generate(parse('import "foo"', options)), 'import "foo";\n')
    const source = 'import { /* bar */ } from "foo"'
    assert.strictEqual(generate(parse(source, { ...options, whitespace: true })), source)
  }
})
