const { classifyIdentifier, consume, consumeOpt, isEqualTagName, isPropertyWithPrivateFieldKey, isStrictReservedWord, isValidIdentifier, isValidLabel, isValidStrictMode, matchOrInsertSemicolon, optionalBit, reinterpretToPattern, validateAndDeclareLabel, validateBindingIdentifier, validateFunctionName } = require('./common')
const { AssignmentTargetKind, BindingKind, Context, DestructuringKind, Flags, HoistedClassFlags, HoistedFunctionFlags, Origin, PropertyKind } = require('./constants')
const { Errors, ParseError } = require('./errors')
const { Features } = require('./features')
const { isIdentifierPart } = require('./lexer/charClassifier')
const { nextToken, skipHashBang } = require('./lexer')
const { nextJSXToken, rescanJSXIdentifier, scanJSXAttributeValue } = require('./lexer/jsx')
const { scanTemplateTail } = require('./lexer/template')
const { Parser } = require('./Parser')
const { createArrowHeadParsingScope, ScopeKind } = require('./Scope')
const { descKeywordTable, KeywordDescTable, Token } = require('./token')

function parseSource (source, rawOptions = {}, context = Context.None) {
  const parser = new Parser(source, rawOptions)

  if (parser.options.sourceType === 'module') context |= Context.Module | Context.Strict
  if (parser.options.sourceType === 'commonjs') context |= Context.InReturnContext | Context.AllowNewTarget
  if (parser.options.impliedStrict) context |= Context.Strict

  skipHashBang(parser)

  const scope = parser.createScopeIfLexical()

  let body

  let sourceType = 'script'

  if (context & Context.Module) {
    sourceType = 'module'
    body = parseModuleItemList(parser, context | Context.InGlobal, scope)

    if (scope) {
      for (const name of parser.exportedBindings) {
        if (!scope.hasVariable(name)) parser.report(Errors.UndeclaredExportedBinding, name)
      }
    }
  } else {
    body = parseStatementList(parser, context | Context.InGlobal, scope)
  }

  return parser.finishNode(
    {
      type: 'Program',
      sourceType,
      body
    },
    { index: 0, line: 1, column: 0 },
    parser.currentLocation
  )
}

function parseStatementList (parser, context, scope) {
  nextToken(parser, context | Context.AllowRegExp | Context.AllowEscapedKeyword)

  const statements = []

  while (parser.getToken() === Token.StringLiteral) {
    const { index, tokenValue, tokenStart, tokenIndex } = parser
    const token = parser.getToken()
    const expr = parseLiteral(parser, context)
    if (isValidStrictMode(parser, index, tokenIndex, tokenValue)) {
      context |= Context.Strict

      if (parser.flags & Flags.Octal) {
        throw new ParseError(parser.tokenStart, parser.currentLocation, Errors.StrictOctalLiteral)
      }

      if (parser.flags & Flags.EightAndNine) {
        throw new ParseError(parser.tokenStart, parser.currentLocation, Errors.StrictEightAndNine)
      }
    }
    const statement = parseDirective(parser, context, expr, token, tokenStart)
    statements.push(statement)
    if (statement.expression !== expr) break
  }

  while (parser.getToken() !== Token.EOF) {
    statements.push(parseStatementListItem(parser, context, scope, undefined, {}, Origin.TopLevel))
  }
  return statements
}

function parseModuleItemList (parser, context, scope) {
  nextToken(parser, context | Context.AllowRegExp)

  const statements = []

  while (parser.getToken() === Token.StringLiteral) {
    const { tokenStart } = parser
    const token = parser.getToken()
    const expr = parseLiteral(parser, context)
    const statement = parseDirective(parser, context, expr, token, tokenStart)
    statements.push(statement)
    if (statement.expression !== expr) break
  }

  while (parser.getToken() !== Token.EOF) {
    statements.push(parseModuleItem(parser, context, scope))
  }
  return statements
}

function parseModuleItem (parser, context, scope) {
  if (parser.getToken() === Token.Decorator) {
    Object.assign(parser.leadingDecorators, {
      start: parser.tokenStart,
      decorators: parseDecorators(parser, context, undefined)
    })
  }

  let moduleItem
  switch (parser.getToken()) {
    case Token.ExportKeyword:
      moduleItem = parseExportDeclaration(parser, context, scope)
      break
    case Token.ImportKeyword:
      if (parser.leadingDecorators.decorators.length) {
        parser.report(Errors.InvalidLeadingDecorator)
      }
      moduleItem = parseImportDeclaration(parser, context, scope)
      break
    default:
      moduleItem = parseStatementListItem(parser, context, scope, undefined, {}, Origin.TopLevel)
  }

  return moduleItem
}

function parseStatementListItem (parser, context, scope, privateScope, labels, origin = Origin.BlockStatement) {
  const start = parser.tokenStart

  if (parser.leadingDecorators.decorators.length && parser.getToken() !== Token.ClassKeyword) {
    parser.report(Errors.InvalidLeadingDecorator)
  }

  switch (parser.getToken()) {
    case Token.FunctionKeyword:
      return parseFunctionDeclaration(
        parser,
        context,
        scope,
        privateScope,
        1,
        HoistedFunctionFlags.None,
        0,
        start,
        origin
      )

    case Token.Decorator:
      if (!(parser.features & Features.Decorators)) {
        parser.report(Errors.UnexpectedToken, '@')
      }
    case Token.ClassKeyword:
      return parseClassDeclaration(parser, context, scope, privateScope, HoistedClassFlags.None)
    case Token.ConstKeyword:
      return parseLexicalDeclaration(parser, context, scope, privateScope, BindingKind.Const)
    case Token.LetKeyword:
      return parseLetIdentOrVarDeclarationStatement(parser, context, scope, privateScope, labels, origin)
    case Token.UsingKeyword:
      return parseUsingDeclarationOrExpressionStatement(parser, context, scope, privateScope, labels, origin)
    case Token.AwaitKeyword:
      if (
        (context & Context.InAwaitContext || (context & Context.Module && context & Context.InGlobal)) &&
        nextTokenIsUsingOnSameLine(parser)
      ) {
        return parseAwaitUsingDeclarationOrExpressionStatement(parser, context, scope, privateScope, labels, origin)
      }
      return parseStatement(parser, context, scope, privateScope, labels, 1, origin)
    case Token.ExportKeyword:
      parser.report(Errors.InvalidImportExportSloppy, 'export')
    case Token.ImportKeyword:
      nextToken(parser, context)
      switch (parser.getToken()) {
        case Token.LeftParen:
          return parseImportCallDeclaration(parser, context, privateScope, start)
        case Token.Period:
          return parseImportMetaDeclaration(parser, context, start)
        default:
          parser.report(Errors.InvalidImportExportSloppy, 'import')
      }
    case Token.AsyncKeyword:
      return parseAsyncArrowOrAsyncFunctionDeclaration(parser, context, scope, privateScope, labels, 1, 1, origin)
    default:
      return parseStatement(parser, context, scope, privateScope, labels, 1, origin)
  }
}

function parseStatement (parser, context, scope, privateScope, labels, allowFuncDecl, origin = Origin.None) {
  switch (parser.getToken()) {
    case Token.VarKeyword:
      return parseVariableStatement(parser, context, scope, privateScope)
    case Token.ReturnKeyword:
      return parseReturnStatement(parser, context, privateScope)
    case Token.IfKeyword:
      return parseIfStatement(parser, context, scope, privateScope, labels)
    case Token.ForKeyword:
      return parseForStatement(parser, context, scope, privateScope, labels)
    case Token.DoKeyword:
      return parseDoWhileStatement(parser, context, scope, privateScope, labels)
    case Token.WhileKeyword:
      return parseWhileStatement(parser, context, scope, privateScope, labels)
    case Token.SwitchKeyword:
      return parseSwitchStatement(parser, context, scope, privateScope, labels)
    case Token.Semicolon:
      return parseEmptyStatement(parser, context)
    case Token.LeftBrace:
      return parseBlock(
        parser,
        context,
        scope?.createChildScope(),
        privateScope,
        labels,
        parser.tokenStart
      )

    case Token.ThrowKeyword:
      return parseThrowStatement(parser, context, privateScope)
    case Token.BreakKeyword:
      return parseBreakStatement(parser, context, labels)
    case Token.ContinueKeyword:
      return parseContinueStatement(parser, context, labels)
    case Token.TryKeyword:
      return parseTryStatement(parser, context, scope, privateScope, labels)
    case Token.WithKeyword:
      return parseWithStatement(parser, context, scope, privateScope, labels)
    case Token.DebuggerKeyword:
      return parseDebuggerStatement(parser, context)
    case Token.AsyncKeyword:
      return parseAsyncArrowOrAsyncFunctionDeclaration(
        parser,
        context,
        scope,
        privateScope,
        labels,
        0,
        allowFuncDecl,
        origin
      )
    case Token.CatchKeyword:
      parser.report(Errors.CatchWithoutTry)
    case Token.FinallyKeyword:
      parser.report(Errors.FinallyWithoutTry)
    case Token.FunctionKeyword:
      parser.report(
        context & Context.Strict
          ? Errors.StrictFunction
          : !parser.options.webcompat
            ? Errors.WebCompatFunction
            : Errors.SloppyFunction
      )
    case Token.ClassKeyword:
      parser.report(Errors.ClassForbiddenAsStatement)

    default:
      return parseExpressionOrLabelledStatement(parser, context, scope, privateScope, labels, allowFuncDecl, origin)
  }
}

function parseExpressionOrLabelledStatement (parser, context, scope, privateScope, labels, allowFuncDecl, origin) {
  const { tokenValue, tokenStart } = parser
  const token = parser.getToken()

  let expr

  switch (token) {
    case Token.LetKeyword:
      expr = parseIdentifier(parser, context)
      if (context & Context.Strict) parser.report(Errors.UnexpectedLetStrictReserved)

      if (parser.getToken() === Token.LeftBracket) parser.report(Errors.RestrictedLetProduction)

      break

    default:
      expr = parsePrimaryExpression(
        parser,
        context,
        privateScope,
        BindingKind.Empty,
        0,
        1,
        0,
        1,
        parser.tokenStart,
        Origin.Statement,
        1
      )
  }

  return finishExpressionOrLabelledStatement(
    parser,
    context,
    scope,
    privateScope,
    labels,
    allowFuncDecl,
    expr,
    token,
    tokenValue,
    tokenStart,
    origin
  )
}

function finishExpressionOrLabelledStatement (
  parser,
  context,
  scope,
  privateScope,
  labels,
  allowFuncDecl,
  initialExpression,
  token,
  tokenValue,
  tokenStart,
  origin
) {
  if (token & Token.IsIdentifier && parser.getToken() === Token.Colon) {
    return parseLabelledStatement(
      parser,
      context,
      scope,
      privateScope,
      labels,
      tokenValue,
      initialExpression,
      token,
      allowFuncDecl,
      tokenStart,
      origin
    )
  }

  let expression = parseMemberOrUpdateExpression(parser, context, privateScope, initialExpression, 0, 0, tokenStart)

  expression = parseAssignmentExpression(
    parser,
    context,
    privateScope,
    0,
    0,
    tokenStart,
    expression
  )

  if (parser.getToken() === Token.Comma) {
    expression = parseSequenceExpression(parser, context, privateScope, 0, tokenStart, expression)
  }

  return parseExpressionStatement(parser, context, expression, tokenStart)
}

function parseBlock (parser, context, scope, privateScope, labels, start = parser.tokenStart, type = 'BlockStatement') {
  const body = []

  consume(parser, context | Context.AllowRegExp, Token.LeftBrace)
  while (parser.getToken() !== Token.RightBrace) {
    body.push(parseStatementListItem(parser, context, scope, privateScope, { parent: labels }))
  }

  consume(parser, context | Context.AllowRegExp, Token.RightBrace)

  return parser.finishNode(
    {
      type,
      body
    },
    start
  )
}

function parseReturnStatement (parser, context, privateScope) {
  if ((context & Context.InReturnContext) === 0) parser.report(Errors.IllegalReturn)

  const start = parser.tokenStart
  nextToken(parser, context | Context.AllowRegExp)

  const argument =
    parser.flags & Flags.NewLine || parser.getToken() & Token.IsAutoSemicolon
      ? null
      : parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)

  matchOrInsertSemicolon(parser, context | Context.AllowRegExp)

  return parser.finishNode(
    {
      type: 'ReturnStatement',
      argument
    },
    start
  )
}

function parseExpressionStatement (parser, context, expression, start) {
  matchOrInsertSemicolon(parser, context | Context.AllowRegExp)
  return parser.finishNode(
    {
      type: 'ExpressionStatement',
      expression
    },
    start
  )
}

function parseLabelledStatement (parser, context, scope, privateScope, labels, value, expr, token, allowFuncDecl, start, origin) {
  validateBindingIdentifier(parser, context, BindingKind.None, token, 1)
  validateAndDeclareLabel(parser, labels, value)

  nextToken(parser, context | Context.AllowRegExp)

  const body =
    allowFuncDecl &&
    (context & Context.Strict) === 0 &&
    parser.options.webcompat &&
    parser.getToken() === Token.FunctionKeyword
      ? parseFunctionDeclaration(
          parser,
          context,
          scope?.createChildScope(),
          privateScope,
          0,
          HoistedFunctionFlags.None,
          0,
          parser.tokenStart,
          origin
        )
      : parseStatement(parser, context, scope, privateScope, labels, allowFuncDecl, origin)

  return parser.finishNode(
    {
      type: 'LabeledStatement',
      label: expr,
      body
    },
    start
  )
}

function parseAsyncArrowOrAsyncFunctionDeclaration (parser, context, scope, privateScope, labels, allowAsyncFuncDecl, allowFuncDecl, origin) {
  const { tokenValue, tokenStart: start } = parser
  const token = parser.getToken()

  let expr = parseIdentifier(parser, context)

  if (parser.getToken() === Token.Colon) {
    return parseLabelledStatement(
      parser,
      context,
      scope,
      privateScope,
      labels,
      tokenValue,
      expr,
      token,
      allowFuncDecl,
      start,
      origin
    )
  }

  const asyncNewLine = parser.flags & Flags.NewLine

  if (!asyncNewLine) {
    if (parser.getToken() === Token.FunctionKeyword) {
      if (!allowAsyncFuncDecl) parser.report(Errors.AsyncFunctionInSingleStatementContext)

      return parseFunctionDeclaration(
        parser,
        context,
        scope,
        privateScope,
        1,
        HoistedFunctionFlags.None,
        1,
        start,
        origin
      )
    }

    if (isValidIdentifier(context, parser.getToken())) {
      expr = parseAsyncArrowAfterIdent(parser, context, privateScope, 1, start)
      if (parser.getToken() === Token.Comma)
        expr = parseSequenceExpression(parser, context, privateScope, 0, start, expr)

      return parseExpressionStatement(parser, context, expr, start)
    }
  }

  if (parser.getToken() === Token.LeftParen) {
    expr = parseAsyncArrowOrCallExpression(
      parser,
      context,
      privateScope,
      expr,
      1,
      BindingKind.ArgumentList,
      asyncNewLine,
      start
    )
  } else {
    if (parser.getToken() === Token.Arrow) {
      classifyIdentifier(parser, context, token)
      if ((token & Token.FutureReserved) === Token.FutureReserved) {
        parser.flags |= Flags.HasStrictReserved
      }
      expr = parseArrowFromIdentifier(
        parser,
        context | Context.InAwaitContext,
        privateScope,
        parser.tokenValue,
        expr,
        0,
        1,
        0,
        start
      )
    } else {
      parser.assignable = AssignmentTargetKind.Simple
    }
  }

  expr = parseMemberOrUpdateExpression(parser, context, privateScope, expr, 0, 0, start)

  expr = parseAssignmentExpression(parser, context, privateScope, 0, 0, start, expr)

  parser.assignable = AssignmentTargetKind.Simple

  if (parser.getToken() === Token.Comma) {
    expr = parseSequenceExpression(parser, context, privateScope, 0, start, expr)
  }

  return parseExpressionStatement(parser, context, expr, start)
}

function parseDirective (parser, context, expression, token, start) {
  const endIndex = parser.startIndex

  if (token !== Token.Semicolon) {
    parser.assignable = AssignmentTargetKind.Invalid

    expression = parseMemberOrUpdateExpression(parser, context, undefined, expression, 0, 0, start)

    if (parser.getToken() !== Token.Semicolon) {
      expression = parseAssignmentExpression(parser, context, undefined, 0, 0, start, expression)

      if (parser.getToken() === Token.Comma) {
        expression = parseSequenceExpression(parser, context, undefined, 0, start, expression)
      }
    }

    matchOrInsertSemicolon(parser, context | Context.AllowRegExp)
  }

  const node = {
    type: 'ExpressionStatement',
    expression
  }

  if (expression.type === 'Literal' && typeof expression.value === 'string') {
    node.directive = parser.source.slice(start.index + 1, endIndex - 1)
  }

  return parser.finishNode(node, start)
}

function parseEmptyStatement (parser, context) {
  const start = parser.tokenStart
  nextToken(parser, context | Context.AllowRegExp)
  return parser.finishNode(
    {
      type: 'EmptyStatement'
    },
    start
  )
}

function parseThrowStatement (parser, context, privateScope) {
  const start = parser.tokenStart

  nextToken(parser, context | Context.AllowRegExp)
  if (parser.flags & Flags.NewLine) parser.report(Errors.NewlineAfterThrow)
  const argument = parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)
  matchOrInsertSemicolon(parser, context | Context.AllowRegExp)
  return parser.finishNode(
    {
      type: 'ThrowStatement',
      argument
    },
    start
  )
}

function parseIfStatement (parser, context, scope, privateScope, labels) {
  const start = parser.tokenStart

  nextToken(parser, context)
  consume(parser, context | Context.AllowRegExp, Token.LeftParen)
  parser.assignable = AssignmentTargetKind.Simple
  const test = parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)
  consume(parser, context | Context.AllowRegExp, Token.RightParen)
  const consequent = parseConsequentOrAlternative(parser, context, scope, privateScope, labels)
  let alternate = null
  if (parser.getToken() === Token.ElseKeyword) {
    nextToken(parser, context | Context.AllowRegExp)
    alternate = parseConsequentOrAlternative(parser, context, scope, privateScope, labels)
  }

  return parser.finishNode(
    {
      type: 'IfStatement',
      test,
      consequent,
      alternate
    },
    start
  )
}

function parseConsequentOrAlternative (parser, context, scope, privateScope, labels) {
  const { tokenStart } = parser

  return context & Context.Strict ||
    !parser.options.webcompat ||
    parser.getToken() !== Token.FunctionKeyword
    ? parseStatement(parser, context, scope, privateScope, { parent: labels }, 0)
    : parseFunctionDeclaration(
        parser,
        context,
        scope?.createChildScope(),
        privateScope,
        0,
        HoistedFunctionFlags.None,
        0,
        tokenStart
      )
}

function parseSwitchStatement (parser, context, scope, privateScope, labels) {
  const start = parser.tokenStart

  nextToken(parser, context)
  consume(parser, context | Context.AllowRegExp, Token.LeftParen)
  const discriminant = parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)
  consume(parser, context, Token.RightParen)
  consume(parser, context, Token.LeftBrace)
  const cases = []
  let seenDefault = 0
  scope = scope?.createChildScope(ScopeKind.SwitchStatement)
  while (parser.getToken() !== Token.RightBrace) {
    const { tokenStart } = parser
    let test = null
    const consequent = []
    if (consumeOpt(parser, context | Context.AllowRegExp, Token.CaseKeyword)) {
      test = parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)
    } else {
      consume(parser, context | Context.AllowRegExp, Token.DefaultKeyword)
      if (seenDefault) parser.report(Errors.MultipleDefaultsInSwitch)
      seenDefault = 1
    }
    consume(parser, context | Context.AllowRegExp, Token.Colon)
    while (
      parser.getToken() !== Token.CaseKeyword &&
      parser.getToken() !== Token.RightBrace &&
      parser.getToken() !== Token.DefaultKeyword
    ) {
      const statement = parseStatementListItem(parser, context | Context.InSwitch, scope, privateScope, {
        parent: labels
      })

      if (
        statement.type === 'VariableDeclaration' &&
        (statement.kind === 'using' || statement.kind === 'await using')
      ) {
        parser.report(Errors.UnexpectedToken, statement.kind)
      }

      consequent.push(statement)
    }

    cases.push(
      parser.finishNode(
        {
          type: 'SwitchCase',
          test,
          consequent
        },
        tokenStart
      )
    )
  }

  consume(parser, context | Context.AllowRegExp, Token.RightBrace)
  return parser.finishNode(
    {
      type: 'SwitchStatement',
      discriminant,
      cases
    },
    start
  )
}

function parseWhileStatement (parser, context, scope, privateScope, labels) {
  const start = parser.tokenStart

  nextToken(parser, context)
  consume(parser, context | Context.AllowRegExp, Token.LeftParen)
  const test = parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)
  consume(parser, context | Context.AllowRegExp, Token.RightParen)
  const body = parseIterationStatementBody(parser, context, scope, privateScope, labels)
  return parser.finishNode(
    {
      type: 'WhileStatement',
      test,
      body
    },
    start
  )
}

function parseIterationStatementBody (parser, context, scope, privateScope, labels) {
  return parseStatement(
    parser,
    ((context | Context.DisallowIn) ^ Context.DisallowIn) | Context.InIteration,
    scope,
    privateScope,
    { loop: 1, parent: labels },
    0
  )
}

function parseContinueStatement (parser, context, labels) {
  if ((context & Context.InIteration) === 0) parser.report(Errors.IllegalContinue)

  const start = parser.tokenStart

  nextToken(parser, context | Context.AllowRegExp)
  let label = null
  if ((parser.flags & Flags.NewLine) === 0 && parser.getToken() & Token.IsIdentifier) {
    const { tokenValue } = parser
    if (!isValidLabel(parser, labels, tokenValue, 1))
      parser.report(Errors.UnknownLabel, tokenValue)
    label = parseIdentifier(parser, context | Context.AllowRegExp)
  }
  matchOrInsertSemicolon(parser, context | Context.AllowRegExp)
  return parser.finishNode(
    {
      type: 'ContinueStatement',
      label
    },
    start
  )
}

function parseBreakStatement (parser, context, labels) {
  const start = parser.tokenStart

  nextToken(parser, context | Context.AllowRegExp)
  let label = null
  if ((parser.flags & Flags.NewLine) === 0 && parser.getToken() & Token.IsIdentifier) {
    const { tokenValue } = parser
    if (!isValidLabel(parser, labels, tokenValue, 0))
      parser.report(Errors.UnknownLabel, tokenValue)
    label = parseIdentifier(parser, context | Context.AllowRegExp)
  } else if ((context & (Context.InSwitch | Context.InIteration)) === 0) {
    parser.report(Errors.IllegalBreak)
  }

  matchOrInsertSemicolon(parser, context | Context.AllowRegExp)
  return parser.finishNode(
    {
      type: 'BreakStatement',
      label
    },
    start
  )
}

function parseWithStatement (parser, context, scope, privateScope, labels) {
  const start = parser.tokenStart

  nextToken(parser, context)

  if (context & Context.Strict) parser.report(Errors.StrictWith)

  consume(parser, context | Context.AllowRegExp, Token.LeftParen)
  const object = parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)
  consume(parser, context | Context.AllowRegExp, Token.RightParen)
  const body = parseStatement(parser, context, scope, privateScope, { parent: labels }, 0, Origin.BlockStatement)
  return parser.finishNode(
    {
      type: 'WithStatement',
      object,
      body
    },
    start
  )
}

function parseDebuggerStatement (parser, context) {
  const start = parser.tokenStart

  nextToken(parser, context | Context.AllowRegExp)
  matchOrInsertSemicolon(parser, context | Context.AllowRegExp)
  return parser.finishNode(
    {
      type: 'DebuggerStatement'
    },
    start
  )
}

function parseTryStatement (parser, context, scope, privateScope, labels) {
  const start = parser.tokenStart

  nextToken(parser, context | Context.AllowRegExp)

  const firstScope = scope?.createChildScope(ScopeKind.TryStatement)

  const block = parseBlock(parser, context, firstScope, privateScope, { parent: labels })
  const { tokenStart } = parser
  const handler = consumeOpt(parser, context | Context.AllowRegExp, Token.CatchKeyword)
    ? parseCatchBlock(parser, context, scope, privateScope, labels, tokenStart)
    : null

  let finalizer = null

  if (parser.getToken() === Token.FinallyKeyword) {
    nextToken(parser, context | Context.AllowRegExp)
    const finalizerScope = scope?.createChildScope(ScopeKind.CatchStatement)
    const block = parseBlock(parser, context, finalizerScope, privateScope, { parent: labels })
    finalizer = block
  }

  if (!handler && !finalizer) {
    parser.report(Errors.NoCatchOrFinally)
  }

  return parser.finishNode(
    {
      type: 'TryStatement',
      block,
      handler,
      finalizer
    },
    start
  )
}

function parseCatchBlock (parser, context, scope, privateScope, labels, start) {
  let param = null

  if (consumeOpt(parser, context, Token.LeftParen)) {
    scope = scope?.createChildScope(ScopeKind.CatchStatement)

    param = parseBindingPattern(
      parser,
      context,
      scope,
      privateScope,
      (parser.getToken() & Token.IsPatternStart) === Token.IsPatternStart
        ? BindingKind.CatchPattern
        : BindingKind.CatchIdentifier
    )

    if (parser.getToken() === Token.Comma) {
      parser.report(Errors.InvalidCatchParams)
    } else if (parser.getToken() === Token.Assign) {
      parser.report(Errors.InvalidCatchParamDefault)
    }

    consume(parser, context | Context.AllowRegExp, Token.RightParen)
  }

  const additionalScope = scope?.createChildScope(ScopeKind.CatchBlock)

  const body = parseBlock(parser, context, additionalScope, privateScope, { parent: labels })

  return parser.finishNode(
    {
      type: 'CatchClause',
      param,
      body
    },
    start
  )
}

function parseStaticBlock (parser, context, scope, privateScope, start) {
  scope = scope ? parser.createScope(ScopeKind.FunctionRoot).createChildScope(ScopeKind.FunctionBody) : void 0

  const ctorContext =
    Context.SuperCall |
    Context.InReturnContext |
    Context.InYieldContext |
    Context.InSwitch |
    Context.InIteration |
    Context.InMethodOrFunction |
    Context.InGlobal

  context =
    ((context | ctorContext) ^ ctorContext) |
    Context.SuperProperty |
    Context.InAwaitContext |
    Context.InStaticBlock |
    Context.AllowNewTarget

  const body = []

  consume(parser, context | Context.AllowRegExp, Token.LeftBrace)
  while (parser.getToken() !== Token.RightBrace) {
    body.push(parseStatementListItem(parser, context, scope, privateScope, {}, Origin.TopLevel))
  }
  consume(parser, context | Context.AllowRegExp, Token.RightBrace)

  return parser.finishNode({ type: 'StaticBlock', body }, start)
}

function parseDoWhileStatement (parser, context, scope, privateScope, labels) {
  const start = parser.tokenStart

  nextToken(parser, context | Context.AllowRegExp)
  const body = parseIterationStatementBody(parser, context, scope, privateScope, labels)
  consume(parser, context, Token.WhileKeyword)
  consume(parser, context | Context.AllowRegExp, Token.LeftParen)
  const test = parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)
  consume(parser, context | Context.AllowRegExp, Token.RightParen)
  if (!consumeOpt(parser, context | Context.AllowRegExp, Token.Semicolon)) {
    parser.options.onInsertedSemicolon?.(parser.startIndex)
  }
  return parser.finishNode(
    {
      type: 'DoWhileStatement',
      body,
      test
    },
    start
  )
}

