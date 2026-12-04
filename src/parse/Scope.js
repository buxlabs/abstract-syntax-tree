const { BindingKind, Context, Origin } = require('./constants')
const { Errors, ParseError } = require('./errors')

const ScopeKind = {
  ForStatement: 1 << 0,
  Block: 1 << 1,
  CatchStatement: 1 << 2,
  SwitchStatement: 1 << 3,
  TryStatement: 1 << 4,
  CatchBlock: 1 << 5,
  FunctionBody: 1 << 6,
  FunctionRoot: 1 << 7,
  FunctionParams: 1 << 8,
  ArrowParams: 1 << 9
}

class Scope {
  scopeError

  variableBindings = new Map()

  constructor (parser, type = ScopeKind.Block, parent) {
    this.parser = parser
    this.type = type
    this.parent = parent
  }

  createChildScope (type) {
    return new Scope(this.parser, type, this)
  }

  addVarOrBlock (context, name, kind, tokenStart, tokenEnd, origin) {
    if (kind & BindingKind.Variable) {
      this.addVarName(context, name, kind, tokenStart, tokenEnd)
    } else {
      this.addBlockName(context, name, kind, tokenStart, tokenEnd, origin)
    }
    if (origin & Origin.Export) {
      this.parser.declareUnboundVariable(name)
    }
  }

  addVarName (context, name, kind, tokenStart, tokenEnd) {
    const { parser } = this
    let currentScope = this

    while (currentScope && (currentScope.type & ScopeKind.FunctionRoot) === 0) {
      const { variableBindings } = currentScope
      const value = variableBindings.get(name)

      if (value && value & BindingKind.LexicalBinding) {
        if (
          parser.options.webcompat &&
          (context & Context.Strict) === 0 &&
          ((kind & BindingKind.FunctionStatement && value & BindingKind.LexicalOrFunction) ||
            (value & BindingKind.FunctionStatement && kind & BindingKind.LexicalOrFunction))
        ) {
        } else {
          throw new ParseError(tokenStart, tokenEnd, Errors.DuplicateBinding, name)
        }
      }
      if (currentScope === this) {
        if (value && value & BindingKind.ArgumentList && kind & BindingKind.ArgumentList) {
          currentScope.recordScopeError(Errors.DuplicateBinding, tokenStart, tokenEnd, name)
        }
      }
      if (value && value & BindingKind.CatchPattern) {
        throw new ParseError(tokenStart, tokenEnd, Errors.DuplicateBinding, name)
      }

      currentScope.variableBindings.set(name, kind)

      currentScope = currentScope.parent
    }
  }

  hasVariable (name) {
    return this.variableBindings.has(name)
  }

  addBlockName (context, name, kind, tokenStart, tokenEnd, origin = Origin.None) {
    const { parser } = this
    const value = this.variableBindings.get(name)

    if (value && (value & BindingKind.Empty) === 0) {
      if (kind & BindingKind.ArgumentList) {
        this.recordScopeError(Errors.DuplicateBinding, tokenStart, tokenEnd, name)
      } else if (
        parser.options.webcompat &&
        (context & Context.Strict) === 0 &&
        origin & Origin.BlockStatement &&
        value === BindingKind.FunctionLexical &&
        kind === BindingKind.FunctionLexical
      ) {
      } else {
        throw new ParseError(tokenStart, tokenEnd, Errors.DuplicateBinding, name)
      }
    }

    if (
      this.type & ScopeKind.FunctionBody &&
      this.parent?.hasVariable(name) &&
      (this.parent.variableBindings.get(name) & BindingKind.Empty) === 0
    ) {
      throw new ParseError(tokenStart, tokenEnd, Errors.DuplicateBinding, name)
    }

    if (this.type & ScopeKind.ArrowParams && value && (value & BindingKind.Empty) === 0) {
      if (kind & BindingKind.ArgumentList) {
        this.recordScopeError(Errors.DuplicateBinding, tokenStart, tokenEnd, name)
      }
    }

    if (this.type & ScopeKind.CatchBlock) {
      if (this.parent.variableBindings.get(name) & BindingKind.CatchIdentifierOrPattern)
        throw new ParseError(tokenStart, tokenEnd, Errors.ShadowedCatchClause, name)
    }

    this.variableBindings.set(name, kind)
  }

  recordScopeError (type, tokenStart, tokenEnd, ...params) {
    this.scopeError ??= {
      type,
      params,
      start: tokenStart,
      end: tokenEnd
    }
  }

  reportScopeError () {
    const { scopeError } = this
    if (!scopeError) {
      return
    }

    throw new ParseError(scopeError.start, scopeError.end, scopeError.type, ...scopeError.params)
  }
}

function createArrowHeadParsingScope (parser, context, value, tokenStart, tokenEnd) {
  const scope = parser.createScope().createChildScope(ScopeKind.ArrowParams)
  scope.addBlockName(context, value, BindingKind.ArgumentList, tokenStart, tokenEnd)
  return scope
}

module.exports = {
  ScopeKind,
  Scope,
  createArrowHeadParsingScope
}
