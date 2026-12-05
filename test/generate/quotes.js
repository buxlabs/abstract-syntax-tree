const test = require("node:test")
const assert = require("node:assert")
const { parse, generate } = require("../..")

const options = { next: true, jsx: true, raw: true }

const write = (source, quotes) => generate(parse(source, options), { quotes }).trimEnd()

const strings = {
  "a string in double quotes": ['a = "b";', "a = 'b';", 'a = "b";'],
  "a string in single quotes": ["a = 'b';", "a = 'b';", 'a = "b";'],
  "an empty string": ['a = "";', "a = '';", 'a = "";'],
  "a single quote in double quotes": ['a = "it\'s";', "a = 'it\\'s';", 'a = "it\'s";'],
  "a double quote in single quotes": ["a = 'say \"b\"';", "a = 'say \"b\"';", 'a = "say \\"b\\"";'],
  "an escaped single quote": ["a = 'it\\'s';", "a = 'it\\'s';", 'a = "it\'s";'],
  "an escaped double quote": ['a = "say \\"b\\"";', "a = 'say \"b\"';", 'a = "say \\"b\\"";'],
  "a needlessly escaped quote": ['a = "it\\\'s";', "a = 'it\\'s';", 'a = "it\\\'s";'],
  "both quotes": ['a = "\'\\"";', "a = '\\'\"';", 'a = "\'\\"";'],
  "an escaped backslash before the closing quote": ['a = "b\\\\";', "a = 'b\\\\';", 'a = "b\\\\";'],
  "an escaped backslash before a quote": ['a = "b\\\\\'";', "a = 'b\\\\\\'';", 'a = "b\\\\\'";'],
  "other escapes": ['a = "\\n\\t\\u0061\\x62\\0";', "a = '\\n\\t\\u0061\\x62\\0';", 'a = "\\n\\t\\u0061\\x62\\0";'],
  "a line continuation": ['a = "b\\\nc";', "a = 'b\\\nc';", 'a = "b\\\nc";'],
  "a line continuation with a carriage return": ['a = "b\\\r\nc";', "a = 'b\\\r\nc';", 'a = "b\\\r\nc";'],
  "a directive": ['"use strict";', "'use strict';", '"use strict";'],
  "a directive in a function": ["function a() {\n  'use strict';\n}", "function a() {\n  'use strict';\n}", 'function a() {\n  "use strict";\n}'],
  "an object key": ['a = {\n  "b": 1\n};', "a = {\n  'b': 1\n};", 'a = {\n  "b": 1\n};'],
  "a class member key": ["class A {\n  'b'() {}\n  'c' = 'd';\n}", "class A {\n  'b'() {}\n  'c' = 'd';\n}", 'class A {\n  "b"() {}\n  "c" = "d";\n}'],
  "a computed member": ['a["b"];', "a['b'];", 'a["b"];'],
  "an import": ['import a from "b";', "import a from 'b';", 'import a from "b";'],
  "an import of a module": ["import 'a';", "import 'a';", 'import "a";'],
  "an import attribute": ['import a from "b" with { type: "json" };', "import a from 'b' with { type: 'json' };", 'import a from "b" with { type: "json" };'],
  "an import attribute key": ["import a from 'b' with { 'c': 'd' };", "import a from 'b' with { 'c': 'd' };", 'import a from "b" with { "c": "d" };'],
  "an imported name": ['import {"a" as b} from "c";', "import {'a' as b} from 'c';", 'import {"a" as b} from "c";'],
  "an exported name": ["export {a as 'b'} from 'c';", "export {a as 'b'} from 'c';", 'export {a as "b"} from "c";'],
  "an exported namespace": ["export * as 'a' from 'b';", "export * as 'a' from 'b';", 'export * as "a" from "b";'],
  "an import expression": ['import("a");', "import('a');", 'import("a");'],
}

for (const [label, [source, single, double]] of Object.entries(strings)) {
  test(`generate: writes ${label} in single quotes`, () => {
    assert.strictEqual(write(source, "single"), single)
  })

  test(`generate: writes ${label} in double quotes`, () => {
    assert.strictEqual(write(source, "double"), double)
  })

  test(`generate: keeps the quotes of ${label} when they are automatic`, () => {
    assert.strictEqual(write(source, "auto"), source)
    assert.strictEqual(write(source), source)
  })

  test(`generate: keeps the value of ${label} in any quotes`, () => {
    const valuesOf = (code) => JSON.stringify(parse(code, { next: true, jsx: true }))
    assert.strictEqual(valuesOf(write(source, "single")), valuesOf(source))
    assert.strictEqual(valuesOf(write(source, "double")), valuesOf(source))
  })
}

const untouched = {
  "a template": "a = `b'\"`;",
  "a regular expression": "a = /'\"/;",
  "a number": "a = 1;",
  "a jsx attribute in double quotes": '<a b="it\'s" />;',
  "a jsx attribute in single quotes": "<a b='say \"c\"' />;",
  "jsx text": "<a>'b' \"c\"</a>;",
}

for (const [label, source] of Object.entries(untouched)) {
  test(`generate: leaves ${label} as it is in any quotes`, () => {
    assert.strictEqual(write(source, "single"), source)
    assert.strictEqual(write(source, "double"), source)
  })
}

const withoutRawText = (source, quotes) => generate(parse(source, { jsx: true }), { quotes }).trimEnd()

test("generate: writes a string without raw text in double quotes by default", () => {
  assert.strictEqual(withoutRawText("a = 'b'"), 'a = "b";')
  assert.strictEqual(withoutRawText("a = 'b'", "auto"), 'a = "b";')
  assert.strictEqual(withoutRawText("a = 'b'", "double"), 'a = "b";')
})

test("generate: writes a string without raw text in single quotes", () => {
  assert.strictEqual(withoutRawText('a = "b"', "single"), "a = 'b';")
  assert.strictEqual(withoutRawText('import {"a" as b} from "c"', "single"), "import {'a' as b} from 'c';")
})

test("generate: escapes a string made by hand for its quotes", () => {
  const literal = { type: "Literal", value: "a'\"\n\\" }
  assert.strictEqual(generate(literal, { quotes: "single" }), "'a\\'\"\\n\\\\'")
  assert.strictEqual(generate(literal, { quotes: "double" }), '"a\'\\"\\n\\\\"')
  assert.strictEqual(generate(literal), '"a\'\\"\\n\\\\"')
})

test("generate: changes the quotes of a jsx attribute without raw text in no way", () => {
  assert.strictEqual(withoutRawText("<a b='c' />", "single"), '<a b="c" />;')
})

test("generate: changes the quotes and keeps the whitespace", () => {
  const source = "a  =  \"b\" // c\nimport  d  from  'e'\n"
  const tree = parse(source, { whitespace: true })
  assert.strictEqual(generate(tree, { quotes: "single" }), "a  =  'b' // c\nimport  d  from  'e'\n")
  assert.strictEqual(generate(tree, { quotes: "double" }), "a  =  \"b\" // c\nimport  d  from  \"e\"\n")
  assert.strictEqual(generate(tree, { quotes: "auto" }), source)
})

test("generate: leaves a jsx attribute as it is with kept whitespace", () => {
  const source = "<a  b = 'c' />"
  const tree = parse(source, { whitespace: true, jsx: true })
  assert.strictEqual(generate(tree, { quotes: "double" }), source)
})
