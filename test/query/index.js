const test = require("node:test")
const assert = require("node:assert")
const parse = require("../../src/parse")
const query = require("../../src/query")

const tree = parse(`var total = 0
function add (first, second) { if (first > 1) { return first + second } return "none" }
const double = (value) => value * 2
add(1, double(2), "a b", null, true, total)`)

function label(node) {
  if (node.type === "Identifier") return node.name
  if (node.type === "Literal") return String(node.value)
  return node.type
}

const found = (selector, input = tree) => query(input, selector).map(label)

const literals = ["0", "1", "none", "2", "1", "2", "a b", "null", "true"]

function literal(value) {
  return { type: "Literal", value }
}

function listOf(...values) {
  return { type: "Program", body: [{ type: "Mystery", list: values.map(literal) }] }
}

test("query: finds nodes by type regardless of the case", () => {
  assert.deepStrictEqual(found("Literal"), literals)
  assert.deepStrictEqual(found("literal"), literals)
  assert.deepStrictEqual(found("#Literal"), literals)
})

test("query: finds every node with a wildcard", () => {
  assert.deepStrictEqual(found("Program > *"), ["VariableDeclaration", "FunctionDeclaration", "VariableDeclaration", "ExpressionStatement"])
})

test("query: returns nothing for an empty selector", () => {
  assert.deepStrictEqual(found(""), [])
  assert.deepStrictEqual(found("   "), [])
})

test("query: follows child and descendant combinators", () => {
  assert.deepStrictEqual(found("FunctionDeclaration > Identifier"), ["add", "first", "second"])
  assert.deepStrictEqual(found("FunctionDeclaration Literal"), ["1", "none"])
  assert.deepStrictEqual(found("FunctionDeclaration>IfStatement"), [])
  assert.deepStrictEqual(found("FunctionDeclaration  >  BlockStatement   >IfStatement"), ["IfStatement"])
})

test("query: joins the results of a list of selectors in the order of the tree", () => {
  assert.deepStrictEqual(found("VariableDeclaration , ReturnStatement"), ["VariableDeclaration", "ReturnStatement", "ReturnStatement", "VariableDeclaration"])
})

test("query: selects nodes by the field that holds them", () => {
  assert.deepStrictEqual(found("BinaryExpression > .left"), ["first", "first", "value"])
  assert.deepStrictEqual(found(".declarations.id"), ["total", "double"])
  assert.deepStrictEqual(found("Identifier.params"), ["first", "second", "value"])
})

test("query: finds siblings that follow", () => {
  assert.deepStrictEqual(found("IfStatement ~ ReturnStatement"), ["ReturnStatement"])
  assert.deepStrictEqual(found("VariableDeclaration ~ ExpressionStatement"), ["ExpressionStatement"])
  assert.deepStrictEqual(found("ReturnStatement ~ IfStatement"), [])
})

test("query: finds the sibling that comes right after", () => {
  assert.deepStrictEqual(found("VariableDeclaration + FunctionDeclaration"), ["FunctionDeclaration"])
  assert.deepStrictEqual(found("VariableDeclaration + ExpressionStatement"), ["ExpressionStatement"])
  assert.deepStrictEqual(found("FunctionDeclaration + ExpressionStatement"), [])
})

test("query: returns the subject marked in a selector", () => {
  assert.deepStrictEqual(found("!IfStatement ~ ReturnStatement"), ["IfStatement"])
  assert.deepStrictEqual(found("IfStatement ~ !ReturnStatement"), ["ReturnStatement"])
  assert.deepStrictEqual(found("!ReturnStatement > BinaryExpression"), ["ReturnStatement"])
  assert.deepStrictEqual(found("!IfStatement Literal"), ["IfStatement"])
})

test("query: returns the subject next to an adjacent combinator", () => {
  assert.deepStrictEqual(found("!VariableDeclaration + FunctionDeclaration"), ["VariableDeclaration"])
  assert.deepStrictEqual(found("!VariableDeclaration + ExpressionStatement"), ["VariableDeclaration"])
  assert.deepStrictEqual(found("VariableDeclaration + !FunctionDeclaration"), ["FunctionDeclaration"])
  assert.deepStrictEqual(found("!FunctionDeclaration + ReturnStatement"), [])
})

test("query: checks that an attribute exists", () => {
  assert.strictEqual(found("[name]").length, 13)
  assert.deepStrictEqual(found("[ id.name ]"), ["VariableDeclarator", "FunctionDeclaration", "VariableDeclarator"])
})

test("query: compares attributes as text", () => {
  assert.deepStrictEqual(found("[name=add]"), ["add", "add"])
  assert.deepStrictEqual(found("[name = 'add']"), ["add", "add"])
  assert.deepStrictEqual(found('[value="a b"]'), ["a b"])
  assert.deepStrictEqual(found("[value=1]"), ["1", "1"])
  assert.deepStrictEqual(found('[value="1"]'), ["1", "1"])
  assert.deepStrictEqual(found("[value=null]"), ["null"])
  assert.deepStrictEqual(found("[value=true]"), ["true"])
  assert.deepStrictEqual(found("[id.name=total]"), ["VariableDeclarator"])
  assert.deepStrictEqual(found('Identifier[name!="add"][name!=first]'), ["total", "second", "second", "double", "value", "value", "double", "total"])
})

