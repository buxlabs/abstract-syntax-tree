const state = require('./state')
const types = require('./types')
const { BindingKind, Flags, Origin, PropertyKind } = require('../constants')
const { ScopeKind } = require('../Scope')

const { Context, Errors, Token, nextToken, lookahead, isWord, onNewLine } = state

const js = () => state.javascript

function declareType (parser, name) {
  (parser.typescriptNames ??= new Set()).add(name)
}

function semicolon (parser, context) {
  if (parser.getToken() === Token.Semicolon) return nextToken(parser, context | Context.AllowRegExp)
  if (!onNewLine(parser) && (parser.getToken() & Token.IsAutoSemicolon) !== Token.IsAutoSemicolon) {
    parser.report(Errors.UnexpectedToken, state.KeywordDescTable[parser.getToken() & Token.Type])
  }
}

function parseTypeAlias (parser, context, start, node = {}) {
  nextToken(parser, context)
  const id = types.parseName(parser, context)
  declareType(parser, id.name)
  Object.assign(node, { type: 'TSTypeAliasDeclaration', id })
  if (parser.getToken() === Token.LessThan) node.typeParameters = types.parseTypeParameters(parser, context)
  if (parser.getToken() !== Token.Assign) parser.report(Errors.ExpectedToken, '=')
  const inner = types.typeContext(context)
  nextToken(parser, inner)
  node.typeAnnotation = types.parseType(parser, inner)
  semicolon(parser, context)
  return parser.finishNode(node, start)
}

function parseHeritage (parser, context, type) {
  const list = []
  do {
    nextToken(parser, context)
    const start = parser.tokenStart
    if (!state.isIdentifierToken(parser)) parser.report(Errors.UnexpectedToken, state.KeywordDescTable[parser.getToken() & Token.Type])
    let expression = types.parseName(parser, context)
    while (parser.getToken() === Token.Period) {
      nextToken(parser, context)
      const property = types.parseName(parser, context)
      expression = parser.finishNode({ type: 'MemberExpression', object: expression, computed: false, property, optional: false }, start)
    }
    const node = { type, expression }
    if (state.isOpeningAngle(parser)) node.typeArguments = types.parseTypeArguments(parser, context)
    list.push(parser.finishNode(node, start))
  } while (parser.getToken() === Token.Comma)
  return list
}

function parseInterface (parser, context, start, node = {}) {
  nextToken(parser, context)
  if (!state.isIdentifierToken(parser)) parser.report(Errors.UnexpectedToken, state.KeywordDescTable[parser.getToken() & Token.Type])
  const id = types.parseName(parser, context)
  declareType(parser, id.name)
  Object.assign(node, { type: 'TSInterfaceDeclaration', id })
  if (parser.getToken() === Token.LessThan) node.typeParameters = types.parseTypeParameters(parser, context)
  node.extends = parser.getToken() === Token.ExtendsKeyword ? parseHeritage(parser, context, 'TSInterfaceHeritage') : []
  const bodyStart = parser.tokenStart
  const members = types.parseMembers(parser, context, context | Context.AllowRegExp)
  node.body = parser.finishNode({ type: 'TSInterfaceBody', body: members }, bodyStart)
  return parser.finishNode(node, start)
}

