const { writeNode, writeList, writeSequence, writeWrapped, writeKey, writeInitializer } = require('./write')

const CONDITIONAL = 1
const UNION = 2
const INTERSECTION = 3
const OPERATOR = 4
const POSTFIX = 5
const PRIMARY = 6

const levels = {
  TSConditionalType: CONDITIONAL,
  TSFunctionType: CONDITIONAL,
  TSConstructorType: CONDITIONAL,
  TSUnionType: UNION,
  TSIntersectionType: INTERSECTION,
  TSTypeOperator: OPERATOR,
  TSInferType: OPERATOR
}

function writeType (state, node, minimum) {
  writeWrapped(state, node, (levels[node.type] ?? PRIMARY) < minimum)
}

function writeOptional (state, node) {
  if (node) writeNode(state, node)
}

function writeDeclare (state, node) {
  if (node.declare) state.write('declare ')
}

function writeDecorators (state, node) {
  for (const decorator of node.decorators ?? []) {
    writeNode(state, decorator)
    state.write(' ')
  }
}

function writeModifiers (state, node) {
  if (node.accessibility) state.write(`${node.accessibility} `)
  if (node.declare) state.write('declare ')
  if (node.static) state.write('static ')
  if (node.type.startsWith('TSAbstract')) state.write('abstract ')
  if (node.override) state.write('override ')
  if (node.readonly === true) state.write('readonly ')
}

function writeBinding (state, node, definite) {
  if (node.optional) state.write('?')
  if (definite) state.write('!')
  writeOptional(state, node.typeAnnotation)
}

function writeSignature (state, node) {
  writeOptional(state, node.typeParameters)
  writeSequence(state, node.params)
  writeOptional(state, node.returnType)
}

function writeAngles (node, state) {
  state.write('<')
  writeList(state, node.params)
  state.write('>')
}

function writeMembers (state, members) {
  state.write('{')
  if (members.length > 0) {
    const indent = state.indent.repeat(state.indentLevel++)
    for (const member of members) {
      state.write(state.lineEnd + indent + state.indent)
      writeNode(state, member)
    }
    state.write(state.lineEnd + indent)
    state.indentLevel--
  }
  state.write('}')
}

function writeSeparatedTypes (separator, minimum) {
  return function (node, state) {
    if (node.types.length === 1) state.write(`${separator} `)
    node.types.forEach((type, index) => {
      if (index > 0) state.write(` ${separator} `)
      writeType(state, type, minimum)
    })
  }
}

function writeArrowType (node, state) {
  if (node.abstract) state.write('abstract ')
  if (node.type === 'TSConstructorType') state.write('new ')
  writeOptional(state, node.typeParameters)
  writeSequence(state, node.params)
  state.write(' => ')
  writeNode(state, node.returnType.typeAnnotation)
}

function writeHeritage (node, state) {
  writeNode(state, node.expression)
  writeOptional(state, node.typeArguments)
}

function writeAssertion (keyword) {
  return function (node, state) {
    const { expression } = node
    const precedence = state.expressionsPrecedence
    writeWrapped(state, expression, precedence[expression.type] === 17 || precedence[expression.type] < precedence[node.type])
    state.write(` ${keyword} `)
    writeNode(state, node.typeAnnotation)
  }
}

function writeSign (state, value, text) {
  if (value === '+' || value === '-') state.write(value + text)
  else if (value) state.write(text)
}

const keywords = {
  TSAnyKeyword: 'any',
  TSBigIntKeyword: 'bigint',
  TSBooleanKeyword: 'boolean',
  TSIntrinsicKeyword: 'intrinsic',
  TSNeverKeyword: 'never',
  TSNullKeyword: 'null',
  TSNumberKeyword: 'number',
  TSObjectKeyword: 'object',
  TSStringKeyword: 'string',
  TSSymbolKeyword: 'symbol',
  TSThisType: 'this',
  TSUndefinedKeyword: 'undefined',
  TSUnknownKeyword: 'unknown',
  TSVoidKeyword: 'void'
}