function parseLetIdentOrVarDeclarationStatement (parser, context, scope, privateScope, labels, origin) {
  const { tokenValue, tokenStart, currentLocation } = parser
  const token = parser.getToken()
  let expr = parseIdentifier(parser, context)

  if (
    parser.getToken() & (Token.IsIdentifier | Token.IsPatternStart) &&
    (parser.getToken() & Token.Reserved) !== Token.Reserved
  ) {
    const declarations = parseVariableDeclarationList(parser, context, scope, privateScope, BindingKind.Let)

    matchOrInsertSemicolon(parser, context | Context.AllowRegExp)

    return parser.finishNode(
      {
        type: 'VariableDeclaration',
        kind: 'let',
        declarations
      },
      tokenStart
    )
  }
  parser.assignable = AssignmentTargetKind.Simple

  if (context & Context.Strict) parser.report(Errors.UnexpectedLetStrictReserved)

  if (parser.getToken() === Token.Colon) {
    return parseLabelledStatement(
      parser,
      context,
      scope,
      privateScope,
      labels,
      tokenValue,
      expr,
      token,
      1,
      tokenStart,
      origin
    )
  }

  if (parser.getToken() === Token.Arrow) {
    let scope = void 0

    if (parser.options.lexical)
      scope = createArrowHeadParsingScope(parser, context, tokenValue, tokenStart, currentLocation)

    parser.flags = (parser.flags | Flags.NonSimpleParameterList) ^ Flags.NonSimpleParameterList
    parser.flags |= Flags.HasStrictReserved
    parser.strictReservedRange ??= [tokenStart, currentLocation]

    expr = parseArrowFunctionExpression(parser, context, scope, privateScope, [expr], 0, tokenStart)
  } else {
    expr = parseMemberOrUpdateExpression(parser, context, privateScope, expr, 0, 0, tokenStart)

    expr = parseAssignmentExpression(parser, context, privateScope, 0, 0, tokenStart, expr)
  }

  if (parser.getToken() === Token.Comma) {
    expr = parseSequenceExpression(parser, context, privateScope, 0, tokenStart, expr)
  }

  return parseExpressionStatement(parser, context, expr, tokenStart)
}

function nextTokenIsUsingOnSameLine (parser) {
  const { index: parserIndex, source } = parser
  let index = parserIndex

  while (index < parser.end) {
    const char = source.charCodeAt(index)

    if (char === 0x0a || char === 0x0d || char === 0x2028 || char === 0x2029) return false

    if (/\s/u.test(source[index])) {
      index++
      continue
    }

    if (char === 0x2f && source.charCodeAt(index + 1) === 0x2a) {
      index += 2
      while (index < parser.end) {
        const commentChar = source.charCodeAt(index)
        if (commentChar === 0x0a || commentChar === 0x0d || commentChar === 0x2028 || commentChar === 0x2029) {
          return false
        }
        if (commentChar === 0x2a && source.charCodeAt(index + 1) === 0x2f) {
          index += 2
          break
        }
        index++
      }
      continue
    }

    break
  }

  if (source.slice(index, index + 5) !== 'using') return false

  const following = source.codePointAt(index + 5)
  return following === undefined || (following !== 0x5c && !isIdentifierPart(following))
}

function isResourceBindingStart (token) {
  return (
    ((token & Token.IsIdentifier) === Token.IsIdentifier || (token & Token.FutureReserved) === Token.FutureReserved) &&
    (token & Token.Reserved) !== Token.Reserved
  )
}

function parseUsingDeclarationOrExpressionStatement (parser, context, scope, privateScope, labels, origin) {
  const { tokenStart, tokenValue, currentLocation } = parser
  const token = parser.getToken()
  const expression = parseIdentifier(parser, context)

  if ((parser.flags & Flags.NewLine) === 0 && isResourceBindingStart(parser.getToken())) {
    if (
      origin & Origin.TopLevel &&
      context & Context.InGlobal &&
      (context & Context.Module) === 0 &&
      (context & Context.InReturnContext) === 0
    ) {
      parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
    }

    return parseLexicalDeclaration(
      parser,
      context,
      scope,
      privateScope,
      BindingKind.Const,
      origin,
      'using',
      tokenStart,
      1
    )
  }

  parser.assignable = AssignmentTargetKind.Simple

  if (parser.getToken() === Token.Arrow) {
    let arrowScope = void 0

    if (parser.options.lexical)
      arrowScope = createArrowHeadParsingScope(parser, context, tokenValue, tokenStart, currentLocation)

    parser.flags = (parser.flags | Flags.NonSimpleParameterList) ^ Flags.NonSimpleParameterList

    const arrow = parseArrowFunctionExpression(
      parser,
      context,
      arrowScope,
      privateScope,
      [expression],
      0,
      tokenStart
    )

    return parseExpressionStatement(parser, context, arrow, tokenStart)
  }

  return finishExpressionOrLabelledStatement(
    parser,
    context,
    scope,
    privateScope,
    labels,
    1,
    expression,
    token,
    tokenValue,
    tokenStart,
    origin
  )
}

function parseAwaitUsingDeclarationOrExpressionStatement (parser, context, scope, privateScope, labels, origin) {
  const start = parser.tokenStart

  if (context & Context.InStaticBlock) parser.report(Errors.InvalidAwaitInStaticBlock)

  nextToken(parser, context | Context.AllowRegExp)

  let argument

  if ((parser.flags & Flags.NewLine) === 0 && parser.getToken() === Token.UsingKeyword) {
    const usingStart = parser.tokenStart
    const usingIdentifier = parseIdentifier(parser, context)

    if ((parser.flags & Flags.NewLine) === 0 && isResourceBindingStart(parser.getToken())) {
      return parseLexicalDeclaration(
        parser,
        context,
        scope,
        privateScope,
        BindingKind.Const,
        origin,
        'await using',
        start,
        1
      )
    }

    argument = parseMemberOrUpdateExpression(parser, context, privateScope, usingIdentifier, 0, 0, usingStart)
  } else {
    argument = parseLeftHandSideExpression(parser, context, privateScope, 0, 0, 1)
  }

  if (parser.getToken() === Token.Exponentiation) parser.report(Errors.InvalidExponentiationLHS)

  parser.assignable = AssignmentTargetKind.Invalid
  const expression = parser.finishNode(
    {
      type: 'AwaitExpression',
      argument
    },
    start
  )

  return finishExpressionOrLabelledStatement(
    parser,
    context,
    scope,
    privateScope,
    labels,
    0,
    expression,
    Token.EOF,
    '',
    start,
    origin
  )
}

function parseLexicalDeclaration (
  parser,
  context,
  scope,
  privateScope,
  kind,
  origin = Origin.None,
  declarationKind,
  declarationStart = parser.tokenStart,
  keywordConsumed = 0
) {
  const start = declarationStart

  if (!keywordConsumed) nextToken(parser, context)

  const declarations = parseVariableDeclarationList(
    parser,
    context,
    scope,
    privateScope,
    kind,
    origin,
    declarationKind
  )

  matchOrInsertSemicolon(parser, context | Context.AllowRegExp)

  return parser.finishNode(
    {
      type: 'VariableDeclaration',
      kind: declarationKind ?? (kind & BindingKind.Let ? 'let' : 'const'),
      declarations
    },
    start
  )
}

function parseVariableStatement (parser, context, scope, privateScope, origin = Origin.None) {
  const start = parser.tokenStart

  nextToken(parser, context)
  const declarations = parseVariableDeclarationList(parser, context, scope, privateScope, BindingKind.Variable, origin)

  matchOrInsertSemicolon(parser, context | Context.AllowRegExp)
  return parser.finishNode(
    {
      type: 'VariableDeclaration',
      kind: 'var',
      declarations
    },
    start
  )
}

function parseVariableDeclarationList (parser, context, scope, privateScope, kind, origin = Origin.None, declarationKind) {
  let bindingCount = 1
  const firstDeclaration = parseVariableDeclaration(
    parser,
    context,
    scope,
    privateScope,
    kind,
    origin,
    declarationKind
  )
  const list = [firstDeclaration]
  const resourceNames =
    declarationKind && parser.options.lexical ? new Set([(firstDeclaration.id).name]) : undefined
  while (consumeOpt(parser, context, Token.Comma)) {
    bindingCount++
    const declaration = parseVariableDeclaration(parser, context, scope, privateScope, kind, origin, declarationKind)
    if (resourceNames) {
      const { name } = declaration.id
      if (resourceNames.has(name)) parser.report(Errors.DuplicateBinding, name)
      resourceNames.add(name)
    }
    list.push(declaration)
  }

  if (bindingCount > 1 && origin & Origin.ForStatement && parser.getToken() & Token.IsInOrOf) {
    parser.report(Errors.ForInOfLoopMultiBindings, KeywordDescTable[parser.getToken() & Token.Type])
  }
  return list
}

function parseVariableDeclaration (parser, context, scope, privateScope, kind, origin, declarationKind) {
  const { tokenStart } = parser
  const token = parser.getToken()

  let init = null

  if (declarationKind && (token & Token.IsPatternStart) === Token.IsPatternStart) {
    parser.report(Errors.InvalidBindingDestruct)
  }

  const id = parseBindingPattern(parser, context, scope, privateScope, kind, origin)

  if (parser.getToken() === Token.Assign) {
    nextToken(parser, context | Context.AllowRegExp)
    init = parseExpression(parser, context, privateScope, 1, 0, parser.tokenStart, origin)
    if (origin & Origin.ForStatement) {
      if (
        parser.getToken() === Token.OfKeyword ||
        (parser.getToken() === Token.InKeyword &&
          (token & Token.IsPatternStart ||
            (kind & BindingKind.Variable) === 0 ||
            context & Context.Strict ||
            !parser.options.webcompat))
      ) {
        throw new ParseError(
          tokenStart,
          parser.currentLocation,
          Errors.ForInOfLoopInitializer,
          parser.getToken() === Token.OfKeyword ? 'of' : 'in'
        )
      }
    }
  } else if (
    (kind & BindingKind.Const || (token & Token.IsPatternStart) > 0) &&
    !(origin & Origin.ForStatement && (parser.getToken() & Token.IsInOrOf) === Token.IsInOrOf)
  ) {
    parser.report(
      Errors.DeclarationMissingInitializer,
      declarationKind ?? (kind & BindingKind.Const ? 'const' : 'destructuring')
    )
  }

  return parser.finishNode(
    {
      type: 'VariableDeclarator',
      id,
      init
    },
    tokenStart
  )
}

function parseForStatement (parser, context, scope, privateScope, labels) {
  const start = parser.tokenStart

  nextToken(parser, context)

  if (context & Context.InStaticBlock && parser.getToken() === Token.AwaitKeyword) {
    parser.report(Errors.InvalidAwaitInStaticBlock)
  }

  const forAwait =
    ((context & Context.InAwaitContext) > 0 || ((context & Context.Module) > 0 && (context & Context.InGlobal) > 0)) &&
    consumeOpt(parser, context, Token.AwaitKeyword)

  consume(parser, context | Context.AllowRegExp, Token.LeftParen)

  scope = scope?.createChildScope(ScopeKind.ForStatement)

  let test = null
  let update = null
  let destructible = DestructuringKind.None
  let init = null
  let isVarDecl =
    parser.getToken() === Token.VarKeyword ||
    parser.getToken() === Token.LetKeyword ||
    parser.getToken() === Token.ConstKeyword ||
    parser.getToken() === Token.UsingKeyword
  let resourceDeclarationKind
  let consumedForOfDelimiter = false
  let right

  const { tokenStart } = parser
  const token = parser.getToken()

  if (isVarDecl) {
    if (token === Token.LetKeyword) {
      init = parseIdentifier(parser, context)
      if (
        parser.getToken() & (Token.IsIdentifier | Token.IsPatternStart) &&
        (parser.getToken() & Token.Reserved) !== Token.Reserved
      ) {
        init = parser.finishNode(
          {
            type: 'VariableDeclaration',
            kind: 'let',
            declarations: parseVariableDeclarationList(
              parser,
              context | Context.DisallowIn,
              scope,
              privateScope,
              BindingKind.Let,
              Origin.ForStatement
            )
          },
          tokenStart
        )

        parser.assignable = AssignmentTargetKind.Simple
      } else if (context & Context.Strict) {
        parser.report(Errors.DisallowedLetInStrict)
      } else {
        isVarDecl = false
        parser.assignable = AssignmentTargetKind.Simple
        init = parseMemberOrUpdateExpression(parser, context, privateScope, init, 0, 0, tokenStart)

        if (parser.getToken() === Token.OfKeyword) parser.report(Errors.ForOfLet)
      }
    } else if (token === Token.UsingKeyword) {
      const usingIdentifier = parseIdentifier(parser, context)

      if ((parser.flags & Flags.NewLine) !== 0 || !isResourceBindingStart(parser.getToken())) {
        isVarDecl = false
        parser.assignable = AssignmentTargetKind.Simple
        init = parseMemberOrUpdateExpression(parser, context, privateScope, usingIdentifier, 0, 0, tokenStart)
      } else if (parser.getToken() === Token.OfKeyword) {
        const ofStart = parser.tokenStart
        const ofEnd = parser.currentLocation
        const ofToken = parser.getToken()
        const ofValue = parser.tokenValue
        const ofIdentifier = parseIdentifier(parser, context)

        if (
          parser.getToken() !== Token.Assign &&
          parser.getToken() !== Token.InKeyword &&
          parser.getToken() !== Token.Semicolon &&
          parser.getToken() !== Token.Comma
        ) {
          isVarDecl = false
          consumedForOfDelimiter = true
          parser.assignable = AssignmentTargetKind.Simple
          init = usingIdentifier
        } else {
          resourceDeclarationKind = 'using'
          validateBindingIdentifier(parser, context, BindingKind.Const, ofToken, 0)
          scope?.addBlockName(context, ofValue, BindingKind.Const, ofStart, ofEnd, Origin.ForStatement)

          let declarationInitializer = null
          if (parser.getToken() === Token.Assign) {
            nextToken(parser, context | Context.AllowRegExp)
            declarationInitializer = parseExpression(
              parser,
              context | Context.DisallowIn,
              privateScope,
              1,
              0,
              parser.tokenStart
            )

            if ((parser.getToken() & Token.IsInOrOf) === Token.IsInOrOf) {
              throw new ParseError(
                ofStart,
                parser.currentLocation,
                Errors.ForInOfLoopInitializer,
                parser.getToken() === Token.OfKeyword ? 'of' : 'in'
              )
            }
          } else if (parser.getToken() !== Token.InKeyword) {
            parser.report(Errors.DeclarationMissingInitializer, resourceDeclarationKind)
          }

          const declarations = [
            parser.finishNode(
              {
                type: 'VariableDeclarator',
                id: ofIdentifier,
                init: declarationInitializer
              },
              ofStart
            )
          ]
          const resourceNames = parser.options.lexical ? new Set([ofValue]) : undefined

          while (consumeOpt(parser, context | Context.DisallowIn, Token.Comma)) {
            const declaration = parseVariableDeclaration(
              parser,
              context | Context.DisallowIn,
              scope,
              privateScope,
              BindingKind.Const,
              Origin.ForStatement,
              resourceDeclarationKind
            )
            if (resourceNames) {
              const { name } = declaration.id
              if (resourceNames.has(name)) parser.report(Errors.DuplicateBinding, name)
              resourceNames.add(name)
            }
            declarations.push(declaration)
          }

          if (declarations.length > 1 && parser.getToken() & Token.IsInOrOf) {
            parser.report(Errors.ForInOfLoopMultiBindings, KeywordDescTable[parser.getToken() & Token.Type])
          }

          init = parser.finishNode(
            {
              type: 'VariableDeclaration',
              kind: resourceDeclarationKind,
              declarations
            },
            tokenStart
          )
          parser.assignable = AssignmentTargetKind.Simple
        }
      } else {
        resourceDeclarationKind = 'using'
        init = parser.finishNode(
          {
            type: 'VariableDeclaration',
            kind: resourceDeclarationKind,
            declarations: parseVariableDeclarationList(
              parser,
              context | Context.DisallowIn,
              scope,
              privateScope,
              BindingKind.Const,
              Origin.ForStatement,
              resourceDeclarationKind
            )
          },
          tokenStart
        )
        parser.assignable = AssignmentTargetKind.Simple
      }
    } else {
      nextToken(parser, context)

      init = parser.finishNode(
        token === Token.VarKeyword
          ? {
              type: 'VariableDeclaration',
              kind: 'var',
              declarations: parseVariableDeclarationList(
                parser,
                context | Context.DisallowIn,
                scope,
                privateScope,
                BindingKind.Variable,
                Origin.ForStatement
              )
            }
          : {
              type: 'VariableDeclaration',
              kind: 'const',
              declarations: parseVariableDeclarationList(
                parser,
                context | Context.DisallowIn,
                scope,
                privateScope,
                BindingKind.Const,
                Origin.ForStatement
              )
            },
        tokenStart
      )

      parser.assignable = AssignmentTargetKind.Simple
    }
  } else if (
    token === Token.AwaitKeyword &&
    (context & Context.InAwaitContext || (context & Context.Module && context & Context.InGlobal))
  ) {
    if (context & Context.InStaticBlock) parser.report(Errors.InvalidAwaitInStaticBlock)

    nextToken(parser, context | Context.AllowRegExp)
    let awaitArgument

    if ((parser.flags & Flags.NewLine) === 0 && parser.getToken() === Token.UsingKeyword) {
      const usingStart = parser.tokenStart
      const usingIdentifier = parseIdentifier(parser, context)

      if ((parser.flags & Flags.NewLine) === 0 && isResourceBindingStart(parser.getToken())) {
        resourceDeclarationKind = 'await using'
        isVarDecl = true
        init = parser.finishNode(
          {
            type: 'VariableDeclaration',
            kind: resourceDeclarationKind,
            declarations: parseVariableDeclarationList(
              parser,
              context | Context.DisallowIn,
              scope,
              privateScope,
              BindingKind.Const,
              Origin.ForStatement,
              resourceDeclarationKind
            )
          },
          tokenStart
        )
        parser.assignable = AssignmentTargetKind.Simple
      } else {
        awaitArgument = parseMemberOrUpdateExpression(parser, context, privateScope, usingIdentifier, 0, 0, usingStart)
      }
    } else {
      awaitArgument = parseLeftHandSideExpression(parser, context, privateScope, 0, 0, 1)
    }

    if (!isVarDecl) {
      if (parser.getToken() === Token.Exponentiation) parser.report(Errors.InvalidExponentiationLHS)
      parser.assignable = AssignmentTargetKind.Invalid
      init = parser.finishNode(
        {
          type: 'AwaitExpression',
          argument: awaitArgument
        },
        tokenStart
      )
    }
  } else if (forAwait && token === Token.AsyncKeyword) {
    const asyncIdentifier = parseIdentifier(parser, context)

    parser.assignable = AssignmentTargetKind.Simple
    init = parseMemberOrUpdateExpression(
      parser,
      context | Context.DisallowIn,
      privateScope,
      asyncIdentifier,
      0,
      0,
      tokenStart
    )
  } else if (token === Token.Semicolon) {
    if (forAwait) parser.report(Errors.InvalidForAwait)
  } else if ((token & Token.IsPatternStart) === Token.IsPatternStart) {
    const patternStart = parser.tokenStart
    init =
      token === Token.LeftBrace
        ? parseObjectLiteralOrPattern(
            parser,
            context,
            void 0,
            privateScope,
            1,
            0,
            0,
            BindingKind.Empty,
            Origin.ForStatement
          )
        : parseArrayExpressionOrPattern(
            parser,
            context,
            void 0,
            privateScope,
            1,
            0,
            0,
            BindingKind.Empty,
            Origin.ForStatement
          )

    destructible = parser.destructible

    parser.assignable =
      destructible & DestructuringKind.CannotDestruct ? AssignmentTargetKind.Invalid : AssignmentTargetKind.Simple

    const pattern = init

    init = parseMemberOrUpdateExpression(
      parser,
      context | Context.DisallowIn,
      privateScope,
      init,
      0,
      0,
      patternStart
    )

    const isTarget = init === pattern && (parser.getToken() & Token.IsInOrOf || parser.getToken() === Token.Assign)

    if (destructible & DestructuringKind.SeenProto && !isTarget) parser.report(Errors.DuplicateProto)

    if (init !== pattern && destructible & DestructuringKind.HasToDestruct) {
      parser.report(Errors.InvalidShorthandPropInit)
    }
  } else {
    init = parseLeftHandSideExpression(parser, context | Context.DisallowIn, privateScope, 1, 0, 1)
  }

  if (consumedForOfDelimiter || (parser.getToken() & Token.IsInOrOf) === Token.IsInOrOf) {
    if (consumedForOfDelimiter || parser.getToken() === Token.OfKeyword) {
      if (parser.assignable & AssignmentTargetKind.Invalid)
        parser.report(Errors.CantAssignToInOfForLoop, forAwait ? 'await' : 'of')

      if (!forAwait && token === Token.AsyncKeyword && init.type === 'Identifier') parser.report(Errors.ForOfAsync)

      reinterpretToPattern(parser, init)
      if (!consumedForOfDelimiter) nextToken(parser, context | Context.AllowRegExp)

      right = parseExpression(parser, context, privateScope, 1, 0, parser.tokenStart)

      consume(parser, context | Context.AllowRegExp, Token.RightParen)

      const body = parseIterationStatementBody(parser, context, scope, privateScope, labels)

      return parser.finishNode(
        {
          type: 'ForOfStatement',
          left: init,
          right,
          body,
          await: forAwait
        },
        start
      )
    }

    if (resourceDeclarationKind) parser.report(Errors.UnexpectedToken, 'in')
    if (parser.assignable & AssignmentTargetKind.Invalid) parser.report(Errors.CantAssignToInOfForLoop, 'in')

    reinterpretToPattern(parser, init)
    nextToken(parser, context | Context.AllowRegExp)

    if (forAwait) parser.report(Errors.InvalidForAwait)

    right = parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)

    consume(parser, context | Context.AllowRegExp, Token.RightParen)
    const body = parseIterationStatementBody(parser, context, scope, privateScope, labels)

    return parser.finishNode(
      {
        type: 'ForInStatement',
        body,
        left: init,
        right
      },
      start
    )
  }

  if (forAwait) parser.report(Errors.InvalidForAwait)

  if (!isVarDecl) {
    if (destructible & DestructuringKind.HasToDestruct && parser.getToken() !== Token.Assign) {
      parser.report(Errors.CantAssignToInOfForLoop, 'loop')
    }

    init = parseAssignmentExpression(parser, context | Context.DisallowIn, privateScope, 0, 0, tokenStart, init)
  }

  if (parser.getToken() === Token.Comma)
    init = parseSequenceExpression(parser, context | Context.DisallowIn, privateScope, 0, tokenStart, init)

  consume(parser, context | Context.AllowRegExp, Token.Semicolon)

  if (parser.getToken() !== Token.Semicolon)
    test = parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)

  consume(parser, context | Context.AllowRegExp, Token.Semicolon)

  if (parser.getToken() !== Token.RightParen)
    update = parseExpressions(parser, context, privateScope, 0, 1, parser.tokenStart)

  consume(parser, context | Context.AllowRegExp, Token.RightParen)

  const body = parseIterationStatementBody(parser, context, scope, privateScope, labels)

  return parser.finishNode(
    {
      type: 'ForStatement',
      init,
      test,
      update,
      body
    },
    start
  )
}

function parseRestrictedIdentifier (parser, context, scope) {
  if (!isValidIdentifier(context, parser.getToken())) parser.report(Errors.UnexpectedStrictReserved)
  if ((parser.getToken() & Token.IsEvalOrArguments) === Token.IsEvalOrArguments)
    parser.report(Errors.StrictEvalArguments)
  validateBindingIdentifier(parser, context, BindingKind.Let, parser.getToken(), 0)
  scope?.addBlockName(context, parser.tokenValue, BindingKind.Let, parser.tokenStart, parser.currentLocation)
  return parseIdentifier(parser, context)
}

function parseImportDeclaration (parser, context, scope) {
  const start = parser.tokenStart

  nextToken(parser, context)

  let source
  let sourceParsed = false
  let phase = null

  const { tokenStart } = parser

  let specifiers = []

  if (parser.getToken() === Token.StringLiteral) {
    source = parseLiteral(parser, context)
  } else {
    if (parser.getToken() & Token.IsIdentifier) {
      const token = parser.getToken()
      const { tokenValue, tokenStart: start, currentLocation } = parser
      const isPhaseDefer =
        parser.features & Features.ImportDefer && (token & Token.IsEscaped) === 0 && tokenValue == 'defer'
      const isPhaseSource =
        parser.features & Features.ImportSource && (token & Token.IsEscaped) === 0 && tokenValue == 'source'

      if (isPhaseDefer || isPhaseSource) {
        const phaseOrLocal = parseIdentifier(parser, context)
        const phaseOrLocalEnd = parser.startPosition

        if (tokenValue === 'defer') {
          if (parser.getToken() === Token.Multiply) {
            phase = 'defer'
            specifiers = [parseImportNamespaceSpecifier(parser, context, scope)]
          } else if (parser.getToken() === Token.FromKeyword || parser.getToken() === Token.Comma) {
            scope?.addBlockName(context, tokenValue, BindingKind.Let, start, currentLocation)
            specifiers = [
              parser.finishNode(
                {
                  type: 'ImportDefaultSpecifier',
                  local: phaseOrLocal
                },
                tokenStart
              )
            ]
          } else {
            parser.report(Errors.InvalidDeferImport)
          }
        } else if (parser.getToken() === Token.FromKeyword) {
          const fromToken = parser.getToken()
          const fromStart = parser.tokenStart
          const fromEnd = parser.currentLocation
          const fromLocal = parseIdentifier(parser, context)

          if (parser.getToken() === Token.FromKeyword) {
            validateBindingIdentifier(parser, context, BindingKind.Const, fromToken, 0)
            scope?.addBlockName(context, fromLocal.name, BindingKind.Let, fromStart, fromEnd)
            phase = 'source'
            specifiers = [
              parser.finishNode(
                {
                  type: 'ImportDefaultSpecifier',
                  local: fromLocal
                },
                fromStart
              )
            ]
          } else {
            scope?.addBlockName(context, tokenValue, BindingKind.Let, start, currentLocation)
            specifiers = [
              parser.finishNode(
                {
                  type: 'ImportDefaultSpecifier',
                  local: phaseOrLocal
                },
                tokenStart,
                phaseOrLocalEnd
              )
            ]
            if (parser.getToken() !== Token.StringLiteral) parser.report(Errors.InvalidExportImportSource, 'Import')
            source = parseLiteral(parser, context)
            sourceParsed = true
          }
        } else if (parser.getToken() & Token.IsIdentifier) {
          phase = 'source'
          const localStart = parser.tokenStart
          const local = parseRestrictedIdentifier(parser, context, scope)
          specifiers = [
            parser.finishNode(
              {
                type: 'ImportDefaultSpecifier',
                local
              },
              localStart
            )
          ]
        } else if (parser.getToken() === Token.Comma) {
          scope?.addBlockName(context, tokenValue, BindingKind.Let, start, currentLocation)
          specifiers = [
            parser.finishNode(
              {
                type: 'ImportDefaultSpecifier',
                local: phaseOrLocal
              },
              tokenStart
            )
          ]
        } else {
          parser.report(Errors.InvalidSourceImport)
        }
      } else {
        const local = parseRestrictedIdentifier(parser, context, scope)
        specifiers = [
          parser.finishNode(
            {
              type: 'ImportDefaultSpecifier',
              local
            },
            tokenStart
          )
        ]
      }

      if (phase === null && !sourceParsed && consumeOpt(parser, context, Token.Comma)) {
        switch (parser.getToken()) {
          case Token.Multiply:
            specifiers.push(parseImportNamespaceSpecifier(parser, context, scope))
            break

          case Token.LeftBrace:
            parseImportSpecifierOrNamedImports(parser, context, scope, specifiers)
            break

          default:
            parser.report(Errors.InvalidDefaultImport)
        }
      }
    } else {
      switch (parser.getToken()) {
        case Token.Multiply:
          specifiers = [parseImportNamespaceSpecifier(parser, context, scope)]
          break
        case Token.LeftBrace:
          parseImportSpecifierOrNamedImports(parser, context, scope, specifiers)
          break
        case Token.LeftParen:
          return parseImportCallDeclaration(parser, context, undefined, start)
        case Token.Period:
          return parseImportMetaDeclaration(parser, context, start)
        default:
          parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
      }
    }

    if (!sourceParsed) source = parseModuleSpecifier(parser, context)
  }

  const attributes = parseImportAttributes(parser, context)

  const node = {
    type: 'ImportDeclaration',
    specifiers,
    source,
    attributes,
    ...(parser.features & Features.ImportDefer || parser.features & Features.ImportSource ? { phase } : null)
  }

  matchOrInsertSemicolon(parser, context | Context.AllowRegExp)

  return parser.finishNode(node, start)
}

