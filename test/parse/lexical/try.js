const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: allows try {} catch(e) { var e; } with lexical", () => {
  assert.doesNotThrow(() => parse("try {} catch(e) { var e; }", { lexical: true }))
})

test("parse: rejects try { } finally { function(){} function(){} }", () => {
  assert.throws(() => parse("try { } finally { function(){} function(){} }"), {
    name: "SyntaxError",
    message: "[1:26-1:27]: Function declaration must have a name in this context",
  })
})

test("parse: rejects try { throw {}; } catch ({ f }) { if (true) function f() ...", () => {
  assert.throws(() => parse("try { throw {}; } catch ({ f }) { if (true) function f() {  } }"), {
    name: "SyntaxError",
    message: "[1:44-1:52]: In strict mode code, functions can only be declared at top level or inside a block",
  })
})