function parseEnum (parser, context, scope, start, node = {}) {
  if (parser.getToken() === Token.ConstKeyword) {
    node.const = true
    nextToken(parser, context)
  }
  nextToken(parser, context)
  if (!state.isIdentifierToken(parser)) parser.report(Errors.UnexpectedToken, state.KeywordDescTable[parser.getToken() & Token.Type])
  declareValue(parser, scope, parser.tokenValue)
  Object.assign(node, { type: 'TSEnumDeclaration', id: types.parseName(parser, context) })
  const bodyStart = parser.tokenStart
  if (parser.getToken() !== Token.LeftBrace) parser.report(Errors.ExpectedToken, '{')
  nextToken(parser, context)
  const members = []
  while (parser.getToken() !== Token.RightBrace) {
    const memberStart = parser.tokenStart
    const id = parser.getToken() === Token.StringLiteral ? js().parseLiteral(parser, context) : types.parseName(parser, context)
    const member = { type: 'TSEnumMember', id }
    if (parser.getToken() === Token.Assign) {
      nextToken(parser, context | Context.AllowRegExp)
      member.initializer = js().parseExpression(parser, context, undefined, 1, 0, parser.tokenStart)
    }
    members.push(parser.finishNode(member, memberStart))
    if (parser.getToken() === Token.RightBrace) break
    if (parser.getToken() !== Token.Comma) parser.report(Errors.ExpectedToken, ',')
    nextToken(parser, context)
  }
  nextToken(parser, context | Context.AllowRegExp)
  node.body = parser.finishNode({ type: 'TSEnumBody', members }, bodyStart)
  return parser.finishNode(node, start)
}

function declareValue (parser, scope, name) {
  declareType(parser, name)
  if (scope && !scope.variableBindings.has(name)) scope.variableBindings.set(name, BindingKind.Empty)
}

function parseModuleBlock (parser, context, scope) {
  const start = parser.tokenStart
  if (parser.getToken() !== Token.LeftBrace) parser.report(Errors.ExpectedToken, '{')
  nextToken(parser, context | Context.AllowRegExp)
  const { exportedNames, exportedBindings, typescriptNames } = parser
  parser.exportedNames = new Set()
  parser.exportedBindings = new Set()
  const inner = scope?.createChildScope(ScopeKind.Block)
  const body = []
  while (parser.getToken() !== Token.RightBrace) {
    if (parser.getToken() === Token.EOF) parser.report(Errors.ExpectedToken, '}')
    body.push(js().parseModuleItem(parser, context, inner))
  }
  nextToken(parser, context | Context.AllowRegExp)
  parser.exportedNames = exportedNames
  parser.exportedBindings = exportedBindings
  parser.typescriptNames = typescriptNames ?? parser.typescriptNames
  return parser.finishNode({ type: 'TSModuleBlock', body }, start)
}

function parseNamespace (parser, context, scope, start, node = {}) {
  const kind = parser.tokenValue
  nextToken(parser, context)
  Object.assign(node, { type: 'TSModuleDeclaration', kind })
  if (kind === 'global') {
    node.id = parser.finishNode({ type: 'Identifier', name: 'global' }, start.index === undefined ? start : parser.typescriptWordStart)
  } else if (parser.getToken() === Token.StringLiteral) {
    node.id = js().parseLiteral(parser, context)
  } else {
    const nameStart = parser.tokenStart
    let id = types.parseName(parser, context)
    declareValue(parser, scope, id.name)
    while (parser.getToken() === Token.Period) {
      nextToken(parser, context)
      const right = types.parseName(parser, context)
      id = parser.finishNode({ type: 'TSQualifiedName', left: id, right }, nameStart)
    }
    node.id = id
  }
  if (parser.getToken() === Token.LeftBrace) node.body = parseModuleBlock(parser, context, scope)
  else semicolon(parser, context)
  return parser.finishNode(node, start)
}

function nextOnSameLine (parser, context, matches) {
  return lookahead(parser, () => {
    nextToken(parser, context)
    return !onNewLine(parser) && matches()
  })
}

function startsNamespace (parser, context) {
  if (isWord(parser, 'namespace')) return nextOnSameLine(parser, context, () => state.isIdentifierToken(parser))
  if (isWord(parser, 'module')) return nextOnSameLine(parser, context, () => state.isIdentifierToken(parser) || parser.getToken() === Token.StringLiteral)
  return false
}

function startsTypeAlias (parser, context) {
  return isWord(parser, 'type') && nextOnSameLine(parser, context, () => state.isIdentifierToken(parser))
}

