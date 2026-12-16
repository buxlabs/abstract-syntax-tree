const state = require('./state')
const { scanTemplateTail } = require('../lexer/template')

const { Context, Errors, Token, nextToken, attempt, lookahead, isWord, isName, onNewLine } = state

const keywordTypes = new Map([
  ['any', 'TSAnyKeyword'],
  ['bigint', 'TSBigIntKeyword'],
  ['boolean', 'TSBooleanKeyword'],
  ['intrinsic', 'TSIntrinsicKeyword'],
  ['never', 'TSNeverKeyword'],
  ['number', 'TSNumberKeyword'],
  ['object', 'TSObjectKeyword'],
  ['string', 'TSStringKeyword'],
  ['symbol', 'TSSymbolKeyword'],
  ['undefined', 'TSUndefinedKeyword'],
  ['unknown', 'TSUnknownKeyword']
])

function typeContext (context) {
  return (context | Context.AllowRegExp | Context.DisallowIn) ^ (Context.AllowRegExp | Context.DisallowIn)
}

function consume (parser, context, token, text) {
  if (parser.getToken() !== token) parser.report(Errors.ExpectedToken, text)
  nextToken(parser, context)
}

function consumeOptional (parser, context, token) {
  if (parser.getToken() !== token) return false
  nextToken(parser, context)
  return true
}

function parseName (parser, context) {
  if (!isName(parser)) parser.report(Errors.UnexpectedToken, state.KeywordDescTable[parser.getToken() & Token.Type])
  const { tokenValue, tokenStart } = parser
  nextToken(parser, context)
  return parser.finishNode({ type: 'Identifier', name: tokenValue }, tokenStart)
}

function parseThisTypeOrPredicate (parser, context, start) {
  const parameterName = parser.finishNode({ type: 'TSThisType' }, start)
  if (!isWord(parser, 'is') || onNewLine(parser)) return parameterName
  nextToken(parser, context)
  const typeStart = parser.tokenStart
  const typeAnnotation = parser.finishNode({ type: 'TSTypeAnnotation', typeAnnotation: parseType(parser, context) }, typeStart)
  return parser.finishNode({ type: 'TSTypePredicate', asserts: false, parameterName, typeAnnotation }, start)
}

function parseEntityName (parser, context) {
  const start = parser.tokenStart
  let name = parseName(parser, context)
  while (parser.getToken() === Token.Period) {
    nextToken(parser, context)
    const right = parseName(parser, context)
    name = parser.finishNode({ type: 'TSQualifiedName', left: name, right }, start)
  }
  return name
}

function parseVariableAnnotation (parser, context, id, start) {
  const definite = parser.getToken() === Token.Negate
  if (definite) nextToken(parser, context)
  if (parser.getToken() === Token.Colon) {
    id.typeAnnotation = parseTypeAnnotation(parser, context)
    parser.finishNode(id, start)
  }
  return definite
}

function parseTypeAnnotation (parser, context, inner = typeContext(context)) {
  const start = parser.tokenStart
  nextToken(parser, inner)
  const typeAnnotation = parseType(parser, inner)
  return parser.finishNode({ type: 'TSTypeAnnotation', typeAnnotation }, start)
}

function parseOptionalTypeAnnotation (parser, context) {
  return parser.getToken() === Token.Colon ? parseTypeAnnotation(parser, context) : null
}

function parsePredicateOrType (parser, context) {
  const start = parser.tokenStart
  const asserts = isWord(parser, 'asserts') && lookahead(parser, () => {
    nextToken(parser, context)
    return !onNewLine(parser) && (parser.getToken() === Token.ThisKeyword || state.isIdentifierToken(parser))
  })
  if (asserts) nextToken(parser, context)

  const startsPredicate = asserts || ((parser.getToken() === Token.ThisKeyword || state.isIdentifierToken(parser)) && lookahead(parser, () => {
    nextToken(parser, context)
    return !onNewLine(parser) && isWord(parser, 'is')
  }))
  if (!startsPredicate) return parseType(parser, context)

  let parameterName
  if (parser.getToken() === Token.ThisKeyword) {
    const nameStart = parser.tokenStart
    nextToken(parser, context)
    parameterName = parser.finishNode({ type: 'TSThisType' }, nameStart)
  } else {
    parameterName = parseName(parser, context)
  }

  let typeAnnotation = null
  if (isWord(parser, 'is') && !onNewLine(parser)) {
    nextToken(parser, context)
    const typeStart = parser.tokenStart
    const type = parseType(parser, context)
    typeAnnotation = parser.finishNode({ type: 'TSTypeAnnotation', typeAnnotation: type }, typeStart)
  }
  return parser.finishNode({ type: 'TSTypePredicate', asserts, parameterName, typeAnnotation }, start)
}

