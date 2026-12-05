const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("../../..")
const { parse, generate, remove, append, prepend } = AbstractSyntaxTree

const kept = (source) => parse(source, { whitespace: true })
const expressionOf = (source) => parse(source).body[0].expression

const whitespace = (value) => ({ type: "Whitespace", value })
const block = (value) => ({ type: "Comment", kind: "block", value })
const line = (value) => ({ type: "Comment", kind: "line", value })
const identifier = (name) => ({ type: "Identifier", name })
const statementOf = (name) => ({ type: "ExpressionStatement", expression: identifier(name) })
const signed = (operator) => ({ type: "UnaryExpression", operator, prefix: true, argument: identifier("b") })
const sum = (spacing) => ({
  type: "BinaryExpression",
  operator: "+",
  left: identifier("a"),
  right: identifier("b"),
  ...spacing,
})

test("generate: writes a whitespace node", () => {
  assert.strictEqual(generate(whitespace(" \n\t")), " \n\t")
})

test("generate: writes a block comment node", () => {
  assert.strictEqual(generate(block(" a\n b ")), "/* a\n b */")
})

test("generate: writes a line comment node", () => {
  assert.strictEqual(generate(line(" a")), "// a")
})

test("generate: writes a hashbang comment node", () => {
  assert.strictEqual(generate({ type: "Comment", kind: "hashbang", value: "a" }), "#!a")
})

test("generate: writes a node without spacing in its default format", () => {
  assert.strictEqual(generate(sum()), "a + b")
})

test("generate: writes a node with empty spacing without any whitespace", () => {
  assert.strictEqual(generate(sum({ spacing: {} })), "a+b")
})

test("generate: writes the sections of a node made by hand", () => {
  const spacing = { beforeOperator: [whitespace(" "), block("c")], beforeRight: [whitespace("\n")] }
  assert.strictEqual(generate(sum({ spacing })), "a /*c*/+\nb")
})

test("generate: ends a line comment that nothing ends", () => {
  assert.strictEqual(generate(sum({ spacing: { beforeOperator: [line("c")] } })), "a//c\n+b")
})

test("generate: ends a line comment with the line end it was given", () => {
  const spacing = { beforeOperator: [line("c")] }
  assert.strictEqual(generate(sum({ spacing }), { lineEnd: "\r\n" }), "a//c\r\n+b")
})

test("generate: adds no line end to a line comment that whitespace ends", () => {
  const spacing = { beforeOperator: [line("c"), whitespace("\r\n")] }
  assert.strictEqual(generate(sum({ spacing })), "a//c\r\n+b")
})

test("generate: keeps apart words that empty spacing would join", () => {
  const node = { type: "UnaryExpression", operator: "typeof", prefix: true, argument: identifier("a") }
  assert.strictEqual(generate({ ...node, spacing: {} }), "typeof a")
  assert.strictEqual(generate({ ...node, spacing: { beforeArgument: [] } }), "typeof a")
  assert.strictEqual(generate({ ...node, spacing: { beforeArgument: [block("b")] } }), "typeof/*b*/a")
})

test("generate: writes a semicolon only for a statement with a semicolon section", () => {
  const statement = { type: "ExpressionStatement", expression: identifier("a") }
  assert.strictEqual(generate({ ...statement, spacing: {} }), "a")
  assert.strictEqual(generate({ ...statement, spacing: { beforeSemicolon: [] } }), "a;")
  assert.strictEqual(generate({ ...statement, spacing: { beforeSemicolon: [whitespace(" ")] } }), "a ;")
})

test("generate: writes a new node in its default format inside kept whitespace", () => {
  const tree = kept("a  =  1 ;")
  tree.body[0].expression.right = expressionOf("b+c")
  assert.strictEqual(generate(tree), "a  =  b + c ;")
})

test("generate: writes a kept node inside a tree in the default format", () => {
  const tree = parse("a = 1")
  tree.body[0].expression.right = kept("b  +  c").body[0].expression
  assert.strictEqual(generate(tree), "a = b  +  c;\n")
})

test("generate: writes a changed literal without its raw text", () => {
  const tree = kept("a  =  'b' ;")
  tree.body[0].expression.right = { type: "Literal", value: "c" }
  assert.strictEqual(generate(tree), "a  =  \"c\" ;")
})