function startsInterface (parser, context) {
  return isWord(parser, 'interface') && nextOnSameLine(parser, context, () => state.isIdentifierToken(parser) || parser.getToken() === Token.LeftBrace)
}

function startsConstEnum (parser, context) {
  return parser.getToken() === Token.ConstKeyword && nextOnSameLine(parser, context, () => parser.getToken() === Token.EnumKeyword)
}

function startsAbstractClass (parser, context) {
  return isWord(parser, 'abstract') && nextOnSameLine(parser, context, () => parser.getToken() === Token.ClassKeyword)
}

function startsDeclare (parser, context) {
  return isWord(parser, 'declare') && nextOnSameLine(parser, context, () => {
    const token = parser.getToken()
    return [Token.VarKeyword, Token.LetKeyword, Token.ConstKeyword, Token.FunctionKeyword, Token.ClassKeyword, Token.EnumKeyword, Token.AsyncKeyword].includes(token) ||
      ['abstract', 'interface', 'type', 'namespace', 'module', 'global'].some((word) => isWord(parser, word))
  })
}

function parseAbstractClass (parser, context, scope, privateScope, start, flags) {
  nextToken(parser, context)
  const node = js().parseClassDeclaration(parser, context, scope, privateScope, flags)
  node.abstract = true
  const first = node.decorators?.[0]
  return first ? node : parser.finishNode(node, start)
}

function parseDeclare (parser, context, scope, privateScope, start, flags) {
  nextToken(parser, context)
  parser.typescriptAmbient = (parser.typescriptAmbient || 0) + 1
  const origin = flags ? Origin.Export : Origin.TopLevel
  let node
  if (isWord(parser, 'global')) {
    parser.typescriptWordStart = parser.tokenStart
    node = parseNamespace(parser, context, scope, start)
  } else {
    node = parseDeclaration(parser, context, scope, privateScope, flags) ??
      js().parseStatementListItem(parser, context, scope, privateScope, {}, origin)
  }
  parser.typescriptAmbient--
  node.declare = true
  return parser.finishNode(node, start)
}

function parseDeclaration (parser, context, scope, privateScope, flags = 0) {
  const start = parser.tokenStart
  const token = parser.getToken()
  if (token === Token.EnumKeyword || startsConstEnum(parser, context)) return parseEnum(parser, context, scope, start)
  if (!state.isIdentifierToken(parser)) return null
  if (startsInterface(parser, context)) return parseInterface(parser, context, start)
  if (startsTypeAlias(parser, context)) return parseTypeAlias(parser, context, start)
  if (startsNamespace(parser, context)) return parseNamespace(parser, context, scope, start)
  if (startsAbstractClass(parser, context)) return parseAbstractClass(parser, context, scope, privateScope, start, flags)
  if (startsDeclare(parser, context)) return parseDeclare(parser, context, scope, privateScope, start, flags)
  return null
}

function parseImportEquals (parser, context, scope, start, node) {
  declareValue(parser, scope, parser.tokenValue)
  Object.assign(node, { type: 'TSImportEqualsDeclaration', id: types.parseName(parser, context) })
  nextToken(parser, context)
  if (isWord(parser, 'require') && lookahead(parser, () => {
    nextToken(parser, context)
    return parser.getToken() === Token.LeftParen
  })) {
    const referenceStart = parser.tokenStart
    nextToken(parser, context)
    nextToken(parser, context)
    if (parser.getToken() !== Token.StringLiteral) parser.report(Errors.UnexpectedToken, state.KeywordDescTable[parser.getToken() & Token.Type])
    const expression = js().parseLiteral(parser, context)
    if (parser.getToken() !== Token.RightParen) parser.report(Errors.ExpectedToken, ')')
    nextToken(parser, context)
    node.moduleReference = parser.finishNode({ type: 'TSExternalModuleReference', expression }, referenceStart)
  } else {
    node.moduleReference = types.parseEntityName(parser, context)
  }
  semicolon(parser, context)
  return parser.finishNode(node, start)
}