function parseReturnType (parser, context, token = Token.Colon) {
  const inner = typeContext(context)
  const start = parser.tokenStart
  consume(parser, inner, token, token === Token.Arrow ? '=>' : ':')
  const typeAnnotation = parsePredicateOrType(parser, inner)
  return parser.finishNode({ type: 'TSTypeAnnotation', typeAnnotation }, start)
}

function parseOptionalReturnType (parser, context) {
  return parser.getToken() === Token.Colon ? parseReturnType(parser, context) : null
}

function parseTypeParameters (parser, context) {
  const inner = typeContext(context)
  const start = parser.tokenStart
  state.openAngle(parser, inner)
  const params = []
  while (parser.getToken() !== Token.GreaterThan) {
    params.push(parseTypeParameter(parser, inner))
    if (!consumeOptional(parser, inner, Token.Comma)) break
  }
  if (params.length === 0) parser.report(Errors.EmptyTypeParameters)
  state.closeAngle(parser, context)
  return parser.finishNode({ type: 'TSTypeParameterDeclaration', params }, start)
}

function isModifierOfTypeParameter (parser, context, word) {
  return isWord(parser, word) && lookahead(parser, () => {
    nextToken(parser, context)
    return isName(parser)
  })
}

function parseTypeParameter (parser, context) {
  const start = parser.tokenStart
  const node = { type: 'TSTypeParameter' }
  if (parser.getToken() === Token.ConstKeyword) {
    node.const = true
    nextToken(parser, context)
  }
  if (parser.getToken() === Token.InKeyword) {
    node.in = true
    nextToken(parser, context)
  }
  if (isModifierOfTypeParameter(parser, context, 'out')) {
    node.out = true
    nextToken(parser, context)
  }
  node.name = parseName(parser, context)
  if (consumeOptional(parser, context, Token.ExtendsKeyword)) node.constraint = parseType(parser, context)
  if (consumeOptional(parser, context, Token.Assign)) node.default = parseType(parser, context)
  return parser.finishNode(node, start)
}

function parseTypeArguments (parser, context, outer = context) {
  const inner = typeContext(context)
  const start = parser.tokenStart
  state.openAngle(parser, inner)
  const params = []
  while (parser.getToken() !== Token.GreaterThan) {
    params.push(parseType(parser, inner))
    if (!consumeOptional(parser, inner, Token.Comma)) break
  }
  if (params.length === 0) parser.report(Errors.EmptyTypeArguments)
  state.closeAngle(parser, outer)
  return parser.finishNode({ type: 'TSTypeParameterInstantiation', params }, start)
}

function parseParameter (parser, context) {
  const start = parser.tokenStart
  const token = parser.getToken()

  if (token === Token.Ellipsis) {
    nextToken(parser, context)
    const node = { type: 'RestElement', argument: parseBindingTarget(parser, context) }
    if (parser.getToken() === Token.Colon) node.typeAnnotation = parseTypeAnnotation(parser, context)
    return parser.finishNode(node, start)
  }

  const node = parseBindingTarget(parser, context)
  if (parser.getToken() === Token.QuestionMark) {
    node.optional = true
    nextToken(parser, context)
  }
  if (parser.getToken() === Token.Colon) node.typeAnnotation = parseTypeAnnotation(parser, context)
  extend(parser, node, start)
  return node
}

function parseBindingTarget (parser, context) {
  if (parser.getToken() === Token.LeftBrace || parser.getToken() === Token.LeftBracket) {
    return state.javascript.parseBindingPattern(parser, context, undefined, undefined, 1)
  }
  if (parser.getToken() === Token.ThisKeyword || state.isIdentifierToken(parser)) return parseName(parser, context)
  parser.report(Errors.UnexpectedToken, state.KeywordDescTable[parser.getToken() & Token.Type])
}

