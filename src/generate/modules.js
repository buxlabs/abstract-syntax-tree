const { quoteString } = require('./quote')
const { writeNode, writeList } = require('./write')

function nameOf (state, node) {
  return node.type === 'Literal' ? quoteString(state, node) : node.name
}

function writeRenaming (state, specifier, name, alias) {
  state.write(name, specifier)
  if (name !== alias) state.write(` as ${alias}`)
}

function ImportAttribute (node, state) {
  writeNode(state, node.key)
  state.write(': ')
  state.generator.Literal(node.value, state)
}

function writeAttributes (state, attributes) {
  if (!(attributes?.length > 0)) return
  state.write(' with { ')
  writeList(state, attributes, (state, attribute) => state.generator.ImportAttribute(attribute, state))
  state.write(' }')
}

function writeSource (state, node) {
  state.generator.Literal(node.source, state)
  writeAttributes(state, node.attributes)
}

const PREFIXES = new Map([['ImportDefaultSpecifier', ''], ['ImportNamespaceSpecifier', '* as ']])

function writeImportSpecifier (state, specifier) {
  if (specifier.importKind === 'type') state.write('type ')
  writeRenaming(state, specifier, nameOf(state, specifier.imported), nameOf(state, specifier.local))
}

function writePrefixedSpecifier (state, specifier) {
  state.write(PREFIXES.get(specifier.type) + specifier.local.name, specifier)
}

function writeImported (state, specifiers) {
  const firstNamed = specifiers.findIndex((specifier) => !PREFIXES.has(specifier.type))
  if (firstNamed < 0) {
    writeList(state, specifiers, writePrefixedSpecifier)
    return
  }
  writeList(state, specifiers.slice(0, firstNamed), writePrefixedSpecifier)
  if (firstNamed > 0) state.write(', ')
  state.write('{')
  writeList(state, specifiers.slice(firstNamed), writeImportSpecifier)
  state.write('}')
}

function ImportDeclaration (node, state) {
  state.write(node.phase ? `import ${node.phase} ` : 'import ')
  if (node.importKind === 'type') state.write('type ')
  if (node.specifiers.length > 0) {
    writeImported(state, node.specifiers)
    state.write(' from ')
  } else if (node.braces || node.importKind === 'type') {
    state.write('{} from ')
  }
  writeSource(state, node)
  state.write(';')
}

function ImportExpression (node, state) {
  state.write(node.phase ? `import.${node.phase}(` : 'import(')
  writeList(state, [node.source, node.options].filter(Boolean))
  state.write(')')
}

function endsWithoutSemicolon (state, declaration) {
  return state.expressionsPrecedence[declaration.type] == null || declaration.type.startsWith('F')
}

function writeDecoratorsBeforeExport (state, declaration) {
  if (!declaration?.abstract || !declaration.decorators?.length) return declaration
  for (const decorator of declaration.decorators) {
    writeNode(state, decorator)
    state.write(' ')
  }
  return { ...declaration, decorators: [] }
}

function ExportDefaultDeclaration (node, state) {
  if (node.declaration.abstract && node.declaration.decorators?.length) {
    const declaration = writeDecoratorsBeforeExport(state, node.declaration)
    state.write('export default ')
    writeNode(state, declaration)
    return
  }
  state.write('export default ')
  writeNode(state, node.declaration)
  if (!endsWithoutSemicolon(state, node.declaration)) state.write(';')
}

function writeExportSpecifier (state, specifier) {
  if (specifier.exportKind === 'type') state.write('type ')
  writeRenaming(state, specifier, nameOf(state, specifier.local), nameOf(state, specifier.exported))
}

function ExportNamedDeclaration (node, state) {
  if (node.declaration) {
    const declaration = writeDecoratorsBeforeExport(state, node.declaration)
    state.write('export ')
    writeNode(state, declaration)
    return
  }
  state.write('export ')
  if (node.exportKind === 'type') state.write('type ')
  state.write('{')
  writeList(state, node.specifiers, writeExportSpecifier)
  state.write('}')
  if (node.source) {
    state.write(' from ')
    state.generator.Literal(node.source, state)
  }
  writeAttributes(state, node.attributes)
  state.write(';')
}

function ExportAllDeclaration (node, state) {
  const alias = node.exported == null ? '' : `as ${nameOf(state, node.exported)} `
  state.write(`export ${node.exportKind === 'type' ? 'type ' : ''}* ${alias}from `)
  writeSource(state, node)
  state.write(';')
}

module.exports = {
  ImportDeclaration,
  ImportAttribute,
  ImportExpression,
  ExportDefaultDeclaration,
  ExportNamedDeclaration,
  ExportAllDeclaration
}