test("query: unescapes quoted attribute values", () => {
  const input = listOf("a\nb", "a\tb", 'a"b', "a'b", "\b\f\r\v", "ab")
  assert.deepStrictEqual(found('[value="a\\nb"]', input), ["a\nb"])
  assert.deepStrictEqual(found('[value="a\\tb"]', input), ["a\tb"])
  assert.deepStrictEqual(found('[value="a\\"b"]', input), ['a"b'])
  assert.deepStrictEqual(found("[value='a\\'b']", input), ["a'b"])
  assert.deepStrictEqual(found('[value="\\b\\f\\r\\v"]', input), ["\b\f\r\v"])
  assert.deepStrictEqual(found('[value="\\a\\b"]', input), [])
})

test("query: compares attributes with numbers", () => {
  const input = listOf(0.5, 1.5, 2.5)
  assert.deepStrictEqual(found("[value=1.5]", input), ["1.5"])
  assert.deepStrictEqual(found("[value<.7]", input), ["0.5"])
  assert.deepStrictEqual(found("[value>1.5]", input), ["2.5"])
  assert.deepStrictEqual(found("[value>=1.5]", input), ["1.5", "2.5"])
  assert.deepStrictEqual(found("[value<=1.5]", input), ["0.5", "1.5"])
})

test("query: orders text attributes", () => {
  assert.deepStrictEqual(found("[value<b]", listOf("a", "b", "c")), ["a"])
})

test("query: matches attributes against a regular expression", () => {
  assert.deepStrictEqual(found("[name=/^D/i]"), ["double", "double"])
  assert.deepStrictEqual(found("Identifier[name!=/o/]"), ["add", "first", "first", "first", "value", "value", "add"])
  assert.deepStrictEqual(found("[value=/[/\\]]x\\/y/]", listOf("/x/y", "]x/y", "x/y", 1)), ["/x/y", "]x/y"])
  assert.deepStrictEqual(found("[value=/1/]", listOf("1", 1)), ["1"])
  assert.deepStrictEqual(found("Literal[value!=/1/]", listOf("1", 1, 2)), ["2"])
})

test("query: takes an unfinished regular expression as text", () => {
  assert.deepStrictEqual(found("[value=/x]", listOf("/x", "x")), ["/x"])
})

test("query: compares the type of an attribute", () => {
  assert.deepStrictEqual(found("[value=type(string)]"), ["none", "a b"])
  assert.deepStrictEqual(found("[value=type( number )]"), ["0", "1", "2", "1", "2"])
  assert.deepStrictEqual(found("Literal[value!=type(number)]"), ["none", "a b", "null", "true"])
})

test("query: negates selectors", () => {
  assert.deepStrictEqual(found("CallExpression > :not(Literal, .callee)"), ["CallExpression", "total"])
  assert.deepStrictEqual(found("Identifier:not( [name=/a/] )"), ["first", "second", "first", "first", "second", "double", "double"])
})

test("query: matches any of the given selectors", () => {
  assert.deepStrictEqual(found(":matches(ReturnStatement, IfStatement)"), ["IfStatement", "ReturnStatement", "ReturnStatement"])
  assert.deepStrictEqual(found(":is(IfStatement)"), ["IfStatement"])
})

test("query: looks inside a node", () => {
  assert.deepStrictEqual(found("BlockStatement:has(> IfStatement)"), ["BlockStatement"])
  assert.deepStrictEqual(found("FunctionDeclaration:has(Literal[value=none])"), ["FunctionDeclaration"])
  assert.deepStrictEqual(found("FunctionDeclaration:has( > Identifier, > Nothing )"), ["FunctionDeclaration"])
  assert.deepStrictEqual(found("Identifier:has(.nothing)"), [])
})

test("query: applies a leading child combinator to the whole selector inside has", () => {
  assert.deepStrictEqual(found("FunctionDeclaration:has(> BlockStatement ReturnStatement)"), [])
})

test("query: counts children from either end", () => {
  assert.deepStrictEqual(found("Literal:first-child"), ["1", "2"])
  assert.deepStrictEqual(found("Literal:last-child"), ["2"])
  assert.deepStrictEqual(found(".arguments:nth-child(2)"), ["CallExpression"])
  assert.deepStrictEqual(found(".arguments:nth-last-child( 2 )"), ["true"])
  assert.deepStrictEqual(found(":nth-child(0)"), [])
  assert.deepStrictEqual(found("Program:first-child"), [])
})

