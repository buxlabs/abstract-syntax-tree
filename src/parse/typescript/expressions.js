const state = require('./state')
const types = require('./types')
const { AssignmentTargetKind, BindingKind, Flags } = require('../constants')

const { Context, Errors, Token, nextToken, attempt, lookahead, isWord, onNewLine } = state

const js = () => state.javascript

function isAssertion (parser) {
  const token = parser.getToken()
  if (onNewLine(parser)) return false
  return token === Token.AsKeyword || (token & Token.IsIdentifier && parser.tokenValue === 'satisfies' && (token & Token.IsEscaped) === 0)
}

function parseAssertion (parser, context, left, start) {
  const type = parser.getToken() === Token.AsKeyword ? 'TSAsExpression' : 'TSSatisfiesExpression'
  const inner = types.typeContext(context)
  nextToken(parser, inner)
  let typeAnnotation
  if (parser.getToken() === Token.ConstKeyword) {
    const typeStart = parser.tokenStart
    const typeName = types.parseName(parser, inner)
    typeAnnotation = parser.finishNode({ type: 'TSTypeReference', typeName }, typeStart)
  } else {
    typeAnnotation = types.parseType(parser, inner)
  }
  return parser.finishNode({ type, expression: left, typeAnnotation }, start)
}

function parseTypeAssertion (parser, context, privateScope) {
  const start = parser.tokenStart
  const inner = types.typeContext(context)
  nextToken(parser, inner)
  let typeAnnotation
  if (parser.getToken() === Token.ConstKeyword) {
    const typeStart = parser.tokenStart
    const typeName = types.parseName(parser, inner)
    typeAnnotation = parser.finishNode({ type: 'TSTypeReference', typeName }, typeStart)
  } else {
    typeAnnotation = types.parseType(parser, inner)
  }
  state.closeAngle(parser, context | Context.AllowRegExp)
  const expression = js().parseLeftHandSideExpression(parser, context, privateScope, 0, 0, 1)
  parser.assignable = AssignmentTargetKind.Invalid
  return parser.finishNode({ type: 'TSTypeAssertion', typeAnnotation, expression }, start)
}

function canFollowTypeArguments (parser) {
  const token = parser.getToken()
  switch (token) {
    case Token.LeftParen:
    case Token.TemplateSpan:
    case Token.TemplateContinuation:
      return true
    case Token.LessThan:
    case Token.GreaterThan:
    case Token.Add:
    case Token.Subtract:
    case Token.ShiftRight:
    case Token.LogicalShiftRight:
      return false
  }
  if (onNewLine(parser)) return true
  if (token & (Token.IsBinaryOp | Token.IsAssignOp)) return true
  if (isWord(parser, 'implements') || isAssertion(parser)) return true
  switch (token) {
    case Token.EOF:
    case Token.Semicolon:
    case Token.Comma:
    case Token.RightParen:
    case Token.RightBracket:
    case Token.RightBrace:
    case Token.Colon:
    case Token.QuestionMark:
    case Token.QuestionMarkPeriod:
    case Token.Period:
    case Token.LeftBrace:
      return true
  }
  return false
}

function tryTypeArguments (parser, context) {
  if (!state.isOpeningAngle(parser)) return null
  return attempt(parser, () => {
    const typeArguments = types.parseTypeArguments(parser, context)
    return canFollowTypeArguments(parser) ? typeArguments : null
  })
}

function startsSuffix (parser) {
  const token = parser.getToken()
  return (token === Token.Negate && !onNewLine(parser) && parser.source.charCodeAt(parser.index) !== 61) ||
    token === Token.LessThan || token === Token.ShiftLeft
}