test("generate: writes a renamed identifier without its raw text", () => {
  const tree = kept("\\u0061  =  1")
  tree.body[0].expression.left.name = "b"
  assert.strictEqual(generate(tree), "b  =  1")
})

test("generate: wraps a new operand that binds looser than its kept operator", () => {
  const tree = kept("a  *  b")
  tree.body[0].expression.left = expressionOf("c + d")
  assert.strictEqual(generate(tree), "(c + d)  *  b")
})

test("generate: wraps a new object of a kept member that binds looser", () => {
  const tree = kept("a  .  b")
  tree.body[0].expression.object = expressionOf("c + d")
  assert.strictEqual(generate(tree), "(c + d)  .  b")
})

test("generate: wraps a new object that would open a kept statement", () => {
  const tree = kept("a  ;")
  tree.body[0].expression = expressionOf("({})")
  assert.strictEqual(generate(tree), "({})  ;")
})

test("generate: wraps a new object that would open the body of a kept arrow function", () => {
  const tree = kept("x  =  ( )  =>  a")
  tree.body[0].expression.right.body = expressionOf("({})")
  assert.strictEqual(generate(tree), "x  =  ( )  =>  ({})")
})

test("generate: writes a new function as the value of a kept method", () => {
  const tree = kept("class A { a  ( ) { } }")
  tree.body[0].body.body[0].value = parse("class B { b (c) {} }").body[0].body.body[0].value
  assert.strictEqual(generate(tree), "class A { a  (c) {} }")
})

test("generate: writes an appended jsx attribute after a space", () => {
  const tree = parse("<a  b />", { whitespace: true, jsx: true })
  const [attribute] = parse("<c d />", { jsx: true }).body[0].expression.openingElement.attributes
  tree.body[0].expression.openingElement.attributes.push(attribute)
  assert.strictEqual(generate(tree), "<a  b d />")
})

test("generate: writes an appended statement on a line of its own", () => {
  const tree = kept("a;\n")
  tree.body.push(parse("b").body[0])
  assert.strictEqual(generate(tree), "a;\nb;\n")
})

test("generate: writes an appended argument after a comma and a space", () => {
  const tree = kept("f( a )")
  tree.body[0].expression.arguments.push(identifier("b"))
  assert.strictEqual(generate(tree), "f( a, b )")
})

test("generate: writes an appended parameter after a comma and a space", () => {
  const tree = kept("function f ( a ) { }")
  tree.body[0].params.push(identifier("b"))
  assert.strictEqual(generate(tree), "function f ( a, b ) { }")
})

test("generate: writes the first statement of a block that had none on a line of its own", () => {
  const tree = kept("function f () {}")
  tree.body[0].body.body.push(parse("a").body[0])
  assert.strictEqual(generate(tree), "function f () {\n  a;\n}")
})

