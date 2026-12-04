const { Context, BindingKind, Flags } = require('./constants')
const { Errors } = require('./errors')
const { nextToken } = require('./lexer/scan')
const { KeywordDescTable, Token } = require('./token')

function matchOrInsertSemicolon (parser, context) {
  if ((parser.flags & Flags.NewLine) === 0 && (parser.getToken() & Token.IsAutoSemicolon) !== Token.IsAutoSemicolon) {
    parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
  }

  if (!consumeOpt(parser, context, Token.Semicolon)) {
    parser.options.onInsertedSemicolon?.(parser.startIndex)
  }
}

function isValidStrictMode (parser, index, tokenIndex, tokenValue) {
  if (index - tokenIndex < 13 && tokenValue === 'use strict') {
    const token = parser.getToken()
    if ((token & Token.IsAutoSemicolon) === Token.IsAutoSemicolon) return 1
    if (
      parser.flags & Flags.NewLine &&
      (token & (Token.IsBinaryOp | Token.IsAssignOp | Token.IsMemberOrCallExpression)) === 0 &&
      token !== Token.Comma &&
      token !== Token.QuestionMark &&
      token !== Token.Template
    ) {
      return 1
    }
  }
  return 0
}

function optionalBit (parser, context, t) {
  if (parser.getToken() !== t) return 0
  nextToken(parser, context)
  return 1
}

function consumeOpt (parser, context, t) {
  if (parser.getToken() !== t) return false
  nextToken(parser, context)
  return true
}

function consume (parser, context, t) {
  if (parser.getToken() !== t) parser.report(Errors.ExpectedToken, KeywordDescTable[t & Token.Type])
  nextToken(parser, context)
}

function reinterpretToPattern (parser, node) {
  const rewritten = node

  switch (node.type) {
    case 'ArrayExpression': {
      rewritten.type = 'ArrayPattern'
      const { elements } = node
      for (let i = 0, n = elements.length; i < n; ++i) {
        const element = elements[i]
        if (element) reinterpretToPattern(parser, element)
      }
      return
    }
    case 'ObjectExpression': {
      rewritten.type = 'ObjectPattern'
      const { properties } = node
      for (let i = 0, n = properties.length; i < n; ++i) {
        reinterpretToPattern(parser, properties[i])
      }
      return
    }
    case 'AssignmentExpression':
      rewritten.type = 'AssignmentPattern'
      if (node.operator !== '=') parser.report(Errors.InvalidDestructuringTarget)
      delete rewritten.operator
      reinterpretToPattern(parser, node.left)
      return
    case 'Property':
      reinterpretToPattern(parser, node.value)
      return
    case 'SpreadElement':
      rewritten.type = 'RestElement'
      reinterpretToPattern(parser, node.argument)
  }
}

function validateBindingIdentifier (parser, kind, t, skipEvalArgCheck) {
  if ((t & Token.FutureReserved) === Token.FutureReserved) {
    parser.report(Errors.UnexpectedStrictReserved)
  }

  if (!skipEvalArgCheck && (t & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
    parser.report(Errors.StrictEvalArguments)
  }

  if ((t & Token.Reserved) === Token.Reserved || t === Token.EscapedReserved) {
    parser.report(Errors.KeywordNotId)
  }

  if (kind & (BindingKind.Let | BindingKind.Const) && (t & Token.Type) === (Token.LetKeyword & Token.Type)) {
    parser.report(Errors.InvalidLetConstBinding)
  }

  if (t === Token.AwaitKeyword) {
    parser.report(Errors.AwaitIdentInModuleOrAsyncFunc)
  }

  if (t === Token.YieldKeyword) {
    parser.report(Errors.DisallowedInContext, 'yield')
  }
}

function validateFunctionName (parser, t) {
  if ((t & Token.FutureReserved) === Token.FutureReserved) {
    parser.report(Errors.UnexpectedStrictReserved)
  }

  if ((t & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
    parser.report(Errors.StrictEvalArguments)
  }

  if (t === Token.EscapedFutureReserved) {
    parser.report(Errors.InvalidEscapedKeyword)
  }

  if (t === Token.EscapedReserved) {
    parser.report(Errors.InvalidEscapedKeyword)
  }

  if ((t & Token.Reserved) === Token.Reserved) {
    parser.report(Errors.KeywordNotId)
  }

  if ((t & ~Token.IsEscaped) === Token.AwaitKeyword) {
    parser.report(Errors.AwaitIdentInModuleOrAsyncFunc)
  }

  if ((t & ~Token.IsEscaped) === Token.YieldKeyword) {
    parser.report(Errors.DisallowedInContext, 'yield')
  }
}

function isStrictReservedWord (parser, context, t) {
  if ((t & Token.Type) === (Token.AwaitKeyword & Token.Type)) parser.report(Errors.AwaitIdentInModuleOrAsyncFunc)

  if (t === Token.YieldKeyword && context & Context.InYieldContext) parser.report(Errors.DisallowedInContext, 'yield')

  return (
    (t & Token.Reserved) === Token.Reserved ||
    (t & Token.FutureReserved) === Token.FutureReserved ||
    t == Token.EscapedFutureReserved
  )
}

function isPropertyWithPrivateFieldKey (expr) {
  if (expr.type === 'ChainExpression' || expr.type === 'ParenthesizedExpression') {
    return isPropertyWithPrivateFieldKey(expr.expression)
  }
  return expr.type === 'MemberExpression' && expr.property.type === 'PrivateIdentifier'
}

function isValidLabel (parser, labels, name, isIterationStatement) {
  let isIterationLabelSet = 0

  while (labels) {
    if (labels.names?.has(name)) {
      if (isIterationStatement && !isIterationLabelSet) parser.report(Errors.InvalidNestedStatement, name)
      return 1
    }
    isIterationLabelSet = labels.loop ? 1 : 0
    labels = labels.parent
  }

  return 0
}

function validateAndDeclareLabel (parser, labels, name) {
  let set = labels
  while (set) {
    if (set.names?.has(name)) parser.report(Errors.LabelRedeclaration, name)
    set = set.parent
  }

  (labels.names ??= new Set()).add(name)
}

function isEqualTagName (elementName) {
  switch (elementName.type) {
    case 'JSXIdentifier':
      return elementName.name
    case 'JSXNamespacedName':
      return isEqualTagName(elementName.namespace) + ':' + elementName.name.name
    case 'JSXMemberExpression':
      return isEqualTagName(elementName.object) + '.' + isEqualTagName(elementName.property)
  }
}

function isValidIdentifier (context, t) {
  if (t === Token.AwaitKeyword) return false
  if (context & Context.InYieldContext && t === Token.YieldKeyword) return false
  return (t & Token.Contextual) === Token.Contextual
}

function classifyIdentifier (parser, context, t) {
  if ((t & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) parser.report(Errors.StrictEvalArguments)

  if ((t & Token.Type) === (Token.LetKeyword & Token.Type)) parser.report(Errors.InvalidStrictLet)

  if (!isValidIdentifier(context, t)) parser.report(Errors.Unexpected)
}

module.exports = {
  matchOrInsertSemicolon,
  isValidStrictMode,
  optionalBit,
  consumeOpt,
  consume,
  reinterpretToPattern,
  validateBindingIdentifier,
  validateFunctionName,
  isStrictReservedWord,
  isPropertyWithPrivateFieldKey,
  isValidLabel,
  validateAndDeclareLabel,
  isEqualTagName,
  isValidIdentifier,
  classifyIdentifier
}