function parseImportNamespaceSpecifier (parser, context, scope) {
  const { tokenStart } = parser

  nextToken(parser, context)
  consume(parser, context, Token.AsKeyword)

  if ((parser.getToken() & Token.IsStringOrNumber) === Token.IsStringOrNumber) {
    throw new ParseError(
      tokenStart,
      parser.currentLocation,
      Errors.UnexpectedToken,
      KeywordDescTable[parser.getToken() & Token.Type]
    )
  }

  return parser.finishNode(
    {
      type: 'ImportNamespaceSpecifier',
      local: parseRestrictedIdentifier(parser, context, scope)
    },
    tokenStart
  )
}

function parseModuleSpecifier (parser, context) {
  consume(parser, context, Token.FromKeyword)
  if (parser.getToken() !== Token.StringLiteral) parser.report(Errors.InvalidExportImportSource, 'Import')

  return parseLiteral(parser, context)
}

function parseImportSpecifierOrNamedImports (parser, context, scope, specifiers) {
  nextToken(parser, context)

  while (parser.getToken() & Token.IsIdentifier || parser.getToken() === Token.StringLiteral) {
    let { tokenValue, tokenStart, currentLocation } = parser
    const start = tokenStart
    const token = parser.getToken()
    const imported = parseModuleExportName(parser, context)
    let local

    if (consumeOpt(parser, context, Token.AsKeyword)) {
      if (
        (parser.getToken() & Token.IsStringOrNumber) === Token.IsStringOrNumber ||
        parser.getToken() === Token.Comma
      ) {
        parser.report(Errors.InvalidKeywordAsAlias)
      } else {
        validateBindingIdentifier(parser, context, BindingKind.Const, parser.getToken(), 0)
      }
      tokenValue = parser.tokenValue
      tokenStart = parser.tokenStart
      currentLocation = parser.currentLocation
      local = parseIdentifier(parser, context)
    } else if (imported.type === 'Identifier') {
      validateBindingIdentifier(parser, context, BindingKind.Const, token, 0)
      local = parser.cloneIdentifier(imported)
    } else {
      parser.report(Errors.ExpectedToken, KeywordDescTable[Token.AsKeyword & Token.Type])
    }

    scope?.addBlockName(context, tokenValue, BindingKind.Let, tokenStart, currentLocation)

    specifiers.push(
      parser.finishNode(
        {
          type: 'ImportSpecifier',
          local,
          imported
        },
        start
      )
    )

    if (parser.getToken() !== Token.RightBrace) consume(parser, context, Token.Comma)
  }

  consume(parser, context, Token.RightBrace)

  return specifiers
}

function parseImportMetaDeclaration (parser, context, start) {
  let expr = parseImportMetaExpression(
    parser,
    context,
    parser.finishNode(
      {
        type: 'Identifier',
        name: 'import'
      },
      start
    ),
    start
  )

  expr = parseMemberOrUpdateExpression(parser, context, undefined, expr, 0, 0, start)

  expr = parseAssignmentExpression(parser, context, undefined, 0, 0, start, expr)

  if (parser.getToken() === Token.Comma) {
    expr = parseSequenceExpression(parser, context, undefined, 0, start, expr)
  }

  return parseExpressionStatement(parser, context, expr, start)
}

function parseImportCallDeclaration (parser, context, privateScope, start) {
  let expr = parseImportExpression(parser, context, privateScope, 0, start)

  parser.assignable = AssignmentTargetKind.Invalid

  expr = parseMemberOrUpdateExpression(parser, context, privateScope, expr, 0, 0, start)

  expr = parseAssignmentExpression(parser, context, privateScope, 0, 0, start, expr)

  if (parser.getToken() === Token.Comma) {
    expr = parseSequenceExpression(parser, context, privateScope, 0, start, expr)
  }

  return parseExpressionStatement(parser, context, expr, start)
}

function parseExportDeclaration (parser, context, scope) {
  const start = parser.leadingDecorators.decorators.length ? parser.leadingDecorators.start : parser.tokenStart

  nextToken(parser, context | Context.AllowRegExp)

  const isDefaultExport = consumeOpt(parser, context | Context.AllowRegExp, Token.DefaultKeyword)

  if (parser.leadingDecorators.decorators.length && parser.getToken() !== Token.ClassKeyword) {
    parser.report(Errors.InvalidLeadingDecorator)
  }

  const specifiers = []

  let declaration = null
  let source = null
  let attributes = []

  if (isDefaultExport) {
    switch (parser.getToken()) {
      case Token.FunctionKeyword: {
        declaration = parseFunctionDeclaration(
          parser,
          context,
          scope,
          undefined,
          1,
          HoistedFunctionFlags.Hoisted,
          0,
          parser.tokenStart,
          Origin.TopLevel
        )
        break
      }
      case Token.Decorator:
        if (!(parser.features & Features.Decorators)) {
          parser.report(Errors.UnexpectedToken, '@')
        }
      case Token.ClassKeyword:
        declaration = parseClassDeclaration(parser, context, scope, undefined, HoistedClassFlags.Hoisted)
        break

      case Token.AsyncKeyword: {
        const { tokenStart } = parser

        declaration = parseIdentifier(parser, context)

        const { flags } = parser

        if ((flags & Flags.NewLine) === 0 && parser.getToken() === Token.FunctionKeyword) {
          declaration = parseFunctionDeclaration(
            parser,
            context,
            scope,
            undefined,
            1,
            HoistedFunctionFlags.Hoisted,
            1,
            tokenStart,
            Origin.TopLevel
          )
          break
        }

        if (parser.getToken() === Token.Arrow) {
          declaration = parseArrowFromIdentifier(
            parser,
            context & ~Context.InGlobal,
            undefined,
            'async',
            declaration,
            0,
            1,
            0,
            tokenStart
          )
        } else if ((flags & Flags.NewLine) === 0 && parser.getToken() === Token.LeftParen) {
          declaration = parseAsyncArrowOrCallExpression(
            parser,
            context,
            undefined,
            declaration,
            1,
            BindingKind.ArgumentList,
            flags,
            tokenStart
          )
          declaration = parseMemberOrUpdateExpression(parser, context, undefined, declaration, 0, 0, tokenStart)
          declaration = parseAssignmentExpression(parser, context, undefined, 0, 0, tokenStart, declaration)
        } else if ((flags & Flags.NewLine) === 0 && parser.getToken() & Token.IsIdentifier) {
          if (scope)
            scope = createArrowHeadParsingScope(
              parser,
              context,
              parser.tokenValue,
              parser.tokenStart,
              parser.currentLocation
            )

          declaration = parseIdentifier(parser, context)
          declaration = parseArrowFunctionExpression(parser, context, scope, undefined, [declaration], 1, tokenStart)
        } else {
          declaration = parseMemberOrUpdateExpression(parser, context, undefined, declaration, 0, 0, tokenStart)
          declaration = parseAssignmentExpression(parser, context, undefined, 0, 0, tokenStart, declaration)
        }

        matchOrInsertSemicolon(parser, context | Context.AllowRegExp)
        break
      }

      default:
        declaration = parseExpression(parser, context, undefined, 1, 0, parser.tokenStart)
        matchOrInsertSemicolon(parser, context | Context.AllowRegExp)
    }

    if (scope) parser.declareUnboundVariable('default')

    return parser.finishNode(
      {
        type: 'ExportDefaultDeclaration',
        declaration
      },
      start
    )
  }

  switch (parser.getToken()) {
    case Token.Multiply: {
      nextToken(parser, context)

      let exported = null
      const isNamedDeclaration = consumeOpt(parser, context, Token.AsKeyword)

      if (isNamedDeclaration) {
        if (scope) parser.declareUnboundVariable(parser.tokenValue)
        exported = parseModuleExportName(parser, context)
      }

      consume(parser, context, Token.FromKeyword)

      if (parser.getToken() !== Token.StringLiteral) parser.report(Errors.InvalidExportImportSource, 'Export')

      source = parseLiteral(parser, context)

      const attributes = parseImportAttributes(parser, context)

      const node = {
        type: 'ExportAllDeclaration',
        source,
        exported,
        attributes
      }

      matchOrInsertSemicolon(parser, context | Context.AllowRegExp)

      return parser.finishNode(node, start)
    }
    case Token.LeftBrace: {
      nextToken(parser, context)

      const tmpExportedNames = []
      const tmpExportedBindings = []
      let hasLiteralLocal = 0

      while (parser.getToken() & Token.IsIdentifier || parser.getToken() === Token.StringLiteral) {
        const { tokenStart, tokenValue } = parser
        const local = parseModuleExportName(parser, context)
        if (local.type === 'Literal') {
          hasLiteralLocal = 1
        }

        let exported

        if (parser.getToken() === Token.AsKeyword) {
          nextToken(parser, context)
          if ((parser.getToken() & Token.IsIdentifier) === 0 && parser.getToken() !== Token.StringLiteral) {
            parser.report(Errors.InvalidKeywordAsAlias)
          }
          if (scope) {
            tmpExportedNames.push(parser.tokenValue)
            tmpExportedBindings.push(tokenValue)
          }
          exported = parseModuleExportName(parser, context)
        } else {
          if (scope) {
            tmpExportedNames.push(parser.tokenValue)
            tmpExportedBindings.push(parser.tokenValue)
          }
          exported = local.type === 'Literal' ? parser.cloneStringLiteral(local) : parser.cloneIdentifier(local)
        }

        specifiers.push(
          parser.finishNode(
            {
              type: 'ExportSpecifier',
              local,
              exported
            },
            tokenStart
          )
        )

        if (parser.getToken() !== Token.RightBrace) consume(parser, context, Token.Comma)
      }

      consume(parser, context, Token.RightBrace)

      if (consumeOpt(parser, context, Token.FromKeyword)) {
        if (parser.getToken() !== Token.StringLiteral) parser.report(Errors.InvalidExportImportSource, 'Export')

        source = parseLiteral(parser, context)

        attributes = parseImportAttributes(parser, context)

        if (scope) {
          tmpExportedNames.forEach((n) => parser.declareUnboundVariable(n))
        }
      } else {
        if (hasLiteralLocal) {
          parser.report(Errors.InvalidExportReference)
        }

        if (scope) {
          tmpExportedNames.forEach((n) => parser.declareUnboundVariable(n))
          tmpExportedBindings.forEach((b) => parser.addBindingToExports(b))
        }
      }

      matchOrInsertSemicolon(parser, context | Context.AllowRegExp)

      break
    }

    case Token.Decorator:
      if (!(parser.features & Features.Decorators)) {
        parser.report(Errors.UnexpectedToken, '@')
      }
    case Token.ClassKeyword:
      declaration = parseClassDeclaration(parser, context, scope, undefined, HoistedClassFlags.Export)
      break
    case Token.FunctionKeyword:
      declaration = parseFunctionDeclaration(
        parser,
        context,
        scope,
        undefined,
        1,
        HoistedFunctionFlags.Export,
        0,
        parser.tokenStart,
        Origin.TopLevel
      )
      break

    case Token.LetKeyword:
      declaration = parseLexicalDeclaration(parser, context, scope, undefined, BindingKind.Let, Origin.Export)
      break
    case Token.ConstKeyword:
      declaration = parseLexicalDeclaration(parser, context, scope, undefined, BindingKind.Const, Origin.Export)
      break
    case Token.VarKeyword:
      declaration = parseVariableStatement(parser, context, scope, undefined, Origin.Export)
      break
    case Token.AsyncKeyword: {
      const { tokenStart } = parser

      nextToken(parser, context)

      if ((parser.flags & Flags.NewLine) === 0 && parser.getToken() === Token.FunctionKeyword) {
        declaration = parseFunctionDeclaration(
          parser,
          context,
          scope,
          undefined,
          1,
          HoistedFunctionFlags.Export,
          1,
          tokenStart,
          Origin.TopLevel
        )
        break
      }
    }
    default:
      parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
  }

  const node = {
    type: 'ExportNamedDeclaration',
    declaration,
    specifiers,
    source,
    attributes: attributes
  }

  return parser.finishNode(node, start)
}

function parseExpression (parser, context, privateScope, canAssign, inGroup, start, origin = Origin.None) {
  let expr = parsePrimaryExpression(
    parser,
    context,
    privateScope,
    BindingKind.Empty,
    0,
    canAssign,
    inGroup,
    1,
    start,
    origin,
    context & Context.DisallowIn ? 0 : 1
  )

  expr = parseMemberOrUpdateExpression(parser, context, privateScope, expr, inGroup, 0, start)

  return parseAssignmentExpression(parser, context, privateScope, inGroup, 0, start, expr)
}

function parseSequenceExpression (parser, context, privateScope, inGroup, start, expr) {
  const expressions = [expr]
  while (consumeOpt(parser, context | Context.AllowRegExp, Token.Comma)) {
    expressions.push(parseExpression(parser, context, privateScope, 1, inGroup, parser.tokenStart))
  }

  return parser.finishNode(
    {
      type: 'SequenceExpression',
      expressions
    },
    start
  )
}

function parseExpressions (parser, context, privateScope, inGroup, canAssign, start) {
  const expr = parseExpression(parser, context, privateScope, canAssign, inGroup, start)
  return parser.getToken() === Token.Comma
    ? parseSequenceExpression(parser, context, privateScope, inGroup, start, expr)
    : expr
}

function parseAssignmentExpression (parser, context, privateScope, inGroup, isPattern, start, left) {
  const token = parser.getToken()

  if ((token & Token.IsAssignOp) === Token.IsAssignOp) {
    if (parser.assignable & AssignmentTargetKind.Invalid) {
      throw new ParseError(start, parser.startPosition, Errors.CantAssignTo)
    }
    if ((token & Token.IsLogical) === Token.IsLogical && parser.assignable & AssignmentTargetKind.WebCompat) {
      throw new ParseError(start, parser.startPosition, Errors.CantAssignTo)
    }
    if (
      (!isPattern && token === Token.Assign && ((left).type) === 'ArrayExpression') ||
      ((left).type) === 'ObjectExpression'
    ) {
      reinterpretToPattern(parser, left)
    }

    nextToken(parser, context | Context.AllowRegExp)

    const right = parseExpression(parser, context, privateScope, 1, inGroup, parser.tokenStart)

    parser.assignable = AssignmentTargetKind.Invalid

    return parser.finishNode(
      isPattern
        ? {
            type: 'AssignmentPattern',
            left,
            right
          }
        : ({
            type: 'AssignmentExpression',
            left,
            operator: KeywordDescTable[token & Token.Type],
            right
          }),
      start
    )
  }

  if ((token & Token.IsBinaryOp) === Token.IsBinaryOp) {
    left = parseBinaryExpression(parser, context, privateScope, inGroup, start, 4, token, left)
  }

  if (consumeOpt(parser, context | Context.AllowRegExp, Token.QuestionMark)) {
    left = parseConditionalExpression(parser, context, privateScope, left, start)
  }

  return left
}

function parseAssignmentExpressionOrPattern (parser, context, privateScope, inGroup, isPattern, start, left) {
  const token = parser.getToken()

  nextToken(parser, context | Context.AllowRegExp)

  const right = parseExpression(parser, context, privateScope, 1, inGroup, parser.tokenStart)

  left = parser.finishNode(
    isPattern
      ? ({
          type: 'AssignmentPattern',
          left,
          right
        })
      : ({
          type: 'AssignmentExpression',
          left,
          operator: KeywordDescTable[token & Token.Type],
          right
        }),
    start
  )

  parser.assignable = AssignmentTargetKind.Invalid

  return left
}

function parseConditionalExpression (parser, context, privateScope, test, start) {
  const consequent = parseExpression(
    parser,
    (context | Context.DisallowIn) ^ Context.DisallowIn,
    privateScope,
    1,
    0,
    parser.tokenStart
  )
  consume(parser, context | Context.AllowRegExp, Token.Colon)
  parser.assignable = AssignmentTargetKind.Simple
  const alternate = parseExpression(parser, context, privateScope, 1, 0, parser.tokenStart)
  parser.assignable = AssignmentTargetKind.Invalid
  return parser.finishNode(
    {
      type: 'ConditionalExpression',
      test,
      consequent,
      alternate
    },
    start
  )
}

function parseBinaryExpression (parser, context, privateScope, inGroup, start, minPrecedence, operator, left) {
  if ((parser.flags & Flags.DisallowContinuation) === Flags.DisallowContinuation) {
    parser.flags = (parser.flags | Flags.DisallowContinuation) ^ Flags.DisallowContinuation
    return left
  }

  const bit = -((context & Context.DisallowIn) > 0) & Token.InKeyword
  let t
  let precedence

  parser.assignable = AssignmentTargetKind.Invalid

  while (parser.getToken() & Token.IsBinaryOp) {
    t = parser.getToken()
    precedence = t & Token.Precedence

    if ((t & Token.IsLogical && operator & Token.IsCoalesce) || (operator & Token.IsLogical && t & Token.IsCoalesce)) {
      parser.report(Errors.InvalidCoalescing)
    }

    if (precedence + (((t === Token.Exponentiation)) << 8) - (((bit === t)) << 12) <= minPrecedence)
      break
    nextToken(parser, context | Context.AllowRegExp)

    left = parser.finishNode(
      {
        type: t & Token.IsLogical || t & Token.IsCoalesce ? 'LogicalExpression' : 'BinaryExpression',
        left,
        right: parseBinaryExpression(
          parser,
          context,
          privateScope,
          inGroup,
          parser.tokenStart,
          precedence,
          t,
          parseLeftHandSideExpression(
            parser,
            context,
            privateScope,
            0,
            inGroup,
            1,
            (context & Context.DisallowIn) === 0 && (Token.InKeyword & Token.Precedence) > precedence ? 1 : 0
          )
        ),
        operator: KeywordDescTable[t & Token.Type]
      },
      start
    )
  }

  if (minPrecedence === 4 && parser.getToken() === Token.Assign) {
    throw new ParseError(start, parser.startPosition, Errors.CantAssignTo)
  }

  return left
}

function parseUnaryExpression (parser, context, privateScope, isLHS, inGroup) {
  if (!isLHS) parser.report(Errors.Unexpected)
  const { tokenStart } = parser
  const unaryOperator = parser.getToken()
  nextToken(parser, context | Context.AllowRegExp)
  const arg = parseLeftHandSideExpression(parser, context, privateScope, 0, inGroup, 1)
  if (parser.getToken() === Token.Exponentiation) parser.report(Errors.InvalidExponentiationLHS)
  if (context & Context.Strict && unaryOperator === Token.DeleteKeyword) {
    if (arg.type === 'Identifier') {
      parser.report(Errors.StrictDelete)
    } else if (isPropertyWithPrivateFieldKey(arg)) {
      parser.report(Errors.DeletePrivateField)
    }
  }

  parser.assignable = AssignmentTargetKind.Invalid

  return parser.finishNode(
    {
      type: 'UnaryExpression',
      operator: KeywordDescTable[unaryOperator & Token.Type],
      argument: arg,
      prefix: true
    },
    tokenStart
  )
}

function parseAsyncExpression (parser, context, privateScope, inGroup, isLHS, canAssign, inNew, start) {
  const token = parser.getToken()
  const expr = parseIdentifier(parser, context)
  const { flags } = parser

  if ((flags & Flags.NewLine) === 0) {
    if (parser.getToken() === Token.FunctionKeyword) {
      return parseFunctionExpression(parser, context, privateScope, 1, inGroup, start)
    }

    if (isValidIdentifier(context, parser.getToken())) {
      if (!isLHS) parser.report(Errors.Unexpected)
      if ((parser.getToken() & Token.FutureReserved) === Token.FutureReserved) {
        parser.flags |= Flags.HasStrictReserved
      }
      return parseAsyncArrowAfterIdent(parser, context, privateScope, canAssign, start)
    }
  }

  if (!inNew && parser.getToken() === Token.LeftParen) {
    return parseAsyncArrowOrCallExpression(
      parser,
      context,
      privateScope,
      expr,
      canAssign,
      BindingKind.ArgumentList,
      flags,
      start
    )
  }

  if (parser.getToken() === Token.Arrow) {
    classifyIdentifier(parser, context, token)
    if (inNew) parser.report(Errors.InvalidAsyncArrow)
    if ((token & Token.FutureReserved) === Token.FutureReserved) {
      parser.flags |= Flags.HasStrictReserved
    }
    return parseArrowFromIdentifier(parser, context, privateScope, parser.tokenValue, expr, inNew, canAssign, 0, start)
  }

  parser.assignable = AssignmentTargetKind.Simple
  return expr
}

function parseYieldExpressionOrIdentifier (parser, context, privateScope, inGroup, canAssign, start) {
  if (inGroup) {
    if ((parser.destructible & DestructuringKind.Yield) === 0) {
      parser.firstYieldLocation ??= { start, end: parser.currentLocation }
    }
    parser.destructible |= DestructuringKind.Yield
  }
  if (context & Context.InYieldContext) {
    parser.lastYieldIndex = start.index
    nextToken(parser, context | Context.AllowRegExp)
    if (context & Context.InArgumentList) throw new ParseError(start, parser.startPosition, Errors.YieldInParameter)
    if (!canAssign) throw new ParseError(start, parser.startPosition, Errors.CantAssignTo)
    if (parser.getToken() === Token.QuestionMark) parser.report(Errors.InvalidTernaryYield)

    let argument = null
    let delegate = false

    if ((parser.flags & Flags.NewLine) === 0) {
      delegate = consumeOpt(parser, context | Context.AllowRegExp, Token.Multiply)
      if (parser.getToken() & (Token.Contextual | Token.IsExpressionStart) || delegate) {
        argument = parseExpression(parser, context, privateScope, 1, 0, parser.tokenStart)
      }
    } else if (parser.getToken() === Token.Multiply) {
      parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
    }

    if (parser.getToken() & (Token.IsMemberOrCallExpression | Token.IsBinaryOp)) {
      if (argument === null && (parser.flags & Flags.NewLine) === 0) {
        parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
      }
      parser.flags |= Flags.DisallowContinuation
    }

    parser.assignable = AssignmentTargetKind.Invalid

    return parser.finishNode(
      {
        type: 'YieldExpression',
        argument,
        delegate
      },
      start
    )
  }

  if (context & Context.Strict) parser.report(Errors.DisallowedInContext, 'yield')

  return parseIdentifierOrArrow(parser, context, privateScope, 0, canAssign)
}

function parseAwaitExpressionOrIdentifier (parser, context, privateScope, inNew, inGroup, canAssign, isLHS, start) {
  if (inGroup) {
    if ((parser.destructible & DestructuringKind.Await) === 0) {
      parser.firstAwaitLocation ??= { start, end: parser.currentLocation }
    }
    parser.destructible |= DestructuringKind.Await
  }
  if (context & Context.InStaticBlock) parser.report(Errors.InvalidAwaitInStaticBlock)

  const isEscaped = (parser.getToken() & Token.IsEscaped) !== 0

  const allowRegExp = !isEscaped && context & (Context.InAwaitContext | Context.Module) ? 1 : 0

  const possibleIdentifierOrArrowFunc = parseIdentifierOrArrow(parser, context, privateScope, allowRegExp, canAssign)

  const isIdentifier =
    isEscaped ||
    possibleIdentifierOrArrowFunc.type === 'ArrowFunctionExpression' ||
    ((parser.getToken() & Token.IsExpressionStart) === 0 &&
      (parser.getToken() & Token.FutureReserved) !== Token.FutureReserved)

  if (isIdentifier) {
    if (context & Context.InAwaitContext)
      throw new ParseError(start, parser.startPosition, Errors.InvalidAwaitAsIdentifier)
    if (context & Context.Module)
      throw new ParseError(start, parser.startPosition, Errors.AwaitIdentInModuleOrAsyncFunc)

    if (context & Context.InArgumentList && context & Context.InAwaitContext)
      throw new ParseError(start, parser.startPosition, Errors.AwaitIdentInModuleOrAsyncFunc)
    return possibleIdentifierOrArrowFunc
  }

  if (
    context & Context.InArgumentList &&
    (context & (Context.InAwaitContext | Context.Module) || parser.getToken() & Token.IsIdentifier)
  ) {
    throw new ParseError(start, parser.startPosition, Errors.AwaitInParameter)
  }

  if (context & Context.InAwaitContext || (context & Context.Module && context & Context.InGlobal)) {
    if (inNew || !isLHS) throw new ParseError(start, parser.startPosition, Errors.Unexpected)

    parser.lastAwaitIndex = start.index

    const argument = parseLeftHandSideExpression(parser, context, privateScope, 0, 0, 1)

    if (parser.getToken() === Token.Exponentiation) parser.report(Errors.InvalidExponentiationLHS)

    parser.assignable = AssignmentTargetKind.Invalid

    return parser.finishNode(
      {
        type: 'AwaitExpression',
        argument
      },
      start
    )
  }

  if (context & Context.Module) throw new ParseError(start, parser.startPosition, Errors.AwaitOutsideAsync)
  return possibleIdentifierOrArrowFunc
}

