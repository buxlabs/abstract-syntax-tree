const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("..")

test("it stringifies source", () => {
  const source = AbstractSyntaxTree.generate({
    type: "Program",
    body: [
      {
        type: "ExpressionStatement",
        expression: { type: "Literal", value: "foo" },
      },
    ],
  })
  assert.deepEqual(source.trim(), '"foo";')
})

test("it has an experimental jsx support", () => {
  const source = AbstractSyntaxTree.generate({
    type: "Program",
    body: [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          openingElement: {
            type: "JSXOpeningElement",
            attributes: [],
            name: {
              type: "JSXIdentifier",
              name: "div",
            },
          },
          closingElement: {
            type: "JSXClosingElement",
            attributes: [],
            name: {
              type: "JSXIdentifier",
              name: "div",
            },
          },
          children: [],
        },
      },
    ],
  })
  assert.deepEqual(source.trim(), "<div></div>;")
})

test("it generates string names in imports and exports", () => {
  const { parse, generate } = AbstractSyntaxTree
  for (const source of [
    'import {"a b" as c} from "x";',
    'export {"a b", c as "d e", "f g" as h} from "x";',
    'export * as "a b" from "x";',
    'const a = 1;\nexport {a as "a b"};',
  ]) {
    assert.equal(generate(parse(source)).trim(), source)
  }
})

test("it quotes a string name that has no raw text", () => {
  const { generate } = AbstractSyntaxTree
  const tree = {
    type: "ExportAllDeclaration",
    exported: { type: "Literal", value: 'a "b"' },
    source: { type: "Literal", value: "x" },
  }
  assert.equal(generate(tree), 'export * as "a \\"b\\"" from "x";')
})

test("it keeps the tree as it was after generating string names", () => {
  const { parse, generate } = AbstractSyntaxTree
  const tree = parse('import { "a b" as c } from "x"')
  generate(tree)
  assert.equal(tree.body[0].specifiers[0].imported.type, "Literal")
})

test("it indents with two spaces and ends lines with a newline by default", () => {
  const tree = AbstractSyntaxTree.parse("function f () { return 1 }")
  assert.strictEqual(AbstractSyntaxTree.generate(tree), "function f() {\n  return 1;\n}\n")
})

test("it writes no comments of a tree without spacing", () => {
  const tree = AbstractSyntaxTree.parse("a")
  tree.body[0].comments = [new AbstractSyntaxTree.Comment(" note ")]
  assert.strictEqual(AbstractSyntaxTree.generate(tree), "a;\n")
})
