const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("..")

test("it can be used with a callback syntax", () => {
  const source = "const a = 1"
  const tree = new AbstractSyntaxTree(source)
  tree.replace((node) => {
    if (node.type === "VariableDeclaration") {
      node.kind = "var"
    }
    return node
  })
  assert.deepEqual(tree.source, "var a = 1;\n")
})

test("it replaces nodes on enter", () => {
  const source = "const a = 1"
  const tree = new AbstractSyntaxTree(source)
  tree.replace({
    enter(node) {
      if (node.type === "VariableDeclaration") {
        node.kind = "let"
      }
      return node
    },
  })
  assert.deepEqual(tree.source, "let a = 1;\n")
})

test("it replaces nodes on leave", () => {
  const source = "const a = 1"
  const tree = new AbstractSyntaxTree(source)
  tree.replace({
    leave(node) {
      if (node.type === "VariableDeclaration") {
        node.kind = "let"
      }
      return node
    },
  })
  assert.deepEqual(tree.source, "let a = 1;\n")
})

test("it can replace given node with multiple nodes", () => {
  const source = '"foo";"bar";'
  const tree = new AbstractSyntaxTree(source)
  tree.replace({
    leave(node) {
      if (
        node.type === "ExpressionStatement" &&
        node.expression.type === "Literal" &&
        node.expression.value === "bar"
      ) {
        return [
          {
            type: "ExpressionStatement",
            expression: { type: "Literal", value: "baz" },
          },
          {
            type: "ExpressionStatement",
            expression: { type: "Literal", value: "qux" },
          },
        ]
      }
      return node
    },
  })
  assert.deepEqual(tree.source, '"foo";\n"baz";\n"qux";\n')
})

test("it can remove given node", () => {
  const source = '"foo";"bar";'
  const tree = new AbstractSyntaxTree(source)
  tree.replace({
    leave(node) {
      if (
        node.type === "ExpressionStatement" &&
        node.expression.type === "Literal" &&
        node.expression.value === "bar"
      ) {
        return null
      }
      return node
    },
  })
  assert.deepEqual(tree.source, '"foo";\n')
})

test("it lets you convert nodes to jsx", () => {
  const source = '"foo";'
  const tree = new AbstractSyntaxTree(source)
  tree.replace((node) => {
    if (node.type === "Literal") {
      return {
        type: "JSXElement",
        openingElement: {
          type: "JSXOpeningElement",
          attributes: [],
          name: {
            type: "JSXIdentifier",
            name: "div",
          },
        },
      }
    }
    return node
  })
  assert.deepEqual(tree.source.trim(), "<div />;")
})

const { parse, generate, replace } = AbstractSyntaxTree
const statement = (name) => ({ type: "ExpressionStatement", expression: { type: "Identifier", name } })
const isStatement = (node, name) => node.type === "ExpressionStatement" && node.expression.name === name
const replaced = (source, options) => {
  const tree = parse(source)
  replace(tree, options)
  return generate(tree).trim().replace(/\s+/g, " ")
}

for (const moment of ["enter", "leave"]) {
  test(`replace: keeps a later change after putting a list in place of a node on ${moment}`, () => {
    const source = replaced("a; b; c", {
      [moment](node) {
        if (isStatement(node, "a")) return [statement("x"), statement("y")]
        if (isStatement(node, "b")) return statement("z")
        if (isStatement(node, "c")) return [statement("v"), statement("w")]
      },
    })
    assert.strictEqual(source, "x; y; z; v; w;")
  })

  test(`replace: keeps a later change after removing a node on ${moment}`, () => {
    const source = replaced("a; b; c; d", {
      [moment](node) {
        if (isStatement(node, "a") || isStatement(node, "b")) return null
        if (isStatement(node, "c")) return statement("z")
      },
    })
    assert.strictEqual(source, "z; d;")
  })
}

test("replace: changes the inside of a node that stays in the list that took its place", () => {
  const source = replaced("a; b", (node) => {
    if (isStatement(node, "a")) return [statement("x"), node, statement("y")]
    if (node.type === "Identifier" && node.name === "a") return { type: "Identifier", name: "z" }
    if (isStatement(node, "b")) return statement("w")
  })
  assert.strictEqual(source, "x; z; y; w;")
})

test("replace: replaces on leave a node that moved within the list that took its place", () => {
  const source = replaced("a; b", {
    enter(node) {
      if (isStatement(node, "a")) return [statement("x"), node]
    },
    leave(node) {
      if (isStatement(node, "a")) return statement("y")
    },
  })
  assert.strictEqual(source, "x; y; b;")
})

for (const [label, replacement] of [["a node", () => statement("z")], ["a list", () => [statement("z")]], ["nothing", () => null]]) {
  test(`replace: ignores ${label} returned on leave for a node that is gone`, () => {
    for (const first of [null, [statement("x")]]) {
      const source = replaced("a; b", {
        enter(node) {
          if (isStatement(node, "a")) return first
        },
        leave(node) {
          if (isStatement(node, "a")) return replacement()
        },
      })
      assert.strictEqual(source, first ? "x; b;" : "b;")
    }
  })
}

test("replace: does not visit the nodes that it puts into a list", () => {
  const visited = []
  replace(parse("a"), (node) => {
    if (node.type === "Identifier") visited.push(node.name)
    if (isStatement(node, "a")) return [statement("x")]
  })
  assert.deepStrictEqual(visited, ["a"])
})

for (const [label, source, expected] of [
  ["the elements of an array", "[a, b, c]", "[x, y, z, c];"],
  ["the arguments of a call", "f(a, b, c)", "f(x, y, z, c);"],
  ["the statements of a switch case", "switch (d) { case 1: a; b; c }", "switch (d) { case 1: x; y; z; c; }"],
]) {
  test(`replace: puts a list in place of one of ${label}`, () => {
    const isTarget = (node, name) => source.startsWith("switch")
      ? isStatement(node, name)
      : node.type === "Identifier" && node.name === name
    const make = source.startsWith("switch") ? statement : (name) => ({ type: "Identifier", name })
    const result = replaced(source, (node) => {
      if (isTarget(node, "a")) return [make("x"), make("y")]
      if (isTarget(node, "b")) return make("z")
    })
    assert.strictEqual(result, expected)
  })
}

test("replace: removes a node from any list", () => {
  const source = replaced("const d = 1, e = 2; f(a, b)", (node) => {
    if (node.type === "VariableDeclarator" && node.id.name === "d") return null
    if (node.type === "Identifier" && node.name === "a") return null
  })
  assert.strictEqual(source, "const e = 2; f(b);")
})

test("replace: empties a field that does not hold a list", () => {
  const source = replaced("function f () { return a }", (node) => {
    if (node.type === "Identifier" && node.name === "a") return null
  })
  assert.strictEqual(source, "function f() { return; }")
})

test("replace: rejects a list for a node that is not in a list", () => {
  assert.throws(
    () => replace(parse("if (a) b"), (node) => {
      if (node.type === "ExpressionStatement") return [statement("x"), statement("y")]
    }),
    { message: "Cannot replace the ExpressionStatement node with a list because it is not in a list" }
  )
})