function startsImportEquals (parser, context) {
  return state.isIdentifierToken(parser) && lookahead(parser, () => {
    nextToken(parser, context)
    return parser.getToken() === Token.Assign
  })
}

function startsTypeOnlyClause (parser, context) {
  if (!isWord(parser, 'type')) return false
  return lookahead(parser, () => {
    nextToken(parser, context)
    const token = parser.getToken()
    if (token === Token.LeftBrace || token === Token.Multiply) return true
    if (!state.isIdentifierToken(parser)) return false
    if (token !== Token.FromKeyword) return true
    nextToken(parser, context)
    return parser.getToken() === Token.FromKeyword || parser.getToken() === Token.Assign
  })
}

function parseImport (parser, context, scope) {
  const special = lookahead(parser, () => {
    nextToken(parser, context)
    return startsTypeOnlyClause(parser, context) || startsImportEquals(parser, context)
  })
  if (!special) return null

  const start = parser.tokenStart
  nextToken(parser, context)
  const typeOnly = startsTypeOnlyClause(parser, context)
  if (typeOnly) nextToken(parser, context)

  if (startsImportEquals(parser, context)) {
    return parseImportEquals(parser, context, scope, start, typeOnly ? { importKind: 'type' } : {})
  }

  const specifiers = []
  if (state.isIdentifierToken(parser)) {
    const localStart = parser.tokenStart
    declareValue(parser, scope, parser.tokenValue)
    const local = types.parseName(parser, context)
    specifiers.push(parser.finishNode({ type: 'ImportDefaultSpecifier', local }, localStart))
    if (parser.getToken() === Token.Comma) nextToken(parser, context)
  }
  if (parser.getToken() === Token.Multiply) {
    specifiers.push(js().parseImportNamespaceSpecifier(parser, context, scope))
  } else if (parser.getToken() === Token.LeftBrace) {
    js().parseImportSpecifierOrNamedImports(parser, context, scope, specifiers)
  }
  if (parser.getToken() !== Token.FromKeyword) parser.report(Errors.ExpectedToken, 'from')
  nextToken(parser, context)
  if (parser.getToken() !== Token.StringLiteral) parser.report(Errors.InvalidExportImportSource, 'Import')
  const source = js().parseLiteral(parser, context)
  const attributes = js().parseImportAttributes(parser, context)
  semicolon(parser, context)
  return parser.finishNode({ type: 'ImportDeclaration', importKind: 'type', specifiers, source, attributes }, start)
}

function startsTypeSpecifier (parser, context) {
  if (!isWord(parser, 'type')) return false
  return lookahead(parser, () => {
    const startsName = () => state.isName(parser) || parser.getToken() === Token.StringLiteral
    nextToken(parser, context)
    if (!startsName()) return false
    if (parser.getToken() !== Token.AsKeyword) return true
    nextToken(parser, context)
    if (parser.getToken() !== Token.AsKeyword) return !startsName()
    nextToken(parser, context)
    return parser.getToken() === Token.AsKeyword || startsName()
  })
}