function extend (parser, node, start) {
  return parser.finishNode(node, start)
}

function parseParameterList (parser, context) {
  const inner = typeContext(context)
  consume(parser, inner, Token.LeftParen, '(')
  const params = []
  while (parser.getToken() !== Token.RightParen) {
    params.push(parseParameter(parser, inner))
    if (!consumeOptional(parser, inner, Token.Comma)) break
  }
  consume(parser, inner, Token.RightParen, ')')
  return params
}

function tryFunctionType (parser, context) {
  if (state.isOpeningAngle(parser)) return parseFunctionType(parser, context)
  if (parser.getToken() !== Token.LeftParen) return null
  const start = parser.tokenStart
  const head = attempt(parser, () => {
    const params = parseParameterList(parser, context)
    return parser.getToken() === Token.Arrow ? params : null
  })
  if (head === null) return null
  const returnType = parseReturnType(parser, context, Token.Arrow)
  return parser.finishNode({ type: 'TSFunctionType', params: head, returnType }, start)
}

function parseFunctionType (parser, context) {
  const start = parser.tokenStart
  const typeParameters = parseTypeParameters(parser, context)
  const params = parseParameterList(parser, context)
  const returnType = parseReturnType(parser, context, Token.Arrow)
  return parser.finishNode({ type: 'TSFunctionType', typeParameters, params, returnType }, start)
}

function tryConstructorType (parser, context) {
  const abstract = isWord(parser, 'abstract') && lookahead(parser, () => {
    nextToken(parser, context)
    return parser.getToken() === Token.NewKeyword
  })
  if (!abstract && parser.getToken() !== Token.NewKeyword) return null
  const start = parser.tokenStart
  if (abstract) nextToken(parser, context)
  nextToken(parser, context)
  const node = { type: 'TSConstructorType' }
  if (abstract) node.abstract = true
  if (state.isOpeningAngle(parser)) node.typeParameters = parseTypeParameters(parser, context)
  node.params = parseParameterList(parser, context)
  node.returnType = parseReturnType(parser, context, Token.Arrow)
  return parser.finishNode(node, start)
}

function parseType (parser, context, conditional = true) {
  const callable = tryFunctionType(parser, context) || tryConstructorType(parser, context)
  if (callable) return callable

  const start = parser.tokenStart
  const checkType = parseUnion(parser, context, conditional)
  if (!conditional || parser.getToken() !== Token.ExtendsKeyword || onNewLine(parser)) return checkType

  nextToken(parser, context)
  const extendsType = parseType(parser, context, false)
  consume(parser, context, Token.QuestionMark, '?')
  const trueType = parseType(parser, context)
  consume(parser, context, Token.Colon, ':')
  const falseType = parseType(parser, context)
  return parser.finishNode({ type: 'TSConditionalType', checkType, extendsType, trueType, falseType }, start)
}

function parseUnion (parser, context, conditional) {
  return parseList(parser, context, conditional, Token.BitwiseOr, 'TSUnionType', parseIntersection)
}

function parseIntersection (parser, context, conditional) {
  return parseList(parser, context, conditional, Token.BitwiseAnd, 'TSIntersectionType', parseOperator)
}

function parseList (parser, context, conditional, separator, type, parseItem) {
  const start = parser.tokenStart
  const leading = consumeOptional(parser, context, separator)
  const first = leading ? parseListItem(parser, context, conditional, parseItem) : parseItem(parser, context, conditional)
  if (!leading && parser.getToken() !== separator) return first
  const types = [first]
  while (consumeOptional(parser, context, separator)) types.push(parseListItem(parser, context, conditional, parseItem))
  return parser.finishNode({ type, types }, start)
}

function parseListItem (parser, context, conditional, parseItem) {
  return tryFunctionType(parser, context) || tryConstructorType(parser, context) || parseItem(parser, context, conditional)
}