function parseSuffix (parser, context, privateScope, expr, inGroup, start) {
  if ((parser.flags & Flags.DisallowContinuation) !== 0) return null

  if (parser.getToken() === Token.Negate) {
    const { assignable } = parser
    nextToken(parser, context)
    parser.assignable = assignable
    return parser.finishNode({ type: 'TSNonNullExpression', expression: expr }, start)
  }

  const typeArguments = tryTypeArguments(parser, context)
  if (typeArguments === null) return null
  const token = parser.getToken()

  if (token === Token.LeftParen) {
    const args = js().parseArguments(parser, context, privateScope, inGroup)
    parser.assignable = AssignmentTargetKind.Invalid
    return parser.finishNode({ type: 'CallExpression', callee: expr, typeArguments, arguments: args, optional: false }, start)
  }

  if (token === Token.TemplateSpan || token === Token.TemplateContinuation) {
    const quasi = token === Token.TemplateContinuation
      ? js().parseTemplate(parser, context | Context.TaggedTemplate, privateScope)
      : js().parseTemplateLiteral(parser, context | Context.TaggedTemplate)
    parser.assignable = AssignmentTargetKind.Invalid
    return parser.finishNode({ type: 'TaggedTemplateExpression', tag: expr, typeArguments, quasi }, start)
  }

  parser.assignable = AssignmentTargetKind.Invalid
  return parser.finishNode({ type: 'TSInstantiationExpression', expression: expr, typeArguments }, start)
}

function parseParameterModifiers (parser, context) {
  const modifiers = {}
  for (;;) {
    const word = parser.tokenValue
    const known = ['public', 'private', 'protected', 'readonly', 'override'].find((name) => isWord(parser, name))
    if (!known) return modifiers
    const applies = lookahead(parser, () => {
      nextToken(parser, context)
      const token = parser.getToken()
      return state.isName(parser) || token === Token.LeftBrace || token === Token.LeftBracket || token === Token.Ellipsis
    })
    if (!applies) return modifiers
    if (word === 'readonly' || word === 'override') {
      if (modifiers[word]) parser.report(Errors.DuplicateModifier, word)
      modifiers[word] = true
    } else {
      if (modifiers.accessibility) parser.report(Errors.AccessibilityModifierSeen)
      modifiers.accessibility = word
    }
    nextToken(parser, context)
  }
}

function parseParameter (parser, context, scope, privateScope, kind, inGroup) {
  const start = parser.tokenStart
  const decorators = js().parseDecorators(parser, context, privateScope)
  const modifierStart = parser.tokenStart
  const modifiers = parseParameterModifiers(parser, context)
  const hasModifiers = Object.keys(modifiers).length > 0
  const targetStart = hasModifiers || decorators.length === 0 ? parser.tokenStart : start

  let left
  if (parser.getToken() === Token.Ellipsis) {
    nextToken(parser, context)
    const argument = js().parseBindingPattern(parser, context, scope, privateScope, kind)
    left = { type: 'RestElement', argument }
    if (parser.getToken() === Token.Colon) left.typeAnnotation = types.parseTypeAnnotation(parser, context)
    if (decorators.length) left.decorators = decorators
    parser.finishNode(left, targetStart)
    parser.flags |= Flags.NonSimpleParameterList
    return left
  }

  if (parser.getToken() === Token.ThisKeyword) {
    left = types.parseName(parser, context)
  } else {
    if (!(parser.getToken() & Token.IsIdentifier)) parser.flags |= Flags.NonSimpleParameterList
    left = js().parseBindingPattern(parser, context, scope, privateScope, kind)
  }

  let decorated = false
  if (parser.getToken() === Token.QuestionMark) {
    left.optional = true
    nextToken(parser, context)
    decorated = true
  }
  if (parser.getToken() === Token.Colon) {
    left.typeAnnotation = types.parseTypeAnnotation(parser, context)
    decorated = true
  }
  if (decorators.length && !hasModifiers) {
    left.decorators = decorators
    decorated = true
  }
  if (decorated) parser.finishNode(left, targetStart)

  if (parser.getToken() === Token.Assign) {
    nextToken(parser, context | Context.AllowRegExp)
    const right = js().parseExpression(parser, context, privateScope, 1, inGroup, parser.tokenStart)
    left = parser.finishNode({ type: 'AssignmentPattern', left, right }, targetStart)
    parser.flags |= Flags.NonSimpleParameterList
  }

  if (!hasModifiers) return left
  const node = { type: 'TSParameterProperty', ...modifiers, parameter: left }
  if (decorators.length) node.decorators = decorators
  return parser.finishNode(node, decorators.length ? start : modifierStart)
}

