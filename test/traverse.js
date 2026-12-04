const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("..")
const traversal = {
  traverse: require("../src/traverse"),
  replace: require("../src/traverse/replace"),
}

test("it lets you traverse over the tree", () => {
  const source = "var a = 1;"
  const tree = new AbstractSyntaxTree(source)
  tree.traverse({
    enter(node) {
      if (node.type === "VariableDeclaration") {
        node.kind = "const"
      }
      return node
    },
  })
  assert.deepEqual(tree.source, "const a = 1;\n")
})

test("it is exposed as a static method", () => {
  const { parse, traverse, generate } = AbstractSyntaxTree
  const tree = parse("var a = 1")
  traverse(tree, {
    enter(node) {
      if (node.type === "VariableDeclaration") {
        node.kind = "const"
      }
      return node
    },
  })
  assert.deepEqual(generate(tree), "const a = 1;\n")
})

test("it visits the children named by a custom key", () => {
  const { traverse } = AbstractSyntaxTree
  const visited = []
  const tree = {
    type: "CustomNode",
    children: [
      { type: "Identifier", name: "a" },
      { type: "Identifier", name: "b" },
    ],
  }
  traverse(tree, {
    keys: { CustomNode: ["children"] },
    enter(node) {
      visited.push(node.name || node.type)
    },
  })
  assert.deepEqual(visited, ["CustomNode", "a", "b"])
})

test("it keeps the default keys for node types the visitor does not mention", () => {
  const { parse, traverse } = AbstractSyntaxTree
  const visited = []
  const tree = parse("var a = 1")
  traverse(tree, {
    keys: { CustomNode: ["children"] },
    enter(node) {
      visited.push(node.type)
    },
  })
  assert.deepEqual(visited, [
    "Program",
    "VariableDeclaration",
    "VariableDeclarator",
    "Identifier",
    "Literal",
  ])
})

test("it lets a custom key override a default one", () => {
  const { traverse } = AbstractSyntaxTree
  const visited = []
  const tree = {
    type: "Program",
    body: [{ type: "Identifier", name: "skipped" }],
    extra: [{ type: "Identifier", name: "visited" }],
  }
  traverse(tree, {
    keys: { Program: ["extra"] },
    enter(node) {
      visited.push(node.name || node.type)
    },
  })
  assert.deepEqual(visited, ["Program", "visited"])
})

test("it keeps the default keys when the keys option has an own __proto__ property", () => {
  const { parse, traverse } = AbstractSyntaxTree
  const keys = {}
  Object.defineProperty(keys, "__proto__", {
    value: { Program: ["nowhere"] },
    enumerable: true,
    configurable: true,
  })
  const visited = []
  traverse(parse("var a = 1"), {
    keys,
    enter(node) {
      visited.push(node.type)
    },
  })
  assert.ok(visited.includes("VariableDeclaration"))
  assert.equal(Object.prototype.Program, undefined)
})

test("it keeps a key named constructor", () => {
  const { traverse } = AbstractSyntaxTree
  const visited = []
  const tree = { type: "constructor", parts: [{ type: "Identifier", name: "a" }] }
  traverse(tree, {
    keys: { constructor: ["parts"] },
    enter(node) {
      visited.push(node.name || node.type)
    },
  })
  assert.deepEqual(visited, ["constructor", "a"])
})

const { parse, generate, traverse, replace } = AbstractSyntaxTree
const identifier = (name) => ({ type: "Identifier", name })

test("traverse: reports the path, type and parents of the current node", () => {
  const seen = []
  traverse(parse("a"), {
    enter(node) {
      seen.push({
        path: this.path(),
        type: this.type(),
        parents: this.parents().map((parent) => parent.type),
        current: this.current() === node,
      })
    },
  })
  assert.deepEqual(seen, [
    { path: null, type: "Program", parents: [], current: true },
    { path: ["body", 0], type: "ExpressionStatement", parents: ["Program"], current: true },
    {
      path: ["body", 0, "expression"],
      type: "Identifier",
      parents: ["Program", "ExpressionStatement"],
      current: true,
    },
  ])
})