function parseFunctionBody (parser, context, scope, privateScope, funcNameToken, functionScope, origin = Origin.None) {
  const { tokenStart, lastYieldIndex, lastAwaitIndex } = parser

  parser.flags &= ~(Flags.Octal | Flags.EightAndNine)

  consume(parser, context | Context.AllowRegExp, Token.LeftBrace)

  const body = []

  if (parser.getToken() !== Token.RightBrace) {
    while (parser.getToken() === Token.StringLiteral) {
      const { index, tokenStart, tokenIndex, tokenValue } = parser
      const token = parser.getToken()
      const expr = parseLiteral(parser, context)
      if (isValidStrictMode(parser, index, tokenIndex, tokenValue)) {
        context |= Context.Strict
        if (parser.flags & Flags.NonSimpleParameterList) {
          throw new ParseError(tokenStart, parser.currentLocation, Errors.IllegalUseStrict)
        }

        if (parser.flags & Flags.Octal) {
          throw new ParseError(tokenStart, parser.currentLocation, Errors.StrictOctalLiteral)
        }

        if (parser.flags & Flags.EightAndNine) {
          throw new ParseError(tokenStart, parser.currentLocation, Errors.StrictEightAndNine)
        }

        functionScope?.reportScopeError()
      }
      const statement = parseDirective(parser, context, expr, token, tokenStart)
      body.push(statement)
      if (statement.expression !== expr) break
    }
    if (context & Context.Strict) {
      if (funcNameToken) {
        if ((funcNameToken & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
          parser.report(Errors.StrictEvalArguments)
        }
        if ((funcNameToken & Token.FutureReserved) === Token.FutureReserved) {
          parser.report(Errors.StrictFunctionName)
        }
      }
      if (parser.flags & Flags.StrictEvalArguments) parser.report(Errors.StrictEvalArguments)
      if (parser.flags & Flags.HasStrictReserved) {
        if (parser.strictReservedRange) {
          throw new ParseError(
            parser.strictReservedRange[0],
            parser.strictReservedRange[1],
            Errors.UnexpectedStrictReserved
          )
        }
        parser.report(Errors.UnexpectedStrictReserved)
      }
    }
  }

  parser.flags =
    (parser.flags | Flags.StrictEvalArguments | Flags.HasStrictReserved | Flags.Octal | Flags.EightAndNine) ^
    (Flags.StrictEvalArguments | Flags.HasStrictReserved | Flags.Octal | Flags.EightAndNine)
  parser.strictReservedRange = null

  parser.destructible = (parser.destructible | DestructuringKind.Yield) ^ DestructuringKind.Yield

  while (parser.getToken() !== Token.RightBrace) {
    body.push(parseStatementListItem(parser, context, scope, privateScope, {}, Origin.TopLevel))
  }

  consume(
    parser,
    origin & (Origin.Arrow | Origin.Declaration) ? context | Context.AllowRegExp : context,
    Token.RightBrace
  )

  parser.flags &= ~(Flags.NonSimpleParameterList | Flags.Octal | Flags.EightAndNine)
  parser.lastYieldIndex = lastYieldIndex
  parser.lastAwaitIndex = lastAwaitIndex

  return parser.finishNode(
    {
      type: 'BlockStatement',
      body
    },
    tokenStart
  )
}

function parseSuperExpression (parser, context) {
  const { tokenStart } = parser
  nextToken(parser, context)

  switch (parser.getToken()) {
    case Token.QuestionMarkPeriod:
      parser.report(Errors.OptionalChainingNoSuper)
    case Token.LeftParen: {
      if ((context & Context.SuperCall) === 0) parser.report(Errors.SuperNoConstructor)
      parser.assignable = AssignmentTargetKind.Invalid
      break
    }
    case Token.LeftBracket:
    case Token.Period: {
      if ((context & Context.SuperProperty) === 0) parser.report(Errors.InvalidSuperProperty)
      parser.assignable = AssignmentTargetKind.Simple
      break
    }
    default:
      parser.report(Errors.UnexpectedToken, 'super')
  }

  return parser.finishNode({ type: 'Super' }, tokenStart)
}

function parseLeftHandSideExpression (parser, context, privateScope, canAssign, inGroup, isLHS, allowPrivateId = 0) {
  const start = parser.tokenStart
  const expression = parsePrimaryExpression(
    parser,
    context,
    privateScope,
    BindingKind.Empty,
    0,
    canAssign,
    inGroup,
    isLHS,
    start,
    Origin.None,
    allowPrivateId
  )

  return parseMemberOrUpdateExpression(parser, context, privateScope, expression, inGroup, 0, start)
}

function parseUpdateExpression (parser, context, expr, start) {
  if (parser.assignable & AssignmentTargetKind.Invalid || expr.type === 'ArrayExpression' || expr.type === 'ObjectExpression') {
    parser.report(Errors.InvalidIncDecTarget)
  }

  const token = parser.getToken()

  nextToken(parser, context)

  parser.assignable = AssignmentTargetKind.Invalid

  return parser.finishNode(
    {
      type: 'UpdateExpression',
      argument: expr,
      operator: KeywordDescTable[token & Token.Type],
      prefix: false
    },
    start
  )
}
function parseMemberOrUpdateExpression (parser, context, privateScope, expr, inGroup, inChain, start) {
  if ((parser.getToken() & Token.IsUpdateOp) === Token.IsUpdateOp && (parser.flags & Flags.NewLine) === 0) {
    expr = parseUpdateExpression(parser, context, expr, start)
  } else if ((parser.getToken() & Token.IsMemberOrCallExpression) === Token.IsMemberOrCallExpression) {
    if ((parser.flags & Flags.DisallowContinuation) === Flags.DisallowContinuation) {
      parser.flags = (parser.flags | Flags.DisallowContinuation) ^ Flags.DisallowContinuation
      return expr
    }

    context = (context | Context.DisallowIn) ^ Context.DisallowIn

    switch (parser.getToken()) {
      case Token.Period: {
        nextToken(parser, (context | Context.AllowEscapedKeyword | Context.InGlobal) ^ Context.InGlobal)

        if (context & Context.InClass && parser.getToken() === Token.PrivateField && parser.tokenValue === 'super') {
          parser.report(Errors.InvalidSuperPrivate)
        }

        parser.assignable =
          (parser.flags & Flags.HasOptionalChaining) === Flags.HasOptionalChaining
            ? AssignmentTargetKind.Invalid
            : AssignmentTargetKind.Simple

        const property = parsePropertyOrPrivatePropertyName(parser, context, privateScope, 1)

        expr = parser.finishNode(
          {
            type: 'MemberExpression',
            object: expr,
            computed: false,
            property,
            optional: false
          },
          start
        )
        break
      }

      case Token.LeftBracket: {
        if ((parser.flags & Flags.DisallowInvoke) === Flags.DisallowInvoke) {
          parser.flags = (parser.flags | Flags.DisallowInvoke) ^ Flags.DisallowInvoke
          return expr
        }

        let restoreHasOptionalChaining = false
        if ((parser.flags & Flags.HasOptionalChaining) === Flags.HasOptionalChaining) {
          restoreHasOptionalChaining = true
          parser.flags = (parser.flags | Flags.HasOptionalChaining) ^ Flags.HasOptionalChaining
        }

        nextToken(parser, context | Context.AllowRegExp)

        const { tokenStart } = parser
        const property = parseExpressions(parser, context, privateScope, inGroup, 1, tokenStart)

        consume(parser, context, Token.RightBracket)

        parser.assignable = restoreHasOptionalChaining ? AssignmentTargetKind.Invalid : AssignmentTargetKind.Simple

        expr = parser.finishNode(
          {
            type: 'MemberExpression',
            object: expr,
            computed: true,
            property,
            optional: false
          },
          start
        )

        if (restoreHasOptionalChaining) {
          parser.flags |= Flags.HasOptionalChaining
        }
        break
      }

      case Token.LeftParen: {
        if ((parser.flags & Flags.DisallowCall) === Flags.DisallowCall) {
          parser.flags = (parser.flags | Flags.DisallowCall) ^ Flags.DisallowCall
          return expr
        }

        let restoreHasOptionalChaining = false
        if ((parser.flags & Flags.HasOptionalChaining) === Flags.HasOptionalChaining) {
          restoreHasOptionalChaining = true
          parser.flags = (parser.flags | Flags.HasOptionalChaining) ^ Flags.HasOptionalChaining
        }

        const args = parseArguments(parser, context, privateScope, inGroup)

        if (!restoreHasOptionalChaining && !(context & Context.Strict) && parser.options.webcompat) {
          parser.assignable = AssignmentTargetKind.WebCompat
        } else {
          parser.assignable = AssignmentTargetKind.Invalid
        }

        expr = parser.finishNode(
          {
            type: 'CallExpression',
            callee: expr,
            arguments: args,
            optional: false
          },
          start
        )

        if (restoreHasOptionalChaining) {
          parser.flags |= Flags.HasOptionalChaining
        }
        break
      }

      case Token.QuestionMarkPeriod: {
        nextToken(parser, (context | Context.AllowEscapedKeyword | Context.InGlobal) ^ Context.InGlobal)
        parser.flags |= Flags.HasOptionalChaining
        parser.assignable = AssignmentTargetKind.Invalid
        expr = parseOptionalChain(parser, context, privateScope, expr, start)
        break
      }

      default:
        if ((parser.flags & Flags.HasOptionalChaining) === Flags.HasOptionalChaining) {
          parser.report(Errors.OptionalChainingNoTemplate)
        }
        parser.assignable = AssignmentTargetKind.Invalid

        expr = parser.finishNode(
          {
            type: 'TaggedTemplateExpression',
            tag: expr,
            quasi:
              parser.getToken() === Token.TemplateContinuation
                ? parseTemplate(parser, context | Context.TaggedTemplate, privateScope)
                : parseTemplateLiteral(parser, context | Context.TaggedTemplate)
          },
          start
        )
    }

    expr = parseMemberOrUpdateExpression(parser, context, privateScope, expr, 0, 1, start)
  }

  if (inChain === 0 && (parser.flags & Flags.HasOptionalChaining) === Flags.HasOptionalChaining) {
    parser.flags = (parser.flags | Flags.HasOptionalChaining) ^ Flags.HasOptionalChaining

    expr = parser.finishNode(
      {
        type: 'ChainExpression',
        expression: expr
      },
      start
    )
  }

  return expr
}

function parseOptionalChain (parser, context, privateScope, expr, start) {
  let restoreHasOptionalChaining = false
  let node
  if (parser.getToken() === Token.LeftBracket || parser.getToken() === Token.LeftParen) {
    if ((parser.flags & Flags.HasOptionalChaining) === Flags.HasOptionalChaining) {
      restoreHasOptionalChaining = true
      parser.flags = (parser.flags | Flags.HasOptionalChaining) ^ Flags.HasOptionalChaining
    }
  }
  if (parser.getToken() === Token.LeftBracket) {
    nextToken(parser, context | Context.AllowRegExp)
    const { tokenStart } = parser
    const property = parseExpressions(parser, context, privateScope, 0, 1, tokenStart)
    consume(parser, context, Token.RightBracket)
    parser.assignable = AssignmentTargetKind.Invalid
    node = parser.finishNode(
      {
        type: 'MemberExpression',
        object: expr,
        computed: true,
        optional: true,
        property
      },
      start
    )
  } else if (parser.getToken() === Token.LeftParen) {
    const args = parseArguments(parser, context, privateScope, 0)

    parser.assignable = AssignmentTargetKind.Invalid

    node = parser.finishNode(
      {
        type: 'CallExpression',
        callee: expr,
        arguments: args,
        optional: true
      },
      start
    )
  } else {
    const property = parsePropertyOrPrivatePropertyName(parser, context, privateScope, 1)
    parser.assignable = AssignmentTargetKind.Invalid
    node = parser.finishNode(
      {
        type: 'MemberExpression',
        object: expr,
        computed: false,
        optional: true,
        property
      },
      start
    )
  }

  if (restoreHasOptionalChaining) {
    parser.flags |= Flags.HasOptionalChaining
  }
  return node
}

function parsePropertyOrPrivatePropertyName (parser, context, privateScope, allowPrivateId = 0) {
  if (
    (parser.getToken() & Token.IsIdentifier) === 0 &&
    parser.getToken() !== Token.EscapedReserved &&
    parser.getToken() !== Token.EscapedFutureReserved &&
    (parser.getToken() !== Token.PrivateField || !allowPrivateId)
  ) {
    parser.report(Errors.InvalidDotProperty)
  }

  return parser.getToken() === Token.PrivateField
    ? parsePrivateIdentifier(parser, context, privateScope, PropertyKind.None)
    : parseIdentifier(parser, context)
}

function parseUpdateExpressionPrefixed (parser, context, privateScope, inNew, isLHS, start) {
  if (inNew) parser.report(Errors.InvalidIncDecNew)
  if (!isLHS) parser.report(Errors.Unexpected)

  const token = parser.getToken()

  nextToken(parser, context | Context.AllowRegExp)

  const arg = parseLeftHandSideExpression(parser, context, privateScope, 0, 0, 1)

  if (parser.assignable & AssignmentTargetKind.Invalid) {
    parser.report(Errors.InvalidIncDecTarget)
  }

  parser.assignable = AssignmentTargetKind.Invalid

  return parser.finishNode(
    {
      type: 'UpdateExpression',
      argument: arg,
      operator: KeywordDescTable[token & Token.Type],
      prefix: true
    },
    start
  )
}

function parsePrimaryExpression (parser, context, privateScope, kind, inNew, canAssign, inGroup, isLHS, start, origin = Origin.None, allowPrivateId = 0) {
  if ((parser.getToken() & Token.IsIdentifier) === Token.IsIdentifier) {
    switch (parser.getToken()) {
      case Token.AwaitKeyword:
      case Token.AwaitKeyword | Token.IsEscaped:
        return parseAwaitExpressionOrIdentifier(parser, context, privateScope, inNew, inGroup, canAssign, isLHS, start)
      case Token.YieldKeyword:
        return parseYieldExpressionOrIdentifier(parser, context, privateScope, inGroup, canAssign, start)
      case Token.AsyncKeyword:
        return parseAsyncExpression(parser, context, privateScope, inGroup, isLHS, canAssign, inNew, start)
      default:
    }

    const { tokenValue } = parser
    const token = parser.getToken()

    const expr = parseIdentifier(parser, context)

    if (parser.getToken() === Token.Arrow) {
      if (!isLHS) parser.report(Errors.Unexpected)
      classifyIdentifier(parser, context, token)
      if ((token & Token.FutureReserved) === Token.FutureReserved) {
        parser.flags |= Flags.HasStrictReserved
      }
      return parseArrowFromIdentifier(
        parser,
        context,
        privateScope,
        tokenValue,
        expr,
        inNew,
        canAssign,
        0,
        start,
        origin
      )
    }

    if (
      context & Context.InClass &&
      !(context & Context.InMethodOrFunction) &&
      !(context & Context.InArgumentList) &&
      parser.tokenValue === 'arguments' &&
      !(origin & Origin.Statement && parser.getToken() === Token.Colon)
    )
      throw new ParseError(start, parser.startPosition, Errors.InvalidClassFieldArgEval)

    if ((token & Token.Type) === (Token.LetKeyword & Token.Type)) {
      if (context & Context.Strict) parser.report(Errors.StrictInvalidLetInExprPos)
      if (kind & (BindingKind.Let | BindingKind.Const)) parser.report(Errors.InvalidLetConstBinding)
    }

    parser.assignable =
      context & Context.Strict && (token & Token.IsEvalOrArguments) === Token.IsEvalOrArguments
        ? AssignmentTargetKind.Invalid
        : AssignmentTargetKind.Simple

    return expr
  }

  if ((parser.getToken() & Token.IsStringOrNumber) === Token.IsStringOrNumber) {
    return parseLiteral(parser, context)
  }

  switch (parser.getToken()) {
    case Token.Increment:
    case Token.Decrement:
      return parseUpdateExpressionPrefixed(parser, context, privateScope, inNew, isLHS, start)
    case Token.DeleteKeyword:
    case Token.Negate:
    case Token.Complement:
    case Token.Add:
    case Token.Subtract:
    case Token.TypeofKeyword:
    case Token.VoidKeyword:
      return parseUnaryExpression(parser, context, privateScope, isLHS, inGroup)
    case Token.FunctionKeyword:
      return parseFunctionExpression(parser, context, privateScope, 0, inGroup, start)
    case Token.LeftBrace:
      return parseObjectLiteral(parser, context, privateScope, canAssign ? 0 : 1, inGroup)
    case Token.LeftBracket:
      return parseArrayLiteral(parser, context, privateScope, canAssign ? 0 : 1, inGroup)
    case Token.LeftParen:
      return parseParenthesizedExpression(
        parser,
        context,
        privateScope,
        canAssign,
        BindingKind.ArgumentList,
        start,
        origin
      )
    case Token.FalseKeyword:
    case Token.TrueKeyword:
    case Token.NullKeyword:
      return parseNullOrTrueOrFalseLiteral(parser, context)
    case Token.ThisKeyword:
      return parseThisExpression(parser, context)
    case Token.RegularExpression:
      return parseRegExpLiteral(parser, context)
    case Token.Decorator:
      if (!(parser.features & Features.Decorators)) {
        parser.report(Errors.UnexpectedToken, '@')
      }
    case Token.ClassKeyword:
      return parseClassExpression(parser, context, privateScope, inGroup, start)
    case Token.SuperKeyword:
      return parseSuperExpression(parser, context)
    case Token.TemplateSpan:
      return parseTemplateLiteral(parser, context)
    case Token.TemplateContinuation:
      return parseTemplate(parser, context, privateScope)
    case Token.NewKeyword:
      return parseNewExpression(parser, context, privateScope, inGroup)
    case Token.BigIntLiteral:
      return parseBigIntLiteral(parser, context)
    case Token.PrivateField: {
      if (!allowPrivateId) parser.report(Errors.UnexpectedToken, 'PrivateField')
      const { tokenStart } = parser
      const expression = parsePrivateIdentifier(parser, context, privateScope, PropertyKind.None)
      if (parser.getToken() !== Token.InKeyword) {
        throw new ParseError(tokenStart, parser.startPosition, Errors.UnexpectedPrivateField)
      }
      return expression
    }
    case Token.ImportKeyword:
      return parseImportCallOrMetaExpression(parser, context, privateScope, inNew, inGroup, start)
    case Token.LessThan:
      if (parser.options.jsx) {
        const element = parseJSXRootElementOrFragment(
          parser,
          context,
          privateScope,
          0,
          parser.tokenStart
        )
        parser.assignable = AssignmentTargetKind.Invalid
        return element
      }
    default:
      if (isValidIdentifier(context, parser.getToken())) {
        return parseIdentifierOrArrow(parser, context, privateScope, 0, canAssign)
      }
      parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
  }
}

function parseImportCallOrMetaExpression (parser, context, privateScope, inNew, inGroup, start) {
  let expr = parseIdentifier(parser, context)

  if (parser.getToken() === Token.Period) {
    return parseImportMetaExpression(parser, context, expr, start, privateScope, inGroup, inNew)
  }

  if (inNew) parser.report(Errors.InvalidImportNew)

  expr = parseImportExpression(parser, context, privateScope, inGroup, start)

  parser.assignable = AssignmentTargetKind.Invalid

  return parseMemberOrUpdateExpression(parser, context, privateScope, expr, inGroup, 0, start)
}

function parseImportMetaExpression (parser, context, meta, start, privateScope, inGroup = 0, inNew = 0) {
  const propertyStart = parser.tokenStart
  const propertyEnd = parser.currentLocation

  nextToken(parser, context)
  const token = parser.getToken()
  const isPhaseDefer =
    parser.features & Features.ImportDefer && (token & Token.IsEscaped) === 0 && parser.tokenValue === 'defer'
  const isPhaseSource =
    parser.features & Features.ImportSource && (token & Token.IsEscaped) === 0 && parser.tokenValue === 'source'

  if (isPhaseDefer || isPhaseSource) {
    if (inNew) parser.report(Errors.InvalidImportNew)
    nextToken(parser, context)
    const expression = parseImportExpression(parser, context, privateScope, inGroup, start, parser.tokenValue)
    parser.assignable = AssignmentTargetKind.Invalid
    return expression
  }

  if ((context & Context.Module) === 0) {
    throw new ParseError(propertyStart, propertyEnd, Errors.ImportMetaOutsideModule)
  }

  if (token !== Token.Meta && parser.tokenValue !== 'meta') {
    parser.report(Errors.InvalidImportMeta)
  } else if (token & Token.IsEscaped) {
    parser.report(Errors.InvalidEscapedImportMeta)
  }

  parser.assignable = AssignmentTargetKind.Invalid

  return parser.finishNode(
    {
      type: 'MetaProperty',
      meta,
      property: parseIdentifier(parser, context)
    },
    start
  )
}

function parseImportExpression (parser, context, privateScope, inGroup, start, phase = null) {
  consume(parser, context | Context.AllowRegExp, Token.LeftParen)

  if (parser.getToken() === Token.Ellipsis) parser.report(Errors.InvalidSpreadInImport)

  const source = parseExpression(parser, context, privateScope, 1, inGroup, parser.tokenStart)

  let options = null

  if (parser.getToken() === Token.Comma) {
    consume(parser, context, Token.Comma)

    if (parser.getToken() !== Token.RightParen) {
      const expContext = (context | Context.DisallowIn) ^ Context.DisallowIn
      options = parseExpression(parser, expContext, privateScope, 1, inGroup, parser.tokenStart)
    }

    consumeOpt(parser, context, Token.Comma)
  }

  const node = {
    type: 'ImportExpression',
    source,
    options,
    ...(parser.features & Features.ImportDefer || parser.features & Features.ImportSource ? { phase } : null)
  }

  consume(parser, context, Token.RightParen)

  return parser.finishNode(node, start)
}

function parseImportAttributes (parser, context) {
  if (!consumeOpt(parser, context, Token.WithKeyword)) return []
  consume(parser, context, Token.LeftBrace)

  const attributes = []
  const keysContent = new Set()

  while (parser.getToken() !== Token.RightBrace) {
    const start = parser.tokenStart

    const key = parseIdentifierOrStringLiteral(parser, context)
    consume(parser, context, Token.Colon)
    const value = parseStringLiteral(parser, context)
    const keyContent = key.type === 'Literal' ? key.value : key.name

    if (keysContent.has(keyContent)) {
      parser.report(Errors.DuplicateBinding, keyContent)
    }

    keysContent.add(keyContent)
    attributes.push(
      parser.finishNode(
        {
          type: 'ImportAttribute',
          key,
          value
        },
        start
      )
    )

    if (parser.getToken() !== Token.RightBrace) {
      consume(parser, context, Token.Comma)
    }
  }

  consume(parser, context, Token.RightBrace)
  return attributes
}

function parseStringLiteral (parser, context) {
  if (parser.getToken() === Token.StringLiteral) {
    return parseLiteral(parser, context)
  } else {
    parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
  }
}

function parseIdentifierOrStringLiteral (parser, context) {
  if (parser.getToken() === Token.StringLiteral) {
    return parseLiteral(parser, context)
  } else if (parser.getToken() & Token.IsIdentifier) {
    return parseIdentifier(parser, context)
  } else {
    parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
  }
}

function parseModuleExportName (parser, context) {
  if (parser.getToken() === Token.StringLiteral) {
    const value = parser.tokenValue
    if (!value.isWellFormed()) {
      parser.report(Errors.InvalidExportName)
    }
    return parseLiteral(parser, context)
  } else if (parser.getToken() & Token.IsIdentifier) {
    return parseIdentifier(parser, context)
  } else {
    parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
  }
}

function parseBigIntLiteral (parser, context) {
  const { tokenRaw, tokenValue, tokenStart } = parser
  nextToken(parser, context)
  parser.assignable = AssignmentTargetKind.Invalid

  const node = {
    type: 'Literal',
    value: tokenValue,
    bigint: String(tokenValue)
  }

  if (parser.options.raw) {
    node.raw = tokenRaw
  }

  return parser.finishNode(node, tokenStart)
}

function parseTemplateLiteral (parser, context) {
  parser.assignable = AssignmentTargetKind.Invalid
  reportTemplateEscapeError(parser, context)
  const { tokenValue, tokenRaw, tokenStart } = parser
  consume(parser, context, Token.TemplateSpan)
  const quasis = [parseTemplateElement(parser, tokenValue, tokenRaw, tokenStart, true)]

  return parser.finishNode(
    {
      type: 'TemplateLiteral',
      expressions: [],
      quasis
    },
    tokenStart
  )
}

function parseTemplate (parser, context, privateScope) {
  context = (context | Context.DisallowIn) ^ Context.DisallowIn
  const substitutionContext = context & ~Context.TaggedTemplate

  reportTemplateEscapeError(parser, context)
  const { tokenValue, tokenRaw, tokenStart } = parser
  consume(parser, substitutionContext | Context.AllowRegExp, Token.TemplateContinuation)

  const quasis = [parseTemplateElement(parser, tokenValue, tokenRaw, tokenStart, false)]

  const expressions = [parseExpressions(parser, substitutionContext, privateScope, 0, 1, parser.tokenStart)]

  if (parser.getToken() !== Token.RightBrace) parser.report(Errors.InvalidTemplateContinuation)

  while (parser.setToken(scanTemplateTail(parser, context), true) !== Token.TemplateSpan) {
    reportTemplateEscapeError(parser, context)
    const { tokenValue, tokenRaw, tokenStart } = parser
    consume(parser, substitutionContext | Context.AllowRegExp, Token.TemplateContinuation)
    quasis.push(parseTemplateElement(parser, tokenValue, tokenRaw, tokenStart, false))

    expressions.push(parseExpressions(parser, substitutionContext, privateScope, 0, 1, parser.tokenStart))
    if (parser.getToken() !== Token.RightBrace) parser.report(Errors.InvalidTemplateContinuation)
  }

  {
    reportTemplateEscapeError(parser, context)
    const { tokenValue, tokenRaw, tokenStart } = parser
    consume(parser, context, Token.TemplateSpan)
    quasis.push(parseTemplateElement(parser, tokenValue, tokenRaw, tokenStart, true))
  }

  parser.assignable = AssignmentTargetKind.Invalid

  return parser.finishNode(
    {
      type: 'TemplateLiteral',
      expressions,
      quasis
    },
    tokenStart
  )
}

function reportTemplateEscapeError (parser, context) {
  if ((context & Context.TaggedTemplate) === 0 && parser.templateEscapeError) throw parser.templateEscapeError
}

function parseTemplateElement (parser, cooked, raw, start, tail) {
  const node = parser.finishNode(
    {
      type: 'TemplateElement',
      value: {
        cooked,
        raw
      },
      tail
    },
    start
  )

  const tailSize = tail ? 1 : 2

  const { ranges } = parser.options
  if (ranges) {
    if (ranges.start) (node.start) += 1
    if (ranges.end) (node.end) -= tailSize
    if (ranges.range) {
      (node.range)[0] += 1;
      (node.range)[1] -= tailSize
    }
  }

  if (parser.options.loc) {
    (node.loc).start.column += 1;
    (node.loc).end.column -= tailSize
  }

  return node
}

function parseSpreadElement (parser, context, privateScope) {
  const start = parser.tokenStart
  context = (context | Context.DisallowIn) ^ Context.DisallowIn
  consume(parser, context | Context.AllowRegExp, Token.Ellipsis)
  const argument = parseExpression(parser, context, privateScope, 1, 0, parser.tokenStart)
  parser.assignable = AssignmentTargetKind.Simple
  return parser.finishNode(
    {
      type: 'SpreadElement',
      argument
    },
    start
  )
}

function parseArguments (parser, context, privateScope, inGroup) {
  nextToken(parser, context | Context.AllowRegExp)

  const args = []

  if (parser.getToken() === Token.RightParen) {
    nextToken(parser, context)
    return args
  }

  while (parser.getToken() !== Token.RightParen) {
    if (parser.getToken() === Token.Ellipsis) {
      args.push(parseSpreadElement(parser, context, privateScope))
    } else {
      args.push(parseExpression(parser, context, privateScope, 1, inGroup, parser.tokenStart))
    }

    if (parser.getToken() !== Token.Comma) break

    nextToken(parser, context | Context.AllowRegExp)

    if (parser.getToken() === Token.RightParen) break
  }

  consume(parser, context, Token.RightParen)

  return args
}

function parseIdentifier (parser, context, allowRegExp = 0) {
  const { tokenValue, tokenStart } = parser

  nextToken(parser, context | (allowRegExp ? Context.AllowRegExp : 0))

  return parser.finishNode(
    {
      type: 'Identifier',
      name: tokenValue
    },
    tokenStart
  )
}

function parseLiteral (parser, context) {
  const { tokenValue, tokenRaw, tokenStart } = parser
  if (parser.getToken() === Token.BigIntLiteral) {
    return parseBigIntLiteral(parser, context)
  }

  const node = {
    type: 'Literal',
    value: tokenValue
  }
  if (parser.options.raw) {
    node.raw = tokenRaw
  }

  nextToken(parser, context)
  parser.assignable = AssignmentTargetKind.Invalid

  return parser.finishNode(node, tokenStart)
}

function parseNullOrTrueOrFalseLiteral (parser, context) {
  const start = parser.tokenStart
  const raw = KeywordDescTable[parser.getToken() & Token.Type]
  const value = parser.getToken() === Token.NullKeyword ? null : raw === 'true'
  const node = {
    type: 'Literal',
    value
  }

  if (parser.options.raw) {
    node.raw = raw
  }

  nextToken(parser, context)
  parser.assignable = AssignmentTargetKind.Invalid
  return parser.finishNode(node, start)
}

function parseThisExpression (parser, context) {
  const { tokenStart } = parser
  nextToken(parser, context)
  parser.assignable = AssignmentTargetKind.Invalid
  return parser.finishNode(
    {
      type: 'ThisExpression'
    },
    tokenStart
  )
}

function parseFunctionDeclaration (parser, context, scope, privateScope, allowGen, flags, isAsync, start, origin = Origin.None) {
  nextToken(parser, context | Context.AllowRegExp)

  const isGenerator = allowGen ? optionalBit(parser, context, Token.Multiply) : 0

  let id = null
  let funcNameToken

  let functionScope = scope ? parser.createScope() : void 0

  if (parser.getToken() === Token.LeftParen) {
    if ((flags & HoistedClassFlags.Hoisted) === 0) parser.report(Errors.DeclNoName, 'Function')
  } else {
    const kind =
      origin & Origin.TopLevel && ((context & Context.InGlobal) === 0 || (context & Context.Module) === 0)
        ? BindingKind.Variable
        : BindingKind.FunctionLexical | (isAsync ? BindingKind.Async : 0) | (isGenerator ? BindingKind.Generator : 0)

    validateFunctionName(parser, context, parser.getToken())

    if (scope) {
      scope.addVarOrBlock(context, parser.tokenValue, kind, parser.tokenStart, parser.currentLocation, origin)

      functionScope = functionScope?.createChildScope(ScopeKind.FunctionRoot)

      if (flags) {
        if (flags & HoistedClassFlags.Export) {
          parser.declareUnboundVariable(parser.tokenValue)
        }
      }
    }

    funcNameToken = parser.getToken()

    if (parser.getToken() & Token.IsIdentifier) {
      id = parseIdentifier(parser, context)
    } else {
      parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
    }
  }

  {
    const modifierFlags =
      Context.SuperProperty |
      Context.SuperCall |
      Context.InYieldContext |
      Context.InAwaitContext |
      Context.InArgumentList |
      Context.InConstructor

    context =
      ((context | modifierFlags) ^ modifierFlags) |
      Context.AllowNewTarget |
      (isAsync ? Context.InAwaitContext : 0) |
      (isGenerator ? Context.InYieldContext : 0) |
      (isGenerator ? 0 : Context.AllowEscapedKeyword)
  }

  functionScope = functionScope?.createChildScope(ScopeKind.FunctionParams)

  const params = parseFormalParametersOrFormalList(
    parser,
    (context | Context.InArgumentList) & ~Context.InStaticBlock,
    functionScope,
    privateScope,
    0,
    BindingKind.ArgumentList
  )

  const modifierFlags = Context.InGlobal | Context.InSwitch | Context.InIteration | Context.InStaticBlock

  const body = parseFunctionBody(
    parser,
    ((context | modifierFlags) ^ modifierFlags) | Context.InMethodOrFunction | Context.InReturnContext,
    functionScope?.createChildScope(ScopeKind.FunctionBody),
    privateScope,
    funcNameToken,
    functionScope,
    Origin.Declaration
  )

  return parser.finishNode(
    {
      type: 'FunctionDeclaration',
      id,
      params,
      body,
      async: isAsync === 1,
      generator: isGenerator === 1
    },
    start
  )
}

function parseFunctionExpression (parser, context, privateScope, isAsync, inGroup, start) {
  nextToken(parser, context | Context.AllowRegExp)

  const isGenerator = optionalBit(parser, context, Token.Multiply)
  const generatorAndAsyncFlags = (isAsync ? Context.InAwaitContext : 0) | (isGenerator ? Context.InYieldContext : 0)

  let id = null
  let funcNameToken

  let scope = parser.createScopeIfLexical()

  const modifierFlags =
    Context.SuperProperty |
    Context.SuperCall |
    Context.InYieldContext |
    Context.InAwaitContext |
    Context.InArgumentList |
    Context.InConstructor |
    Context.InStaticBlock

  if (parser.getToken() & Token.IsIdentifier) {
    validateFunctionName(
      parser,
      ((context | modifierFlags) ^ modifierFlags) | generatorAndAsyncFlags,
      parser.getToken()
    )

    scope = scope?.createChildScope(ScopeKind.FunctionRoot)

    funcNameToken = parser.getToken()
    id = parseIdentifier(parser, context)
  }

  context =
    ((context | modifierFlags) ^ modifierFlags) |
    Context.AllowNewTarget |
    generatorAndAsyncFlags |
    (isGenerator ? 0 : Context.AllowEscapedKeyword)

  scope = scope?.createChildScope(ScopeKind.FunctionParams)

  const params = parseFormalParametersOrFormalList(
    parser,
    (context | Context.InArgumentList) & ~Context.InStaticBlock,
    scope,
    privateScope,
    inGroup,
    BindingKind.ArgumentList
  )

  const body = parseFunctionBody(
    parser,
    (context & ~(Context.DisallowIn | Context.InSwitch | Context.InGlobal | Context.InIteration | Context.InClass)) |
      Context.InMethodOrFunction |
      Context.InReturnContext,
    scope?.createChildScope(ScopeKind.FunctionBody),
    privateScope,
    funcNameToken,
    scope
  )

  parser.assignable = AssignmentTargetKind.Invalid
  return parser.finishNode(
    {
      type: 'FunctionExpression',
      id,
      params,
      body,
      async: isAsync === 1,
      generator: isGenerator === 1
    },
    start
  )
}

function parseArrayLiteral (parser, context, privateScope, skipInitializer, inGroup) {
  const expr = parseArrayExpressionOrPattern(
    parser,
    context,
    void 0,
    privateScope,
    skipInitializer,
    inGroup,
    0,
    BindingKind.Empty
  )

  if (parser.destructible & DestructuringKind.SeenProto) {
    parser.report(Errors.DuplicateProto)
  }

  if (parser.destructible & DestructuringKind.HasToDestruct) {
    parser.report(Errors.InvalidShorthandPropInit)
  }

  if (expr.type === 'ArrayExpression') parser.assignable = AssignmentTargetKind.Invalid

  return expr
}

function parseArrayExpressionOrPattern (parser, context, scope, privateScope, skipInitializer, inGroup, isPattern, kind, origin = Origin.None) {
  const { tokenStart: start } = parser

  nextToken(parser, context | Context.AllowRegExp)

  const elements = []
  let destructible = DestructuringKind.None

  context = (context | Context.DisallowIn) ^ Context.DisallowIn

  while (parser.getToken() !== Token.RightBracket) {
    if (consumeOpt(parser, context | Context.AllowRegExp, Token.Comma)) {
      elements.push(null)
    } else {
      let left

      const { tokenStart, tokenValue, currentLocation } = parser
      const token = parser.getToken()
      const previousDestructible = destructible

      if (token & Token.IsIdentifier) {
        left = parsePrimaryExpression(parser, context, privateScope, kind, 0, 1, inGroup, 1, tokenStart)

        if (parser.getToken() === Token.Assign) {
          if (parser.assignable & AssignmentTargetKind.Invalid) parser.report(Errors.CantAssignTo)

          nextToken(parser, context | Context.AllowRegExp)

          scope?.addVarOrBlock(context, tokenValue, kind, tokenStart, currentLocation, origin)

          const right = parseExpression(parser, context, privateScope, 1, inGroup, parser.tokenStart)

          left = parser.finishNode(
            isPattern
              ? {
                  type: 'AssignmentPattern',
                  left,
                  right
                }
              : ({
                  type: 'AssignmentExpression',
                  operator: '=',
                  left,
                  right
                }),
            tokenStart
          )

          destructible |=
            (parser.destructible & DestructuringKind.Yield ? DestructuringKind.Yield : 0) |
            (parser.destructible & DestructuringKind.Await ? DestructuringKind.Await : 0)
        } else if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBracket) {
          if (parser.assignable & AssignmentTargetKind.Invalid) {
            destructible |= DestructuringKind.CannotDestruct
          } else {
            scope?.addVarOrBlock(context, tokenValue, kind, tokenStart, currentLocation, origin)
          }
          destructible |=
            (parser.destructible & DestructuringKind.Yield ? DestructuringKind.Yield : 0) |
            (parser.destructible & DestructuringKind.Await ? DestructuringKind.Await : 0)
        } else {
          destructible |=
            kind & BindingKind.ArgumentList
              ? DestructuringKind.Assignable
              : (kind & BindingKind.Empty) === 0
                ? DestructuringKind.CannotDestruct
                : 0

          left = parseMemberOrUpdateExpression(parser, context, privateScope, left, inGroup, 0, tokenStart)

          if (parser.getToken() !== Token.Comma && parser.getToken() !== Token.RightBracket) {
            if (parser.getToken() !== Token.Assign) destructible |= DestructuringKind.CannotDestruct
            left = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, left)
          } else if (parser.getToken() !== Token.Assign) {
            destructible |=
              parser.assignable & AssignmentTargetKind.Simple
                ? DestructuringKind.Assignable
                : DestructuringKind.CannotDestruct
          }
        }
      } else if (token & Token.IsPatternStart) {
        left =
          parser.getToken() === Token.LeftBrace
            ? parseObjectLiteralOrPattern(parser, context, scope, privateScope, 0, inGroup, isPattern, kind, origin)
            : parseArrayExpressionOrPattern(parser, context, scope, privateScope, 0, inGroup, isPattern, kind, origin)

        destructible |= parser.destructible

        parser.assignable =
          parser.destructible & DestructuringKind.CannotDestruct
            ? AssignmentTargetKind.Invalid
            : AssignmentTargetKind.Simple

        if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBracket) {
          if (parser.assignable & AssignmentTargetKind.Invalid) {
            destructible |= DestructuringKind.CannotDestruct
          }
        } else if (parser.destructible & DestructuringKind.HasToDestruct) {
          parser.report(Errors.InvalidDestructuringTarget)
        } else {
          left = parseMemberOrUpdateExpression(parser, context, privateScope, left, inGroup, 0, tokenStart)
          destructible =
            parser.assignable & AssignmentTargetKind.Invalid
              ? DestructuringKind.CannotDestruct
              : DestructuringKind.Assignable

          if (parser.getToken() !== Token.Comma && parser.getToken() !== Token.RightBracket) {
            left = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, left)
          } else if (parser.getToken() !== Token.Assign) {
            destructible |=
              parser.assignable & AssignmentTargetKind.Simple
                ? DestructuringKind.Assignable
                : DestructuringKind.CannotDestruct
          }
        }
      } else if (token === Token.Ellipsis) {
        left = parseSpreadOrRestElement(
          parser,
          context,
          scope,
          privateScope,
          Token.RightBracket,
          kind,
          0,
          inGroup,
          isPattern,
          origin
        )
        destructible |= parser.destructible
        if (parser.getToken() !== Token.Comma && parser.getToken() !== Token.RightBracket)
          parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
      } else {
        left = parseLeftHandSideExpression(
          parser,
          context,
          privateScope,
          1,
          0,
          1,
          context & Context.DisallowIn ? 0 : 1
        )

        if (parser.getToken() !== Token.Comma && parser.getToken() !== Token.RightBracket) {
          if (parser.getToken() !== Token.Assign) destructible |= DestructuringKind.CannotDestruct
          left = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, left)
          if (token === Token.LeftParen) {
            destructible |=
              kind & (BindingKind.Empty | BindingKind.ArgumentList)
                ? DestructuringKind.Assignable
                : DestructuringKind.CannotDestruct
          } else {
            destructible |= DestructuringKind.Assignable
          }
        } else if (parser.assignable & AssignmentTargetKind.Invalid) {
          destructible |= DestructuringKind.CannotDestruct
        } else if (token === Token.LeftParen) {
          destructible |=
            parser.assignable & AssignmentTargetKind.Simple && kind & (BindingKind.Empty | BindingKind.ArgumentList)
              ? DestructuringKind.Assignable
              : DestructuringKind.CannotDestruct
        } else {
          destructible |= DestructuringKind.Assignable
        }
      }

      destructible |= previousDestructible

      elements.push(left)

      if (consumeOpt(parser, context | Context.AllowRegExp, Token.Comma)) {
        if (parser.getToken() === Token.RightBracket) break
      } else break
    }
  }

  consume(parser, context, Token.RightBracket)

  const node = parser.finishNode(
    {
      type: isPattern ? 'ArrayPattern' : 'ArrayExpression',
      elements
    },
    start
  )

  if (!skipInitializer && parser.getToken() & Token.IsAssignOp) {
    return parseArrayOrObjectAssignmentPattern(
      parser,
      context,
      privateScope,
      destructible,
      inGroup,
      isPattern,
      start,
      node
    )
  }

  parser.destructible = destructible

  return node
}