const writers = {
  TSTypeAnnotation (node, state, prefix = ': ') {
    state.write(prefix)
    writeNode(state, node.typeAnnotation)
  },
  TSLiteralType (node, state) {
    writeNode(state, node.literal)
  },
  TSTemplateLiteralType (node, state) {
    state.write('`')
    node.types.forEach((type, index) => {
      state.generator.TemplateElement(node.quasis[index], state)
      state.write('${')
      writeNode(state, type)
      state.write('}')
    })
    state.generator.TemplateElement(node.quasis[node.quasis.length - 1], state)
    state.write('`')
  },
  TSParenthesizedType (node, state) {
    writeWrapped(state, node.typeAnnotation, true)
  },
  TSTypeReference (node, state) {
    writeNode(state, node.typeName)
    writeOptional(state, node.typeArguments)
  },
  TSQualifiedName (node, state) {
    writeNode(state, node.left)
    state.write('.')
    writeNode(state, node.right)
  },
  TSUnionType: writeSeparatedTypes('|', INTERSECTION),
  TSIntersectionType: writeSeparatedTypes('&', OPERATOR),
  TSArrayType (node, state) {
    writeType(state, node.elementType, POSTFIX)
    state.write('[]')
  },
  TSIndexedAccessType (node, state) {
    writeType(state, node.objectType, POSTFIX)
    state.write('[')
    writeNode(state, node.indexType)
    state.write(']')
  },
  TSTypeOperator (node, state) {
    state.write(`${node.operator} `)
    writeType(state, node.typeAnnotation, OPERATOR)
  },
  TSInferType (node, state) {
    state.write('infer ')
    writeNode(state, node.typeParameter)
  },
  TSConditionalType (node, state) {
    writeType(state, node.checkType, UNION)
    state.write(' extends ')
    writeType(state, node.extendsType, UNION)
    state.write(' ? ')
    writeNode(state, node.trueType)
    state.write(' : ')
    writeNode(state, node.falseType)
  },
  TSFunctionType: writeArrowType,
  TSConstructorType: writeArrowType,
  TSTypePredicate (node, state) {
    if (node.asserts) state.write('asserts ')
    writeNode(state, node.parameterName)
    if (!node.typeAnnotation) return
    state.write(' is ')
    writeNode(state, node.typeAnnotation.typeAnnotation)
  },
  TSTypeQuery (node, state) {
    state.write('typeof ')
    writeNode(state, node.exprName)
    writeOptional(state, node.typeArguments)
  },
  TSImportType (node, state) {
    state.write('import(')
    writeNode(state, node.source)
    if (node.options) {
      state.write(', ')
      writeNode(state, node.options)
    }
    state.write(')')
    if (node.qualifier) {
      state.write('.')
      writeNode(state, node.qualifier)
    }
    writeOptional(state, node.typeArguments)
  },
  TSTupleType (node, state) {
    state.write('[')
    writeList(state, node.elementTypes)
    state.write(']')
  },
  TSNamedTupleMember (node, state) {
    writeNode(state, node.label)
    state.write(node.optional ? '?: ' : ': ')
    writeNode(state, node.elementType)
  },
  TSOptionalType (node, state) {
    writeType(state, node.typeAnnotation, POSTFIX)
    state.write('?')
  },
  TSRestType (node, state) {
    state.write('...')
    writeNode(state, node.typeAnnotation)
  },
  TSMappedType (node, state) {
    state.write('{ ')
    writeSign(state, node.readonly, 'readonly ')
    state.write('[')
    writeNode(state, node.key)
    state.write(' in ')
    writeNode(state, node.constraint)
    if (node.nameType) {
      state.write(' as ')
      writeNode(state, node.nameType)
    }
    state.write(']')
    writeSign(state, node.optional, '?')
    if (node.typeAnnotation) {
      state.write(': ')
      writeNode(state, node.typeAnnotation)
    }
    state.write(' }')
  },
  TSTypeLiteral (node, state) {
    writeMembers(state, node.members)
  },
  TSPropertySignature (node, state) {
    if (node.readonly) state.write('readonly ')
    writeKey(state, node)
    writeBinding(state, node)
    state.write(';')
  },
  TSMethodSignature (node, state) {
    if (node.kind !== 'method') state.write(`${node.kind} `)
    writeKey(state, node)
    if (node.optional) state.write('?')
    writeSignature(state, node)
    state.write(';')
  },
  TSCallSignatureDeclaration (node, state) {
    writeSignature(state, node)
    state.write(';')
  },
  TSConstructSignatureDeclaration (node, state) {
    state.write('new ')
    writeSignature(state, node)
    state.write(';')
  },
  TSIndexSignature (node, state) {
    writeModifiers(state, node)
    state.write('[')
    writeList(state, node.parameters)
    state.write(']')
    writeOptional(state, node.typeAnnotation)
    state.write(';')
  },
  TSTypeParameterDeclaration (node, state) {
    state.write('<')
    writeList(state, node.params)
    state.write('>')
  },
  TSTypeParameterInstantiation: writeAngles,
  TSTypeParameter (node, state) {
    if (node.const) state.write('const ')
    if (node.in) state.write('in ')
    if (node.out) state.write('out ')
    writeNode(state, node.name)
    if (node.constraint) {
      state.write(' extends ')
      writeType(state, node.constraint, UNION)
    }
    if (node.default) {
      state.write(' = ')
      writeNode(state, node.default)
    }
  },
  TSTypeAliasDeclaration (node, state) {
    writeDeclare(state, node)
    state.write('type ')
    writeNode(state, node.id)
    writeOptional(state, node.typeParameters)
    state.write(' = ')
    writeNode(state, node.typeAnnotation)
    state.write(';')
  },
  TSInterfaceDeclaration (node, state) {
    writeDeclare(state, node)
    state.write('interface ')
    writeNode(state, node.id)
    writeOptional(state, node.typeParameters)
    if (node.extends?.length > 0) {
      state.write(' extends ')
      writeList(state, node.extends)
    }
    state.write(' ')
    writeNode(state, node.body)
  },
  TSInterfaceBody (node, state) {
    writeMembers(state, node.body)
  },
  TSInterfaceHeritage: writeHeritage,
  TSClassImplements: writeHeritage,
  TSEnumDeclaration (node, state) {
    writeDeclare(state, node)
    if (node.const) state.write('const ')
    state.write('enum ')
    writeNode(state, node.id)
    state.write(' ')
    writeNode(state, node.body)
  },
  TSEnumBody (node, state) {
    state.write('{')
    if (node.members.length > 0) {
      const indent = state.indent.repeat(state.indentLevel++)
      node.members.forEach((member, index) => {
        state.write((index > 0 ? ',' : '') + state.lineEnd + indent + state.indent)
        writeNode(state, member)
      })
      state.write(state.lineEnd + indent)
      state.indentLevel--
    }
    state.write('}')
  },
  TSEnumMember (node, state) {
    writeNode(state, node.id)
    writeInitializer(state, node.initializer)
  },
  TSModuleDeclaration (node, state) {
    writeDeclare(state, node)
    if (node.kind !== 'global') state.write(`${node.kind} `)
    writeNode(state, node.id)
    if (!node.body) return state.write(';')
    state.write(' ')
    writeNode(state, node.body)
  },
  TSModuleBlock (node, state) {
    state.generator.BlockStatement(node, state)
  },
  TSDeclareFunction (node, state) {
    writeDeclare(state, node)
    if (node.async) state.write('async ')
    state.write(node.generator ? 'function*' : 'function')
    if (node.id) state.write(` ${node.id.name}`)
    writeSignature(state, node)
    state.write(';')
  },
  TSEmptyBodyFunctionExpression (node, state) {
    writeSignature(state, node)
    state.write(';')
  },
  TSImportEqualsDeclaration (node, state) {
    state.write(node.importKind === 'type' ? 'import type ' : 'import ')
    writeNode(state, node.id)
    state.write(' = ')
    writeNode(state, node.moduleReference)
    state.write(';')
  },
  TSExternalModuleReference (node, state) {
    state.write('require(')
    writeNode(state, node.expression)
    state.write(')')
  },
  TSExportAssignment (node, state) {
    state.write('export = ')
    writeNode(state, node.expression)
    state.write(';')
  },
  TSNamespaceExportDeclaration (node, state) {
    state.write('export as namespace ')
    writeNode(state, node.id)
    state.write(';')
  },
  TSParameterProperty (node, state) {
    writeDecorators(state, node)
    writeModifiers(state, node)
    writeNode(state, node.parameter)
  },
  TSAsExpression: writeAssertion('as'),
  TSSatisfiesExpression: writeAssertion('satisfies'),
  TSTypeAssertion (node, state) {
    state.write('<')
    writeNode(state, node.typeAnnotation)
    state.write('>')
    const { expression } = node
    const precedence = state.expressionsPrecedence
    writeWrapped(state, expression, precedence[expression.type] === 17 || precedence[expression.type] < precedence.TSTypeAssertion)
  },
  TSNonNullExpression (node, state) {
    const { expression } = node
    const precedence = state.expressionsPrecedence
    writeWrapped(state, expression, precedence[expression.type] < 19)
    state.write('!')
  },
  TSInstantiationExpression (node, state) {
    const { expression } = node
    writeWrapped(state, expression, state.expressionsPrecedence[expression.type] < 19)
    writeNode(state, node.typeArguments)
  },
  TSAbstractMethodDefinition (node, state) {
    state.generator.MethodDefinition(node, state)
  },
  TSAbstractPropertyDefinition (node, state) {
    state.generator.PropertyDefinition(node, state)
  },
  TSAbstractAccessorProperty (node, state) {
    state.generator.AccessorProperty(node, state)
  }
}

for (const [type, keyword] of Object.entries(keywords)) {
  writers[type] = (node, state) => state.write(keyword, node)
}

module.exports = {
  writers,
  writeModifiers,
  writeBinding,
  writeSignature,
  writeOptional,
  writeDeclare,
  writeDecorators
}