function parseExport (parser, context, scope, start) {
  const kind = lookahead(parser, () => {
    nextToken(parser, context)
    const token = parser.getToken()
    if (token === Token.Assign) return 'assignment'
    if (token === Token.AsKeyword) return 'namespace'
    if (token === Token.ImportKeyword) return 'import'
    if (token === Token.EnumKeyword || startsConstEnum(parser, context)) return 'declaration'
    if (token === Token.DefaultKeyword) {
      nextToken(parser, context)
      if (startsInterface(parser, context)) return 'default interface'
      return startsAbstractClass(parser, context) ? 'default abstract' : null
    }
    if (isWord(parser, 'type') && nextOnSameLine(parser, context, () => parser.getToken() === Token.LeftBrace || parser.getToken() === Token.Multiply)) return 'type clause'
    if (startsInterface(parser, context) || startsTypeAlias(parser, context) || startsNamespace(parser, context) || startsAbstractClass(parser, context) || startsDeclare(parser, context)) return 'declaration'
    return null
  })
  if (!kind) return null

  nextToken(parser, context | Context.AllowRegExp)

  switch (kind) {
    case 'assignment': {
      nextToken(parser, context | Context.AllowRegExp)
      const expression = js().parseExpression(parser, context, undefined, 1, 0, parser.tokenStart)
      semicolon(parser, context)
      return parser.finishNode({ type: 'TSExportAssignment', expression }, start)
    }
    case 'namespace': {
      nextToken(parser, context)
      if (!isWord(parser, 'namespace')) parser.report(Errors.ExpectedToken, 'namespace')
      nextToken(parser, context)
      const id = types.parseName(parser, context)
      semicolon(parser, context)
      return parser.finishNode({ type: 'TSNamespaceExportDeclaration', id }, start)
    }
    case 'import': {
      const importStart = parser.tokenStart
      nextToken(parser, context)
      const typeOnly = startsTypeOnlyClause(parser, context)
      if (typeOnly) nextToken(parser, context)
      const node = parseImportEquals(parser, context, scope, importStart, typeOnly ? { importKind: 'type' } : {})
      return parser.finishNode({ type: 'ExportNamedDeclaration', declaration: node, specifiers: [], source: null, attributes: [] }, start)
    }
    case 'default interface':
    case 'default abstract': {
      nextToken(parser, context)
      const declaration = kind === 'default interface'
        ? parseInterface(parser, context, parser.tokenStart)
        : parseAbstractClass(parser, context, scope, undefined, parser.tokenStart, 1)
      if (scope) parser.declareUnboundVariable('default')
      return parser.finishNode({ type: 'ExportDefaultDeclaration', declaration }, start)
    }
    case 'type clause': {
      nextToken(parser, context)
      return parseTypeExportClause(parser, context, start)
    }
  }
  const declaration = parseDeclaration(parser, context, scope, undefined, 2)
  return parser.finishNode({ type: 'ExportNamedDeclaration', declaration, specifiers: [], source: null, attributes: [] }, start)
}

function parseExportName (parser, context) {
  return parser.getToken() === Token.StringLiteral ? js().parseLiteral(parser, context) : types.parseName(parser, context)
}

function parseTypeExportClause (parser, context, start) {
  let node
  if (parser.getToken() === Token.Multiply) {
    nextToken(parser, context)
    let exported = null
    if (parser.getToken() === Token.AsKeyword) {
      nextToken(parser, context)
      exported = parseExportName(parser, context)
    }
    node = { type: 'ExportAllDeclaration', exportKind: 'type', source: null, exported }
  } else {
    nextToken(parser, context)
    const specifiers = []
    while (parser.getToken() !== Token.RightBrace) {
      const specifierStart = parser.tokenStart
      const local = parseExportName(parser, context)
      let exported
      if (parser.getToken() === Token.AsKeyword) {
        nextToken(parser, context)
        exported = parseExportName(parser, context)
      } else {
        exported = parser.cloneIdentifier(local)
      }
      specifiers.push(parser.finishNode({ type: 'ExportSpecifier', local, exported }, specifierStart))
      if (parser.getToken() !== Token.Comma) break
      nextToken(parser, context)
    }
    if (parser.getToken() !== Token.RightBrace) parser.report(Errors.ExpectedToken, '}')
    nextToken(parser, context)
    node = { type: 'ExportNamedDeclaration', exportKind: 'type', declaration: null, specifiers, source: null }
  }
  if (parser.getToken() === Token.FromKeyword || node.type === 'ExportAllDeclaration') {
    if (parser.getToken() !== Token.FromKeyword) parser.report(Errors.ExpectedToken, 'from')
    nextToken(parser, context)
    if (parser.getToken() !== Token.StringLiteral) parser.report(Errors.InvalidExportImportSource, 'Export')
    node.source = js().parseLiteral(parser, context)
    node.attributes = js().parseImportAttributes(parser, context)
  } else {
    node.attributes = []
  }
  semicolon(parser, context)
  return parser.finishNode(node, start)
}

