const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../..")

const scriptOnly = [
  "with (a) {}",
  "010",
  "09",
  "\"\\1\"",
  "\"\\8\"",
  "function a () { \"\\1\"; \"use strict\" }",
  "if (a) function b () {}",
  "if (a) {} else function b () {}",
  "label: function a () {}",
  "while (a) function b () {}",
  "{ function a () {} function a () {} }",
  "for (var a = 0 in b);",
  "a() = 1",
  "a() += 1",
  "a()++",
  "async() = 1",
  "import(a) = 1",
  "for (a() of b);",
  "var let = 1",
  "let = 1",
  "yield = 1",
  "var static",
  "var interface",
  "(a, a) => 1",
  "function a (b, b) {}",
  "x = { a (b, b) {} }",
  "delete a",
  "eval = 1",
  "<!-- a",
  "return 1",
  "var await",
]

const options = {
  sourceType: "script",
  module: false,
  globalReturn: true,
  impliedStrict: false,
  webcompat: true,
}

for (const source of scriptOnly) {
  test(`parse: rejects ${JSON.stringify(source)} whatever the options ask for`, () => {
    assert.throws(() => parse(source), { name: "SyntaxError" })
    assert.throws(() => parse(source, options), { name: "SyntaxError" })
  })
}

for (const source of ["-->", "a\n--> b", "/* a\n */ --> b"]) {
  test(`parse: reports an html comment in ${JSON.stringify(source)}`, () => {
    for (const settings of [{}, options]) {
      assert.throws(() => parse(source, settings), {
        name: "SyntaxError",
        description: "HTML comments are not allowed in a module",
      })
    }
  })
}

for (const source of ["a-- > b", "a\n--b", "a <! --b", "a <!-- b", "if (a) {} else if (b) {}", "label: for (;;) {}"]) {
  test(`parse: still reads ${JSON.stringify(source)}`, () => {
    assert.doesNotThrow(() => parse(source, options))
  })
}
