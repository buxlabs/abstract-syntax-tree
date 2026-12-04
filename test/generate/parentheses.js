const test = require("node:test")
const assert = require("node:assert")
const { parse, generate } = require("../..")

const options = { preserveParens: true, next: true, jsx: true }

const cases = {
  "an identifier": "(a);",
  "a looser operand": "x = (a + b) * c;",
  "redundant parentheses": "x = ((a)) + (b * c);",
  "a sequence": "(a, b);\nf((a, b));",
  "a sequence in two pairs": "x = ((a, b));",
  "an in expression": "x = (a in b);",
  "an in expression in two pairs": "x = ((a in b));",
  "a for initializer using in": "for (var a = (b in c); ; ) ;",
  "assignment targets": "(a) = 1;\n(a)++;\n[(a)] = b;\nfor ((a) of b) ;",
  "an assignment to an object pattern": "({a} = b);",
  "expressions that would read as declarations": "(function () {});\n(class {});\n({});",
  "an invoked function": "(function () {})();",
  "a constructed call": "new (a())();",
  "a member of an optional chain": "(a?.b).c;",
  "unary operands": "x = -(-a);\nx = (-a) ** b;\nx = !(a && b);",
  "mixed logical operators": "x = (a || b) ?? c;",
  "a conditional test": "x = (a ? b : c) ? d : e;",
  "arrow bodies": "x = () => ({});\nx = a => ({b} = a);",
  "a super class": "class A extends (a || b) {}",
  "a decorator": "@(a.b()) class A {}",
  "an exported default function": "export default (function () {});",
  "an exported default class": "export default (class {});",
  "an exported default sequence": "export default (a, b);",
  "a jsx element": "(<a />);",
  "a string that is not a directive": "(\"use strict\");",
}

for (const [label, source] of Object.entries(cases)) {
  test(`generate: keeps the parentheses of ${label}`, () => {
    assert.strictEqual(generate(parse(source, options)).trimEnd(), source)
  })
}

test("generate: writes a parenthesized expression built by hand", () => {
  const expression = { type: "Identifier", name: "a" }
  assert.strictEqual(generate({ type: "ParenthesizedExpression", expression }), "(a)")
})