test("query: groups nodes into classes", () => {
  assert.deepStrictEqual(found(":function"), ["FunctionDeclaration", "ArrowFunctionExpression"])
  assert.deepStrictEqual(found(":FUNCTION"), ["FunctionDeclaration", "ArrowFunctionExpression"])
  assert.deepStrictEqual(found(":declaration"), ["VariableDeclaration", "FunctionDeclaration", "VariableDeclaration"])
  assert.deepStrictEqual(found(":statement:not(ExpressionStatement)"), ["VariableDeclaration", "FunctionDeclaration", "BlockStatement", "IfStatement", "BlockStatement", "ReturnStatement", "ReturnStatement", "VariableDeclaration"])
  assert.deepStrictEqual(found(":expression:not(Identifier, Literal)"), ["BinaryExpression", "BinaryExpression", "ArrowFunctionExpression", "BinaryExpression", "CallExpression", "CallExpression"])
  assert.strictEqual(found(":pattern").length, found(":expression").length)
  assert.deepStrictEqual(found(":pattern", parse("const [a] = b")), ["ArrayPattern", "a", "b"])
})

test("query: does not take the parts of a meta property for expressions", () => {
  assert.deepStrictEqual(found(":expression", parse("function f () { return new.target }")), ["f", "MetaProperty"])
})

test("query: rejects an unknown class", () => {
  assert.throws(() => found(":exit"), /Unknown class name: exit/)
  assert.throws(() => found("Literal:constructor"), /Unknown class name: constructor/)
})

test("query: walks into nodes of unknown types", () => {
  const input = listOf(1, 2)
  assert.deepStrictEqual(found("Mystery Literal", input), ["1", "2"])
  assert.deepStrictEqual(found(".list:last-child", input), ["2"])
  assert.deepStrictEqual(found("Literal ~ Literal", input), ["2"])
})

test("query: rejects selectors it cannot parse", () => {
  const invalid = ["[", "]", "A >", "A,", "!", "! Identifier", ":not()", ":has()", "[a=foo.bar]", "[a=]", "[a=1x]", ":nth-child(a)", "A)", "[a=/x/ii]"]
  for (const selector of invalid) {
    assert.throws(() => found(selector), { name: "SyntaxError" }, selector)
  }
})

test("query: finds the attributes of jsx elements", () => {
  const input = parse("<a first='1' second='2'><b {...rest} /></a>", { jsx: true, next: true })
  assert.strictEqual(query(input, "JSXAttribute").length, 2)
  assert.strictEqual(query(input, "JSXAttribute ~ JSXAttribute").length, 1)
  assert.deepStrictEqual(found("JSXSpreadAttribute > Identifier", input), ["rest"])
})

test("query: finds no siblings of the root", () => {
  assert.deepStrictEqual(found("Program ~ Program"), [])
  assert.deepStrictEqual(found("Literal + Program"), [])
})

const returns = parse("function f () { return 1; return 2; return 3 }")
const returned = (selector) => query(returns, selector).map((node) => node.argument.value)

test("query: returns only the subjects followed by a sibling of the same type", () => {
  assert.deepStrictEqual(returned("!ReturnStatement + ReturnStatement"), [1, 2])
  assert.deepStrictEqual(returned("!ReturnStatement ~ ReturnStatement"), [1, 2])
})

test("query: returns only the subjects preceded by a sibling of the same type", () => {
  assert.deepStrictEqual(returned("ReturnStatement + !ReturnStatement"), [2, 3])
  assert.deepStrictEqual(returned("ReturnStatement ~ !ReturnStatement"), [2, 3])
})

test("query: returns a node once for each side on which it is a subject", () => {
  assert.deepStrictEqual(returned("!ReturnStatement + !ReturnStatement"), [1, 2, 2, 3])
  assert.deepStrictEqual(found("!VariableDeclaration + !FunctionDeclaration"), ["VariableDeclaration", "FunctionDeclaration"])
})

test("query: returns the subject at the end of a chain next to a sibling", () => {
  assert.deepStrictEqual(returned("BlockStatement > !ReturnStatement + ReturnStatement"), [1, 2])
  assert.deepStrictEqual(returned("FunctionDeclaration !ReturnStatement ~ ReturnStatement"), [1, 2])
  assert.deepStrictEqual(returned("Program > !ReturnStatement + ReturnStatement"), [])
  assert.deepStrictEqual(found("Program > !VariableDeclaration + FunctionDeclaration"), ["VariableDeclaration"])
})

const hostile = {
  "spaces": " ".repeat(100000) + "!",
  "spaces before an operator": "[a " + " ".repeat(100000) + "x",
  "spaces after an operator": "[a=" + " ".repeat(100000),
  "unfinished types": "[a=" + "type(!".repeat(20000),
  "unfinished regular expressions": "[a=/" + "[/]".repeat(40000),
  "unfinished regular expression classes": "[a=/[" + "/[".repeat(50000),
  "unfinished double quotes": "[a=\"" + "\\\"!".repeat(40000),
  "unfinished single quotes": "[a='" + "\\'&".repeat(40000),
  "digits": "[a>" + "0".repeat(100000),
}

for (const [label, selector] of Object.entries(hostile)) {
  test(`query: rejects a long selector made of ${label} quickly`, () => {
    const start = performance.now()
    assert.throws(() => query(tree, selector), SyntaxError)
    assert.ok(performance.now() - start < 1000)
  })
}
