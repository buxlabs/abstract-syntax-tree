const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects function foo() {try {} catch([x]) { let x = 10;} } with lexical", () => {
  assert.throws(() => parse("function foo() {try {} catch([x]) { let x = 10;} }", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:40-1:41]: 'x' shadowed a catch clause binding",
  })
})

test("parse: rejects (function() { \"use strict\"; { const f = 1; var f; } }) with lexical", () => {
  assert.throws(() => parse("(function() { \"use strict\"; { const f = 1; var f; } })", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:47-1:48]: Duplicate binding 'f'",
  })
})

test("parse: rejects function foo([arguments, b = () => arguments]) { let argu...", () => {
  assert.throws(() => parse("function foo([arguments, b = () => arguments]) { let arguments; };"), {
    name: "SyntaxError",
    message: "[1:45-1:46]: The binding declaration is not destructible",
  })
})
