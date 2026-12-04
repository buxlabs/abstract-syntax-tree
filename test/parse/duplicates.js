const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../..")

const rejected = {
  "let a; let a": "Duplicate binding 'a'",
  "const a = 1; var a": "Duplicate binding 'a'",
  "class A {} function A () {}": "Duplicate binding 'A'",
  "function a () {} function a () {}": "Duplicate binding 'a'",
  "import a from \"b\"; let a": "Duplicate binding 'a'",
  "(a, a) => 1": "Duplicate binding 'a'",
  "function f (a, a) {}": "Duplicate binding 'a'",
  "function f (a) { let a }": "Duplicate binding 'a'",
  "let [a, a] = b": "Duplicate binding 'a'",
  "export { a }": "Exported binding 'a' needs to refer to a top-level declared variable",
  "function f () { let a } export { a }":
    "Exported binding 'a' needs to refer to a top-level declared variable",
  "export const a = 1; export { a }": "Cannot export a duplicate name 'a'",
  "export default 1; export default 2": "Cannot export a duplicate name 'default'",
}

for (const [source, description] of Object.entries(rejected)) {
  test(`parse: reports ${description} in ${source}`, () => {
    assert.throws(() => parse(source), { name: "SyntaxError", description })
    assert.doesNotThrow(() => parse(source, { lexical: false }))
  })
}

const accepted = [
  "var a; var a",
  "var a; function f (a) { var a }",
  "let a; { let a }",
  "let a; function f () { let a }",
  "export { a }; var a",
  "export { a }; function a () {}",
  "export { a }; import a from \"b\"",
  "export { a } from \"b\"",
  "export { a as b, a as c }; let a",
  "try {} catch (a) { var a }",
  "switch (a) { case 1: let b; break } let b",
  "for (let a;;) {} for (let a;;) {}",
  "if (a) { function b () {} } else { function b () {} }",
]

for (const source of accepted) {
  test(`parse: allows ${source}`, () => {
    assert.doesNotThrow(() => parse(source))
  })
}

test("parse: keeps checking for duplicates when lexical is left undefined", () => {
  assert.throws(() => parse("let a; let a", { lexical: undefined }), { name: "SyntaxError" })
})