function parseArrayOrObjectAssignmentPattern (parser, context, privateScope, destructible, inGroup, isPattern, start, node) {
  if (parser.getToken() !== Token.Assign) parser.report(Errors.CantAssignTo)

  nextToken(parser, context | Context.AllowRegExp)

  if (destructible & DestructuringKind.CannotDestruct) parser.report(Errors.CantAssignTo)

  if (!isPattern) reinterpretToPattern(parser, node)

  const { tokenStart } = parser

  const right = parseExpression(parser, context, privateScope, 1, inGroup, tokenStart)

  parser.destructible =
    ((destructible | DestructuringKind.SeenProto | DestructuringKind.HasToDestruct) ^
      (DestructuringKind.HasToDestruct | DestructuringKind.SeenProto)) |
    (parser.destructible & DestructuringKind.Await ? DestructuringKind.Await : 0) |
    (parser.destructible & DestructuringKind.Yield ? DestructuringKind.Yield : 0)

  return parser.finishNode(
    isPattern
      ? {
          type: 'AssignmentPattern',
          left: node,
          right
        }
      : ({
          type: 'AssignmentExpression',
          left: node,
          operator: '=',
          right
        }),
    start
  )
}

function parseSpreadOrRestElement (parser, context, scope, privateScope, closingToken, kind, isAsync, inGroup, isPattern, origin = Origin.None) {
  const { tokenStart: start } = parser

  nextToken(parser, context | Context.AllowRegExp)

  let argument = null
  let destructible = DestructuringKind.None

  const { tokenValue, tokenStart, currentLocation } = parser
  let token = parser.getToken()

  if (token & Token.IsIdentifier) {
    parser.assignable = AssignmentTargetKind.Simple

    argument = parsePrimaryExpression(parser, context, privateScope, kind, 0, 1, inGroup, 1, tokenStart)

    token = parser.getToken()

    argument = parseMemberOrUpdateExpression(
      parser,
      context,
      privateScope,
      argument,
      inGroup,
      0,
      tokenStart
    )

    if (parser.getToken() !== Token.Comma && parser.getToken() !== closingToken) {
      if (parser.assignable & AssignmentTargetKind.Invalid && parser.getToken() === Token.Assign)
        parser.report(Errors.InvalidDestructuringTarget)

      destructible |= DestructuringKind.CannotDestruct

      argument = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, argument)
    }

    if (parser.assignable & AssignmentTargetKind.Invalid) {
      destructible |= DestructuringKind.CannotDestruct
    } else if (token === closingToken || token === Token.Comma) {
      scope?.addVarOrBlock(context, tokenValue, kind, tokenStart, currentLocation, origin)
    } else {
      destructible |= DestructuringKind.Assignable
    }

    destructible |= parser.destructible & DestructuringKind.Await ? DestructuringKind.Await : 0
  } else if (token === closingToken) {
    parser.report(Errors.RestMissingArg)
  } else if (token & Token.IsPatternStart) {
    argument = (
      parser.getToken() === Token.LeftBrace
        ? parseObjectLiteralOrPattern(parser, context, scope, privateScope, 1, inGroup, isPattern, kind, origin)
        : parseArrayExpressionOrPattern(parser, context, scope, privateScope, 1, inGroup, isPattern, kind, origin)
    )

    token = parser.getToken()

    if (token !== Token.Assign && token !== closingToken && token !== Token.Comma) {
      if (parser.destructible & DestructuringKind.HasToDestruct) parser.report(Errors.InvalidDestructuringTarget)

      argument = parseMemberOrUpdateExpression(parser, context, privateScope, argument, inGroup, 0, tokenStart)

      destructible |= parser.assignable & AssignmentTargetKind.Simple ? 0 : DestructuringKind.CannotDestruct

      if ((parser.getToken() & Token.IsAssignOp) === Token.IsAssignOp) {
        if (parser.getToken() !== Token.Assign) destructible |= DestructuringKind.CannotDestruct
        argument = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, argument)
      } else {
        if ((parser.getToken() & Token.IsBinaryOp) === Token.IsBinaryOp) {
          argument = parseBinaryExpression(parser, context, privateScope, 1, tokenStart, 4, token, argument)
        }
        if (consumeOpt(parser, context | Context.AllowRegExp, Token.QuestionMark)) {
          argument = parseConditionalExpression(parser, context, privateScope, argument, tokenStart)
        }
        destructible |=
          parser.assignable & AssignmentTargetKind.Simple
            ? DestructuringKind.Assignable
            : DestructuringKind.CannotDestruct
      }
    } else {
      destructible |=
        closingToken === Token.RightBrace && token !== Token.Assign
          ? DestructuringKind.CannotDestruct
          : parser.destructible
    }
  } else {
    destructible |= DestructuringKind.Assignable

    argument = parseLeftHandSideExpression(
      parser,
      context,
      privateScope,
      1,
      inGroup,
      1,
      context & Context.DisallowIn ? 0 : 1
    )

    const token = parser.getToken()

    if (token === Token.Assign) {
      if (parser.assignable & AssignmentTargetKind.Invalid) parser.report(Errors.CantAssignTo)

      argument = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, argument)

      destructible |= DestructuringKind.CannotDestruct
    } else {
      if (token === Token.Comma) {
        destructible |= DestructuringKind.CannotDestruct
      } else if (token !== closingToken) {
        argument = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, argument)
      }

      destructible |=
        parser.assignable & AssignmentTargetKind.Simple
          ? DestructuringKind.Assignable
          : DestructuringKind.CannotDestruct
    }

    parser.destructible = destructible

    if (parser.getToken() !== closingToken && parser.getToken() !== Token.Comma)
      parser.report(Errors.UnclosedSpreadElement)

    return parser.finishNode(
      {
        type: isPattern ? 'RestElement' : 'SpreadElement',
        argument: argument
      },
      start
    )
  }

  if (parser.getToken() !== closingToken) {
    if (kind & BindingKind.ArgumentList)
      destructible |= isAsync ? DestructuringKind.CannotDestruct : DestructuringKind.Assignable

    if (consumeOpt(parser, context | Context.AllowRegExp, Token.Assign)) {
      if (destructible & DestructuringKind.CannotDestruct) parser.report(Errors.CantAssignTo)

      reinterpretToPattern(parser, argument)

      const right = parseExpression(parser, context, privateScope, 1, inGroup, parser.tokenStart)

      argument = parser.finishNode(
        isPattern
          ? {
              type: 'AssignmentPattern',
              left: argument,
              right
            }
          : ({
              type: 'AssignmentExpression',
              left: argument,
              operator: '=',
              right
            }),
        tokenStart
      )

      destructible = DestructuringKind.CannotDestruct
    } else {
      destructible |= DestructuringKind.CannotDestruct
    }
  }

  parser.destructible = destructible

  return parser.finishNode(
    {
      type: isPattern ? 'RestElement' : 'SpreadElement',
      argument: argument
    },
    start
  )
}

function parseMethodDefinition (parser, context, privateScope, kind, inGroup, start) {
  const modifierFlags =
    Context.InYieldContext |
    Context.InAwaitContext |
    Context.InArgumentList |
    ((kind & PropertyKind.Constructor) === 0 ? Context.SuperCall | Context.InConstructor : 0)

  context =
    ((context | modifierFlags) ^ modifierFlags) |
    (kind & PropertyKind.Generator ? Context.InYieldContext : 0) |
    (kind & PropertyKind.Async ? Context.InAwaitContext : 0) |
    (kind & PropertyKind.Constructor ? Context.InConstructor : 0) |
    Context.SuperProperty |
    Context.InMethodOrFunction |
    Context.AllowNewTarget

  let scope = parser.createScopeIfLexical(ScopeKind.FunctionParams)

  const params = parseMethodFormals(
    parser,
    (context | Context.InArgumentList) & ~Context.InStaticBlock,
    scope,
    privateScope,
    kind,
    BindingKind.ArgumentList,
    inGroup
  )

  scope = scope?.createChildScope(ScopeKind.FunctionBody)

  const body = parseFunctionBody(
    parser,
    (context &
      ~(Context.DisallowIn | Context.InSwitch | Context.InGlobal | Context.InIteration | Context.InStaticBlock)) |
      Context.InMethodOrFunction |
      Context.InReturnContext,
    scope,
    privateScope,
    void 0,
    scope?.parent
  )

  return parser.finishNode(
    {
      type: 'FunctionExpression',
      params,
      body,
      async: (kind & PropertyKind.Async) > 0,
      generator: (kind & PropertyKind.Generator) > 0,
      id: null
    },
    start
  )
}

function parseObjectLiteral (parser, context, privateScope, skipInitializer, inGroup) {
  const expr = parseObjectLiteralOrPattern(
    parser,
    context,
    void 0,
    privateScope,
    skipInitializer,
    inGroup,
    0,
    BindingKind.Empty
  )

  if (parser.destructible & DestructuringKind.SeenProto) {
    parser.report(Errors.DuplicateProto)
  }

  if (parser.destructible & DestructuringKind.HasToDestruct) {
    parser.report(Errors.InvalidShorthandPropInit)
  }

  if (expr.type === 'ObjectExpression') parser.assignable = AssignmentTargetKind.Invalid

  return expr
}

function validatePropertyModifier (parser, token) {
  if (token === Token.AsyncKeyword) {
    if (parser.flags & Flags.NewLine) parser.report(Errors.AsyncRestrictedProd)
  } else if (token !== Token.GetKeyword && token !== Token.SetKeyword) {
    parser.report(Errors.Unexpected)
  }
}

