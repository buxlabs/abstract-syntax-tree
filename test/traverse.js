const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("..")
const estraverse = require("../src/traverse/estraverse")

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

// ---------------------------------------------------------------------------
// the keys option
// ---------------------------------------------------------------------------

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

// `__proto__` is the one key name that assignment treats specially, because
// setting it reaches the accessor on Object.prototype. Merging has to store it
// like any other name instead.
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

// ---------------------------------------------------------------------------
// controller, fallbacks and edge cases
// ---------------------------------------------------------------------------

const { parse, traverse, replace } = AbstractSyntaxTree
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
    estraverse.traverse(tree, visitor)
    estraverse.replace(tree, visitor)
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
  estraverse.traverse(tree, visitor)
  estraverse.replace(tree, visitor)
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
  const result = estraverse.replace(tree, { leave: () => identifier("b") })
  assert.deepEqual(result, identifier("b"))
})

test("replace: can break while leaving", () => {
  const left = []
  const tree = parse("a; b")
  const result = estraverse.replace(tree, {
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
  estraverse.replace(parse("a"), {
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
  estraverse.replace(tree, {
    enter(node) {
      if (node.name) names.push(node.name)
    },
  })
  assert.deepEqual(names, ["a", "b"])
})

// Removal shifts the remaining references into the same array, and has to stop
// at one that already points before the removed element.
test("replace: removes from a list that two keys share", () => {
  const list = [identifier("a"), identifier("b")]
  const tree = { type: "Custom", first: list, second: list }
  estraverse.replace(tree, {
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
