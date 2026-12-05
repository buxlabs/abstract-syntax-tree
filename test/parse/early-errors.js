const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../..")

const invalid = {
  "an object method split after async": "x = { async\n* f() {} }",
  "a for of loop over a variable named async": "async () => { for (async\nof []); }",
  "deleting a private member of an optional chain": "class A { #a; b() { delete this?.#a } }",
  "deleting a private member deeper in an optional chain": "class A { #a; b() { delete this?.c.#a } }",
  "constructing super": "class A extends B { constructor() { new super() } }",
  "reading an undeclared private field after a string": "class A { b() { \"c\" && this.#a } }",
  "reading an undeclared private field after import.meta": "class A { b() { import.meta && this.#a } }",
  "calling super in a static method named constructor": "class A extends B { static constructor() { super() } }",
  "a default in an object that is a member target of for of": "for ({ a = 0 }.x of b);",
  "a default in an object that is a member target of for in": "for ({ a = 0 }.x in b);",
  "a default in an array that is a member target of for of": "for ([{ a = 1 }].x of b);",
  "a default in an object that starts a for loop": "for ({ a = 1 }.x = 1;;);",
  "an in expression in an arrow that starts a for loop": "for (() => x in y;;);",
  "a class named eval through an escape": "class ev\\u0061l {}",
  "a class expression named arguments through an escape": "x = class argument\\u0073 {}",
  "a const without a value before of": "const a\nof",
  "a using without a value before of": "{ using a\nof }",
  "an await using without a value before of": "async function f() { await using a\nof }",
  "extending an await expression": "class A extends await b {}",
  "yield in a default of an arrow parameter": "function* f() { (a = 3 + b.c(yield) ** 2) => {} }",
  "a property name followed by a computed method": "x = { a [b]() {} }",
  "a property name followed by a string method": "x = { a \"b\"() {} }",
  "a property name followed by a number method": "x = { a 1() {} }",
  "a computed object method split after async": "x = { async\n[a]() {} }",
  "a string object method split after async": "x = { async\n\"a\"() {} }",
  "an escaped eval as a variable": "let ev\\u0061l",
  "an escaped arguments as a function name": "function argument\\u0073() {}",
  "an escaped eval as a parameter": "(ev\\u0061l) => 1",
  "an escaped arguments as an imported name": "import { a as argument\\u0073 } from \"b\"",
  "an assignment to an escaped eval": "ev\\u0061l = 1",
  "an update of an escaped arguments": "argument\\u0073++",
  "deleting a private member of a chain in the middle": "class A { #a; b() { delete this.c?.#a } }",
  "deleting a private member after a call in a chain": "class A { #a; b() { delete this?.c().#a } }",
  "deleting an optional private member in parentheses": "class A { #a; b() { delete (this?.#a) } }",
  "calling super in a static method with a string name": "class A extends B { static \"constructor\"() { super() } }",
  "calling super in a static getter named constructor": "class A extends B { static get constructor() { super() } }",
  "a jsx spread attribute value": "x = <a b={...c} />",
  "an in expression in an arrow with parameters that starts a for loop": "for ((a, b) => c in d;;);",
  "an in expression in an async arrow that starts a for loop": "for (async () => c in d;;);",
  "an in expression in an async arrow with parameters that starts a for loop": "for (async (a, b) => c in d;;);",
  "an in expression in an assigned arrow that starts a for loop": "for (var a = () => b in c;;);",
  "an in expression after a comma that starts a for loop": "for (a, b in c;;);",
  "an in expression in an arrow after a comma that starts a for loop": "for (a, () => b in c;;);",
  "a repeated prototype in an object that is a member target of for of": "for ({ __proto__: 1, __proto__: 2 }.c of d);",
  "yield in a call inside an arrow parameter": "function* f() { (a = b.c(yield)) => {} }",
  "yield in a computed member inside an arrow parameter": "function* f() { (a = b.c[yield]) => {} }",
  "yield in a conditional inside an arrow parameter": "function* f() { (a = b ? yield : 1) => {} }",
  "yield in a template inside an arrow parameter": "function* f() { (a = `${yield}`) => {} }",
  "yield in a pattern inside an arrow parameter": "function* f() { ([a = b.c(yield)]) => {} }",
  "yield in a computed class key inside an arrow parameter": "function* f() { (a = class { [yield]() {} }) => {} }",
  "yield in an async arrow parameter": "function* f() { async (a = b.c(yield)) => {} }",
  "await in a call inside an arrow parameter": "(a = b.c(await d)) => {}",
  "await in a conditional inside an async function arrow parameter": "async function f() { (a = b ? await d : 1) => {} }",
  "await in a call inside an async arrow parameter": "async (a = b.c(await d)) => {}",
  "a catch clause without a try": "catch (a) {}",
  "a finally clause without a try": "finally {}",
  "an await using declaration in a static block": "class A { static { await using a = b } }",
  "an awaited using as the base of a power": "await using ** a",
  "a pattern as a later binding of a using declaration": "{ using a = b, { c } = d }",
  "a for await loop with semicolons": "async function f() { for await (;;) {} }",
  "a for await loop with a declaration and semicolons": "async function f() { for await (let a = 1;;) {} }",
  "a for await loop over the keys of an object": "async function f() { for await (a in b) {} }",
  "a default in an object that is a member in an array in parentheses": "([{ a = 1 }.b])",
  "a default in an object before a member in parentheses": "({ a = 1 }, b.c)",
  "a default in an object in nested parentheses": "(({ a = 1 }), 1)",
  "a default in an object that is a member after an assignment": "({ a = 1 } = b, { c = 1 }.d)",
  "a setter without a parameter": "x = { set a() {} }",
  "a setter with two parameters": "x = { set a(b, c) {} }",
  "a default in an object that is a member in parentheses": "({ a = 1 }.b)",
  "a default in an object that is a member in a sequence": "(a, { b = 1 }.c)",
  "a duplicate __proto__ in an async call": "async({ __proto__: a, __proto__: b })",
  "an arrow after new": "new a => 1",
  "an async arrow after new": "new async => 1",
  "a decorator named await": "@await class A {}",
  "a decorator named yield": "@yield class A {}",
  "an async arrow with a parameter named await": "async await => 1",
  "an async arrow with a parameter named yield": "async yield => 1",
  "an async arrow with a parameter named let": "async let => 1",
  "an async arrow with a parameter named static": "async static => 1",
  "a let binding named let": "let let = 1",
  "a destructured binding named let": "let [let] = a",
  "a destructured binding named yield": "var [yield] = a",
  "a function named yield": "function yield() {}",
  "a function named yield through an escape": "function yi\\u0065ld() {}",
  "a parameter repeated in a method": "x = { a(b, b) {} }",
  "half of a surrogate pair in a name": "a\ud800",
  "an identifier escape without a first digit": "\\uZ000",
  "an identifier escape without a second digit": "\\u0Z00",
  "an identifier escape without a third digit": "\\u00Z0",
  "an identifier escape without a fourth digit": "\\u000Z",
  "a line feed in a regular expression": "/a\n/",
  "a carriage return in a regular expression": "/a\r/",
  "a line separator in a regular expression": "/a\u2028/",
  "a line feed in a class of a regular expression": "/[\n]/",
  "a template that ends after a substitution": "`${a}",
  "a tagged template that ends after a bad escape": "a`\\u\r",
  "a closing tag after an opening fragment": "<></a>",
  "two expressions in a jsx child": "<a>{b c}</a>",
  "two expressions in a jsx spread child": "<a>{...b c}</a>",
  "a jsx attribute string without an end": "<a b=\"c",
}

