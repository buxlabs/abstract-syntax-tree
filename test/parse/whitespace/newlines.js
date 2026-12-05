const test = require("node:test")
const assert = require("node:assert")
const { parse, generate } = require("../../..")
const { withoutSpacing } = require("../../whitespace/catalog")

const options = { next: true, jsx: true }

const statementsOf = (source) => parse(source, { ...options, whitespace: true }).body

const sources = {
  "a statement that ends at a line feed": "a\nb",
  "a statement that ends at a line separator": "a\u2028b",
  "a statement that ends at a block comment with a line feed": "a/*\n*/b",
  "a statement that ends at a line comment": "a//c\nb",
  "a statement that ends at a closing brace": "{a}",
  "a statement that ends at the end of the source": "a",
  "a declaration that ends at a line feed": "let a = 1\nlet b",
  "a return that ends at a line feed": "function a(){return\nb}",
  "a return that ends at a block comment with a line feed": "function a(){return/*\n*/b}",
  "a return that ends at a line comment": "function a(){return//c\nb}",
  "a break that ends at a line feed": "a:while(b){break\na}",
  "a continue that ends at a line feed": "a:while(b){continue\na}",
  "a yield that ends at a line feed": "function*a(){yield\nb}",
  "a throw before a comment on its line": "throw/*a*/b",
  "a postfix update that a line feed turns into a prefix one": "a\n++\nb",
  "a postfix update before a line feed": "a++\nb",
  "async before a line feed and a function": "x=async\nfunction a(){}",
  "async before a line feed and an arrow function": "async\na=>b",
  "async as a class field before a line feed": "class A{async\na(){}}",
  "get as a class field before a line feed": "class A{get\na(){}}",
  "static as a class field before a line feed": "class A{static\na}",
  "accessor as a class field before a line feed": "class A{accessor\na}",
  "class fields that end at line feeds": "class A{a=1\nb\n#c\n}",
  "a class field before a computed one": "class A{a;[b]}",
  "using as an identifier before a line feed": "{using\na}",
  "let as a declaration over lines": "let\na",
  "a do while without a semicolon before a statement": "do a\nwhile(b)c",
  "a do while on one line with a statement": "do;while(a)b",
  "an exported default expression that ends at a line feed": "export default a\nb",
  "an import that ends at a line feed": "import\"a\"\nb",
  "an export that ends at a line feed": "export*from\"a\"\nb",
  "a debugger statement that ends at a line feed": "debugger\na",
  "a line that starts with a parenthesis": "a\n(b)",
  "a line that starts with a bracket": "a\n[b]",
  "a line that starts with a template": "a\n`b`",
  "a line that starts with a slash": "a\n/b/g",
  "a line that starts with a plus": "a\n+b",
  "a regular expression after a comment": "x=/*a*//b/",
  "a regular expression after a line comment": "x=//a\n/b/",
  "a division after a comment": "a/*b*//c",
  "a division before a comment": "a//*b*/\n/c",
  "a regular expression after a parenthesis and a comment": "if(a)/*b*//c/.d",
  "a regular expression after a brace": "{}/a/",
  "a comment that holds a quote": "/*'*/a/*\"*/",
  "a string that holds a comment": "'/*a*/';\"//b\"",
  "a template that holds a comment": "`/*a*/${b}//c`",
  "a regular expression that holds a comment": "/\\/*a*\\//",
  "whitespace in a template expression": "`a${\n b /*c*/ }d`",
  "whitespace in a template": "` a \n\t${b} `",
  "a carriage return and a line feed in a template": "`a\r\n${b}\r\n`",
  "a carriage return in a template": "`a\r`",
  "a line continuation in a string": "'a\\\nb'",
  "a line continuation with a carriage return in a string": "'a\\\r\nb'",
  "a line separator in a string": "'a\u2028b'",
  "whitespace in jsx text": "<a>\n  b\n  <c/>\n</a>",
  "a comment in jsx text": "<a>/*b*/ //c\n</a>",
  "a comment in a jsx tag": "<a /*b*/ c //d\n/>",
  "whitespace in a jsx expression": "<a>{ /*b*/ c }</a>",
  "whitespace in a jsx attribute string": "<a b=' c\n' />",
  "an arrow function in an arrow function": "a=>b=>c",
  "an arrow function body in parentheses": "()=>(a,b)",
  "a sequence in parentheses": "(a,b)",
  "a parenthesis that could open arrow parameters": "(a,b=1,[c],{d})",
  "an async call that could open arrow parameters": "async(a,b)",
  "an object that could be a pattern": "({a,b:c,d:[e]})",
  "an html close comment in an expression": "a-->b",
  "a carriage return and a line feed between statements": "a;\r\nb;\r\n",
  "a carriage return between statements": "a\rb",
  "a hashbang": "#!/usr/bin/env node\na",
  "a hashbang at the end of the source": "#!a",
  "a byte order mark": "\ufeffa",
  "a line comment at the end of the source": "a//b",
  "a block comment at the end of the source": "a/*b*/",
  "an empty source": "",
  "a source of whitespace": " \n\t",
  "a source of comments": "//a\n/*b*/",
}

for (const [label, source] of Object.entries(sources)) {
  test(`parse: reads ${label} the same with its whitespace`, () => {
    const plain = parse(source, { ...options, raw: true, preserveParens: true })
    assert.deepStrictEqual(withoutSpacing(parse(source, { ...options, whitespace: true })), plain)
  })

  test(`generate: writes ${label} back as it was`, () => {
    assert.strictEqual(generate(parse(source, { ...options, whitespace: true })), source)
  })
}

const semicolons = {
  "a statement before a line feed": ["a\nb", [{}, {}]],
  "a statement before a semicolon": ["a;b;", [{ beforeSemicolon: [] }, { beforeSemicolon: [] }]],
  "a statement before a closing brace": ["{a}", [{ body: [{ before: [] }], beforeClose: [] }]],
}

for (const [label, [source, spacings]] of Object.entries(semicolons)) {
  test(`parse: names a semicolon section only for a written semicolon after ${label}`, () => {
    assert.deepStrictEqual(statementsOf(source).map((statement) => statement.spacing), spacings)
  })
}

test("parse: keeps the line feed that ends a statement out of the statement", () => {
  const tree = parse("a\nb", { whitespace: true })
  assert.deepStrictEqual(tree.spacing, {
    body: [{ before: [] }, { before: [{ type: "Whitespace", value: "\n" }] }],
    end: [],
  })
})

test("parse: keeps a comment after a return out of the return", () => {
  const tree = parse("function a(){return//b\nc}", { whitespace: true })
  const block = tree.body[0].body
  assert.deepStrictEqual(block.body[0].spacing, {})
  assert.deepStrictEqual(block.spacing.body[1].before, [
    { type: "Comment", kind: "line", value: "b" },
    { type: "Whitespace", value: "\n" },
  ])
})
