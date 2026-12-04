const astring = require("astring")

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

const TEXT_ENTITIES = { "<": "&lt;", ">": "&gt;", "{": "&#123;", "}": "&#125;" }

function escapeAmpersands(text) {
  return text.replace(/&(?=#?\w+;)/g, "&amp;")
}

function escapeText(text) {
  return escapeAmpersands(text).replace(
    /[<>{}]/g,
    (character) => TEXT_ENTITIES[character]
  )
}

function quoteAttribute(text) {
  const escaped = escapeAmpersands(text)
  if (!escaped.includes('"')) return `"${escaped}"`
  return `'${escaped.replace(/'/g, "&#39;")}'`
}

function isTextWithoutRaw(node) {
  return (
    node.type === "Literal" && typeof node.value === "string" && node.raw == null
  )
}

function writeNodes(generator, nodes, state) {
  for (const node of nodes) {
    generator[node.type](node, state)
  }
}

function writeSpread(generator, argument, state) {
  state.write("{...")
  generator[argument.type](argument, state)
  state.write("}")
}

const generator = {
  JSXElement(node, state) {
    state.write("<")
    this[node.openingElement.type](node.openingElement, state)
    if (node.closingElement) {
      state.write(">")
      writeNodes(this, node.children, state)
      state.write("</")
      this[node.closingElement.type](node.closingElement, state)
      state.write(">")
    } else {
      state.write(" />")
    }
  },
  JSXOpeningElement(node, state) {
    this[node.name.type](node.name, state)
    writeNodes(this, node.attributes, state)
  },
  JSXClosingElement(node, state) {
    this[node.name.type](node.name, state)
  },
  JSXIdentifier(node, state) {
    state.write(node.name)
  },
  JSXText(node, state) {
    state.write(escapeText(node.value))
  },
  JSXFragment(node, state) {
    state.write("<>")
    writeNodes(this, node.children, state)
    state.write("</>")
  },
  JSXMemberExpression(node, state) {
    this[node.object.type](node.object, state)
    state.write(".")
    this[node.property.type](node.property, state)
  },
  JSXAttribute(node, state) {
    state.write(" ")
    this[node.name.type](node.name, state)
    if (!node.value) return
    state.write("=")
    if (isTextWithoutRaw(node.value)) {
      state.write(quoteAttribute(node.value.value), node.value)
    } else {
      this[node.value.type](node.value, state)
    }
  },
  JSXSpreadAttribute(node, state) {
    state.write(" ")
    writeSpread(this, node.argument, state)
  },
  JSXSpreadChild(node, state) {
    writeSpread(this, node.expression, state)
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
  JSXEmptyExpression() {},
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
