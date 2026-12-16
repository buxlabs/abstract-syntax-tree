const Scope = require('./Scope')
const Reference = require('./Reference')
const typescript = require('./typescript')

const ASSERTIONS = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSTypeAssertion'])

const SKIP_KEYS = new Set(['type', 'loc', 'range', 'start', 'end'])

module.exports = function analyze (tree) {
  const root = new Scope(tree.sourceType === 'script' ? 'global' : 'module', tree, null)
  const references = new Map()

  function reference (identifier, scope, parent, options) {
    const value = new Reference(identifier, scope, parent, options)
    scope.references.push(value)
    references.set(identifier, value)
    return value
  }

  function declare (scope, name, kind, identifier, node) {
    const target = kind === 'var' || kind === 'function' ? scope.variableScope : scope
    return target.declare(name, kind, identifier, node)
  }

  function visitChildren (node, scope) {
    for (const key in node) {
      if (SKIP_KEYS.has(key)) continue
      const value = node[key]
      if (Array.isArray(value)) {
        for (const child of value) {
          if (child && typeof child.type === 'string') visit(child, scope, node)
        }
      } else if (value && typeof value.type === 'string') {
        visit(value, scope, node)
      }
    }
  }

  function bind (node, scope, kind, declaration) {
    if (!node) return
    switch (node.type) {
      case 'Identifier':
        visitTypeSyntax(node, scope)
        if (kind === 'param' && node.name === 'this') break
        declare(scope, node.name, kind, node, declaration)
        break
      case 'TSParameterProperty': {
        visitDecorators(node, scope)
        bind(node.parameter, scope, kind, declaration)
        const target = node.parameter.type === 'AssignmentPattern' ? node.parameter.left : node.parameter
        const binding = target.type === 'Identifier' && scope.getBinding(target.name)
        if (binding) binding.property = true
        break
      }
      case 'ObjectPattern':
        visitTypeSyntax(node, scope)
        for (const property of node.properties) {
          if (property.type === 'RestElement') {
            bind(property.argument, scope, kind, declaration)
          } else {
            if (property.computed) visit(property.key, scope, property)
            bind(property.value, scope, kind, declaration)
          }
        }
        break
      case 'ArrayPattern':
        visitTypeSyntax(node, scope)
        for (const element of node.elements) bind(element, scope, kind, declaration)
        break
      case 'AssignmentPattern':
        bind(node.left, scope, kind, declaration)
        visit(node.right, scope, node)
        break
      case 'RestElement':
        visitTypeSyntax(node, scope)
        bind(node.argument, scope, kind, declaration)
        break
      default:
        visit(node, scope, node)
    }
  }

  function visitTypeSyntax (node, scope) {
    if (node.decorators) visitDecorators(node, scope)
    if (node.typeAnnotation) visit(node.typeAnnotation, scope, node)
  }

  function assign (node, scope, parent, read = false) {
    if (!node) return
    if (ASSERTIONS.has(node.type)) {
      visit(node.typeAnnotation, scope, node)
      assign(node.expression, scope, node, read)
      return
    }
    switch (node.type) {
      case 'Identifier':
        reference(node, scope, parent, { read, write: true })
        break
      case 'ParenthesizedExpression':
        assign(node.expression, scope, node, read)
        break
      case 'ObjectPattern':
        for (const property of node.properties) {
          if (property.type === 'RestElement') {
            assign(property.argument, scope, property)
          } else {
            if (property.computed) visit(property.key, scope, property)
            assign(property.value, scope, property)
          }
        }
        break
      case 'ArrayPattern':
        for (const element of node.elements) assign(element, scope, node)
        break
      case 'AssignmentPattern':
        assign(node.left, scope, node)
        visit(node.right, scope, node)
        break
      case 'RestElement':
        assign(node.argument, scope, node)
        break
      default:
        visit(node, scope, parent)
    }
  }

  function visitFunction (node, scope) {
    const inner = new Scope('function', node, scope)
    if (node.type === 'FunctionExpression' && node.id) {
      inner.declare(node.id.name, 'function', node.id, node)
    }
    if (node.type !== 'ArrowFunctionExpression') {
      inner.declare('arguments', 'implicit', null, node)
    }
    if (node.typeParameters) types.declareTypeParameters(node, inner)
    for (const param of node.params) bind(param, inner, 'param', node)
    if (node.returnType) visit(node.returnType, inner, node)
    if (!node.body) return inner
    if (node.body.type === 'BlockStatement') {
      for (const statement of node.body.body) visit(statement, inner, node.body)
    } else {
      visit(node.body, inner, node)
    }
    return inner
  }

  function visitDecorators (node, scope) {
    for (const decorator of node.decorators || []) visit(decorator, scope, node)
  }

  function visitMember (node, scope) {
    visitDecorators(node, scope)
    if (node.computed) visit(node.key, scope, node)
    if (node.typeAnnotation) visit(node.typeAnnotation, scope, node)
    if (node.value) visit(node.value, scope, node)
  }

  function visitClass (node, scope) {
    visitDecorators(node, scope)
    if (node.superClass) visit(node.superClass, scope, node)
    const inner = new Scope('class', node, scope)
    if (node.id) inner.declare(node.id.name, 'class', node.id, node)
    if (node.typeParameters) types.declareTypeParameters(node, inner)
    if (node.superTypeArguments) visit(node.superTypeArguments, inner, node)
    for (const heritage of node.implements || []) visit(heritage, inner, node)
    visit(node.body, inner, node)
    return inner
  }

  function visitForInOf (node, scope) {
    const inner = new Scope('for', node, scope)
    visit(node.right, scope, node)
    if (node.left.type === 'VariableDeclaration') {
      visit(node.left, inner, node)
    } else {
      assign(node.left, inner, node)
    }
    visit(node.body, inner, node)
  }

  const types = typescript({ Scope, visit, bind, reference, declare, visitFunction })

  const visitors = {
    ...types.visitors,
    TSAbstractMethodDefinition: visitMember,
    TSAbstractPropertyDefinition: visitMember,
    TSAbstractAccessorProperty: visitMember,
    Identifier (node, scope, parent) {
      reference(node, scope, parent, { read: true, write: false })
    },
    FunctionDeclaration (node, scope) {
      if (node.id) declare(scope, node.id.name, 'function', node.id, node)
      visitFunction(node, scope)
    },
    FunctionExpression (node, scope) {
      visitFunction(node, scope)
    },
    ArrowFunctionExpression (node, scope) {
      visitFunction(node, scope)
    },
    VariableDeclaration (node, scope) {
      for (const declarator of node.declarations) {
        bind(declarator.id, scope, node.kind, declarator)
        if (declarator.init) visit(declarator.init, scope, declarator)
      }
    },
    ClassDeclaration (node, scope) {
      if (node.id) declare(scope, node.id.name, 'class', node.id, node)
      visitClass(node, scope)
    },
    ClassExpression (node, scope) {
      visitClass(node, scope)
    },
    BlockStatement (node, scope) {
      const inner = new Scope('block', node, scope)
      for (const statement of node.body) visit(statement, inner, node)
    },
    StaticBlock (node, scope) {
      const inner = new Scope('block', node, scope)
      for (const statement of node.body) visit(statement, inner, node)
    },
    ForStatement (node, scope) {
      const inner = new Scope('for', node, scope)
      if (node.init) visit(node.init, inner, node)
      if (node.test) visit(node.test, inner, node)
      if (node.update) visit(node.update, inner, node)
      visit(node.body, inner, node)
    },
    ForInStatement: visitForInOf,
    ForOfStatement: visitForInOf,
    CatchClause (node, scope) {
      const inner = new Scope('catch', node, scope)
      if (node.param) bind(node.param, inner, 'catch', node)
      for (const statement of node.body.body) visit(statement, inner, node.body)
    },
    SwitchStatement (node, scope) {
      visit(node.discriminant, scope, node)
      const inner = new Scope('switch', node, scope)
      for (const switchCase of node.cases) {
        if (switchCase.test) visit(switchCase.test, inner, switchCase)
        for (const statement of switchCase.consequent) visit(statement, inner, switchCase)
      }
    },
    MemberExpression (node, scope) {
      visit(node.object, scope, node)
      if (node.computed) visit(node.property, scope, node)
    },
    Property (node, scope) {
      if (node.computed) visit(node.key, scope, node)
      visit(node.value, scope, node)
    },
    MethodDefinition: visitMember,
    PropertyDefinition: visitMember,
    AccessorProperty: visitMember,
    AssignmentExpression (node, scope) {
      assign(node.left, scope, node, node.operator !== '=')
      visit(node.right, scope, node)
    },
    UpdateExpression (node, scope) {
      assign(node.argument, scope, node, true)
    },
    LabeledStatement (node, scope) {
      visit(node.body, scope, node)
    },
    BreakStatement () {},
    ContinueStatement () {},
    MetaProperty () {},
    ImportDeclaration (node, scope) {
      for (const specifier of node.specifiers) {
        declare(scope, specifier.local.name, 'import', specifier.local, specifier)
      }
    },
    ExportNamedDeclaration (node, scope) {
      if (node.declaration) {
        visit(node.declaration, scope, node)
      } else if (!node.source) {
        for (const specifier of node.specifiers) {
          reference(specifier.local, scope, specifier, { space: 'any' })
        }
      }
    },
    ExportDefaultDeclaration (node, scope) {
      visit(node.declaration, scope, node)
    },
    ExportAllDeclaration () {}
  }

  function visit (node, scope, parent) {
    if (!node || typeof node.type !== 'string') return
    const visitor = visitors[node.type]
    if (visitor) {
      visitor(node, scope, parent)
    } else {
      visitChildren(node, scope)
    }
  }

  for (const statement of tree.body) visit(statement, root, tree)

  for (const value of references.values()) {
    const binding = value.scope.resolve(value.name, value.space)
    if (binding) {
      value.binding = binding
      binding.references.push(value)
    } else {
      const globals = value.space === 'type' || value.space === 'namespace' ? root.typeGlobals : root.globals
      let global = globals.find((item) => item.name === value.name)
      if (!global) {
        global = { name: value.name, references: [] }
        globals.push(global)
      }
      global.references.push(value)
    }
  }

  Object.defineProperty(root, '_references', { value: references })

  return root
}