function parseOperator (parser, context, conditional) {
  const start = parser.tokenStart
  for (const operator of ['keyof', 'unique', 'readonly']) {
    if (!isWord(parser, operator)) continue
    const applies = lookahead(parser, () => {
      nextToken(parser, context)
      return startsType(parser)
    })
    if (!applies) break
    nextToken(parser, context)
    const typeAnnotation = parseOperator(parser, context, conditional)
    return parser.finishNode({ type: 'TSTypeOperator', operator, typeAnnotation }, start)
  }

  if (isWord(parser, 'infer')) {
    const applies = lookahead(parser, () => {
      nextToken(parser, context)
      return state.isIdentifierToken(parser)
    })
    if (applies) return parseInfer(parser, context, conditional)
  }

  return parsePostfix(parser, context)
}

function parseInfer (parser, context, conditional) {
  const start = parser.tokenStart
  nextToken(parser, context)
  const parameterStart = parser.tokenStart
  const node = { type: 'TSTypeParameter', name: parseName(parser, context) }
  if (parser.getToken() === Token.ExtendsKeyword) {
    const constraint = attempt(parser, () => {
      nextToken(parser, context)
      const type = parseType(parser, context, false)
      return !conditional || parser.getToken() !== Token.QuestionMark ? type : null
    })
    if (constraint) node.constraint = constraint
  }
  const typeParameter = parser.finishNode(node, parameterStart)
  return parser.finishNode({ type: 'TSInferType', typeParameter }, start)
}

function startsType (parser) {
  const token = parser.getToken()
  return isName(parser) ||
    (token & Token.IsStringOrNumber) === Token.IsStringOrNumber ||
    token === Token.LeftParen || token === Token.LeftBracket || token === Token.LeftBrace ||
    token === Token.LessThan || token === Token.Subtract ||
    token === Token.TemplateSpan || token === Token.TemplateContinuation
}

function parsePostfix (parser, context) {
  const start = parser.tokenStart
  let type = parsePrimaryType(parser, context)
  while (parser.getToken() === Token.LeftBracket && !onNewLine(parser)) {
    nextToken(parser, context)
    if (consumeOptional(parser, context, Token.RightBracket)) {
      type = parser.finishNode({ type: 'TSArrayType', elementType: type }, start)
    } else {
      const indexType = parseType(parser, context)
      consume(parser, context, Token.RightBracket, ']')
      type = parser.finishNode({ type: 'TSIndexedAccessType', objectType: type, indexType }, start)
    }
  }
  return type
}

function parseLiteralType (parser, context) {
  const start = parser.tokenStart
  const literal = state.javascript.parsePrimaryExpression(parser, context, undefined, 0, 0, 0, 1, start)
  return parser.finishNode({ type: 'TSLiteralType', literal }, start)
}

function parsePrimaryType (parser, context) {
  const start = parser.tokenStart
  const token = parser.getToken()

  if ((token & Token.IsStringOrNumber) === Token.IsStringOrNumber || token === Token.TemplateSpan) {
    return parseLiteralType(parser, context)
  }

  switch (token) {
    case Token.TemplateContinuation:
      return parseTemplateLiteralType(parser, context)
    case Token.Subtract: {
      nextToken(parser, context)
      if ((parser.getToken() & Token.IsStringOrNumber) !== Token.IsStringOrNumber || parser.getToken() === Token.StringLiteral) {
        parser.report(Errors.TypeExpected)
      }
      const argumentStart = parser.tokenStart
      const argument = state.javascript.parseLiteral(parser, context)
      const literal = parser.finishNode({ type: 'UnaryExpression', operator: '-', argument, prefix: true }, start)
      return parser.finishNode({ type: 'TSLiteralType', literal }, start, undefined, argumentStart)
    }
    case Token.TrueKeyword:
    case Token.FalseKeyword:
      return parseLiteralType(parser, context)
    case Token.NullKeyword:
      nextToken(parser, context)
      return parser.finishNode({ type: 'TSNullKeyword' }, start)
    case Token.VoidKeyword:
      nextToken(parser, context)
      return parser.finishNode({ type: 'TSVoidKeyword' }, start)
    case Token.ThisKeyword:
      nextToken(parser, context)
      return parseThisTypeOrPredicate(parser, context, start)
    case Token.TypeofKeyword:
      return parseTypeQuery(parser, context)
    case Token.ImportKeyword:
      return parseImportType(parser, context)
    case Token.LeftParen: {
      nextToken(parser, context)
      const typeAnnotation = parseType(parser, context)
      consume(parser, context, Token.RightParen, ')')
      if (!parser.options.preserveParens) return typeAnnotation
      return parser.finishNode({ type: 'TSParenthesizedType', typeAnnotation }, start)
    }
    case Token.LeftBracket:
      return parseTupleType(parser, context)
    case Token.LeftBrace:
      return startsMappedType(parser, context) ? parseMappedType(parser, context) : parseTypeLiteral(parser, context)
  }

  if (!state.isIdentifierToken(parser) && (token & Token.Contextual) !== Token.Contextual) parser.report(Errors.TypeExpected)

  const keyword = keywordTypes.get(parser.tokenValue)
  if (keyword !== undefined && !lookahead(parser, () => {
    nextToken(parser, context)
    return parser.getToken() === Token.Period
  })) {
    nextToken(parser, context)
    return parser.finishNode({ type: keyword }, start)
  }

  const node = { type: 'TSTypeReference', typeName: parseEntityName(parser, context) }
  if (state.isOpeningAngle(parser) && !onNewLine(parser)) node.typeArguments = parseTypeArguments(parser, context)
  return parser.finishNode(node, start)
}