for (const [label, source] of Object.entries(invalid)) {
  test(`parse: rejects ${label}`, () => {
    assert.throws(() => parse(source, { next: true, jsx: true }), { name: "SyntaxError" })
  })
}

const valid = {
  "an async generator method": "x = { async *f() {} }",
  "a method named async on its own line": "x = { async\n() {} }",
  "a shorthand property named async": "x = { async\n}",
  "a for await loop over a variable named async": "async () => { for await (async of []); }",
  "a for of loop over a member of async": "for (async.a of b);",
  "a for of loop over async in parentheses": "for ((async) of b);",
  "a for of loop over an escaped async": "for (\\u0061sync of b);",
  "a for loop starting with an arrow named of": "for (async of => {};;);",
  "deleting a member of a private value": "class A { #a; b() { delete this.#a.c } }",
  "deleting a member after a private one in a chain": "class A { #a; b() { delete this?.#a.c } }",
  "constructing a member of super": "class A extends B { c() { new super.d() } }",
  "calling super in a constructor written as a string": "class A extends B { \"constructor\"() { super() } }",
  "using super in a static method named constructor": "class A extends B { static constructor() { super.c() } }",
  "a default in a pattern of for of": "for ({ a = 0 } of b);",
  "a default in an assigned pattern that starts a for loop": "for ({ a = 1 } = b;;);",
  "an in expression in parentheses in an arrow that starts a for loop": "for (() => (x in y);;);",
  "an in expression in an arrow body that starts a for loop": "for (() => { x in y };;);",
  "a class named with an escape": "class \\u0061 {}",
  "a const with a value on the next line": "const a\n= 1",
  "a const in a for of loop split before of": "for (const a\nof b);",
  "extending an await expression in parentheses": "class A extends (await b) {}",
  "yield used by a generator": "function* f() { a.b(yield) ** 2 }",
  "an escaped eval that is only read": "x = ev\\u0061l",
  "an escaped arguments as a property name": "x = { argument\\u0073: 1 }",
  "a computed getter on the line after get": "x = { get\n[a]() {} }",
  "a computed async method": "x = { async [a]() {} }",
  "an in expression in a block arrow with parameters that starts a for loop": "for ((a) => { b in c };;);",
  "an in expression in parentheses after a comma that starts a for loop": "for (a, (b in c);;);",
  "an in expression in a call after a comma that starts a for loop": "for (a, b(c in d);;);",
  "a repeated prototype in a pattern of for of": "for ({ __proto__: a, __proto__: b } of c);",
  "a repeated prototype in a pattern of for in": "for ([{ __proto__: a, __proto__: b }] in c);",
  "a generator inside an arrow parameter": "function* f() { (a = function* () { yield }) => {} }",
  "an async arrow inside an arrow parameter": "(a = async () => await b) => {}",
  "yield before an arrow": "function* f() { b(yield, (a) => 1) }",
  "await before an arrow": "x(await b, (a) => 1)",
  "an arrow between two yields": "function* f() { yield; (a) => a; yield }",
  "a private field read after a string that starts a method": "class A { #a; b() { \"c\" && this.#a } }",
  "a private field declared after a method that starts with a string": "class A { b() { \"c\" && this.#a } #a }",
  "a private field in a call on a string that starts a method": "class A { #a; b() { \"c\".d(this.#a) } }",
  "a private field assigned after a string and a comma": "class A { #a; b() { \"c\", this.#a = 1 } }",
  "a private field after a string that starts an arrow body": "class A { #a; b() { return () => { \"c\" + this.#a } } }",
  "a private name tested after a string that starts a method": "class A { #a; b() { \"c\" && #a in this } }",
  "a private field after a second directive": "class A { #a; b() { \"c\"; \"d\" ? this.#a : 0 } }",
  "a private field after import.meta that starts a statement": "class A { #a; b() { import.meta.url && this.#a } }",
  "a private field after import.meta and a comma": "class A { #a; b() { import.meta, this.#a } }",
  "a private field in a deferred import that starts a statement": "class A { #a; b() { import.defer(this.#a) } }",
  "a use strict directive before a name on the next line": "\"use strict\"\na",
  "a use strict string continued by an operator on the next line": "\"use strict\"\n+ a",
  "a use strict string continued by a comma on the next line": "\"use strict\"\n, a",
  "a use strict string continued by a question mark on the next line": "\"use strict\"\n? a : b",
  "a use strict string continued by a template on the next line": "\"use strict\"\n`a`",
  "a use strict string continued by a member on the next line": "\"use strict\"\n.a",
  "a use strict directive before a name on the next line of a function": "function f() { \"use strict\"\n a }",
  "a use strict string continued by an operator in a function": "function f() { \"use strict\"\n + a }",
  "a use strict string continued by a comma in a function": "function f() { \"use strict\"\n , a }",
  "a use strict string continued by a question mark in a function": "function f() { \"use strict\"\n ? a : b }",
  "a use strict string continued by a template in a function": "function f() { \"use strict\"\n `a` }",
  "a use strict string continued by a member in a function": "function f() { \"use strict\"\n .a }",
  "an async call after a yield in parentheses": "function* f() { (yield, async(a)) }",
  "parentheses after a yield in parentheses": "function* f() { (yield, (a)) }",
  "a variable named using after await": "await using",
  "a member of a variable named using after await": "await using.a",
  "an array member of a variable named using": "using [a] = b",
  "a setter with a comma after its parameter": "x = { set a(b,) {} }",
  "a private getter and setter of the same name": "class A { get #a() {} set #a(b) {} }",
  "a static private getter and setter of the same name": "class A { static get #a() {} static set #a(b) {} }",
  "parentheses after an await in parentheses": "(await a, (b))",
  "an async call after an await in parentheses": "(await a, async(b))",
  "a variable named as": "as",
  "an arrow with a parameter named as": "as => 1",
  "an async arrow with a parameter named of": "async of => 1",
  "a tagged template with a carriage return after a bad escape": "a`\\u\r`",
  "a tagged template with a substitution after a bad escape": "a`\\u\r\n${b}\\u\n`",
}

