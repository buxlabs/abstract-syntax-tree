const test = require("node:test")
const assert = require("node:assert")
const { parse, generate } = require("../..")

const source = "function f() { if (a) { return { b: 1 } } switch (c) { case 1: d } }"

test("generate: takes the indentation and the line ending", () => {
  assert.strictEqual(
    generate(parse(source), { indent: "\t", lineEnd: "\r\n" }),
    "function f() {\r\n\tif (a) {\r\n\t\treturn {\r\n\t\t\tb: 1\r\n\t\t};\r\n\t}\r\n\tswitch (c) {\r\n\t\tcase 1:\r\n\t\t\td;\r\n\t}\r\n}\r\n"
  )
})

test("generate: writes everything on one line without indentation and line endings", () => {
  assert.strictEqual(generate(parse("function f() { a; b }"), { indent: "", lineEnd: "" }), "function f() {a;b;}")
})

test("generate: starts at the given indentation level", () => {
  assert.strictEqual(generate(parse("{ a }"), { startingIndentLevel: 2 }), "    {\n      a;\n    }\n")
})

test("generate: writes to an output stream and returns it", () => {
  const chunks = []
  const output = { write: (chunk) => chunks.push(chunk) }
  assert.strictEqual(generate(parse("a = 1"), { output }), output)
  assert.strictEqual(chunks.join(""), "a = 1;\n")
})

test("generate: uses the given generator for every node", () => {
  const generator = {
    Program(node, state) {
      for (const statement of node.body) this[statement.type](statement, state)
    },
    ExpressionStatement(node, state) {
      assert.strictEqual(state.generator, generator)
      state.write(`<${node.expression.name}>`, node)
    }
  }
  assert.strictEqual(generate(parse("a; b"), { generator }), "<a><b>")
})

test("generate: falls back to the defaults for options that are not set", () => {
  const tree = parse("a")
  for (const options of [undefined, null, {}, { generator: undefined }, { generator: null, indent: null }]) {
    assert.strictEqual(generate(tree, options), "a;\n")
  }
})

test("generate: takes the precedence of expressions", () => {
  const precedence = { Identifier: 1, MemberExpression: 2 }
  assert.strictEqual(generate(parse("a.b"), { expressionsPrecedence: precedence }), "(a).b;\n")
})

const mapped = (code, options = {}) => {
  const mappings = []
  const sourceMap = {
    addMapping({ generated, original, name, source }) {
      mappings.push([name, original.line, original.column, generated.line, generated.column, source])
    }
  }
  const output = generate(parse(code, { loc: true, module: true }), { sourceMap, ...options })
  return { output, mappings }
}

test("generate: reports where every named node and literal ends up", () => {
  const { mappings } = mapped("a(`b\nc`, 'd');\n{ e = this }")
  assert.deepStrictEqual(mappings, [
    ["a", 1, 0, 1, 0, undefined],
    [undefined, 1, 3, 1, 3, undefined],
    [undefined, 2, 4, 2, 4, undefined],
    ["e", 3, 2, 4, 2, undefined],
    [undefined, 3, 6, 4, 6, undefined]
  ])
})

test("generate: names the source of the mappings after the file of the source map", () => {
  for (const key of ["file", "_file"]) {
    const sources = []
    const sourceMap = { [key]: "a.js", addMapping: ({ source }) => sources.push(source) }
    generate(parse("a", { loc: true }), { sourceMap })
    assert.deepStrictEqual(sources, ["a.js"])
  }
})

test("generate: counts lines that end with more than one character", () => {
  const { mappings } = mapped("a;\nb", { lineEnd: "\r\n" })
  assert.deepStrictEqual(mappings.map((mapping) => mapping.slice(3, 5)), [[1, 0], [2, 0]])
})

test("generate: stays on one line when the line ending has no newline", () => {
  const { mappings } = mapped("a;\nb", { lineEnd: " " })
  assert.deepStrictEqual(mappings.map((mapping) => mapping.slice(3, 5)), [[1, 0], [1, 3]])
})

test("generate: counts the lines of multiline jsx text", () => {
  const mappings = []
  const sourceMap = { addMapping: ({ name, generated }) => mappings.push([name, generated.line, generated.column]) }
  const tree = parse("<a>\nb\n</a>;\nc", { jsx: true, loc: true })
  generate(tree, { sourceMap })
  assert.deepStrictEqual(mappings, [["c", 4, 0]])
})

test("generate: maps positions while writing to an output stream", () => {
  const chunks = []
  const output = { write: (chunk) => chunks.push(chunk) }
  const { mappings } = mapped("a", { output })
  assert.strictEqual(chunks.join(""), "a;\n")
  assert.strictEqual(mappings.length, 1)
})

test("generate: moves to the next line after a line comment", () => {
  const mappings = []
  const sourceMap = { addMapping: ({ generated }) => mappings.push([generated.line, generated.column]) }
  const tree = parse("a", { loc: true })
  tree.body[0].comments = [{ type: "Line", value: "b", loc: tree.body[0].loc }]
  generate(tree, { sourceMap, comments: true, lineEnd: "\r\n" })
  assert.deepStrictEqual(mappings, [[2, 0]])
})

const builtIn = require("../../src/generate/generator")

for (const [type, code, expected] of [
  ["MethodDefinition", "x = { a() {} }", "x = {\n  <>\n};\n"],
  ["BlockStatement", "class A { static {} }", "class A {\n  static <>\n}\n"],
  ["VariableDeclarator", "let a", "let <>;\n"],
  ["ImportAttribute", "import \"a\" with { type: \"json\" }", "import \"a\" with { <> };\n"],
  ["TemplateElement", "`a${b}c`", "`<>${b}<>`;\n"],
  ["RegExpLiteral", "x = /a/", "x = <>;\n"],
  ["ClassDeclaration", "x = class {}", "x = <>;\n"],
]) {
  test(`generate: uses an override of ${type} for the nodes inside others`, () => {
    const generator = { ...builtIn, [type]: (node, state) => state.write("<>") }
    assert.strictEqual(generate(parse(code, { module: true }), { generator }), expected)
  })
}