function parseTemplateLiteralType (parser, context) {
  const start = parser.tokenStart
  const quasis = []
  const types = []
  let { tokenValue, tokenRaw, tokenStart } = parser
  nextToken(parser, context)
  quasis.push(state.javascript.parseTemplateElement(parser, tokenValue, tokenRaw, tokenStart, false))
  for (;;) {
    types.push(parseType(parser, context))
    if (parser.getToken() !== Token.RightBrace) parser.report(Errors.InvalidTemplateContinuation)
    const tail = parser.setToken(scanTemplateTail(parser), true) === Token.TemplateSpan
    ;({ tokenValue, tokenRaw, tokenStart } = parser)
    nextToken(parser, context)
    quasis.push(state.javascript.parseTemplateElement(parser, tokenValue, tokenRaw, tokenStart, tail))
    if (tail) break
  }
  return parser.finishNode({ type: 'TSTemplateLiteralType', quasis, types }, start)
}

function parseTypeQuery (parser, context) {
  const start = parser.tokenStart
  nextToken(parser, context)
  const node = {
    type: 'TSTypeQuery',
    exprName: parser.getToken() === Token.ImportKeyword ? parseImportType(parser, context) : parseEntityName(parser, context)
  }
  if (state.isOpeningAngle(parser) && !onNewLine(parser)) node.typeArguments = parseTypeArguments(parser, context)
  return parser.finishNode(node, start)
}

function parseImportType (parser, context) {
  const start = parser.tokenStart
  nextToken(parser, context)
  consume(parser, context, Token.LeftParen, '(')
  const node = { type: 'TSImportType' }
  if (parser.getToken() !== Token.StringLiteral) parser.report(Errors.TypeExpected)
  node.source = state.javascript.parseLiteral(parser, context)
  if (consumeOptional(parser, context, Token.Comma) && parser.getToken() === Token.LeftBrace) {
    const optionsStart = parser.tokenStart
    node.options = state.javascript.parsePrimaryExpression(parser, context, undefined, 0, 0, 0, 1, optionsStart)
    consumeOptional(parser, context, Token.Comma)
  }
  consume(parser, context, Token.RightParen, ')')
  if (consumeOptional(parser, context, Token.Period)) node.qualifier = parseEntityName(parser, context)
  if (state.isOpeningAngle(parser) && !onNewLine(parser)) node.typeArguments = parseTypeArguments(parser, context)
  return parser.finishNode(node, start)
}

function parseTupleType (parser, context) {
  const start = parser.tokenStart
  nextToken(parser, context)
  const elementTypes = []
  while (parser.getToken() !== Token.RightBracket) {
    elementTypes.push(parseTupleElement(parser, context))
    if (!consumeOptional(parser, context, Token.Comma)) break
  }
  consume(parser, context, Token.RightBracket, ']')
  return parser.finishNode({ type: 'TSTupleType', elementTypes }, start)
}