for (const [label, source] of Object.entries(valid)) {
  test(`parse: accepts ${label}`, () => {
    assert.doesNotThrow(() => parse(source, { next: true }))
  })
}

for (const source of ["\"\\", "'\\", "a = \"b\\", "x = 1\n\"abc\\"]) {
  test(`parse: reports a string that ends in a backslash in ${JSON.stringify(source)}`, () => {
    assert.throws(() => parse(source), {
      name: "SyntaxError",
      description: "Unterminated string literal",
    })
  })
}

test("parse: ends a default import named source after its name", () => {
  const [specifier] = parse('import source from "a"', { next: true, ranges: true, loc: true })
    .body[0].specifiers
  assert.strictEqual(specifier.end, 13)
  assert.deepStrictEqual(specifier.range, [7, 13])
  assert.deepStrictEqual(specifier.loc.end, { line: 1, column: 13 })
})

test("parse: reads text after a jsx spread child", () => {
  const types = (source) =>
    parse(source, { jsx: true }).body[0].expression.children.map((child) => child.type)
  assert.deepStrictEqual(types("<a>{...b}c</a>"), ["JSXSpreadChild", "JSXText"])
  assert.deepStrictEqual(types("<a>{ ...b } c {d}</a>"), [
    "JSXSpreadChild",
    "JSXText",
    "JSXExpressionContainer",
  ])
})