function parseObjectLiteralOrPattern (parser, context, scope, privateScope, skipInitializer, inGroup, isPattern, kind, origin = Origin.None) {
  const { tokenStart: start } = parser

  nextToken(parser, context)

  const properties = []
  let destructible = DestructuringKind.None
  let prototypeCount = 0

  context = (context | Context.DisallowIn) ^ Context.DisallowIn

  while (parser.getToken() !== Token.RightBrace) {
    const { tokenValue, tokenStart, currentLocation } = parser
    const token = parser.getToken()
    const previousDestructible = destructible

    if (token === Token.Ellipsis) {
      properties.push(
        parseSpreadOrRestElement(
          parser,
          context,
          scope,
          privateScope,
          Token.RightBrace,
          kind,
          0,
          inGroup,
          isPattern,
          origin
        )
      )
    } else {
      let state = PropertyKind.None
      let key = null
      let value
      if (
        parser.getToken() & Token.IsIdentifier ||
        parser.getToken() === Token.EscapedReserved ||
        parser.getToken() === Token.EscapedFutureReserved
      ) {
        key = parseIdentifier(parser, context)

        if (
          parser.getToken() === Token.Comma ||
          parser.getToken() === Token.RightBrace ||
          parser.getToken() === Token.Assign
        ) {
          state |= PropertyKind.Shorthand

          if (
            token === Token.EscapedFutureReserved ||
            (token & Token.IsEscaped && context & Context.InYieldContext && tokenValue === 'yield')
          ) {
            parser.report(Errors.InvalidEscapedKeyword)
          }

          if (
            context & Context.InClass &&
            !(context & Context.InMethodOrFunction) &&
            !(context & Context.InArgumentList) &&
            tokenValue === 'arguments'
          )
            throw new ParseError(tokenStart, currentLocation, Errors.InvalidClassFieldArgEval)

          if (context & Context.Strict && (token & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
            destructible |= DestructuringKind.CannotDestruct
          } else {
            validateBindingIdentifier(parser, context, kind, token, 0)
          }

          scope?.addVarOrBlock(context, tokenValue, kind, tokenStart, currentLocation, origin)

          if (consumeOpt(parser, context | Context.AllowRegExp, Token.Assign)) {
            destructible |= DestructuringKind.HasToDestruct

            const right = parseExpression(parser, context, privateScope, 1, inGroup, parser.tokenStart)

            destructible |=
              (parser.destructible & DestructuringKind.Yield ? DestructuringKind.Yield : 0) |
              (parser.destructible & DestructuringKind.Await ? DestructuringKind.Await : 0)

            value = parser.finishNode(
              {
                type: 'AssignmentPattern',
                left: parser.cloneIdentifier(key),
                right
              },
              tokenStart
            )
          } else {
            destructible |=
              ((token & Token.Type) === (Token.AwaitKeyword & Token.Type) ? DestructuringKind.Await : 0) |
              (token === Token.EscapedReserved ? DestructuringKind.CannotDestruct : 0)
            value = parser.cloneIdentifier(key)
          }
        } else if (consumeOpt(parser, context | Context.AllowRegExp, Token.Colon)) {
          const { tokenStart, currentLocation } = parser

          if (tokenValue === '__proto__') prototypeCount++

          if (parser.getToken() & Token.IsIdentifier) {
            const tokenAfterColon = parser.getToken()
            const valueAfterColon = parser.tokenValue

            value = parsePrimaryExpression(parser, context, privateScope, kind, 0, 1, inGroup, 1, tokenStart)

            const token = parser.getToken()

            value = parseMemberOrUpdateExpression(parser, context, privateScope, value, inGroup, 0, tokenStart)

            if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBrace) {
              if (token === Token.Assign || token === Token.RightBrace || token === Token.Comma) {
                destructible |= parser.destructible & DestructuringKind.Await ? DestructuringKind.Await : 0
                if (parser.assignable & AssignmentTargetKind.Invalid) {
                  destructible |= DestructuringKind.CannotDestruct
                } else if ((tokenAfterColon & Token.IsIdentifier) === Token.IsIdentifier) {
                  scope?.addVarOrBlock(context, valueAfterColon, kind, tokenStart, currentLocation, origin)
                }
              } else {
                destructible |=
                  parser.assignable & AssignmentTargetKind.Simple
                    ? DestructuringKind.Assignable
                    : DestructuringKind.CannotDestruct
              }
            } else if ((parser.getToken() & Token.IsAssignOp) === Token.IsAssignOp) {
              if (parser.assignable & AssignmentTargetKind.Invalid) {
                destructible |= DestructuringKind.CannotDestruct
              } else if (token !== Token.Assign) {
                destructible |= DestructuringKind.Assignable
              } else {
                scope?.addVarOrBlock(context, valueAfterColon, kind, tokenStart, currentLocation, origin)
              }
              value = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, value)
            } else {
              destructible |= DestructuringKind.CannotDestruct
              if ((parser.getToken() & Token.IsBinaryOp) === Token.IsBinaryOp) {
                value = parseBinaryExpression(parser, context, privateScope, 1, tokenStart, 4, token, value)
              }
              if (consumeOpt(parser, context | Context.AllowRegExp, Token.QuestionMark)) {
                value = parseConditionalExpression(parser, context, privateScope, value, tokenStart)
              }
            }
          } else if ((parser.getToken() & Token.IsPatternStart) === Token.IsPatternStart) {
            value =
              parser.getToken() === Token.LeftBracket
                ? parseArrayExpressionOrPattern(
                    parser,
                    context,
                    scope,
                    privateScope,
                    0,
                    inGroup,
                    isPattern,
                    kind,
                    origin
                  )
                : parseObjectLiteralOrPattern(
                    parser,
                    context,
                    scope,
                    privateScope,
                    0,
                    inGroup,
                    isPattern,
                    kind,
                    origin
                  )

            destructible = parser.destructible

            parser.assignable =
              destructible & DestructuringKind.CannotDestruct
                ? AssignmentTargetKind.Invalid
                : AssignmentTargetKind.Simple

            if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBrace) {
              if (parser.assignable & AssignmentTargetKind.Invalid) destructible |= DestructuringKind.CannotDestruct
            } else if (parser.destructible & DestructuringKind.HasToDestruct) {
              parser.report(Errors.InvalidDestructuringTarget)
            } else {
              value = parseMemberOrUpdateExpression(
                parser,
                context,
                privateScope,
                value,
                inGroup,
                0,
                tokenStart
              )

              destructible =
                parser.assignable & AssignmentTargetKind.Invalid
                  ? DestructuringKind.CannotDestruct
                  : DestructuringKind.Assignable

              if ((parser.getToken() & Token.IsAssignOp) === Token.IsAssignOp) {
                value = parseAssignmentExpressionOrPattern(
                  parser,
                  context,
                  privateScope,
                  inGroup,
                  isPattern,
                  tokenStart,
                  value
                )
              } else {
                if ((parser.getToken() & Token.IsBinaryOp) === Token.IsBinaryOp) {
                  value = parseBinaryExpression(parser, context, privateScope, 1, tokenStart, 4, token, value)
                }
                if (consumeOpt(parser, context | Context.AllowRegExp, Token.QuestionMark)) {
                  value = parseConditionalExpression(parser, context, privateScope, value, tokenStart)
                }
                destructible |=
                  parser.assignable & AssignmentTargetKind.Simple
                    ? DestructuringKind.Assignable
                    : DestructuringKind.CannotDestruct
              }
            }
          } else {
            value = parseLeftHandSideExpression(
              parser,
              context,
              privateScope,
              1,
              inGroup,
              1,
              context & Context.DisallowIn ? 0 : 1
            )

            destructible |=
              parser.assignable & AssignmentTargetKind.Simple
                ? DestructuringKind.Assignable
                : DestructuringKind.CannotDestruct

            if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBrace) {
              if (parser.assignable & AssignmentTargetKind.Invalid) destructible |= DestructuringKind.CannotDestruct
            } else {
              value = parseMemberOrUpdateExpression(parser, context, privateScope, value, inGroup, 0, tokenStart)

              destructible =
                parser.assignable & AssignmentTargetKind.Invalid
                  ? DestructuringKind.CannotDestruct
                  : DestructuringKind.Assignable

              if (parser.getToken() !== Token.Comma && token !== Token.RightBrace) {
                if (parser.getToken() !== Token.Assign) destructible |= DestructuringKind.CannotDestruct
                value = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, value)
              }
            }
          }
        } else if (parser.getToken() === Token.LeftBracket) {
          validatePropertyModifier(parser, token)
          destructible |= DestructuringKind.CannotDestruct
          if (token === Token.AsyncKeyword) state |= PropertyKind.Async

          state |=
            (token === Token.GetKeyword
              ? PropertyKind.Getter
              : token === Token.SetKeyword
                ? PropertyKind.Setter
                : PropertyKind.Method) | PropertyKind.Computed

          key = parseComputedPropertyName(parser, context, privateScope, inGroup)
          destructible |= parser.assignable

          value = parseMethodDefinition(parser, context, privateScope, state, inGroup, parser.tokenStart)
        } else if (parser.getToken() & Token.IsIdentifier) {
          destructible |= DestructuringKind.CannotDestruct
          if (token === Token.EscapedReserved) parser.report(Errors.InvalidEscapedKeyword)
          validatePropertyModifier(parser, token)
          if (token === Token.AsyncKeyword) {
            state |= PropertyKind.Async | PropertyKind.Method
          } else if (token === Token.GetKeyword) {
            state |= PropertyKind.Getter
          } else {
            state |= PropertyKind.Setter
          }
          key = parseIdentifier(parser, context)

          value = parseMethodDefinition(parser, context, privateScope, state, inGroup, parser.tokenStart)
        } else if (parser.getToken() === Token.LeftParen) {
          destructible |= DestructuringKind.CannotDestruct
          state |= PropertyKind.Method
          value = parseMethodDefinition(parser, context, privateScope, state, inGroup, parser.tokenStart)
        } else if (parser.getToken() === Token.Multiply) {
          destructible |= DestructuringKind.CannotDestruct

          if (token === Token.GetKeyword) {
            parser.report(Errors.InvalidGeneratorGetter)
          } else if (token === Token.SetKeyword) {
            parser.report(Errors.InvalidGeneratorSetter)
          } else if (token !== Token.AsyncKeyword) {
            parser.report(Errors.UnexpectedToken, KeywordDescTable[Token.Multiply & Token.Type])
          } else if (parser.flags & Flags.NewLine) {
            parser.report(Errors.AsyncRestrictedProd)
          }

          nextToken(parser, context)

          state |=
            PropertyKind.Generator | PropertyKind.Method | (token === Token.AsyncKeyword ? PropertyKind.Async : 0)

          if (parser.getToken() & Token.IsIdentifier) {
            key = parseIdentifier(parser, context)
          } else if ((parser.getToken() & Token.IsStringOrNumber) === Token.IsStringOrNumber) {
            key = parseLiteral(parser, context)
          } else if (parser.getToken() === Token.LeftBracket) {
            state |= PropertyKind.Computed
            key = parseComputedPropertyName(parser, context, privateScope, inGroup)
            destructible |= parser.assignable
          } else {
            parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
          }
          value = parseMethodDefinition(parser, context, privateScope, state, inGroup, parser.tokenStart)
        } else if ((parser.getToken() & Token.IsStringOrNumber) === Token.IsStringOrNumber) {
          validatePropertyModifier(parser, token)
          if (token === Token.AsyncKeyword) state |= PropertyKind.Async

          state |=
            token === Token.GetKeyword
              ? PropertyKind.Getter
              : token === Token.SetKeyword
                ? PropertyKind.Setter
                : PropertyKind.Method

          destructible |= DestructuringKind.CannotDestruct

          key = parseLiteral(parser, context)

          value = parseMethodDefinition(parser, context, privateScope, state, inGroup, parser.tokenStart)
        } else {
          parser.report(Errors.UnexpectedCharAfterObjLit)
        }
      } else if ((parser.getToken() & Token.IsStringOrNumber) === Token.IsStringOrNumber) {
        key = parseLiteral(parser, context)

        if (parser.getToken() === Token.Colon) {
          consume(parser, context | Context.AllowRegExp, Token.Colon)

          const { tokenStart } = parser

          if (tokenValue === '__proto__') prototypeCount++

          if (parser.getToken() & Token.IsIdentifier) {
            value = parsePrimaryExpression(parser, context, privateScope, kind, 0, 1, inGroup, 1, tokenStart)

            const { tokenValue: valueAfterColon, tokenStart: start, currentLocation } = parser
            const token = parser.getToken()

            value = parseMemberOrUpdateExpression(parser, context, privateScope, value, inGroup, 0, tokenStart)

            if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBrace) {
              if (token === Token.Assign || token === Token.RightBrace || token === Token.Comma) {
                if (parser.assignable & AssignmentTargetKind.Invalid) {
                  destructible |= DestructuringKind.CannotDestruct
                } else {
                  scope?.addVarOrBlock(context, valueAfterColon, kind, start, currentLocation, origin)
                }
              } else {
                destructible |=
                  parser.assignable & AssignmentTargetKind.Simple
                    ? DestructuringKind.Assignable
                    : DestructuringKind.CannotDestruct
              }
            } else if (parser.getToken() === Token.Assign) {
              if (parser.assignable & AssignmentTargetKind.Invalid) {
                destructible |= DestructuringKind.CannotDestruct
              } else if (token !== Token.Assign) {
                destructible |= DestructuringKind.Assignable
              } else {
                scope?.addVarOrBlock(context, valueAfterColon, kind, start, currentLocation, origin)
              }
              value = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, value)
            } else {
              destructible |= DestructuringKind.CannotDestruct
              value = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, value)
            }
          } else if ((parser.getToken() & Token.IsPatternStart) === Token.IsPatternStart) {
            value =
              parser.getToken() === Token.LeftBracket
                ? parseArrayExpressionOrPattern(
                    parser,
                    context,
                    scope,
                    privateScope,
                    0,
                    inGroup,
                    isPattern,
                    kind,
                    origin
                  )
                : parseObjectLiteralOrPattern(
                    parser,
                    context,
                    scope,
                    privateScope,
                    0,
                    inGroup,
                    isPattern,
                    kind,
                    origin
                  )

            destructible = parser.destructible

            parser.assignable =
              destructible & DestructuringKind.CannotDestruct
                ? AssignmentTargetKind.Invalid
                : AssignmentTargetKind.Simple

            if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBrace) {
              if (parser.assignable & AssignmentTargetKind.Invalid) {
                destructible |= DestructuringKind.CannotDestruct
              }
            } else if ((parser.destructible & DestructuringKind.HasToDestruct) !== DestructuringKind.HasToDestruct) {
              value = parseMemberOrUpdateExpression(
                parser,
                context,
                privateScope,
                value,
                inGroup,
                0,
                tokenStart
              )
              destructible =
                parser.assignable & AssignmentTargetKind.Invalid
                  ? DestructuringKind.CannotDestruct
                  : DestructuringKind.Assignable

              if ((parser.getToken() & Token.IsAssignOp) === Token.IsAssignOp) {
                value = parseAssignmentExpressionOrPattern(
                  parser,
                  context,
                  privateScope,
                  inGroup,
                  isPattern,
                  tokenStart,
                  value
                )
              } else {
                if ((parser.getToken() & Token.IsBinaryOp) === Token.IsBinaryOp) {
                  value = parseBinaryExpression(parser, context, privateScope, 1, tokenStart, 4, token, value)
                }
                if (consumeOpt(parser, context | Context.AllowRegExp, Token.QuestionMark)) {
                  value = parseConditionalExpression(parser, context, privateScope, value, tokenStart)
                }
                destructible |=
                  parser.assignable & AssignmentTargetKind.Simple
                    ? DestructuringKind.Assignable
                    : DestructuringKind.CannotDestruct
              }
            }
          } else {
            value = parseLeftHandSideExpression(
              parser,
              context,
              privateScope,
              1,
              0,
              1,
              context & Context.DisallowIn ? 0 : 1
            )

            destructible |=
              parser.assignable & AssignmentTargetKind.Simple
                ? DestructuringKind.Assignable
                : DestructuringKind.CannotDestruct

            if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBrace) {
              if (parser.assignable & AssignmentTargetKind.Invalid) {
                destructible |= DestructuringKind.CannotDestruct
              }
            } else {
              value = parseMemberOrUpdateExpression(parser, context, privateScope, value, inGroup, 0, tokenStart)

              destructible =
                parser.assignable & AssignmentTargetKind.Simple
                  ? DestructuringKind.Assignable
                  : DestructuringKind.CannotDestruct

              if (parser.getToken() !== Token.Comma && parser.getToken() !== Token.RightBrace) {
                if (parser.getToken() !== Token.Assign) destructible |= DestructuringKind.CannotDestruct
                value = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, value)
              }
            }
          }
        } else if (parser.getToken() === Token.LeftParen) {
          state |= PropertyKind.Method
          value = parseMethodDefinition(parser, context, privateScope, state, inGroup, parser.tokenStart)
          destructible = DestructuringKind.CannotDestruct
        } else {
          parser.report(Errors.InvalidObjLitKey)
        }
      } else if (parser.getToken() === Token.LeftBracket) {
        key = parseComputedPropertyName(parser, context, privateScope, inGroup)

        destructible |= parser.destructible & DestructuringKind.Yield ? DestructuringKind.Yield : 0

        state |= PropertyKind.Computed

        if (parser.getToken() === Token.Colon) {
          nextToken(parser, context | Context.AllowRegExp)

          const { tokenStart, tokenValue, currentLocation } = parser
          const tokenAfterColon = parser.getToken()

          if (parser.getToken() & Token.IsIdentifier) {
            value = parsePrimaryExpression(parser, context, privateScope, kind, 0, 1, inGroup, 1, tokenStart)

            const token = parser.getToken()

            value = parseMemberOrUpdateExpression(parser, context, privateScope, value, inGroup, 0, tokenStart)

            if ((parser.getToken() & Token.IsAssignOp) === Token.IsAssignOp) {
              destructible |=
                parser.assignable & AssignmentTargetKind.Simple
                  ? token === Token.Assign
                    ? 0
                    : DestructuringKind.Assignable
                  : DestructuringKind.CannotDestruct
              if (
                parser.assignable & AssignmentTargetKind.Simple &&
                token === Token.Assign &&
                (tokenAfterColon & Token.IsIdentifier) === Token.IsIdentifier
              ) {
                scope?.addVarOrBlock(context, tokenValue, kind, tokenStart, currentLocation, origin)
              }
              value = parseAssignmentExpressionOrPattern(
                parser,
                context,
                privateScope,
                inGroup,
                isPattern,
                tokenStart,
                value
              )
            } else if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBrace) {
              if (token === Token.Assign || token === Token.RightBrace || token === Token.Comma) {
                if (parser.assignable & AssignmentTargetKind.Invalid) {
                  destructible |= DestructuringKind.CannotDestruct
                } else if ((tokenAfterColon & Token.IsIdentifier) === Token.IsIdentifier) {
                  scope?.addVarOrBlock(context, tokenValue, kind, tokenStart, currentLocation, origin)
                }
              } else {
                destructible |=
                  parser.assignable & AssignmentTargetKind.Simple
                    ? DestructuringKind.Assignable
                    : DestructuringKind.CannotDestruct
              }
            } else {
              destructible |= DestructuringKind.CannotDestruct
              value = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, value)
            }
          } else if ((parser.getToken() & Token.IsPatternStart) === Token.IsPatternStart) {
            value =
              parser.getToken() === Token.LeftBracket
                ? parseArrayExpressionOrPattern(
                    parser,
                    context,
                    scope,
                    privateScope,
                    0,
                    inGroup,
                    isPattern,
                    kind,
                    origin
                  )
                : parseObjectLiteralOrPattern(
                    parser,
                    context,
                    scope,
                    privateScope,
                    0,
                    inGroup,
                    isPattern,
                    kind,
                    origin
                  )

            destructible = parser.destructible

            parser.assignable =
              destructible & DestructuringKind.CannotDestruct
                ? AssignmentTargetKind.Invalid
                : AssignmentTargetKind.Simple

            if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBrace) {
              if (parser.assignable & AssignmentTargetKind.Invalid) destructible |= DestructuringKind.CannotDestruct
            } else if (destructible & DestructuringKind.HasToDestruct) {
              parser.report(Errors.InvalidShorthandPropInit)
            } else {
              value = parseMemberOrUpdateExpression(
                parser,
                context,
                privateScope,
                value,
                inGroup,
                0,
                tokenStart
              )

              destructible =
                parser.assignable & AssignmentTargetKind.Invalid
                  ? destructible | DestructuringKind.CannotDestruct
                  : DestructuringKind.Assignable

              if ((parser.getToken() & Token.IsAssignOp) === Token.IsAssignOp) {
                if (parser.getToken() !== Token.Assign) destructible |= DestructuringKind.CannotDestruct
                value = parseAssignmentExpressionOrPattern(
                  parser,
                  context,
                  privateScope,
                  inGroup,
                  isPattern,
                  tokenStart,
                  value
                )
              } else {
                if ((parser.getToken() & Token.IsBinaryOp) === Token.IsBinaryOp) {
                  value = parseBinaryExpression(parser, context, privateScope, 1, tokenStart, 4, token, value)
                }
                if (consumeOpt(parser, context | Context.AllowRegExp, Token.QuestionMark)) {
                  value = parseConditionalExpression(parser, context, privateScope, value, tokenStart)
                }
                destructible |=
                  parser.assignable & AssignmentTargetKind.Simple
                    ? DestructuringKind.Assignable
                    : DestructuringKind.CannotDestruct
              }
            }
          } else {
            value = parseLeftHandSideExpression(
              parser,
              context,
              privateScope,
              1,
              0,
              1,
              context & Context.DisallowIn ? 0 : 1
            )

            destructible |=
              parser.assignable & AssignmentTargetKind.Simple
                ? DestructuringKind.Assignable
                : DestructuringKind.CannotDestruct

            if (parser.getToken() === Token.Comma || parser.getToken() === Token.RightBrace) {
              if (parser.assignable & AssignmentTargetKind.Invalid) destructible |= DestructuringKind.CannotDestruct
            } else {
              value = parseMemberOrUpdateExpression(parser, context, privateScope, value, inGroup, 0, tokenStart)

              destructible =
                parser.assignable & AssignmentTargetKind.Simple
                  ? DestructuringKind.Assignable
                  : DestructuringKind.CannotDestruct

              if (parser.getToken() !== Token.Comma && parser.getToken() !== Token.RightBrace) {
                if (parser.getToken() !== Token.Assign) destructible |= DestructuringKind.CannotDestruct
                value = parseAssignmentExpression(parser, context, privateScope, inGroup, isPattern, tokenStart, value)
              }
            }
          }
        } else if (parser.getToken() === Token.LeftParen) {
          state |= PropertyKind.Method

          value = parseMethodDefinition(parser, context, privateScope, state, inGroup, parser.tokenStart)

          destructible = DestructuringKind.CannotDestruct
        } else {
          parser.report(Errors.InvalidComputedPropName)
        }
      } else if (token === Token.Multiply) {
        consume(parser, context | Context.AllowRegExp, Token.Multiply)

        state |= PropertyKind.Generator

        if (parser.getToken() & Token.IsIdentifier) {
          const token = parser.getToken()

          key = parseIdentifier(parser, context)

          state |= PropertyKind.Method

          if (parser.getToken() === Token.LeftParen) {
            destructible |= DestructuringKind.CannotDestruct
            value = parseMethodDefinition(parser, context, privateScope, state, inGroup, parser.tokenStart)
          } else {
            throw new ParseError(
              parser.tokenStart,
              parser.currentLocation,
              token === Token.AsyncKeyword
                ? Errors.InvalidAsyncGetter
                : token === Token.GetKeyword || parser.getToken() === Token.SetKeyword
                  ? Errors.InvalidGetSetGenerator
                  : Errors.InvalidGenMethodShorthand,
              KeywordDescTable[token & Token.Type]
            )
          }
        } else if ((parser.getToken() & Token.IsStringOrNumber) === Token.IsStringOrNumber) {
          destructible |= DestructuringKind.CannotDestruct
          key = parseLiteral(parser, context)
          state |= PropertyKind.Method
          value = parseMethodDefinition(parser, context, privateScope, state, inGroup, parser.tokenStart)
        } else if (parser.getToken() === Token.LeftBracket) {
          destructible |= DestructuringKind.CannotDestruct
          state |= PropertyKind.Computed | PropertyKind.Method
          key = parseComputedPropertyName(parser, context, privateScope, inGroup)
          value = parseMethodDefinition(parser, context, privateScope, state, inGroup, parser.tokenStart)
        } else {
          parser.report(Errors.InvalidObjLitKeyStar)
        }
      } else {
        parser.report(Errors.UnexpectedToken, KeywordDescTable[token & Token.Type])
      }

      destructible |= parser.destructible & DestructuringKind.Await ? DestructuringKind.Await : 0

      parser.destructible = destructible

      properties.push(
        parser.finishNode(
          {
            type: 'Property',
            key: key,
            value,
            kind: !(state & PropertyKind.GetSet) ? 'init' : state & PropertyKind.Setter ? 'set' : 'get',
            computed: (state & PropertyKind.Computed) > 0,
            method: (state & PropertyKind.Method) > 0,
            shorthand: (state & PropertyKind.Shorthand) > 0
          },
          tokenStart
        )
      )
    }

    destructible |= previousDestructible | parser.destructible
    if (parser.getToken() !== Token.Comma) break
    nextToken(parser, context)
  }

  consume(parser, context, Token.RightBrace)

  if (prototypeCount > 1) destructible |= DestructuringKind.SeenProto

  const node = parser.finishNode(
    {
      type: isPattern ? 'ObjectPattern' : 'ObjectExpression',
      properties
    },
    start
  )

  if (!skipInitializer && parser.getToken() & Token.IsAssignOp) {
    return parseArrayOrObjectAssignmentPattern(
      parser,
      context,
      privateScope,
      destructible,
      inGroup,
      isPattern,
      start,
      node
    )
  }

  parser.destructible = destructible

  return node
}