test("traverse: treats an object property without a type as a Property", () => {
  const tree = {
    type: "ObjectExpression",
    properties: [{ key: identifier("a"), value: identifier("b") }],
  }
  const types = []
  traverse(tree, {
    enter() {
      types.push(this.type())
    },
  })
  assert.deepEqual(types, ["ObjectExpression", "Property", "Identifier", "Identifier"])
})

test("traverse: can skip the children of a node", () => {
  const types = []
  traverse(parse("a"), {
    enter(node) {
      types.push(node.type)
      if (node.type === "ExpressionStatement") this.skip()
    },
  })
  assert.deepEqual(types, ["Program", "ExpressionStatement"])
})

test("traverse: can break while entering", () => {
  const types = []
  traverse(parse("a; b"), {
    enter(node) {
      types.push(node.type)
      if (node.type === "Identifier") this.break()
    },
  })
  assert.deepEqual(types, ["Program", "ExpressionStatement", "Identifier"])
})

test("traverse: can break while leaving", () => {
  const left = []
  traverse(parse("a; b"), {
    leave(node) {
      left.push(node.type)
      this.break()
    },
  })
  assert.deepEqual(left, ["Identifier"])
})

test("traverse: rejects an unknown node type", () => {
  assert.throws(() => traverse({ type: "Custom" }, {}), /Unknown node type Custom\./)
  assert.throws(() => replace({ type: "Custom" }, { enter() {} }), /Unknown node type Custom\./)
})

for (const [label, fallback] of [
  ["iteration", "iteration"],
  ["a function", (node) => Object.keys(node)],
]) {
  test(`traverse: visits unknown nodes with ${label} as the fallback`, () => {
    const tree = { type: "Custom", child: identifier("a") }
    const types = []
    const visitor = {
      fallback,
      enter(node) {
        types.push(node.type)
      },
    }
    traversal.traverse(tree, visitor)
    traversal.replace(tree, visitor)
    assert.deepEqual(types, ["Custom", "Identifier", "Custom", "Identifier"])
  })
}

test("traverse: ignores holes and values that are not nodes in a list", () => {
  const tree = { type: "ArrayExpression", elements: [null, "text", identifier("a")] }
  const types = []
  const visitor = {
    enter(node) {
      types.push(node.type)
    },
  }
  traversal.traverse(tree, visitor)
  traversal.replace(tree, visitor)
  assert.deepEqual(types, ["ArrayExpression", "Identifier", "ArrayExpression", "Identifier"])
})

test("traverse: does not follow a node that is already being visited", () => {
  const tree = { type: "ArrayExpression", elements: [] }
  tree.elements.push(tree, { type: "SpreadElement", argument: tree })
  const types = []
  traverse(tree, {
    enter(node) {
      types.push(node.type)
    },
  })
  assert.deepEqual(types, ["ArrayExpression", "SpreadElement"])
})

test("replace: can replace a node while leaving it", () => {
  const tree = identifier("a")
  const result = traversal.replace(tree, { leave: () => identifier("b") })
  assert.deepEqual(result, identifier("b"))
})

test("replace: can break while leaving", () => {
  const left = []
  const tree = parse("a; b")
  const result = traversal.replace(tree, {
    leave(node) {
      left.push(node.type)
      this.break()
    },
  })
  assert.equal(result, tree)
  assert.deepEqual(left, ["Identifier"])
})

test("replace: can skip the children of a node", () => {
  const types = []
  traversal.replace(parse("a"), {
    enter(node) {
      types.push(node.type)
      if (node.type === "ExpressionStatement") this.skip()
    },
  })
  assert.deepEqual(types, ["Program", "ExpressionStatement"])
})

test("replace: treats an object property without a type as a Property", () => {
  const tree = {
    type: "ObjectExpression",
    properties: [{ key: identifier("a"), value: identifier("b") }],
  }
  const names = []
  traversal.replace(tree, {
    enter(node) {
      if (node.name) names.push(node.name)
    },
  })
  assert.deepEqual(names, ["a", "b"])
})

test("replace: removes from a list that two keys share", () => {
  const list = [identifier("a"), identifier("b")]
  const tree = { type: "Custom", first: list, second: list }
  traversal.replace(tree, {
    keys: { Custom: ["first", "second"] },
    enter(node) {
      if (node.name === "b") this.remove()
    },
  })
  assert.deepEqual(list, [identifier("a")])
})

