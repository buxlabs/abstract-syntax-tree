function leftmost (node) {
  let current = node
  while (current.type === 'TSQualifiedName' || current.type === 'MemberExpression') {
    current = current.type === 'TSQualifiedName' ? current.left : current.object
  }
  return current
}

module.exports = function typescript ({ Scope, visit, bind, reference, declare, visitFunction }) {
  function visitName (node, scope, parent, space) {
    const first = leftmost(node)
    if (first.type !== 'Identifier') return visit(first, scope, parent)
    if (first.name === 'this') return
    reference(first, scope, parent, { space: first === node ? space : 'namespace' })
  }

  function visitAll (nodes, scope, parent) {
    for (const node of nodes || []) visit(node, scope, parent)
  }

  function declareTypeParameters (node, scope) {
    const declaration = node.typeParameters
    if (!declaration) return
    for (const parameter of declaration.params) {
      scope.declareType(parameter.name.name, 'type-parameter', parameter.name, parameter)
    }
    for (const parameter of declaration.params) {
      visit(parameter.constraint, scope, parameter)
      visit(parameter.default, scope, parameter)
    }
  }

  function scopeOfTypeParameters (node, scope) {
    if (!node.typeParameters) return scope
    const inner = new Scope('type', node, scope)
    declareTypeParameters(node, inner)
    return inner
  }

  function visitSignature (node, scope) {
    if (node.computed) visit(node.key, scope, node)
    const inner = new Scope('type', node, scope)
    declareTypeParameters(node, inner)
    for (const param of node.params) bind(param, inner, 'implicit', node)
    visit(node.returnType, inner, node)
  }

  function visitHeritage (node, scope) {
    visitName(node.expression, scope, node, 'type')
    visit(node.typeArguments, scope, node)
  }

  function conditionalScopeOf (scope) {
    let current = scope
    while (current && current.node.type !== 'TSConditionalType') current = current.parent
    return current || scope
  }

  const visitors = {
    TSTypeReference (node, scope) {
      const { typeName } = node
      if (typeName.type !== 'Identifier' || typeName.name !== 'const') {
        visitName(typeName, scope, node, 'type')
      }
      visit(node.typeArguments, scope, node)
    },
    TSTypeQuery (node, scope) {
      if (node.exprName.type === 'TSImportType') {
        visit(node.exprName, scope, node)
      } else {
        const first = leftmost(node.exprName)
        if (first.type === 'Identifier' && first.name !== 'this') reference(first, scope, node)
      }
      visit(node.typeArguments, scope, node)
    },
    TSImportType (node, scope) {
      visit(node.typeArguments, scope, node)
    },
    TSInterfaceHeritage: visitHeritage,
    TSClassImplements: visitHeritage,
    TSPropertySignature (node, scope) {
      if (node.computed) visit(node.key, scope, node)
      visit(node.typeAnnotation, scope, node)
    },
    TSMethodSignature: visitSignature,
    TSCallSignatureDeclaration: visitSignature,
    TSConstructSignatureDeclaration: visitSignature,
    TSFunctionType: visitSignature,
    TSConstructorType: visitSignature,
    TSIndexSignature (node, scope) {
      for (const parameter of node.parameters) visit(parameter.typeAnnotation, scope, parameter)
      visit(node.typeAnnotation, scope, node)
    },
    TSNamedTupleMember (node, scope) {
      visit(node.elementType, scope, node)
    },
    TSMappedType (node, scope) {
      const inner = new Scope('type', node, scope)
      inner.declareType(node.key.name, 'type-parameter', node.key, node)
      visit(node.constraint, inner, node)
      visit(node.nameType, inner, node)
      visit(node.typeAnnotation, inner, node)
    },
    TSConditionalType (node, scope) {
      visit(node.checkType, scope, node)
      const inner = new Scope('type', node, scope)
      visit(node.extendsType, inner, node)
      visit(node.trueType, inner, node)
      visit(node.falseType, scope, node)
    },
    TSInferType (node, scope) {
      const parameter = node.typeParameter
      conditionalScopeOf(scope).declareType(parameter.name.name, 'type-parameter', parameter.name, parameter)
      visit(parameter.constraint, scope, parameter)
    },
    TSTypePredicate (node, scope) {
      const name = node.parameterName
      if (name.type === 'Identifier' && name.name !== 'this') reference(name, scope, node)
      visit(node.typeAnnotation, scope, node)
    },
    TSTypeAliasDeclaration (node, scope) {
      scope.declareType(node.id.name, 'type', node.id, node)
      visit(node.typeAnnotation, scopeOfTypeParameters(node, scope), node)
    },
    TSInterfaceDeclaration (node, scope) {
      scope.declareType(node.id.name, 'interface', node.id, node)
      const inner = scopeOfTypeParameters(node, scope)
      visitAll(node.extends, inner, node)
      visit(node.body, inner, node)
    },
    TSEnumDeclaration (node, scope) {
      declare(scope, node.id.name, 'enum', node.id, node)
      const inner = new Scope('enum', node, scope)
      for (const member of node.body.members) {
        if (member.id.type === 'Identifier') inner.declare(member.id.name, 'implicit', member.id, member)
      }
      for (const member of node.body.members) visit(member.initializer, inner, member)
    },
    TSModuleDeclaration (node, scope) {
      if (node.kind !== 'global' && node.id.type !== 'Literal') {
        const id = leftmost(node.id)
        declare(scope, id.name, 'namespace', id, node).namespace = true
      }
      if (!node.body) return
      const inner = new Scope('namespace', node, scope)
      visitAll(node.body.body, inner, node.body)
    },
    TSDeclareFunction (node, scope) {
      if (node.id) declare(scope, node.id.name, 'function', node.id, node)
      visitFunction(node, scope)
    },
    TSEmptyBodyFunctionExpression (node, scope) {
      visitFunction(node, scope)
    },
    TSImportEqualsDeclaration (node, scope) {
      declare(scope, node.id.name, 'import', node.id, node)
      const value = node.moduleReference
      if (value.type !== 'TSExternalModuleReference') visitName(value, scope, node, 'any')
    },
    TSExportAssignment (node, scope) {
      if (node.expression.type === 'Identifier') {
        reference(node.expression, scope, node, { space: 'any' })
      } else {
        visit(node.expression, scope, node)
      }
    },
    TSNamespaceExportDeclaration () {}
  }

  return { visitors, declareTypeParameters }
}