const modifierWords = ['public', 'private', 'protected', 'static', 'readonly', 'abstract', 'override', 'declare']

function startsClassModifier (parser, context, word) {
  return isWord(parser, word) && lookahead(parser, () => {
    nextToken(parser, context)
    const token = parser.getToken()
    if (word === 'static' && token === Token.LeftBrace) return false
    if (word !== 'static' && onNewLine(parser)) return false
    return state.isName(parser) || (token & Token.IsStringOrNumber) === Token.IsStringOrNumber ||
      token === Token.LeftBracket || token === Token.PrivateField || token === Token.Multiply
  })
}

function parseModifiers (parser, context) {
  const modifiers = {}
  for (;;) {
    const word = modifierWords.find((name) => startsClassModifier(parser, context, name))
    if (!word) return modifiers
    if (word === 'public' || word === 'private' || word === 'protected') {
      if (modifiers.accessibility) parser.report(Errors.AccessibilityModifierSeen)
      modifiers.accessibility = word
    } else {
      if (modifiers[word]) parser.report(Errors.DuplicateModifier, word)
      modifiers[word] = true
    }
    nextToken(parser, context)
  }
}

function startsKeyAfter (parser, context, sameLine) {
  return lookahead(parser, () => {
    nextToken(parser, context)
    if (sameLine && onNewLine(parser)) return false
    const token = parser.getToken()
    return state.isName(parser) || (token & Token.IsStringOrNumber) === Token.IsStringOrNumber ||
      token === Token.LeftBracket || token === Token.PrivateField || token === Token.Multiply
  })
}