function startsNamedMember (parser, context) {
  return isName(parser) && lookahead(parser, () => {
    nextToken(parser, context)
    consumeOptional(parser, context, Token.QuestionMark)
    return parser.getToken() === Token.Colon
  })
}

function parseTupleElement (parser, context) {
  const start = parser.tokenStart
  const rest = consumeOptional(parser, context, Token.Ellipsis)
  const memberStart = parser.tokenStart
  let element
  if (startsNamedMember(parser, context)) {
    const label = parseName(parser, context)
    const optional = consumeOptional(parser, context, Token.QuestionMark)
    consume(parser, context, Token.Colon, ':')
    element = parser.finishNode({
      type: 'TSNamedTupleMember',
      label,
      elementType: parseType(parser, context),
      optional
    }, memberStart)
  } else {
    element = parseType(parser, context)
    if (parser.getToken() === Token.QuestionMark) {
      nextToken(parser, context)
      element = parser.finishNode({ type: 'TSOptionalType', typeAnnotation: element }, memberStart)
    }
  }
  if (!rest) return element
  return parser.finishNode({ type: 'TSRestType', typeAnnotation: element }, start)
}

function startsMappedType (parser, context) {
  return lookahead(parser, () => {
    nextToken(parser, context)
    if (parser.getToken() === Token.Add || parser.getToken() === Token.Subtract) {
      nextToken(parser, context)
      return isWord(parser, 'readonly')
    }
    if (isWord(parser, 'readonly')) nextToken(parser, context)
    if (parser.getToken() !== Token.LeftBracket) return false
    nextToken(parser, context)
    if (!isName(parser)) return false
    nextToken(parser, context)
    return parser.getToken() === Token.InKeyword
  })
}

function parseMappedModifier (parser, context, present) {
  if (parser.getToken() === Token.Add || parser.getToken() === Token.Subtract) {
    const sign = parser.getToken() === Token.Add ? '+' : '-'
    nextToken(parser, context)
    nextToken(parser, context)
    return sign
  }
  if (!present(parser)) return undefined
  nextToken(parser, context)
  return true
}

function parseMappedType (parser, context) {
  const start = parser.tokenStart
  nextToken(parser, context)
  const node = { type: 'TSMappedType' }
  const readonly = parseMappedModifier(parser, context, () => isWord(parser, 'readonly'))
  if (readonly !== undefined) node.readonly = readonly
  consume(parser, context, Token.LeftBracket, '[')
  node.key = parseName(parser, context)
  consume(parser, context, Token.InKeyword, 'in')
  node.constraint = parseType(parser, context)
  node.nameType = null
  if (parser.getToken() === Token.AsKeyword) {
    nextToken(parser, context)
    node.nameType = parseType(parser, context)
  }
  consume(parser, context, Token.RightBracket, ']')
  const optional = parseMappedModifier(parser, context, () => parser.getToken() === Token.QuestionMark)
  if (optional !== undefined) node.optional = optional
  node.typeAnnotation = null
  if (consumeOptional(parser, context, Token.Colon)) node.typeAnnotation = parseType(parser, context)
  if (!consumeOptional(parser, context, Token.Semicolon)) consumeOptional(parser, context, Token.Comma)
  consume(parser, context, Token.RightBrace, '}')
  return parser.finishNode(node, start)
}

function parseTypeLiteral (parser, context) {
  const start = parser.tokenStart
  const members = parseMembers(parser, context)
  return parser.finishNode({ type: 'TSTypeLiteral', members }, start)
}

function parseMembers (parser, context, outer = context) {
  const inner = typeContext(context)
  consume(parser, inner, Token.LeftBrace, '{')
  const members = []
  while (parser.getToken() !== Token.RightBrace) members.push(parseMember(parser, inner))
  nextToken(parser, outer)
  return members
}

function finishMember (parser, context, node, start) {
  if (!consumeOptional(parser, context, Token.Semicolon) && !consumeOptional(parser, context, Token.Comma)) {
    if (parser.getToken() !== Token.RightBrace && !onNewLine(parser)) parser.report(Errors.ExpectedToken, ';')
  }
  return parser.finishNode(node, start)
}

function parseSignatureRest (parser, context, node) {
  if (state.isOpeningAngle(parser)) node.typeParameters = parseTypeParameters(parser, context)
  node.params = parseParameterList(parser, context)
  if (parser.getToken() === Token.Colon) node.returnType = parseReturnType(parser, context)
  return node
}

