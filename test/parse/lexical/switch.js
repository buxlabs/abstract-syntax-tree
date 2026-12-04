const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: rejects switch (x) { default: function(){} function(){} }", () => {
  assert.throws(() => parse("switch (x) { default: function(){} function(){} }"), {
    name: "SyntaxError",
    message: "[1:30-1:31]: Function declaration must have a name in this context",
  })
})