test("traverse: visits the statements of a static block", () => {
  const names = []
  traverse(parse("class A { static { a() } }"), {
    enter(node) {
      if (node.type === "Identifier") names.push(node.name)
    },
  })
  assert.deepEqual(names, ["A", "a"])
})

test("replace: reaches into a static block", () => {
  const tree = new AbstractSyntaxTree("class A { static { a() } }")
  tree.replace((node) => {
    if (node.type === "Identifier" && node.name === "a") return identifier("b")
  })
  assert.match(tree.source, /b\(\)/)
})

const literal = (value) => ({ type: "Literal", value })
const listOf = (...elements) => ({ type: "ArrayExpression", elements })
const label = (node) => node.name || node.value || node.type

test("traverse: passes no parent to the root", () => {
  const parents = []
  traverse(identifier("a"), {
    enter(node, parent) {
      parents.push(parent)
    },
    leave(node, parent) {
      parents.push(parent)
    },
  })
  assert.deepStrictEqual(parents, [null, null])
})

test("replace: passes the root as its own parent", () => {
  const tree = identifier("a")
  const parents = []
  traversal.replace(tree, {
    enter(node, parent) {
      parents.push(parent)
    },
    leave(node, parent) {
      parents.push(parent)
    },
  })
  assert.deepStrictEqual(parents, [tree, tree])
})

test("traverse: reports the same context while leaving", () => {
  const seen = []
  traverse(listOf(listOf(literal("a"))), {
    leave() {
      seen.push([this.type(), this.path(), this.parents().length])
    },
  })
  assert.deepStrictEqual(seen, [
    ["Literal", ["elements", 0, "elements", 0], 2],
    ["ArrayExpression", ["elements", 0], 1],
    ["ArrayExpression", null, 0],
  ])
})

test("traverse: leaves a skipped node", () => {
  const left = []
  traverse(listOf(literal("a")), {
    enter() {
      this.skip()
    },
    leave(node) {
      left.push(node.type)
    },
  })
  assert.deepStrictEqual(left, ["ArrayExpression"])
})

test("traverse: does not remove or replace anything", () => {
  const tree = listOf(literal("a"))
  traverse(tree, {
    enter(node) {
      if (node.type === "Literal") this.remove()
      return literal("b")
    },
  })
  assert.deepStrictEqual(tree, listOf(literal("a")))
})

test("traverse: ignores a tree that is missing", () => {
  const entered = []
  traverse(null, { enter: (node) => entered.push(node) })
  assert.deepStrictEqual(entered, [])
})

test("traverse: does not visit the items added to a list that is being visited", () => {
  const tree = listOf(literal("a"))
  const visited = []
  traverse(tree, {
    enter(node) {
      visited.push(label(node))
      if (node.type === "Literal") tree.elements.push(literal("b"))
    },
  })
  assert.deepStrictEqual(visited, ["ArrayExpression", "a"])
})

test("traverse: handles a very deep tree", () => {
  let tree = literal("a")
  for (let depth = 0; depth < 20000; depth += 1) tree = listOf(tree)
  let count = 0
  const visitor = {
    enter() {
      count += 1
    },
  }
  traverse(tree, visitor)
  traversal.replace(tree, visitor)
  assert.strictEqual(count, 40002)
})

for (const moment of ["enter", "leave"]) {
  test(`replace: removes neighbouring items on ${moment}`, () => {
    const tree = listOf(...["a", "b", "c", "d"].map(literal))
    const visited = []
    traversal.replace(tree, {
      [moment](node) {
        if (node.type !== "Literal") return
        visited.push(node.value)
        if (node.value === "b" || node.value === "c") this.remove()
      },
    })
    assert.deepStrictEqual(tree, listOf(literal("a"), literal("d")))
    assert.deepStrictEqual(visited, ["a", "b", "c", "d"])
  })

  test(`replace: empties a field that does not hold a list on ${moment}`, () => {
    const tree = { type: "ReturnStatement", argument: literal("a") }
    traversal.replace(tree, {
      [moment](node) {
        if (node.type === "Literal") this.remove()
      },
    })
    assert.deepStrictEqual(tree, { type: "ReturnStatement", argument: null })
  })

  test(`replace: can remove the root on ${moment}`, () => {
    const result = traversal.replace(literal("a"), {
      [moment]() {
        this.remove()
      },
    })
    assert.strictEqual(result, null)
  })
}

