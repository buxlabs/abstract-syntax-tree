const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("../..")

const { parse } = AbstractSyntaxTree

const rejected = (source, description) => {
  assert.throws(() => parse(source), { name: "SyntaxError", description })
}

test("parse: returns a module program", () => {
  assert.deepStrictEqual(parse("a"), {
    type: "Program",
    sourceType: "module",
    body: [{ type: "ExpressionStatement", expression: { type: "Identifier", name: "a" } }],
  })
})

test("parse: returns an empty program for empty source", () => {
  assert.deepStrictEqual(parse(""), { type: "Program", sourceType: "module", body: [] })
})

test("parse: returns an empty program for whitespace and comments", () => {
  assert.deepStrictEqual(parse(" \n\t // a\n /* b */ ").body, [])
})

test("parse: always parses a module, whatever the source type asks for", () => {
  assert.strictEqual(parse("a", { sourceType: "script" }).sourceType, "module")
  assert.strictEqual(parse("a", { sourceType: "commonjs" }).sourceType, "module")
  assert.strictEqual(parse("a", { globalReturn: true }).sourceType, "module")
  assert.throws(() => parse("with (a) {}", { sourceType: "script" }), SyntaxError)
  assert.throws(() => parse("return a", { globalReturn: true }), SyntaxError)
})

test("parse: accepts module syntax", () => {
  const source = 'import a from "b"; export default a; await a; import.meta'
  assert.deepStrictEqual(
    parse(source).body.map((node) => node.type),
    [
      "ImportDeclaration",
      "ExportDefaultDeclaration",
      "ExpressionStatement",
      "ExpressionStatement",
    ]
  )
})

test("parse: is strict", () => {
  rejected("with (a) {}", "Strict mode code may not include a with statement")
  rejected("010", "Octal escape sequences are not allowed in strict mode")
  rejected('"\\07"', "Octal escape sequences are not allowed in strict mode")
  rejected("delete a", "Calling delete on expression not allowed in strict mode")
  rejected("var eval", "Unexpected eval or arguments in strict mode")
  rejected("var yield", "Unexpected strict mode reserved word")
  rejected("var await", "Can not use `await` as identifier in module or async func")
})

test("parse: rejects a return outside of a function", () => {
  rejected("return", "Illegal return statement")
})

test("parse: does not change the options", () => {
  const options = { loc: true, next: true }
  parse("a", options)
  assert.deepStrictEqual(options, { loc: true, next: true })
})

test("parse: returns a new tree on every call", () => {
  const first = parse("a")
  first.body.pop()
  assert.strictEqual(parse("a").body.length, 1)
})

test("parse: rejects a source that is not a string", () => {
  assert.throws(() => parse(undefined), TypeError)
  assert.throws(() => parse(1), TypeError)
})

test("parse: is used with the options of a new instance", () => {
  const instance = new AbstractSyntaxTree("<a />", { jsx: true })
  assert.strictEqual(instance.body[0].expression.type, "JSXElement")
})