function parseMethodFormals (parser, context, scope, privateScope, kind, type, inGroup) {
  consume(parser, context, Token.LeftParen)

  const params = []

  parser.flags = (parser.flags | Flags.NonSimpleParameterList) ^ Flags.NonSimpleParameterList
  parser.strictReservedRange = null
  parser.firstAwaitLocation = null
  parser.firstYieldLocation = null

  if (parser.getToken() === Token.RightParen) {
    if (kind & PropertyKind.Setter) {
      parser.report(Errors.AccessorWrongArgs, 'Setter', 'one', '')
    }
    nextToken(parser, context)
    return params
  }

  if (kind & PropertyKind.Getter) {
    parser.report(Errors.AccessorWrongArgs, 'Getter', 'no', 's')
  }
  if (kind & PropertyKind.Setter && parser.getToken() === Token.Ellipsis) {
    parser.report(Errors.BadSetterRestParameter)
  }

  context = (context | Context.DisallowIn) ^ Context.DisallowIn

  let setterArgs = 0
  let isNonSimpleParameterList = 0

  while (parser.getToken() !== Token.Comma) {
    let left = null
    const { tokenStart } = parser

    if (parser.getToken() & Token.IsIdentifier) {
      if ((context & Context.Strict) === 0) {
        if ((parser.getToken() & Token.FutureReserved) === Token.FutureReserved) {
          parser.flags |= Flags.HasStrictReserved
          parser.strictReservedRange ??= [tokenStart, parser.currentLocation]
        }

        if ((parser.getToken() & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
          parser.flags |= Flags.StrictEvalArguments
        }
      }

      left = parseAndClassifyIdentifier(parser, context, scope, type)
    } else {
      if (parser.getToken() === Token.LeftBrace) {
        left = parseObjectLiteralOrPattern(parser, context, scope, privateScope, 1, inGroup, 1, type)
      } else if (parser.getToken() === Token.LeftBracket) {
        left = parseArrayExpressionOrPattern(parser, context, scope, privateScope, 1, inGroup, 1, type)
      } else if (parser.getToken() === Token.Ellipsis) {
        left = parseSpreadOrRestElement(parser, context, scope, privateScope, Token.RightParen, type, 0, inGroup, 1)
      }

      isNonSimpleParameterList = 1

      if (parser.destructible & (DestructuringKind.Assignable | DestructuringKind.CannotDestruct))
        parser.report(Errors.InvalidBindingDestruct)
    }

    if (parser.getToken() === Token.Assign) {
      nextToken(parser, context | Context.AllowRegExp)

      isNonSimpleParameterList = 1

      const right = parseExpression(parser, context, privateScope, 1, 0, parser.tokenStart)

      left = parser.finishNode(
        {
          type: 'AssignmentPattern',
          left: left,
          right
        },
        tokenStart
      )
    }

    setterArgs++

    params.push(left)

    if (!consumeOpt(parser, context, Token.Comma)) break
    if (parser.getToken() === Token.RightParen) {
      break
    }
  }

  if (kind & PropertyKind.Setter && setterArgs !== 1) {
    parser.report(Errors.AccessorWrongArgs, 'Setter', 'one', '')
  }

  scope?.reportScopeError()
  if (isNonSimpleParameterList) parser.flags |= Flags.NonSimpleParameterList

  consume(parser, context, Token.RightParen)

  return params
}

function parseComputedPropertyName (parser, context, privateScope, inGroup) {
  nextToken(parser, context | Context.AllowRegExp)
  const key = parseExpression(
    parser,
    (context | Context.DisallowIn) ^ Context.DisallowIn,
    privateScope,
    1,
    inGroup,
    parser.tokenStart
  )
  consume(parser, context, Token.RightBracket)
  return key
}

function parseParenthesizedExpression (parser, context, privateScope, canAssign, kind, start, origin) {
  parser.flags = (parser.flags | Flags.NonSimpleParameterList) ^ Flags.NonSimpleParameterList

  const parenthesesStart = parser.tokenStart

  nextToken(parser, context | Context.AllowRegExp | Context.AllowEscapedKeyword)

  const scope = parser.createScopeIfLexical()?.createChildScope(ScopeKind.ArrowParams)

  const inherited = context & Context.DisallowIn

  context = (context | Context.DisallowIn) ^ Context.DisallowIn

  if (consumeOpt(parser, context, Token.RightParen)) {
    return parseParenthesizedArrow(parser, context | inherited, scope, privateScope, [], canAssign, 0, start, origin)
  }

  let destructible = DestructuringKind.None

  const previousAwaitYield = parser.destructible & (DestructuringKind.Yield | DestructuringKind.Await)
  parser.destructible &= ~(DestructuringKind.Yield | DestructuringKind.Await)
  const previousFirstAwaitLocation = parser.firstAwaitLocation
  parser.firstAwaitLocation = null
  const previousFirstYieldLocation = parser.firstYieldLocation
  parser.firstYieldLocation = null

  let expr
  let expressions = []
  let isSequence = 0
  let isNonSimpleParameterList = 0
  let hasStrictReserved = 0

  const tokenAfterParenthesesStart = parser.tokenStart

  parser.assignable = AssignmentTargetKind.Simple

  while (parser.getToken() !== Token.RightParen) {
    const { tokenStart, currentLocation } = parser
    const token = parser.getToken()

    if (token & Token.IsIdentifier) {
      scope?.addBlockName(context, parser.tokenValue, BindingKind.ArgumentList, tokenStart, currentLocation)

      if ((token & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
        isNonSimpleParameterList = 1
      } else if ((token & Token.FutureReserved) === Token.FutureReserved) {
        hasStrictReserved = 1
      }

      expr = parsePrimaryExpression(parser, context, privateScope, kind, 0, 1, 1, 1, tokenStart, Origin.None)

      if (parser.getToken() === Token.RightParen || parser.getToken() === Token.Comma) {
        if (parser.assignable & AssignmentTargetKind.Invalid) {
          destructible |= DestructuringKind.CannotDestruct
          isNonSimpleParameterList = 1
        }
      } else {
        if (parser.getToken() === Token.Assign) {
          isNonSimpleParameterList = 1
        } else {
          destructible |= DestructuringKind.CannotDestruct
        }

        expr = parseMemberOrUpdateExpression(parser, context, privateScope, expr, 1, 0, tokenStart)

        if (parser.getToken() !== Token.RightParen && parser.getToken() !== Token.Comma) {
          expr = parseAssignmentExpression(parser, context, privateScope, 1, 0, tokenStart, expr)
        }
      }
    } else if ((token & Token.IsPatternStart) === Token.IsPatternStart) {
      expr =
        token === Token.LeftBrace
          ? parseObjectLiteralOrPattern(
              parser,
              context | Context.AllowEscapedKeyword,
              scope,
              privateScope,
              0,
              1,
              0,
              kind
            )
          : parseArrayExpressionOrPattern(
              parser,
              context | Context.AllowEscapedKeyword,
              scope,
              privateScope,
              0,
              1,
              0,
              kind
            )

      destructible |= parser.destructible

      isNonSimpleParameterList = 1

      parser.assignable = AssignmentTargetKind.Invalid

      if (parser.getToken() !== Token.RightParen && parser.getToken() !== Token.Comma) {
        if (destructible & DestructuringKind.HasToDestruct) parser.report(Errors.InvalidPatternTail)

        expr = parseMemberOrUpdateExpression(
          parser,
          context,
          privateScope,
          expr,
          0,
          0,
          tokenStart
        )

        destructible |= DestructuringKind.CannotDestruct

        if (parser.getToken() !== Token.RightParen && parser.getToken() !== Token.Comma) {
          expr = parseAssignmentExpression(parser, context, privateScope, 0, 0, tokenStart, expr)
        }
      }
    } else if (token === Token.Ellipsis) {
      expr = parseSpreadOrRestElement(parser, context, scope, privateScope, Token.RightParen, kind, 0, 1, 0)

      if (parser.destructible & DestructuringKind.CannotDestruct) parser.report(Errors.InvalidRestArg)

      isNonSimpleParameterList = 1

      if (isSequence && (parser.getToken() === Token.RightParen || parser.getToken() === Token.Comma)) {
        expressions.push(expr)
      }
      destructible |= DestructuringKind.HasToDestruct
      break
    } else {
      destructible |= DestructuringKind.CannotDestruct

      expr = parseExpression(parser, context, privateScope, 1, 1, tokenStart)

      if (isSequence && (parser.getToken() === Token.RightParen || parser.getToken() === Token.Comma)) {
        expressions.push(expr)
      }

      if (parser.getToken() === Token.Comma) {
        if (!isSequence) {
          isSequence = 1
          expressions = [expr]
        }
      }

      if (isSequence) {
        while (consumeOpt(parser, context | Context.AllowRegExp, Token.Comma)) {
          expressions.push(parseExpression(parser, context, privateScope, 1, 1, parser.tokenStart))
        }

        parser.assignable = AssignmentTargetKind.Invalid

        expr = parser.finishNode(
          {
            type: 'SequenceExpression',
            expressions: expressions
          },
          tokenAfterParenthesesStart
        )
      }

      consume(parser, context, Token.RightParen)

      parser.destructible = destructible | previousAwaitYield

      if (previousFirstAwaitLocation) {
        parser.firstAwaitLocation = previousFirstAwaitLocation
      }
      if (previousFirstYieldLocation) {
        parser.firstYieldLocation = previousFirstYieldLocation
      }

      return parser.options.preserveParens
        ? parser.finishNode(
            {
              type: 'ParenthesizedExpression',
              expression: expr
            },
            parenthesesStart
          )
        : expr
    }

    if (isSequence && (parser.getToken() === Token.RightParen || parser.getToken() === Token.Comma)) {
      expressions.push(expr)
    }

    if (!consumeOpt(parser, context | Context.AllowRegExp, Token.Comma)) break

    if (!isSequence) {
      isSequence = 1
      expressions = [expr]
    }

    if (parser.getToken() === Token.RightParen) {
      destructible |= DestructuringKind.HasToDestruct
      break
    }
  }

  if (isSequence) {
    parser.assignable = AssignmentTargetKind.Invalid

    expr = parser.finishNode(
      {
        type: 'SequenceExpression',
        expressions: expressions
      },
      tokenAfterParenthesesStart
    )
  }

  consume(parser, context, Token.RightParen)

  if (destructible & DestructuringKind.CannotDestruct && destructible & DestructuringKind.HasToDestruct)
    parser.report(Errors.CantAssignToValidRHS)

  destructible |=
    (parser.destructible & DestructuringKind.Yield ? DestructuringKind.Yield : 0) |
    (parser.destructible & DestructuringKind.Await ? DestructuringKind.Await : 0)

  if (parser.getToken() === Token.Arrow) {
    if (destructible & (DestructuringKind.Assignable | DestructuringKind.CannotDestruct))
      parser.report(Errors.InvalidArrowDestructLHS)
    if (context & (Context.InAwaitContext | Context.Module) && destructible & DestructuringKind.Await) {
      const loc = parser.firstAwaitLocation
      if (loc) throw new ParseError(loc.start, loc.end, Errors.AwaitInParameter)
      parser.report(Errors.AwaitInParameter)
    }
    if (context & (Context.Strict | Context.InYieldContext) && destructible & DestructuringKind.Yield) {
      const loc = parser.firstYieldLocation
      if (loc) throw new ParseError(loc.start, loc.end, Errors.YieldInParameter)
      parser.report(Errors.YieldInParameter)
    }
    if (isNonSimpleParameterList) parser.flags |= Flags.NonSimpleParameterList
    if (hasStrictReserved) parser.flags |= Flags.HasStrictReserved
    parser.destructible |= previousAwaitYield

    if (previousFirstAwaitLocation) {
      parser.firstAwaitLocation = previousFirstAwaitLocation
    }
    if (previousFirstYieldLocation) {
      parser.firstYieldLocation = previousFirstYieldLocation
    }

    return parseParenthesizedArrow(
      parser,
      context | inherited,
      scope,
      privateScope,
      isSequence ? expressions : [expr],
      canAssign,
      0,
      start,
      origin
    )
  }

  if (destructible & DestructuringKind.SeenProto) {
    parser.report(Errors.DuplicateProto)
  }

  if (destructible & DestructuringKind.HasToDestruct) {
    parser.report(Errors.IncompleteArrow)
  }

  parser.destructible =
    ((parser.destructible | DestructuringKind.Yield) ^ DestructuringKind.Yield) | destructible | previousAwaitYield

  if (previousFirstAwaitLocation) {
    parser.firstAwaitLocation = previousFirstAwaitLocation
  }
  if (previousFirstYieldLocation) {
    parser.firstYieldLocation = previousFirstYieldLocation
  }

  return parser.options.preserveParens
    ? parser.finishNode(
        {
          type: 'ParenthesizedExpression',
          expression: expr
        },
        parenthesesStart
      )
    : expr
}

function parseIdentifierOrArrow (parser, context, privateScope, allowRegExp = 0, canAssign = 1) {
  const { tokenValue, tokenStart, currentLocation } = parser

  let isNonSimpleParameterList = 0
  let hasStrictReserved = 0

  if ((parser.getToken() & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
    isNonSimpleParameterList = 1
  } else if ((parser.getToken() & Token.FutureReserved) === Token.FutureReserved) {
    hasStrictReserved = 1
  }

  const expr = parseIdentifier(parser, context, allowRegExp)
  parser.assignable = AssignmentTargetKind.Simple
  if (parser.getToken() === Token.Arrow) {
    if (!canAssign) parser.report(Errors.InvalidAssignmentTarget)
    const scope = parser.options.lexical
      ? createArrowHeadParsingScope(parser, context, tokenValue, tokenStart, currentLocation)
      : undefined

    if (isNonSimpleParameterList) parser.flags |= Flags.NonSimpleParameterList
    if (hasStrictReserved) parser.flags |= Flags.HasStrictReserved

    return parseArrowFunctionExpression(parser, context, scope, privateScope, [expr], 0, tokenStart)
  }
  return expr
}

function parseArrowFromIdentifier (parser, context, privateScope, value, expr, inNew, canAssign, isAsync, start, origin = Origin.None) {
  if (!canAssign) parser.report(Errors.InvalidAssignmentTarget)
  if (inNew) parser.report(Errors.InvalidAsyncArrow)
  parser.flags &= ~Flags.NonSimpleParameterList
  const scope = parser.options.lexical
    ? createArrowHeadParsingScope(parser, context, value, start, parser.currentLocation)
    : void 0

  return parseArrowFunctionExpression(parser, context, scope, privateScope, [expr], isAsync, start, origin)
}

function parseParenthesizedArrow (parser, context, scope, privateScope, params, canAssign, isAsync, start, origin = Origin.None) {
  if (!canAssign) parser.report(Errors.InvalidAssignmentTarget)

  for (let i = 0; i < params.length; ++i) reinterpretToPattern(parser, params[i])

  return parseArrowFunctionExpression(parser, context, scope, privateScope, params, isAsync, start, origin)
}

function parseArrowFunctionExpression (parser, context, scope, privateScope, params, isAsync, start, origin = Origin.None) {
  if (parser.flags & Flags.NewLine) parser.report(Errors.InvalidLineBreak)

  consume(parser, context | Context.AllowRegExp, Token.Arrow)

  const modifierFlags =
    Context.InYieldContext | Context.InAwaitContext | Context.InArgumentList | Context.InStaticBlock | Context.InGlobal

  context = ((context | modifierFlags) ^ modifierFlags) | (isAsync ? Context.InAwaitContext : 0)

  const expression = parser.getToken() !== Token.LeftBrace

  let body

  scope?.reportScopeError()

  const { lastYieldIndex, lastAwaitIndex } = parser
  if (lastYieldIndex >= start.index) parser.report(Errors.YieldInParameter)
  if (lastAwaitIndex >= start.index) parser.report(Errors.AwaitInParameter)

  if (expression) {
    parser.flags =
      (parser.flags | Flags.StrictEvalArguments | Flags.HasStrictReserved | Flags.Octal | Flags.EightAndNine) ^
      (Flags.StrictEvalArguments | Flags.HasStrictReserved | Flags.Octal | Flags.EightAndNine)

    body = parseExpression(parser, context, privateScope, 1, 0, parser.tokenStart)
  } else {
    scope = scope?.createChildScope(ScopeKind.FunctionBody)

    let strictFlags = 0
    for (const param of params) {
      if (param.type !== 'Identifier') continue
      const token = descKeywordTable.get(param.name) ?? 0
      if ((token & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) strictFlags |= Flags.StrictEvalArguments
      else if ((token & Token.FutureReserved) === Token.FutureReserved) strictFlags |= Flags.HasStrictReserved
    }
    parser.flags = (parser.flags & ~(Flags.StrictEvalArguments | Flags.HasStrictReserved)) | strictFlags
    if (parser.strictReservedRange && parser.strictReservedRange[0].index < start.index) {
      parser.strictReservedRange = null
    }

    const modifierFlags = Context.InSwitch | Context.InIteration | Context.DisallowIn | Context.InGlobal

    body = parseFunctionBody(
      parser,
      ((context | modifierFlags) ^ modifierFlags) | Context.InReturnContext,
      scope,
      privateScope,
      void 0,
      void 0,
      Origin.Arrow
    )

    switch (parser.getToken()) {
      case Token.LeftBracket:
        if ((parser.flags & Flags.NewLine) === 0) {
          parser.report(Errors.InvalidInvokedBlockBodyArrow)
        }
        parser.flags |= Flags.DisallowInvoke
        break
      case Token.Period:
      case Token.QuestionMarkPeriod:
      case Token.TemplateSpan:
      case Token.TemplateContinuation:
      case Token.QuestionMark:
        parser.report(Errors.InvalidAccessedBlockBodyArrow)
      case Token.LeftParen:
        if ((parser.flags & Flags.NewLine) === 0) {
          parser.report(Errors.InvalidInvokedBlockBodyArrow)
        }
        parser.flags |= Flags.DisallowCall
        break
      default:
    }
    if ((parser.getToken() & Token.IsBinaryOp) === Token.IsBinaryOp && (parser.flags & Flags.NewLine) === 0) {
      if (parser.getToken() !== Token.InKeyword || origin !== Origin.ForStatement) {
        parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
      }
    }

    if ((parser.getToken() & Token.IsUpdateOp) === Token.IsUpdateOp) parser.report(Errors.InvalidArrowPostfix)
  }

  parser.assignable = AssignmentTargetKind.Invalid
  parser.lastYieldIndex = lastYieldIndex
  parser.lastAwaitIndex = lastAwaitIndex

  return parser.finishNode(
    {
      type: 'ArrowFunctionExpression',
      params,
      body,
      async: isAsync === 1,
      expression,
      generator: false
    },
    start
  )
}

function parseFormalParametersOrFormalList (parser, context, scope, privateScope, inGroup, kind) {
  consume(parser, context, Token.LeftParen)

  parser.flags =
    (parser.flags | Flags.NonSimpleParameterList | Flags.StrictEvalArguments | Flags.HasStrictReserved) ^
    (Flags.NonSimpleParameterList | Flags.StrictEvalArguments | Flags.HasStrictReserved)
  parser.strictReservedRange = null
  parser.firstAwaitLocation = null
  parser.firstYieldLocation = null

  const params = []

  if (consumeOpt(parser, context, Token.RightParen)) return params

  context = (context | Context.DisallowIn) ^ Context.DisallowIn

  let isNonSimpleParameterList = 0

  while (parser.getToken() !== Token.Comma) {
    let left

    const { tokenStart } = parser
    const token = parser.getToken()

    if (token & Token.IsIdentifier) {
      if ((context & Context.Strict) === 0) {
        if ((token & Token.FutureReserved) === Token.FutureReserved) {
          parser.flags |= Flags.HasStrictReserved
          parser.strictReservedRange ??= [tokenStart, parser.currentLocation]
        }
        if ((token & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
          parser.flags |= Flags.StrictEvalArguments
        }
      }

      left = parseAndClassifyIdentifier(parser, context, scope, kind | BindingKind.ArgumentList)
    } else {
      if (token === Token.LeftBrace) {
        left = parseObjectLiteralOrPattern(parser, context, scope, privateScope, 1, inGroup, 1, kind)
      } else if (token === Token.LeftBracket) {
        left = parseArrayExpressionOrPattern(parser, context, scope, privateScope, 1, inGroup, 1, kind)
      } else if (token === Token.Ellipsis) {
        left = parseSpreadOrRestElement(parser, context, scope, privateScope, Token.RightParen, kind, 0, inGroup, 1)
      } else {
        parser.report(Errors.UnexpectedToken, KeywordDescTable[token & Token.Type])
      }

      isNonSimpleParameterList = 1

      if (parser.destructible & (DestructuringKind.Assignable | DestructuringKind.CannotDestruct)) {
        parser.report(Errors.InvalidBindingDestruct)
      }
    }

    if (parser.getToken() === Token.Assign) {
      nextToken(parser, context | Context.AllowRegExp)

      isNonSimpleParameterList = 1

      const right = parseExpression(parser, context, privateScope, 1, inGroup, parser.tokenStart)

      left = parser.finishNode(
        {
          type: 'AssignmentPattern',
          left,
          right
        },
        tokenStart
      )
    }

    params.push(left)

    if (!consumeOpt(parser, context, Token.Comma)) break
    if (parser.getToken() === Token.RightParen) {
      break
    }
  }
  if (isNonSimpleParameterList) parser.flags |= Flags.NonSimpleParameterList

  if (isNonSimpleParameterList || context & Context.Strict) {
    scope?.reportScopeError()
  }

  consume(parser, context, Token.RightParen)

  return params
}

function parseMemberExpressionNoCall (parser, context, privateScope, expr, inGroup, start) {
  const token = parser.getToken()

  if (token & Token.IsMemberOrCallExpression) {
    if (token === Token.Period) {
      nextToken(parser, context | Context.AllowEscapedKeyword)

      parser.assignable = AssignmentTargetKind.Simple

      const property = parsePropertyOrPrivatePropertyName(parser, context, privateScope, 1)

      return parseMemberExpressionNoCall(
        parser,
        context,
        privateScope,
        parser.finishNode(
          {
            type: 'MemberExpression',
            object: expr,
            computed: false,
            property,
            optional: false
          },
          start
        ),
        0,
        start
      )
    } else if (token === Token.LeftBracket) {
      nextToken(parser, context | Context.AllowRegExp)

      const { tokenStart } = parser

      const property = parseExpressions(parser, context, privateScope, inGroup, 1, tokenStart)

      consume(parser, context, Token.RightBracket)

      parser.assignable = AssignmentTargetKind.Simple

      return parseMemberExpressionNoCall(
        parser,
        context,
        privateScope,
        parser.finishNode(
          {
            type: 'MemberExpression',
            object: expr,
            computed: true,
            property,
            optional: false
          },
          start
        ),
        0,
        start
      )
    } else if (token === Token.TemplateContinuation || token === Token.TemplateSpan) {
      parser.assignable = AssignmentTargetKind.Invalid

      return parseMemberExpressionNoCall(
        parser,
        context,
        privateScope,
        parser.finishNode(
          {
            type: 'TaggedTemplateExpression',
            tag: expr,
            quasi:
              parser.getToken() === Token.TemplateContinuation
                ? parseTemplate(parser, context | Context.TaggedTemplate, privateScope)
                : parseTemplateLiteral(parser, context | Context.TaggedTemplate)
          },
          start
        ),
        0,
        start
      )
    }
  }
  return expr
}

function parseNewExpression (parser, context, privateScope, inGroup) {
  const { tokenStart: start } = parser
  const id = parseIdentifier(parser, context | Context.AllowRegExp)
  const { tokenStart } = parser

  if (consumeOpt(parser, context, Token.Period)) {
    if (context & Context.AllowNewTarget && parser.getToken() === Token.Target) {
      parser.assignable = AssignmentTargetKind.Invalid
      return parseMetaProperty(parser, context, id, start)
    }

    parser.report(Errors.InvalidNewTarget)
  }

  parser.assignable = AssignmentTargetKind.Invalid

  if ((parser.getToken() & Token.IsUnaryOp) === Token.IsUnaryOp) {
    parser.report(Errors.InvalidNewUnary, KeywordDescTable[parser.getToken() & Token.Type])
  }

  const expr = parsePrimaryExpression(parser, context, privateScope, BindingKind.Empty, 1, 0, inGroup, 1, tokenStart)

  if (expr.type === 'Super' && parser.getToken() === Token.LeftParen) parser.report(Errors.InvalidNewSuper)

  context = (context | Context.DisallowIn) ^ Context.DisallowIn

  const callee = parseMemberExpressionNoCall(parser, context, privateScope, expr, inGroup, tokenStart)

  if (parser.getToken() === Token.QuestionMarkPeriod) parser.report(Errors.OptionalChainingNoNew)

  parser.assignable = AssignmentTargetKind.Invalid

  return parser.finishNode(
    {
      type: 'NewExpression',
      callee,
      arguments: parser.getToken() === Token.LeftParen ? parseArguments(parser, context, privateScope, inGroup) : []
    },
    start
  )
}

function parseMetaProperty (parser, context, meta, start) {
  const property = parseIdentifier(parser, context)
  return parser.finishNode(
    {
      type: 'MetaProperty',
      meta,
      property
    },
    start
  )
}

function parseAsyncArrowAfterIdent (parser, context, privateScope, canAssign, start) {
  if ((parser.getToken() & Token.Type) === (Token.AwaitKeyword & Token.Type)) parser.report(Errors.AwaitInParameter)

  if (context & (Context.Strict | Context.InYieldContext) && parser.getToken() === Token.YieldKeyword) {
    parser.report(Errors.YieldInParameter)
  }

  classifyIdentifier(parser, context, parser.getToken())

  if ((parser.getToken() & Token.FutureReserved) === Token.FutureReserved) {
    parser.flags |= Flags.HasStrictReserved
  }

  return parseArrowFromIdentifier(
    parser,
    (context & ~Context.InStaticBlock) | Context.InAwaitContext,
    privateScope,
    parser.tokenValue,
    parseIdentifier(parser, context),
    0,
    canAssign,
    1,
    start
  )
}

function parseAsyncArrowOrCallExpression (parser, context, privateScope, callee, canAssign, kind, flags, start) {
  nextToken(parser, context | Context.AllowRegExp)

  const scope = parser.createScopeIfLexical()?.createChildScope(ScopeKind.ArrowParams)

  const previousFirstAwaitLocation = parser.firstAwaitLocation
  parser.firstAwaitLocation = null
  const previousFirstYieldLocation = parser.firstYieldLocation
  parser.firstYieldLocation = null

  const inherited = context & Context.DisallowIn

  context = (context | Context.DisallowIn) ^ Context.DisallowIn

  if (consumeOpt(parser, context, Token.RightParen)) {
    if (parser.getToken() === Token.Arrow) {
      if (flags & Flags.NewLine) parser.report(Errors.InvalidLineBreak)
      return parseParenthesizedArrow(parser, context | inherited, scope, privateScope, [], canAssign, 1, start)
    }

    if (!(context & Context.Strict) && parser.options.webcompat) {
      parser.assignable = AssignmentTargetKind.WebCompat
    } else {
      parser.assignable = AssignmentTargetKind.Invalid
    }

    if (previousFirstAwaitLocation) parser.firstAwaitLocation = previousFirstAwaitLocation
    if (previousFirstYieldLocation) parser.firstYieldLocation = previousFirstYieldLocation

    return parser.finishNode(
      {
        type: 'CallExpression',
        callee,
        arguments: [],
        optional: false
      },
      start
    )
  }

  let destructible = DestructuringKind.None
  let expr
  let isNonSimpleParameterList = 0

  parser.destructible =
    (parser.destructible | DestructuringKind.Yield | DestructuringKind.Await) ^
    (DestructuringKind.Yield | DestructuringKind.Await)

  const params = []

  while (parser.getToken() !== Token.RightParen) {
    const { tokenStart, currentLocation } = parser
    const token = parser.getToken()

    if (token & Token.IsIdentifier) {
      scope?.addBlockName(context, parser.tokenValue, kind, tokenStart, currentLocation)

      if ((token & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
        parser.flags |= Flags.StrictEvalArguments
      } else if ((token & Token.FutureReserved) === Token.FutureReserved) {
        parser.flags |= Flags.HasStrictReserved
      }

      expr = parsePrimaryExpression(parser, context, privateScope, kind, 0, 1, 1, 1, tokenStart)

      if (parser.getToken() === Token.RightParen || parser.getToken() === Token.Comma) {
        if (parser.assignable & AssignmentTargetKind.Invalid) {
          destructible |= DestructuringKind.CannotDestruct
          isNonSimpleParameterList = 1
        }
      } else {
        if (parser.getToken() === Token.Assign) {
          isNonSimpleParameterList = 1
        } else {
          destructible |= DestructuringKind.CannotDestruct
        }

        expr = parseMemberOrUpdateExpression(
          parser,
          context,
          privateScope,
          expr,
          1,
          0,
          tokenStart
        )

        if (parser.getToken() !== Token.RightParen && parser.getToken() !== Token.Comma) {
          expr = parseAssignmentExpression(parser, context, privateScope, 1, 0, tokenStart, expr)
        }
      }
    } else if (token & Token.IsPatternStart) {
      expr = (
        token === Token.LeftBrace
          ? parseObjectLiteralOrPattern(parser, context, scope, privateScope, 0, 1, 0, kind)
          : parseArrayExpressionOrPattern(parser, context, scope, privateScope, 0, 1, 0, kind)
      )

      destructible |= parser.destructible

      isNonSimpleParameterList = 1

      if (parser.getToken() !== Token.RightParen && parser.getToken() !== Token.Comma) {
        if (destructible & DestructuringKind.HasToDestruct) parser.report(Errors.InvalidPatternTail)

        expr = parseMemberOrUpdateExpression(parser, context, privateScope, expr, 0, 0, tokenStart)

        destructible |= DestructuringKind.CannotDestruct

        if ((parser.getToken() & Token.IsBinaryOp) === Token.IsBinaryOp) {
          expr = parseBinaryExpression(parser, context, privateScope, 1, start, 4, token, expr)
        }
        if (consumeOpt(parser, context | Context.AllowRegExp, Token.QuestionMark)) {
          expr = parseConditionalExpression(parser, context, privateScope, expr, start)
        }
      }
    } else if (token === Token.Ellipsis) {
      expr = parseSpreadOrRestElement(parser, context, scope, privateScope, Token.RightParen, kind, 1, 1, 0)

      destructible |=
        (parser.getToken() === Token.RightParen ? 0 : DestructuringKind.CannotDestruct) | parser.destructible

      isNonSimpleParameterList = 1
    } else {
      expr = parseExpression(parser, context, privateScope, 1, 0, tokenStart)

      destructible = DestructuringKind.None

      params.push(expr)

      while (consumeOpt(parser, context | Context.AllowRegExp, Token.Comma)) {
        params.push(parseExpression(parser, context, privateScope, 1, 0, tokenStart))
      }

      destructible |= parser.assignable

      consume(parser, context, Token.RightParen)

      parser.destructible = destructible | DestructuringKind.CannotDestruct

      if (!(context & Context.Strict) && parser.options.webcompat) {
        parser.assignable = AssignmentTargetKind.WebCompat
      } else {
        parser.assignable = AssignmentTargetKind.Invalid
      }

      if (previousFirstAwaitLocation) parser.firstAwaitLocation = previousFirstAwaitLocation
      if (previousFirstYieldLocation) parser.firstYieldLocation = previousFirstYieldLocation

      return parser.finishNode(
        {
          type: 'CallExpression',
          callee,
          arguments: params,
          optional: false
        },
        start
      )
    }

    params.push(expr)

    if (!consumeOpt(parser, context | Context.AllowRegExp, Token.Comma)) break
  }

  consume(parser, context, Token.RightParen)

  destructible |=
    (parser.destructible & DestructuringKind.Yield ? DestructuringKind.Yield : 0) |
    (parser.destructible & DestructuringKind.Await ? DestructuringKind.Await : 0)

  if (parser.getToken() === Token.Arrow) {
    if (destructible & (DestructuringKind.Assignable | DestructuringKind.CannotDestruct))
      parser.report(Errors.InvalidLHSAsyncArrow)
    if (parser.flags & Flags.NewLine || flags & Flags.NewLine) parser.report(Errors.InvalidLineBreak)
    if (destructible & DestructuringKind.Await) {
      const loc = parser.firstAwaitLocation
      if (loc) throw new ParseError(loc.start, loc.end, Errors.AwaitInParameter)
      parser.report(Errors.AwaitInParameter)
    }
    if (context & (Context.Strict | Context.InYieldContext) && destructible & DestructuringKind.Yield) {
      const loc = parser.firstYieldLocation
      if (loc) throw new ParseError(loc.start, loc.end, Errors.YieldInParameter)
      parser.report(Errors.YieldInParameter)
    }
    if (isNonSimpleParameterList) parser.flags |= Flags.NonSimpleParameterList

    return parseParenthesizedArrow(
      parser,
      context | Context.InAwaitContext | inherited,
      scope,
      privateScope,
      params,
      canAssign,
      1,
      start
    )
  }

  if (destructible & DestructuringKind.SeenProto) {
    parser.report(Errors.DuplicateProto)
  }

  if (destructible & DestructuringKind.HasToDestruct) {
    parser.report(Errors.InvalidShorthandPropInit)
  }

  if (!(context & Context.Strict) && parser.options.webcompat) {
    parser.assignable = AssignmentTargetKind.WebCompat
  } else {
    parser.assignable = AssignmentTargetKind.Invalid
  }

  if (previousFirstAwaitLocation) parser.firstAwaitLocation = previousFirstAwaitLocation
  if (previousFirstYieldLocation) parser.firstYieldLocation = previousFirstYieldLocation

  return parser.finishNode(
    {
      type: 'CallExpression',
      callee,
      arguments: params,
      optional: false
    },
    start
  )
}

function parseRegExpLiteral (parser, context) {
  const { tokenRaw, tokenRegExp, tokenValue, tokenStart } = parser
  nextToken(parser, context)
  parser.assignable = AssignmentTargetKind.Invalid
  const node = {
    type: 'Literal',
    value: tokenValue,
    regex: tokenRegExp
  }

  if (parser.options.raw) {
    node.raw = tokenRaw
  }

  return parser.finishNode(node, tokenStart)
}

function parseClassDeclaration (parser, context, scope, privateScope, flags) {
  let start
  let decorators
  if (parser.leadingDecorators.decorators.length) {
    start = parser.leadingDecorators.start
    decorators = [...parser.leadingDecorators.decorators]
    parser.leadingDecorators.decorators.length = 0
  } else {
    start = parser.tokenStart
    decorators = parseDecorators(parser, context, privateScope)
  }

  context = (context | Context.InConstructor | Context.Strict) ^ Context.InConstructor

  consume(parser, context, Token.ClassKeyword)
  let id = null
  let superClass = null

  const { tokenValue, tokenStart, currentLocation } = parser

  if (parser.getToken() & Token.Keyword && parser.getToken() !== Token.ExtendsKeyword) {
    if (isStrictReservedWord(parser, context, parser.getToken())) {
      parser.report(Errors.UnexpectedStrictReserved)
    }

    if ((parser.getToken() & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
      parser.report(Errors.StrictEvalArguments)
    }

    if (scope) {
      scope.addBlockName(context, tokenValue, BindingKind.Class, tokenStart, currentLocation)

      if (flags) {
        if (flags & HoistedClassFlags.Export) {
          parser.declareUnboundVariable(tokenValue)
        }
      }
    }

    id = parseIdentifier(parser, context)
  } else {
    if ((flags & HoistedClassFlags.Hoisted) === 0) parser.report(Errors.DeclNoName, 'Class')
  }
  let inheritedContext = context

  if (consumeOpt(parser, context | Context.AllowRegExp, Token.ExtendsKeyword)) {
    superClass = parseLeftHandSideExpression(parser, context, privateScope, 0, 0, 0)
    inheritedContext |= Context.SuperCall
  } else {
    inheritedContext = (inheritedContext | Context.SuperCall) ^ Context.SuperCall
  }

  const body = parseClassBody(
    parser,
    inheritedContext,
    context,
    scope,
    privateScope,
    BindingKind.Empty,
    0,
    Origin.Declaration
  )

  return parser.finishNode(
    {
      type: 'ClassDeclaration',
      id,
      superClass,
      body,
      ...(parser.features & Features.Decorators ? { decorators } : null)
    },
    start
  )
}

function parseClassExpression (parser, context, privateScope, inGroup, start) {
  let id = null
  let superClass = null

  const decorators = parseDecorators(parser, context, privateScope)

  context = (context | Context.Strict | Context.InConstructor) ^ Context.InConstructor

  consume(parser, context, Token.ClassKeyword)

  if (parser.getToken() & Token.Keyword && parser.getToken() !== Token.ExtendsKeyword) {
    if (isStrictReservedWord(parser, context, parser.getToken())) parser.report(Errors.UnexpectedStrictReserved)
    if ((parser.getToken() & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
      parser.report(Errors.StrictEvalArguments)
    }

    id = parseIdentifier(parser, context)
  }

  let inheritedContext = context

  if (consumeOpt(parser, context | Context.AllowRegExp, Token.ExtendsKeyword)) {
    superClass = parseLeftHandSideExpression(parser, context, privateScope, 0, inGroup, 0)
    inheritedContext |= Context.SuperCall
  } else {
    inheritedContext = (inheritedContext | Context.SuperCall) ^ Context.SuperCall
  }

  const body = parseClassBody(parser, inheritedContext, context, void 0, privateScope, BindingKind.Empty, inGroup)

  parser.assignable = AssignmentTargetKind.Invalid

  return parser.finishNode(
    {
      type: 'ClassExpression',
      id,
      superClass,
      body,
      ...(parser.features & Features.Decorators ? { decorators } : null)
    },
    start
  )
}

function parseDecorators (parser, context, privateScope) {
  const list = []

  if (parser.features & Features.Decorators) {
    while (parser.getToken() === Token.Decorator) {
      list.push(parseDecorator(parser, context, privateScope))
    }
  }

  return list
}

function parseDecorator (parser, context, privateScope) {
  const start = parser.tokenStart

  nextToken(parser, context | Context.AllowRegExp)
  const expressionStart = parser.tokenStart

  let expression

  if (parser.getToken() === Token.LeftParen) {
    expression = parsePrimaryExpression(parser, context, privateScope, BindingKind.Empty, 0, 1, 0, 1, start)
  } else {
    const token = parser.getToken()

    if (
      ((token & Token.IsIdentifier) !== Token.IsIdentifier && !isValidIdentifier(context, token)) ||
      (context & Context.Strict && (token & Token.FutureReserved) === Token.FutureReserved)
    ) {
      parser.report(Errors.UnexpectedToken, KeywordDescTable[token & Token.Type])
    }

    if (token === Token.AwaitKeyword && context & (Context.InAwaitContext | Context.Module)) {
      parser.report(Errors.AwaitIdentInModuleOrAsyncFunc)
    }

    if (token === Token.YieldKeyword && context & Context.InYieldContext) {
      parser.report(Errors.DisallowedInContext, 'yield')
    }

    let memberExpression = parseIdentifier(parser, context)

    while (parser.getToken() === Token.Period) {
      nextToken(parser, (context | Context.AllowEscapedKeyword | Context.InGlobal) ^ Context.InGlobal)

      const property = parsePropertyOrPrivatePropertyName(parser, context, privateScope, 1)

      memberExpression = parser.finishNode(
        {
          type: 'MemberExpression',
          object: memberExpression,
          computed: false,
          property,
          optional: false
        },
        expressionStart
      )
    }

    expression = memberExpression

    if (parser.getToken() === Token.LeftParen) {
      const args = parseArguments(parser, context, privateScope, 0)

      expression = parser.finishNode(
        {
          type: 'CallExpression',
          callee: memberExpression,
          arguments: args,
          optional: false
        },
        expressionStart
      )
    }
  }

  return parser.finishNode(
    {
      type: 'Decorator',
      expression
    },
    start
  )
}

function parseClassBody (parser, context, inheritedContext, scope, parentScope, kind, inGroup, origin = Origin.None) {
  const { tokenStart } = parser

  const privateScope = parser.createPrivateScopeIfLexical(parentScope)

  consume(parser, context | Context.AllowRegExp, Token.LeftBrace)

  const modifierFlags = Context.DisallowIn | Context.InStaticBlock
  context = (context | modifierFlags) ^ modifierFlags

  const hasConstr = parser.flags & Flags.HasConstructor
  parser.flags = (parser.flags | Flags.HasConstructor) ^ Flags.HasConstructor

  const body =
    []

  while (parser.getToken() !== Token.RightBrace) {
    const decoratorStart = parser.tokenStart
    const decorators = parseDecorators(parser, context, privateScope)

    if (decorators.length > 0 && parser.tokenValue === 'constructor') {
      parser.report(Errors.GeneratorConstructor)
    }

    if (parser.getToken() === Token.RightBrace) parser.report(Errors.TrailingDecorators)

    if (consumeOpt(parser, context, Token.Semicolon)) {
      if (decorators.length > 0) parser.report(Errors.InvalidDecoratorSemicolon)
      continue
    }
    body.push(
      parseClassElementList(
        parser,
        context,
        scope,
        privateScope,
        inheritedContext,
        kind,
        decorators,
        0,
        inGroup,
        decorators.length > 0 ? decoratorStart : parser.tokenStart
      )
    )
  }
  consume(parser, origin & Origin.Declaration ? context | Context.AllowRegExp : context, Token.RightBrace)

  privateScope?.validatePrivateIdentifierRefs()

  parser.flags = (parser.flags & ~Flags.HasConstructor) | hasConstr

  return parser.finishNode(
    {
      type: 'ClassBody',
      body
    },
    tokenStart
  )
}

function parseClassElementList (parser, context, scope, privateScope, inheritedContext, type, decorators, isStatic, inGroup, start) {
  let kind = isStatic ? PropertyKind.Static : PropertyKind.None
  let key = null
  const token = parser.getToken()

  if (token & (Token.IsIdentifier | Token.FutureReserved) || token === Token.EscapedReserved) {
    key = parseIdentifier(parser, context)

    switch (token) {
      case Token.StaticKeyword:
        if (
          !isStatic &&
          parser.getToken() !== Token.LeftParen &&
          (parser.getToken() & Token.IsAutoSemicolon) !== Token.IsAutoSemicolon &&
          parser.getToken() !== Token.Assign
        ) {
          return parseClassElementList(
            parser,
            context,
            scope,
            privateScope,
            inheritedContext,
            type,
            decorators,
            1,
            inGroup,
            start
          )
        }
        break

      case Token.AsyncKeyword:
        if (parser.getToken() !== Token.LeftParen && (parser.flags & Flags.NewLine) === 0) {
          if ((parser.getToken() & Token.IsClassField) === Token.IsClassField) {
            return parsePropertyDefinition(parser, context, privateScope, key, kind, decorators, start)
          }

          kind |= PropertyKind.Async | (optionalBit(parser, context, Token.Multiply) ? PropertyKind.Generator : 0)
        }
        break

      case Token.GetKeyword:
        if (parser.getToken() !== Token.LeftParen) {
          if (parser.getToken() === Token.Multiply && parser.flags & Flags.NewLine) {
            return parsePropertyDefinition(parser, context, privateScope, key, kind, decorators, start)
          }
          if ((parser.getToken() & Token.IsClassField) === Token.IsClassField) {
            return parsePropertyDefinition(parser, context, privateScope, key, kind, decorators, start)
          }
          kind |= PropertyKind.Getter
        }
        break

      case Token.SetKeyword:
        if (parser.getToken() !== Token.LeftParen) {
          if (parser.getToken() === Token.Multiply && parser.flags & Flags.NewLine) {
            return parsePropertyDefinition(parser, context, privateScope, key, kind, decorators, start)
          }
          if ((parser.getToken() & Token.IsClassField) === Token.IsClassField) {
            return parsePropertyDefinition(parser, context, privateScope, key, kind, decorators, start)
          }
          kind |= PropertyKind.Setter
        }
        break
      case Token.AccessorKeyword:
        if (parser.getToken() !== Token.LeftParen && (parser.flags & Flags.NewLine) === 0) {
          if ((parser.getToken() & Token.IsClassField) === Token.IsClassField) {
            return parsePropertyDefinition(parser, context, privateScope, key, kind, decorators, start)
          }
          if (parser.features & Features.Decorators) kind |= PropertyKind.Accessor
        }
        break
      default:
    }
  } else if (token === Token.LeftBracket) {
    kind |= PropertyKind.Computed
    key = parseComputedPropertyName(parser, inheritedContext, privateScope, inGroup)
  } else if ((token & Token.IsStringOrNumber) === Token.IsStringOrNumber) {
    key = parseLiteral(parser, context)
  } else if (token === Token.Multiply) {
    kind |= PropertyKind.Generator
    nextToken(parser, context)
  } else if (parser.getToken() === Token.PrivateField) {
    kind |= PropertyKind.PrivateField
    key = parsePrivateIdentifier(
      parser,
      context | Context.InClass,
      privateScope,
      PropertyKind.GetSet
    )
  } else if (isStatic && token === Token.LeftBrace) {
    if (decorators.length > 0) parser.report(Errors.InvalidDecoratedStaticBlock)
    return parseStaticBlock(parser, context | Context.InClass, scope, privateScope, start)
  } else if (token === Token.EscapedFutureReserved) {
    key = parseIdentifier(parser, context)
  } else {
    parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
  }

  if (kind & (PropertyKind.Generator | PropertyKind.Async | PropertyKind.GetSet | PropertyKind.Accessor)) {
    if (
      parser.getToken() & Token.IsIdentifier ||
      parser.getToken() === Token.EscapedReserved ||
      parser.getToken() === Token.EscapedFutureReserved
    ) {
      key = parseIdentifier(parser, context)
    } else if ((parser.getToken() & Token.IsStringOrNumber) === Token.IsStringOrNumber) {
      key = parseLiteral(parser, context)
    } else if (parser.getToken() === Token.LeftBracket) {
      kind |= PropertyKind.Computed
      key = parseComputedPropertyName(parser, inheritedContext, privateScope, 0)
    } else if (parser.getToken() === Token.PrivateField) {
      kind |= PropertyKind.PrivateField
      key = parsePrivateIdentifier(parser, context, privateScope, kind)
    } else parser.report(Errors.InvalidKeyToken)
  }

  if ((kind & PropertyKind.Computed) === 0) {
    const keyName = key?.type === 'Identifier' ? key.name : key?.type === 'Literal' ? key.value : null
    if (keyName === 'constructor') {
      if (parser.getToken() !== Token.LeftParen) {
        parser.report(Errors.InvalidClassFieldConstructor)
      } else if ((kind & PropertyKind.Static) === 0) {
        if (kind & (PropertyKind.GetSet | PropertyKind.Async | PropertyKind.ClassField | PropertyKind.Generator)) {
          parser.report(Errors.InvalidConstructor, 'accessor')
        } else if ((context & Context.SuperCall) === 0) {
          if (parser.flags & Flags.HasConstructor) parser.report(Errors.DuplicateConstructor)
          else parser.flags |= Flags.HasConstructor
        }
        kind |= PropertyKind.Constructor
      }
    } else if (
      (kind & PropertyKind.PrivateField) === 0 &&
      kind & PropertyKind.Static &&
      keyName === 'prototype'
    ) {
      parser.report(Errors.StaticPrototype)
    }
  }

  if (kind & PropertyKind.Accessor || (parser.getToken() !== Token.LeftParen && (kind & PropertyKind.GetSet) === 0)) {
    return parsePropertyDefinition(parser, context, privateScope, key, kind, decorators, start)
  }

  const value = parseMethodDefinition(
    parser,
    context | Context.InClass,
    privateScope,
    kind,
    inGroup,
    parser.tokenStart
  )

  return parser.finishNode(
    {
      type: 'MethodDefinition',
      kind:
        (kind & PropertyKind.Static) === 0 && kind & PropertyKind.Constructor
          ? 'constructor'
          : kind & PropertyKind.Getter
            ? 'get'
            : kind & PropertyKind.Setter
              ? 'set'
              : 'method',
      static: (kind & PropertyKind.Static) > 0,
      computed: (kind & PropertyKind.Computed) > 0,
      key,
      value,
      ...(parser.features & Features.Decorators ? { decorators } : null)
    },
    start
  )
}

function parsePrivateIdentifier (parser, context, privateScope, kind) {
  const { tokenStart } = parser

  nextToken(parser, context)
  const { tokenValue } = parser
  if (tokenValue === 'constructor') parser.report(Errors.InvalidStaticClassFieldConstructor)

  if (parser.options.lexical) {
    if (!privateScope) parser.report(Errors.InvalidPrivateIdentifier, tokenValue)

    if (kind) {
      privateScope.addPrivateIdentifier(tokenValue, kind)
    } else {
      privateScope.addPrivateIdentifierRef(tokenValue)
    }
  }

  nextToken(parser, context)

  return parser.finishNode(
    {
      type: 'PrivateIdentifier',
      name: tokenValue
    },
    tokenStart
  )
}

function parsePropertyDefinition (parser, context, privateScope, key, state, decorators, start) {
  let value = null

  if (state & PropertyKind.Generator) parser.report(Errors.Unexpected)

  if (state & PropertyKind.Async) {
    parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
  }

  if (parser.getToken() === Token.Assign) {
    nextToken(parser, context | Context.AllowRegExp)

    const { tokenStart } = parser

    if (parser.getToken() === Token.Arguments) parser.report(Errors.StrictEvalArguments)

    const modifierFlags =
      Context.InYieldContext |
      Context.InAwaitContext |
      Context.InGlobal |
      Context.InArgumentList |
      Context.InMethodOrFunction |
      ((state & PropertyKind.Constructor) === 0 ? Context.SuperCall | Context.InConstructor : 0)

    context =
      ((context | modifierFlags) ^ modifierFlags) |
      (state & PropertyKind.Generator ? Context.InYieldContext : 0) |
      (state & PropertyKind.Async ? Context.InAwaitContext : 0) |
      (state & PropertyKind.Constructor ? Context.InConstructor : 0) |
      Context.SuperProperty |
      Context.AllowNewTarget

    value = parsePrimaryExpression(
      parser,
      context | Context.InClass,
      privateScope,
      BindingKind.Empty,
      0,
      1,
      0,
      1,
      tokenStart,
      Origin.None,
      1
    )

    if (
      (parser.getToken() & Token.IsClassField) !== Token.IsClassField ||
      (parser.getToken() & Token.IsAssignOp) === Token.IsAssignOp
    ) {
      value = parseMemberOrUpdateExpression(
        parser,
        context | Context.InClass,
        privateScope,
        value,
        0,
        0,
        tokenStart
      )

      value = parseAssignmentExpression(parser, context | Context.InClass, privateScope, 0, 0, tokenStart, value)
    }
  }

  matchOrInsertSemicolon(parser, context)

  return parser.finishNode(
    {
      type: state & PropertyKind.Accessor ? 'AccessorProperty' : 'PropertyDefinition',
      key,
      value,
      static: (state & PropertyKind.Static) > 0,
      computed: (state & PropertyKind.Computed) > 0,
      ...(parser.features & Features.Decorators ? { decorators } : null)
    },
    start
  )
}

function parseBindingPattern (parser, context, scope, privateScope, kind, origin = Origin.None) {
  if (
    parser.getToken() & Token.IsIdentifier ||
    ((context & Context.Strict) === 0 && parser.getToken() === Token.EscapedFutureReserved)
  )
    return parseAndClassifyIdentifier(parser, context, scope, kind, origin)

  if ((parser.getToken() & Token.IsPatternStart) !== Token.IsPatternStart)
    parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])

  const left =
    parser.getToken() === Token.LeftBracket
      ? parseArrayExpressionOrPattern(parser, context, scope, privateScope, 1, 0, 1, kind, origin)
      : parseObjectLiteralOrPattern(parser, context, scope, privateScope, 1, 0, 1, kind, origin)

  if (parser.destructible & DestructuringKind.CannotDestruct) parser.report(Errors.InvalidBindingDestruct)

  if (parser.destructible & DestructuringKind.Assignable) parser.report(Errors.InvalidBindingDestruct)

  return left
}

function parseAndClassifyIdentifier (parser, context, scope, kind, origin = Origin.None) {
  const token = parser.getToken()

  if (context & Context.Strict) {
    if ((token & Token.IsEvalOrArguments) === Token.IsEvalOrArguments) {
      parser.report(Errors.StrictEvalArguments)
    } else if ((token & Token.FutureReserved) === Token.FutureReserved || token === Token.EscapedFutureReserved) {
      parser.report(Errors.UnexpectedStrictReserved)
    }
  }

  if ((token & Token.Reserved) === Token.Reserved) {
    parser.report(Errors.KeywordNotId)
  }

  if (token === Token.YieldKeyword) {
    if (context & Context.InYieldContext) parser.report(Errors.YieldInParameter)
    if (context & Context.Module) parser.report(Errors.YieldIdentInModule)
  }

  if ((token & Token.Type) === (Token.LetKeyword & Token.Type)) {
    if (kind & (BindingKind.Let | BindingKind.Const)) parser.report(Errors.InvalidLetConstBinding)
  }
  if (token === Token.AwaitKeyword) {
    if (context & Context.InAwaitContext) parser.report(Errors.InvalidAwaitAsIdentifier)
    if (context & Context.Module) parser.report(Errors.AwaitIdentInModuleOrAsyncFunc)
  }

  const { tokenValue, tokenStart, currentLocation } = parser
  nextToken(parser, context | Context.AllowRegExp)

  scope?.addVarOrBlock(context, tokenValue, kind, tokenStart, currentLocation, origin)

  return parser.finishNode(
    {
      type: 'Identifier',
      name: tokenValue
    },
    tokenStart
  )
}

function parseJSXRootElementOrFragment (parser, context, privateScope, inJSXChild, start) {
  if (!inJSXChild) consume(parser, context, Token.LessThan)

  if (parser.getToken() === Token.GreaterThan) {
    const openingFragment = parseJSXOpeningFragment(parser, start)
    const [children, closingFragment] = parseJSXChildrenAndClosingFragment(parser, context, privateScope, inJSXChild)

    return parser.finishNode(
      {
        type: 'JSXFragment',
        openingFragment,
        children,
        closingFragment
      },
      start
    )
  }

  if (parser.getToken() === Token.Divide)
    parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])

  let closingElement = null
  let children = []

  const openingElement = parseJSXOpeningElementOrSelfCloseElement(
    parser,
    context,
    privateScope,
    inJSXChild,
    start
  )

  if (!openingElement.selfClosing) {
    [children, closingElement] = parseJSXChildrenAndClosingElement(parser, context, privateScope, inJSXChild)

    const close = isEqualTagName(closingElement.name)
    if (isEqualTagName(openingElement.name) !== close) parser.report(Errors.ExpectedJSXClosingTag, close)
  }

  return parser.finishNode(
    {
      type: 'JSXElement',
      children,
      openingElement,
      closingElement
    },
    start
  )
}

function parseJSXOpeningFragment (parser, start) {
  nextJSXToken(parser)
  return parser.finishNode(
    {
      type: 'JSXOpeningFragment'
    },
    start
  )
}

function parseJSXClosingElement (parser, context, inJSXChild, start) {
  consume(parser, context, Token.Divide)
  const name = parseJSXElementName(parser, context)

  if (parser.getToken() !== Token.GreaterThan) {
    parser.report(Errors.ExpectedToken, KeywordDescTable[Token.GreaterThan & Token.Type])
  }

  if (inJSXChild) {
    nextJSXToken(parser)
  } else {
    nextToken(parser, context)
  }

  return parser.finishNode(
    {
      type: 'JSXClosingElement',
      name
    },
    start
  )
}

function parseJSXClosingFragment (parser, context, inJSXChild, start) {
  consume(parser, context | Context.InJSXTag, Token.Divide)

  if (parser.getToken() !== Token.GreaterThan) {
    parser.report(Errors.ExpectedToken, KeywordDescTable[Token.GreaterThan & Token.Type])
  }

  if (inJSXChild) {
    nextJSXToken(parser)
  } else {
    nextToken(parser, context)
  }

  return parser.finishNode(
    {
      type: 'JSXClosingFragment'
    },
    start
  )
}

function parseJSXChildrenAndClosingElement (parser, context, privateScope, inJSXChild) {
  const children = []
  while (true) {
    const child = parseJSXChildOrClosingElement(parser, context, privateScope, inJSXChild)
    if (child.type === 'JSXClosingElement') {
      return [children, child]
    }
    children.push(child)
  }
}

function parseJSXChildrenAndClosingFragment (parser, context, privateScope, inJSXChild) {
  const children = []
  while (true) {
    const child = parseJSXChildOrClosingFragment(parser, context, privateScope, inJSXChild)
    if (child.type === 'JSXClosingFragment') {
      return [children, child]
    }
    children.push(child)
  }
}

function parseJSXChildOrClosingElement (parser, context, privateScope, inJSXChild) {
  if (parser.getToken() === Token.JSXText) return parseJSXText(parser)
  if (parser.getToken() === Token.LeftBrace)
    return parseJSXExpressionContainer(parser, context, privateScope, 1, 0)
  if (parser.getToken() === Token.LessThan) {
    const { tokenStart } = parser
    nextToken(parser, context)
    if (parser.getToken() === Token.Divide) return parseJSXClosingElement(parser, context, inJSXChild, tokenStart)
    return parseJSXRootElementOrFragment(parser, context, privateScope, 1, tokenStart)
  }

  parser.report(Errors.Unexpected)
}

function parseJSXChildOrClosingFragment (parser, context, privateScope, inJSXChild) {
  if (parser.getToken() === Token.JSXText) return parseJSXText(parser)
  if (parser.getToken() === Token.LeftBrace)
    return parseJSXExpressionContainer(parser, context, privateScope, 1, 0)
  if (parser.getToken() === Token.LessThan) {
    const { tokenStart } = parser
    nextToken(parser, context)
    if (parser.getToken() === Token.Divide) return parseJSXClosingFragment(parser, context, inJSXChild, tokenStart)
    return parseJSXRootElementOrFragment(parser, context, privateScope, 1, tokenStart)
  }

  parser.report(Errors.Unexpected)
}

function parseJSXText (parser) {
  const start = parser.tokenStart

  nextJSXToken(parser)

  const node = {
    type: 'JSXText',
    value: parser.tokenValue
  }

  if (parser.options.raw) {
    node.raw = parser.tokenRaw
  }

  return parser.finishNode(node, start)
}

function parseJSXOpeningElementOrSelfCloseElement (parser, context, privateScope, inJSXChild, start) {
  if (
    (parser.getToken() & Token.IsIdentifier) !== Token.IsIdentifier &&
    (parser.getToken() & Token.Keyword) !== Token.Keyword
  )
    parser.report(Errors.Unexpected)

  const tagName = parseJSXElementName(parser, context)
  const attributes = parseJSXAttributes(parser, context, privateScope)
  const selfClosing = parser.getToken() === Token.Divide

  if (selfClosing) consume(parser, context | Context.InJSXTag, Token.Divide)

  if (parser.getToken() !== Token.GreaterThan) {
    parser.report(Errors.ExpectedToken, KeywordDescTable[Token.GreaterThan & Token.Type])
  }

  if (inJSXChild || !selfClosing) {
    nextJSXToken(parser)
  } else {
    nextToken(parser, context)
  }

  return parser.finishNode(
    {
      type: 'JSXOpeningElement',
      name: tagName,
      attributes,
      selfClosing
    },
    start
  )
}

function parseJSXElementName (parser, context) {
  const { tokenStart } = parser

  rescanJSXIdentifier(parser)

  let key = parseJSXIdentifier(parser, context)

  if (parser.getToken() === Token.Colon) return parseJSXNamespacedName(parser, context, key, tokenStart)

  while (consumeOpt(parser, context, Token.Period)) {
    rescanJSXIdentifier(parser)
    key = parseJSXMemberExpression(parser, context, key, tokenStart)
  }
  return key
}

function parseJSXMemberExpression (parser, context, object, start) {
  const property = parseJSXIdentifier(parser, context)
  return parser.finishNode(
    {
      type: 'JSXMemberExpression',
      object,
      property
    },
    start
  )
}

function parseJSXAttributes (parser, context, privateScope) {
  const attributes = []
  while (
    parser.getToken() !== Token.Divide &&
    parser.getToken() !== Token.GreaterThan &&
    parser.getToken() !== Token.EOF
  ) {
    attributes.push(parseJsxAttribute(parser, context, privateScope))
  }
  return attributes
}

function parseJSXSpreadAttribute (parser, context, privateScope) {
  const start = parser.tokenStart

  nextToken(parser, context)
  consume(parser, context, Token.Ellipsis)
  const expression = parseExpression(parser, context, privateScope, 1, 0, parser.tokenStart)
  consume(parser, context, Token.RightBrace)
  return parser.finishNode(
    {
      type: 'JSXSpreadAttribute',
      argument: expression
    },
    start
  )
}

function parseJsxAttribute (parser, context, privateScope) {
  const { tokenStart } = parser

  if (parser.getToken() === Token.LeftBrace) return parseJSXSpreadAttribute(parser, context, privateScope)
  rescanJSXIdentifier(parser)
  let value = null
  let name = parseJSXIdentifier(parser, context)

  if (parser.getToken() === Token.Colon) {
    name = parseJSXNamespacedName(parser, context, name, tokenStart)
  }

  if (parser.getToken() === Token.Assign) {
    const token = scanJSXAttributeValue(parser, context)
    switch (token) {
      case Token.StringLiteral:
        value = parseLiteral(parser, context)
        break
      case Token.LessThan:
        value = parseJSXRootElementOrFragment(parser, context, privateScope, 0, parser.tokenStart)
        break
      case Token.LeftBrace:
        value = parseJSXExpressionContainer(parser, context, privateScope, 0, 1)
        break
      default:
        parser.report(Errors.InvalidJSXAttributeValue)
    }
  }

  return parser.finishNode(
    {
      type: 'JSXAttribute',
      value,
      name
    },
    tokenStart
  )
}

function parseJSXNamespacedName (parser, context, namespace, start) {
  consume(parser, context, Token.Colon)
  rescanJSXIdentifier(parser)
  const name = parseJSXIdentifier(parser, context)
  return parser.finishNode(
    {
      type: 'JSXNamespacedName',
      namespace,
      name
    },
    start
  )
}

function parseJSXExpressionContainer (parser, context, privateScope, inJSXChild, isAttr) {
  const { tokenStart: start } = parser

  nextToken(parser, context | Context.AllowRegExp)
  const { tokenStart } = parser
  if (parser.getToken() === Token.Ellipsis) {
    if (isAttr) parser.report(Errors.InvalidNonEmptyJSXExpr)
    return parseJSXSpreadChild(parser, context, privateScope, inJSXChild, start)
  }

  let expression

  if (parser.getToken() === Token.RightBrace) {
    if (isAttr) parser.report(Errors.InvalidNonEmptyJSXExpr)
    expression = parseJSXEmptyExpression(parser, {
      index: parser.startIndex,
      line: parser.startLine,
      column: parser.startColumn
    })
  } else {
    expression = parseExpression(parser, context, privateScope, 1, 0, tokenStart)
  }

  if (parser.getToken() !== Token.RightBrace) {
    parser.report(Errors.ExpectedToken, KeywordDescTable[Token.RightBrace & Token.Type])
  }

  if (inJSXChild) {
    nextJSXToken(parser)
  } else {
    nextToken(parser, context)
  }

  return parser.finishNode(
    {
      type: 'JSXExpressionContainer',
      expression
    },
    start
  )
}

function parseJSXSpreadChild (parser, context, privateScope, inJSXChild, start) {
  consume(parser, context | Context.AllowRegExp, Token.Ellipsis)
  const expression = parseExpression(parser, context, privateScope, 1, 0, parser.tokenStart)

  if (parser.getToken() !== Token.RightBrace) {
    parser.report(Errors.ExpectedToken, KeywordDescTable[Token.RightBrace & Token.Type])
  }

  if (inJSXChild) {
    nextJSXToken(parser)
  } else {
    nextToken(parser, context)
  }

  return parser.finishNode(
    {
      type: 'JSXSpreadChild',
      expression
    },
    start
  )
}

function parseJSXEmptyExpression (parser, start) {
  return parser.finishNode(
    {
      type: 'JSXEmptyExpression'
    },
    start,
    parser.tokenStart
  )
}

function parseJSXIdentifier (parser, context) {
  const start = parser.tokenStart

  if (!(parser.getToken() & Token.IsIdentifier)) {
    parser.report(Errors.UnexpectedToken, KeywordDescTable[parser.getToken() & Token.Type])
  }
  const { tokenValue } = parser
  nextToken(parser, context | Context.InJSXTag)

  return parser.finishNode(
    {
      type: 'JSXIdentifier',
      name: tokenValue
    },
    start
  )
}

module.exports = {
  parseSource
}