const changes = {
  "the first statement is taken out": ["a ;\nb ; // c\n", (tree) => tree.body.shift(), "b"],
  "the last statement is taken out": ["a ;\nb ; // c\n", (tree) => tree.body.pop(), "a"],
  "a statement is put first": ["a ; // b\nc", (tree) => tree.body.unshift(parse("d").body[0]), "d;a;c"],
  "a parameter is taken out": [
    "function f ( a , /*b*/ c , ) { }",
    (tree) => tree.body[0].params.shift(),
    "function f(c){}",
  ],
  "every parameter is taken out": [
    "function f ( a , c ) { }",
    (tree) => tree.body[0].params.splice(0, 2),
    "function f(){}",
  ],
  "an element is put in the middle": [
    "x = [ a , //b\n c ]",
    (tree) => tree.body[0].expression.right.elements.splice(1, 0, identifier("d")),
    "x=[a,d,c]",
  ],
  "a declarator is removed": [
    "const a = 1 , b = 2 // c\n",
    (tree) => remove(tree, { type: "VariableDeclarator", id: { type: "Identifier", name: "a" } }),
    "const b=2",
  ],
  "a statement is removed": [
    "a ( ) ; // b\nc ( )\n",
    (tree) => remove(tree, { type: "ExpressionStatement", expression: { callee: { name: "a" } } }),
    "c()",
  ],
  "a statement is appended": ["a // b", (tree) => append(tree, parse("c").body[0]), "a;c"],
  "a statement is prepended": ["a // b", (tree) => prepend(tree, parse("c").body[0]), "c;a"],
  "an else branch is added": [
    "if ( a ) b // c\n",
    (tree) => (tree.body[0].alternate = parse("d").body[0]),
    "if(a)b;else d",
  ],
  "an else branch is taken out": [
    "if ( a ) b ; else /*c*/ d",
    (tree) => (tree.body[0].alternate = null),
    "if(a)b",
  ],
  "an initializer is added": [
    "let a // b\n",
    (tree) => (tree.body[0].declarations[0].init = identifier("c")),
    "let a=c",
  ],
  "an initializer is taken out": [
    "let a = /*b*/ c",
    (tree) => (tree.body[0].declarations[0].init = null),
    "let a",
  ],
  "a return argument is added": [
    "function f ( ) { return // a\n}",
    (tree) => (tree.body[0].body.body[0].argument = identifier("b")),
    "function f(){return b}",
  ],
  "a bare arrow parameter gets a neighbour": [
    "a => b",
    (tree) => tree.body[0].expression.params.push(identifier("c")),
    "(a,c)=>b",
  ],
  "a new without parentheses gets an argument": [
    "new A",
    (tree) => tree.body[0].expression.arguments.push(identifier("b")),
    "new A(b)",
  ],
  "a bare import gets a default specifier": [
    "import \"a\"",
    (tree) => tree.body[0].specifiers.push({ type: "ImportDefaultSpecifier", local: identifier("b") }),
    "import b from \"a\"",
  ],
  "the sections of import specifiers are taken out": [
    "import a, { b } from \"c\"",
    (tree) => delete tree.body[0].spacing.specifiers,
    "import a, { b } from \"c\"",
  ],
  "the section after a default import is taken out": [
    "import a , { b } from \"c\"",
    (tree) => delete tree.body[0].spacing.specifiers[0].after,
    "import a, { b } from \"c\"",
  ],
  "the attributes of an import are taken out": [
    "import \"a\"",
    (tree) => delete tree.body[0].attributes,
    "import \"a\"",
  ],
  "the arguments of a call are taken out": [
    "a()",
    (tree) => delete tree.body[0].expression.arguments,
    "a()",
  ],
  "a subtraction gets a negated operand": [
    "a-b",
    (tree) => (tree.body[0].expression.right = signed("-")),
    "a - -b",
  ],
  "an addition gets a plus operand": [
    "a+b",
    (tree) => (tree.body[0].expression.right = signed("+")),
    "a + +b",
  ],
  "a statement is added to a block on one line": [
    "{ a }",
    (tree) => tree.body[0].body.push(statementOf("b")),
    "{ a; b }",
  ],
  "a statement is added to a block without a section before its end": [
    "{ a }",
    (tree) => {
      tree.body[0].body.push(statementOf("b"))
      delete tree.body[0].spacing.beforeClose
    },
    "{ a; b }",
  ],
  "a statement is added to a block that ends on its own line": [
    "{ a\n}",
    (tree) => tree.body[0].body.push(statementOf("b")),
    "{ a; b }",
  ],
  "a statement is added after an exported variable without a semicolon": [
    "export const a = 1",
    (tree) => tree.body.push(statementOf("b")),
    "export const a = 1; b",
  ],
  "a statement is added after an exported function": [
    "export function a () {}",
    (tree) => tree.body.push(statementOf("b")),
    "export function a () {} b",
  ],
  "a statement is added after exported names without a semicolon": [
    "let a\nexport { a }",
    (tree) => tree.body.push(statementOf("b")),
    "let a; export { a }; b",
  ],
}

for (const [label, [source, change, expected]] of Object.entries(changes)) {
  test(`generate: writes code that still means the same after ${label}`, () => {
    const tree = kept(source)
    change(tree)
    assert.deepStrictEqual(parse(generate(tree)), parse(expected))
  })
}

for (const source of ["export { \"a\" } from \"b\"", "export { \"a\" as \"a\" } from \"b\"", "import { \"a\" as a } from \"b\""]) {
  test(`generate: writes names given as strings back in ${source}`, () => {
    assert.strictEqual(generate(kept(source)), source)
  })
}
