const test = require("node:test")
const assert = require("node:assert")
const { parse, generate } = require("../../..")
const catalog = require("../../whitespace/catalog")

const options = { ...catalog.options, whitespace: true }

const write = (source) => generate(parse(source, options))

for (const [label, [text]] of Object.entries(catalog.cases)) {
  test(`generate: writes ${label} back as it was`, () => {
    const sources = [
      { label: "nothing", source: catalog.plain(text) },
      { label: "numbers", source: catalog.numbered(text) },
      ...catalog.variantsOf(text),
    ]
    for (const { label: gap, source } of sources) {
      assert.strictEqual(write(source), source, gap)
    }
  })
}

const sources = {
  "the function of the question": "function        Hello       (/*foo*/    a,     b       ) {}",
  "code in the standard style": "const a = require('b')\n\nfunction c (d) {\n  return a(d)\n}\n\nmodule.exports = { c }\n",
  "code in the prettier style": "import a from \"b\";\n\nexport function c(d) {\n  return a(d);\n}\n",
  "code indented with tabs": "if (a) {\n\tb()\n} else {\n\tc()\n}\n",
  "code with windows line endings": "const a = 1;\r\nconst b = 2;\r\n",
  "code on one line": "var a=1,b=2;function c(d,e){return d+e}c(a,b)",
  "aligned assignments": "const a   = 1\nconst bcd = 2\n",
  "blank lines between statements": "a\n\n\nb\n\n",
  "a trailing space on every line": "a \nb \n",
  "a documentation comment": "/**\n * Adds.\n * @param {number} a\n */\nfunction add (a) {}\n",
  "a comment after a statement": "a() // b\nc()\n",
  "comments around a block": "if (a) /* b */ { // c\n  d\n  // e\n} /* f */\n",
  "a comment in an empty function": "function a () {\n  // b\n}\n",
  "a comment in an empty object": "a = {\n  // b\n}\n",
  "a comment in an empty array": "a = [ /* b */ ]\n",
  "a comment in an empty call": "a( /* b */ )\n",
  "a comment in an empty class": "class A {\n  // b\n}\n",
  "a comment in an empty switch": "switch (a) {\n  // b\n}\n",
  "comments in a switch": "switch (a) {\n  // b\n  case 1: // c\n    d\n    break\n  // e\n  default:\n    // f\n}\n",
  "comments in an object": "a = {\n  // b\n  c: 1, // d\n  /* e */ f: 2\n  // g\n}\n",
  "comments in parameters": "function a (/* b */ c /* d */, e /* f */) {}\n",
  "comments in a chain": "a\n  // b\n  .c()\n  /* d */\n  .e()\n",
  "comments in a conditional": "a\n  ? b // c\n  : d // e\n",
  "comments in an import": "import /* a */ b, { c /* d */, e as /* f */ g } from 'h' // i\n",
  "comments in a class": "class A /* b */ extends C {\n  // d\n  static e = 1 // f\n\n  /** g */\n  h () {}\n}\n",
  "comments in jsx": "a = (\n  <b c=\"d\" /* e */>\n    {/* f */}\n    {g /* h */}\n  </b>\n)\n",
  "an object over lines with a comma after its last property": "a = {\n  b: 1,\n  c: 2,\n}\n",
  "an array over lines": "a = [\n  1,\n  2\n]\n",
  "parameters over lines": "function a (\n  b,\n  c\n) {}\n",
  "arguments over lines": "a(\n  b,\n  c,\n)\n",
  "operators at the start of lines": "a =\n  b\n  + c\n  - d\n",
  "redundant parentheses": "a = ((b)) + (c * d)\n",
  "semicolons in a row": "a;;b;;;\n",
  "strings in both quotes": "a = 'b' + \"c\" + `d`\n",
  "numbers in every notation": "a = [0x1F, 0b11, 0o17, 1_000, 1e3, .5, 5., 1n]\n",
  "a string with escapes": "a = '\\u0061\\x62\\n\\'' + \"\\\"\"\n",
  "an identifier with an escape": "var \\u0061 = 1\n",
  "a property with an escape": "a.\\u0062 = 1\n",
  "a private name with an escape": "class A { #\\u0061 = 1 }\n",
  "a regular expression with flags": "a = /b[/]\\/c/gimsuy\n",
  "a template over lines": "a = `b\n  ${c}\n    ${ d }e\n`\n",
  "a template with windows line endings": "a = `b\r\n${c}\r\n`\r\n",
  "a hashbang": "#!/usr/bin/env node\n'use strict'\n\na()\n",
  "a byte order mark": "\ufeffa()\n",
  "directives": "'use strict';\n\"use asm\"\nfunction a () { 'use strict' }\n",
  "an immediately invoked function": ";(function () {\n  a()\n})()\n",
  "an arrow function with and without parentheses": "a = b => c\nd = (e) => f\ng = async h => i\n",
  "a new with and without parentheses": "a = new B\nc = new D()\n",
  "a class with every kind of member": "class A extends B {\n  static #a = 1;\n  b;\n  static { c() }\n  constructor () { super() }\n  get d () { return this.#a }\n  set d (f) {}\n  static async * [g] () {}\n}\n",
  "labels and loops": "a: for (let b = 0; b < c; b++) {\n  if (d) continue a\n  else break a\n}\n",
  "a for with nothing in it": "for ( ; ; ) ;\n",
  "optional chains": "a?.b?.[c]?.(d)\n",
  "a jsx tree": "a = (\n  <b c=\"d\" e={f} {...g}>\n    text {h}\n    <i.j />\n    <></>\n  </b>\n)\n",
  "jsx attributes over lines": "<a\n  b='c'\n  d\n/>\n",
  "jsx text with entities": "<a>&amp; &#123; b</a>\n",
}

for (const [label, source] of Object.entries(sources)) {
  test(`generate: writes ${label} back as it was`, () => {
    assert.strictEqual(write(source), source)
  })
}

test("generate: writes kept whitespace whatever its formatting options are", () => {
  const source = "function a () {\n\treturn b\n}\n"
  const formatting = { indent: "    ", lineEnd: "\r\n", startingIndentLevel: 2, comments: true }
  assert.strictEqual(generate(parse(source, options), formatting), source)
})

test("generate: writes kept whitespace to a stream", () => {
  const source = "a  ( /*b*/ )\n"
  let written = ""
  const output = { write: (code) => (written += code) }
  generate(parse(source, options), { output })
  assert.strictEqual(written, source)
})