const words = ["let", "static", "interface", "package", "private", "protected", "public", "implements", "yield"]

for (const word of words) {
  const escaped = `\\u{${word.charCodeAt(0).toString(16)}}${word.slice(1)}`
  test(`parse: destructures a property named ${word} through an escape`, () => {
    const [, statement] = parse(`let a; ({ ${escaped}: a } = b)`).body
    assert.strictEqual(statement.expression.left.properties[0].key.name, word)
  })
}

const redeclared = [
  "try {} catch (a) { var a }",
  "try {} catch (a) { var a = 1 }",
  "try {} catch (a) { { var a } }",
  "try {} catch (a) { for (var a;;) {} }",
  "try {} catch (a) { for (var a in b); }",
  "try {} catch (a) { for (var a of b); }",
  "try {} catch (a) { { function a () {} } }",
  "function f () { try {} catch (a) { var a } }",
  "try {} catch (a) { var a; var a }",
]

for (const source of redeclared) {
  test(`parse: declares a variable named like the catch binding in ${source}`, () => {
    assert.doesNotThrow(() => parse(source, { lexical: true }))
  })
}

const clashing = [
  "try {} catch ([a]) { var a }",
  "try {} catch ({ a }) { var a }",
  "try {} catch (a) { let a }",
  "try {} catch (a) { function a () {} }",
  "try {} catch (a) { var a; let a }",
  "try {} catch (a) { let a; var a }",
  "let a; try {} catch (a) { var a }",
  "try {} catch (a) { var a } let a",
  "try {} catch ([a, a]) {}",
]

for (const source of clashing) {
  test(`parse: reports a clash with the catch binding in ${source}`, () => {
    assert.throws(() => parse(source, { lexical: true }), { name: "SyntaxError" })
  })
}

test("parse: reports deleting a private member in preserved parentheses", () => {
  const source = "class A { #a; b() { delete (this.#a) } }"
  assert.throws(() => parse(source, { preserveParens: true }), { name: "SyntaxError" })
})

test("parse: keeps a jsx spread child in a fragment", () => {
  const [statement] = parse("<>{...a} b</>", { jsx: true }).body
  assert.deepStrictEqual(
    statement.expression.children.map((child) => child.type),
    ["JSXSpreadChild", "JSXText"]
  )
})

const texts = {
  "a carriage return and a line feed": ["<a>b\r\nc</a>", "b\nc"],
  "a lone carriage return": ["<a>b\rc</a>", "b\rc"],
  "a line separator": ["<a>b\u2028c</a>", "b\u2028c"],
  "a paragraph separator": ["<a>b\u2029c</a>", "b\u2029c"],
}

for (const [label, [source, expected]] of Object.entries(texts)) {
  test(`parse: reads a jsx text with ${label}`, () => {
    const [text] = parse(source, { jsx: true }).body[0].expression.children
    assert.strictEqual(text.value, expected)
  })
}

test("parse: counts the lines of a jsx text that holds separators", () => {
  assert.throws(() => parse("<a>\u2028\r\n\u2029</a>;\n )", { jsx: true }), {
    message: "[5:1-5:2]: Unexpected token: ')'",
  })
})

const arrows = ["a => 1", "async => 1", "async a => 1", "as => 1", "export default async => 1", "new (a => 1)"]

for (const source of arrows) {
  test(`parse: reads the arrow in ${source} the same with and without scopes`, () => {
    assert.deepStrictEqual(parse(source, { lexical: true }), parse(source, { lexical: false }))
  })
}