test("replace: visits the children of a node that replaced another one", () => {
  const visited = []
  const result = traversal.replace(literal("a"), {
    enter(node) {
      visited.push(label(node))
      if (node.value === "a") return listOf(literal("b"))
    },
  })
  assert.deepStrictEqual(result, listOf(literal("b")))
  assert.deepStrictEqual(visited, ["a", "b"])
})

test("replace: leaves a hole for a node replaced with nothing", () => {
  const tree = listOf(literal("a"))
  const left = []
  traversal.replace(tree, {
    enter(node) {
      if (node.type === "Literal") return null
    },
    leave(node) {
      left.push(node.type)
    },
  })
  assert.deepStrictEqual(tree, listOf(null))
  assert.deepStrictEqual(left, ["ArrayExpression"])
})

const markup = [
  "const view = <div id=\"main\" {...props} ns:attr={flag} icon=<Icon /> hidden>",
  "  <>{value}{}</>",
  "  <ns:tag />",
  "  <menu.item>{...items}</menu.item>",
  "</div>",
].join("\n")

function nodesIn(value) {
  if (!value || typeof value !== "object") return []
  const own = typeof value.type === "string" ? [value] : []
  return own.concat(Object.values(value).flatMap(nodesIn))
}

test("traverse: visits every node of parsed jsx", () => {
  const tree = parse(markup, { jsx: true })
  const visited = []
  traverse(tree, {
    enter(node) {
      visited.push(node)
    },
  })
  const expected = nodesIn(tree)
  assert.strictEqual(visited.length, expected.length)
  assert.deepStrictEqual(new Set(visited), new Set(expected))
})

test("traverse: visits jsx in the order of the source", () => {
  const names = []
  traverse(parse("<a b={c}>{d}</a>", { jsx: true }), {
    enter(node) {
      if (node.type === "JSXIdentifier" || node.type === "Identifier") names.push(node.name)
    },
  })
  assert.deepStrictEqual(names, ["a", "b", "c", "d", "a"])
})

test("replace: reaches into jsx attributes, spreads and fragments", () => {
  const tree = parse("<a b={x} {...x}><>{x}{...x}</></a>", { jsx: true })
  replace(tree, (node) => {
    if (node.type === "Identifier") return identifier("y")
  })
  const names = nodesIn(tree).filter((node) => node.type === "Identifier").map((node) => node.name)
  assert.deepStrictEqual(names, ["y", "y", "y", "y"])
})

const modern = (source) => parse(source, { next: true })

function namesIn(source) {
  const names = []
  traverse(modern(source), {
    enter(node) {
      if (node.type === "Identifier") names.push(node.name)
    },
  })
  return names
}

for (const [label, source, expected] of [
  ["the options of a dynamic import", "import(a, b)", ["a", "b"]],
  ["accessor fields", "class A { accessor b = c; static accessor [d] }", ["A", "b", "c", "d"]],
  ["class decorators", "@a @b(c) class D extends e {}", ["a", "b", "c", "D", "e"]],
  ["class expression decorators", "x = @a class {}", ["x", "a"]],
  ["member decorators", "class A { @b c() {} @d e = f; @g accessor h }", ["A", "b", "c", "d", "e", "f", "g", "h"]],
]) {
  test(`traverse: visits ${label} in the order of the source`, () => {
    assert.deepStrictEqual(namesIn(source), expected)
  })
}

test("replace: reaches into decorators, accessor fields and import options", () => {
  const tree = modern("@a class B { @c accessor d = e } import(f, g)")
  replace(tree, (node) => {
    if (node.type === "Identifier") return identifier(node.name.toUpperCase())
  })
  assert.strictEqual(
    generate(tree),
    "@A class B {\n  @C accessor D = E;\n}\nimport(F, G);\n"
  )
})