function parseClassMember (parser, context, scope, privateScope, inheritedContext, decorators, inGroup, start) {
  const modifiers = parseModifiers(parser, context)

  if (parser.getToken() === Token.StaticKeyword && lookahead(parser, () => {
    nextToken(parser, context)
    return parser.getToken() === Token.LeftBrace
  })) {
    nextToken(parser, context)
    return js().parseStaticBlock(parser, context | Context.InClass, scope, privateScope, start)
  }

  if (types.startsIndexSignature(parser, context)) {
    const node = types.parseIndexSignature(parser, types.typeContext(context), { type: 'TSIndexSignature' })
    if (modifiers.readonly) node.readonly = true
    if (modifiers.static) node.static = true
    if (modifiers.accessibility) node.accessibility = modifiers.accessibility
    if (parser.getToken() === Token.Semicolon || parser.getToken() === Token.Comma) nextToken(parser, context)
    return parser.finishNode(node, start)
  }

  let kind = modifiers.static ? PropertyKind.Static : PropertyKind.None
  if (parser.getToken() === Token.AsyncKeyword && startsKeyAfter(parser, context, true)) {
    kind |= PropertyKind.Async
    nextToken(parser, context)
  }
  if (parser.getToken() === Token.Multiply) {
    kind |= PropertyKind.Generator
    nextToken(parser, context)
  } else if (!(kind & PropertyKind.Async)) {
    if (parser.getToken() === Token.GetKeyword && startsKeyAfter(parser, context, false)) kind |= PropertyKind.Getter
    else if (parser.getToken() === Token.SetKeyword && startsKeyAfter(parser, context, false)) kind |= PropertyKind.Setter
    else if (parser.getToken() === Token.AccessorKeyword && startsKeyAfter(parser, context, true)) kind |= PropertyKind.Accessor
    if (kind & (PropertyKind.GetSet | PropertyKind.Accessor)) nextToken(parser, context)
  }

  const token = parser.getToken()
  let key
  if (token === Token.LeftBracket) {
    kind |= PropertyKind.Computed
    key = js().parseComputedPropertyName(parser, inheritedContext, privateScope, inGroup)
  } else if ((token & Token.IsStringOrNumber) === Token.IsStringOrNumber) {
    key = js().parseLiteral(parser, context)
  } else if (token === Token.PrivateField) {
    kind |= PropertyKind.PrivateField
    key = js().parsePrivateIdentifier(parser, context | Context.InClass, privateScope, kind & PropertyKind.GetSet ? kind : PropertyKind.GetSet)
  } else if (state.isName(parser)) {
    key = js().parseIdentifier(parser, context)
  } else {
    parser.report(Errors.UnexpectedToken, state.KeywordDescTable[token & Token.Type])
  }

  const extra = {}
  if (modifiers.accessibility) extra.accessibility = modifiers.accessibility
  if (modifiers.readonly) extra.readonly = true
  if (modifiers.override) extra.override = true
  if (modifiers.declare) extra.declare = true
  if (parser.getToken() === Token.QuestionMark) {
    extra.optional = true
    nextToken(parser, context)
  } else if (parser.getToken() === Token.Negate && !onNewLine(parser)) {
    extra.definite = true
    nextToken(parser, context)
  }

  const isMethod = !(kind & PropertyKind.Accessor) &&
    (parser.getToken() === Token.LeftParen || parser.getToken() === Token.LessThan || kind & (PropertyKind.GetSet | PropertyKind.Async | PropertyKind.Generator))

  if (!isMethod) {
    if (parser.getToken() === Token.Colon) extra.typeAnnotation = types.parseTypeAnnotation(parser, context)
    const node = js().parsePropertyDefinition(parser, context, privateScope, key, kind, decorators, start)
    if (modifiers.abstract) node.type = kind & PropertyKind.Accessor ? 'TSAbstractAccessorProperty' : 'TSAbstractPropertyDefinition'
    if (decorators.length) node.decorators = decorators
    return Object.assign(node, extra)
  }

  const isConstructor = !(kind & (PropertyKind.Computed | PropertyKind.Static)) && (key.name ?? key.value) === 'constructor'
  if (isConstructor) kind |= PropertyKind.Constructor
  const value = js().parseMethodDefinition(parser, context | Context.InClass, privateScope, kind, inGroup, parser.tokenStart)
  if (value.body === null && parser.getToken() === Token.Semicolon) nextToken(parser, context)
  const node = {
    type: modifiers.abstract ? 'TSAbstractMethodDefinition' : 'MethodDefinition',
    kind: isConstructor ? 'constructor' : kind & PropertyKind.Getter ? 'get' : kind & PropertyKind.Setter ? 'set' : 'method',
    static: (kind & PropertyKind.Static) > 0,
    computed: (kind & PropertyKind.Computed) > 0,
    key,
    value,
    ...(parser.features & 1 || decorators.length ? { decorators } : null),
    ...extra
  }
  return parser.finishNode(node, start)
}

function parseClassTypeParameters (parser, context) {
  return parser.getToken() === Token.LessThan ? types.parseTypeParameters(parser, context) : null
}

function parseClassHeritage (parser, context, node) {
  if (node.superClass?.type === 'TSInstantiationExpression') {
    node.superTypeArguments = node.superClass.typeArguments
    node.superClass = node.superClass.expression
  }
  if (isWord(parser, 'implements')) node.implements = parseHeritage(parser, context, 'TSClassImplements')
  return node
}

module.exports = {
  parseDeclaration,
  parseImport,
  parseExport,
  startsTypeSpecifier,
  parseClassMember,
  parseClassTypeParameters,
  parseClassHeritage,
  Flags
}