function parseParameters (parser, context, scope, privateScope, kind, inGroup) {
  if (parser.getToken() !== Token.LeftParen) parser.report(Errors.ExpectedToken, '(')
  nextToken(parser, context)
  parser.flags &= ~(Flags.NonSimpleParameterList | Flags.StrictEvalArguments | Flags.HasStrictReserved)
  parser.strictReservedRange = null
  parser.firstAwaitLocation = null
  parser.firstYieldLocation = null

  const inner = (context | Context.DisallowIn) ^ Context.DisallowIn
  const params = []
  let nonSimple = 0
  while (parser.getToken() !== Token.RightParen) {
    params.push(parseParameter(parser, inner, scope, privateScope, kind, inGroup))
    nonSimple |= parser.flags & Flags.NonSimpleParameterList
    if (parser.getToken() !== Token.Comma) break
    nextToken(parser, inner)
  }
  parser.flags |= nonSimple
  scope?.reportScopeError()
  if (parser.getToken() !== Token.RightParen) parser.report(Errors.ExpectedToken, ')')
  nextToken(parser, context)
  return params
}

function hasTypeSyntax (param) {
  if (param.typeAnnotation || param.optional) return true
  return param.type === 'AssignmentPattern' && hasTypeSyntax(param.left)
}

function parseArrowHead (parser, context, privateScope) {
  let isAsync = 0
  if (parser.getToken() === Token.AsyncKeyword) {
    isAsync = 1
    nextToken(parser, context)
    if (onNewLine(parser)) return null
  }
  const typeParameters = state.isOpeningAngle(parser) ? types.parseTypeParameters(parser, context) : null
  if (parser.getToken() !== Token.LeftParen) return null
  const inner = (context | Context.InArgumentList | (isAsync ? Context.InAwaitContext : 0))
  const params = parseParameters(parser, inner, undefined, privateScope, BindingKind.ArgumentList, 0)
  const returnType = types.parseOptionalReturnType(parser, context)
  if (parser.getToken() !== Token.Arrow || onNewLine(parser)) return null
  if (!typeParameters && !returnType && !params.some(hasTypeSyntax)) return null
  return { isAsync, typeParameters, params, returnType }
}

function finishArrow (parser, context, privateScope, head, start) {
  const node = js().parseArrowFunctionExpression(parser, context, undefined, privateScope, head.params, head.isAsync, start)
  if (head.typeParameters) node.typeParameters = head.typeParameters
  if (head.returnType) node.returnType = head.returnType
  return node
}

function tryArrow (parser, context, privateScope, start) {
  const token = parser.getToken()
  if (token !== Token.LeftParen && token !== Token.LessThan && token !== Token.AsyncKeyword) return null
  const failures = parser.typescriptFailures ??= new Set()
  const position = parser.tokenIndex
  if (failures.has(position)) return null

  const head = attempt(parser, () => parseArrowHead(parser, context, privateScope))
  if (head === null) {
    failures.add(position)
    return null
  }

  return finishArrow(parser, context, privateScope, head, start)
}

function parseArrow (parser, context, privateScope, start) {
  if (!parser.typescriptConsequent) return tryArrow(parser, context, privateScope, start)

  const outer = parser.typescriptConsequent
  const token = parser.getToken()
  if (token !== Token.LeftParen && token !== Token.LessThan && token !== Token.AsyncKeyword) return null
  return attempt(parser, () => {
    parser.typescriptConsequent = false
    const head = parseArrowHead(parser, context, privateScope)
    if (head === null) return null
    const node = finishArrow(parser, context, privateScope, head, start)
    parser.typescriptConsequent = outer
    return !head.returnType || parser.getToken() === Token.Colon ? node : null
  }) || ((parser.typescriptConsequent = outer), null)
}

function parsePrimary (parser, context, privateScope, start) {
  const arrow = parseArrow(parser, context, privateScope, start)
  if (arrow !== null) return arrow
  if (parser.getToken() === Token.LessThan && !parser.options.jsx) return parseTypeAssertion(parser, context, privateScope)
  if (parser.getToken() === Token.AsyncKeyword) {
    const call = attempt(parser, () => {
      const callee = js().parseIdentifier(parser, context)
      if (onNewLine(parser) || !state.isOpeningAngle(parser)) return null
      return parseSuffix(parser, context, privateScope, callee, 0, start)
    })
    if (call !== null) return call
  }
  return null
}

module.exports = {
  isAssertion,
  parseAssertion,
  startsSuffix,
  parseSuffix,
  tryTypeArguments,
  parseParameters,
  parseArrow,
  parsePrimary
}