function startsIndexSignature (parser, context) {
  return parser.getToken() === Token.LeftBracket && lookahead(parser, () => {
    nextToken(parser, context)
    if (!state.isIdentifierToken(parser)) return false
    nextToken(parser, context)
    return parser.getToken() === Token.Colon
  })
}

function parseIndexSignature (parser, context, node) {
  nextToken(parser, context)
  const parameterStart = parser.tokenStart
  const parameter = parseName(parser, context)
  parameter.typeAnnotation = parseTypeAnnotation(parser, context)
  node.parameters = [parser.finishNode(parameter, parameterStart)]
  consume(parser, context, Token.RightBracket, ']')
  if (parser.getToken() === Token.Colon) node.typeAnnotation = parseTypeAnnotation(parser, context)
  return node
}

function startsMemberName (parser) {
  const token = parser.getToken()
  return isName(parser) || (token & Token.IsStringOrNumber) === Token.IsStringOrNumber || token === Token.LeftBracket
}

function parseKey (parser, context, node) {
  const token = parser.getToken()
  if (token === Token.LeftBracket) {
    nextToken(parser, context)
    node.computed = true
    node.key = state.javascript.parseExpression(parser, context, undefined, 1, 0, parser.tokenStart)
    consume(parser, context, Token.RightBracket, ']')
  } else if ((token & Token.IsStringOrNumber) === Token.IsStringOrNumber) {
    node.computed = false
    node.key = state.javascript.parseLiteral(parser, context)
  } else {
    node.computed = false
    node.key = parseName(parser, context)
  }
}

function isModifier (parser, context, word) {
  return isWord(parser, word) && lookahead(parser, () => {
    nextToken(parser, context)
    return !onNewLine(parser) && startsMemberName(parser)
  })
}

function parseMember (parser, context) {
  const start = parser.tokenStart

  if (parser.getToken() === Token.LeftParen || parser.getToken() === Token.LessThan) {
    return finishMember(parser, context, parseSignatureRest(parser, context, { type: 'TSCallSignatureDeclaration' }), start)
  }

  if (parser.getToken() === Token.NewKeyword && lookahead(parser, () => {
    nextToken(parser, context)
    return parser.getToken() === Token.LeftParen || parser.getToken() === Token.LessThan
  })) {
    nextToken(parser, context)
    return finishMember(parser, context, parseSignatureRest(parser, context, { type: 'TSConstructSignatureDeclaration' }), start)
  }

  let readonly = false
  if (isModifier(parser, context, 'readonly')) {
    readonly = true
    nextToken(parser, context)
  }

  if (startsIndexSignature(parser, context)) {
    const node = parseIndexSignature(parser, context, { type: 'TSIndexSignature' })
    if (readonly) node.readonly = true
    return finishMember(parser, context, node, start)
  }

  let kind = 'method'
  for (const accessor of ['get', 'set']) {
    if (!readonly && isModifier(parser, context, accessor)) {
      kind = accessor
      nextToken(parser, context)
      break
    }
  }

  const node = {}
  parseKey(parser, context, node)
  if (parser.getToken() === Token.QuestionMark) {
    node.optional = true
    nextToken(parser, context)
  }

  if (parser.getToken() === Token.LeftParen || parser.getToken() === Token.LessThan) {
    node.type = 'TSMethodSignature'
    node.kind = kind
    return finishMember(parser, context, parseSignatureRest(parser, context, node), start)
  }

  node.type = 'TSPropertySignature'
  if (readonly) node.readonly = true
  if (parser.getToken() === Token.Colon) node.typeAnnotation = parseTypeAnnotation(parser, context)
  return finishMember(parser, context, node, start)
}

module.exports = {
  parseVariableAnnotation,
  typeContext,
  consume,
  consumeOptional,
  parseName,
  parseEntityName,
  parseType,
  parseTypeAnnotation,
  parseOptionalTypeAnnotation,
  parseReturnType,
  parseOptionalReturnType,
  parseTypeParameters,
  parseTypeArguments,
  parseMembers,
  startsIndexSignature,
  parseIndexSignature
}
