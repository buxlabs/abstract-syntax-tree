const astring = require("astring")

// astring prints a module name by reading `name`, which a string name such as
// `export { a as "a b" }` does not have, so it is handed over as one.
function moduleName(node) {
  if (!node || node.type !== "Literal") return node
  const name = node.raw ?? JSON.stringify(node.value)
  return { ...node, type: "Identifier", name }
}

function moduleSpecifier(node) {
  return {
    ...node,
    imported: moduleName(node.imported),
    local: moduleName(node.local),
    exported: moduleName(node.exported),
  }
}

function withSpecifiers(node) {
  return { ...node, specifiers: node.specifiers.map(moduleSpecifier) }
}

const generator = {
  JSXElement(node, state) {
    state.write("<")
    this[node.openingElement.type](node.openingElement, state)
    if (node.closingElement) {
      state.write(">")
      for (let i = 0; i < node.children.length; i += 1) {
        const child = node.children[i]
        this[child.type](child, state)
      }
      state.write("</")
      this[node.closingElement.type](node.closingElement, state)
      state.write(">")
    } else {
      state.write(" />")
    }
  },
  JSXOpeningElement(node, state) {
    this[node.name.type](node.name, state)
    for (let i = 0; i < node.attributes.length; i += 1) {
      const attribute = node.attributes[i]
      this[attribute.type](attribute, state)
    }
  },
  JSXClosingElement(node, state) {
    this[node.name.type](node.name, state)
  },
  JSXIdentifier(node, state) {
    state.write(node.name)
  },
  JSXText(node, state) {
    state.write(node.value)
  },
  JSXMemberExpression(node, state) {
    this[node.object.type](node.object, state)
    state.write(".")
    this[node.property.type](node.property, state)
  },
  JSXAttribute(node, state) {
    state.write(" ")
    this[node.name.type](node.name, state)
    state.write("=")
    this[node.value.type](node.value, state)
  },
  JSXNamespacedName(node, state) {
    this[node.namespace.type](node.namespace, state)
    state.write(":")
    this[node.name.type](node.name, state)
  },
  JSXExpressionContainer(node, state) {
    state.write("{")
    this[node.expression.type](node.expression, state)
    state.write("}")
  },
  ...astring.GENERATOR,
  ImportDeclaration(node, state) {
    astring.GENERATOR.ImportDeclaration.call(this, withSpecifiers(node), state)
  },
  ExportNamedDeclaration(node, state) {
    const printable = node.declaration ? node : withSpecifiers(node)
    astring.GENERATOR.ExportNamedDeclaration.call(this, printable, state)
  },
  ExportAllDeclaration(node, state) {
    const printable = { ...node, exported: moduleName(node.exported) }
    astring.GENERATOR.ExportAllDeclaration.call(this, printable, state)
  },
}

module.exports = function generate(tree, options = {}) {
  return astring.generate(tree, { generator, ...options })
}
