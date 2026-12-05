const block = (beforeClose) => ({ body: [], beforeClose })

module.exports = {
  "an expression statement": ["a ;", { ExpressionStatement: { beforeSemicolon: 1 } }],
  "an expression statement without a semicolon": ["a", { ExpressionStatement: {} }],
  "a block": [
    "{ a ; b }",
    {
      BlockStatement: { body: [{ before: 1 }, { before: 3 }], beforeClose: 4 },
      ExpressionStatement: [{ beforeSemicolon: 2 }, {}],
    },
  ],
  "an empty block": ["{ }", { BlockStatement: block(1) }],
  "an empty statement": [";", {}],
  "a debugger statement": ["debugger ;", { DebuggerStatement: { beforeSemicolon: 1 } }],
  "a debugger statement without a semicolon": ["debugger", { DebuggerStatement: {} }],
  "a return": [
    "function a ( ) { return [sameLine] b ; }",
    {
      FunctionDeclaration: { beforeId: 1, beforeOpen: 2, params: [], beforeClose: 3, beforeBody: 4 },
      BlockStatement: { body: [{ before: 5 }], beforeClose: 8 },
      ReturnStatement: { beforeArgument: 6, beforeSemicolon: 7 },
    },
  ],
  "a return without an argument": [
    "function a ( ) { return }",
    {
      FunctionDeclaration: { beforeId: 1, beforeOpen: 2, params: [], beforeClose: 3, beforeBody: 4 },
      BlockStatement: { body: [{ before: 5 }], beforeClose: 6 },
      ReturnStatement: {},
    },
  ],
  "a throw": ["throw [sameLine] a ;", { ThrowStatement: { beforeArgument: 1, beforeSemicolon: 2 } }],
  "a throw without a semicolon": ["throw [sameLine] a", { ThrowStatement: { beforeArgument: 1 } }],
  "a labeled statement and a break to it": [
    "a : while ( b ) break [sameLine] a ;",
    {
      LabeledStatement: { beforeColon: 1, beforeBody: 2 },
      WhileStatement: { beforeOpen: 3, beforeTest: 4, beforeClose: 5, beforeBody: 6 },
      BreakStatement: { beforeLabel: 7, beforeSemicolon: 8 },
    },
  ],
  "a break": [
    "while ( a ) break",
    {
      WhileStatement: { beforeOpen: 1, beforeTest: 2, beforeClose: 3, beforeBody: 4 },
      BreakStatement: {},
    },
  ],
  "a continue to a label": [
    "a : while ( b ) continue [sameLine] a ;",
    {
      LabeledStatement: { beforeColon: 1, beforeBody: 2 },
      WhileStatement: { beforeOpen: 3, beforeTest: 4, beforeClose: 5, beforeBody: 6 },
      ContinueStatement: { beforeLabel: 7, beforeSemicolon: 8 },
    },
  ],
  "a continue": [
    "while ( a ) continue ;",
    {
      WhileStatement: { beforeOpen: 1, beforeTest: 2, beforeClose: 3, beforeBody: 4 },
      ContinueStatement: { beforeSemicolon: 5 },
    },
  ],
  "an if with an else": [
    "if ( a ) b ; else c ;",
    {
      IfStatement: {
        beforeOpen: 1,
        beforeTest: 2,
        beforeClose: 3,
        beforeConsequent: 4,
        beforeElse: 6,
        beforeAlternate: 7,
      },
      ExpressionStatement: [{ beforeSemicolon: 5 }, { beforeSemicolon: 8 }],
    },
  ],
  "an if without an else": [
    "if ( a ) { }",
    {
      IfStatement: { beforeOpen: 1, beforeTest: 2, beforeClose: 3, beforeConsequent: 4 },
      BlockStatement: block(5),
    },
  ],
  "an else if": [
    "if ( a ) ; else if ( b ) ;",
    {
      IfStatement: [
        {
          beforeOpen: 1,
          beforeTest: 2,
          beforeClose: 3,
          beforeConsequent: 4,
          beforeElse: 5,
          beforeAlternate: 6,
        },
        { beforeOpen: 7, beforeTest: 8, beforeClose: 9, beforeConsequent: 10 },
      ],
    },
  ],
  "a do while": [
    "do a ; while ( b ) ;",
    {
      DoWhileStatement: {
        beforeBody: 1,
        beforeWhile: 3,
        beforeOpen: 4,
        beforeTest: 5,
        beforeClose: 6,
        beforeSemicolon: 7,
      },
      ExpressionStatement: { beforeSemicolon: 2 },
    },
  ],
  "a do while without a semicolon": [
    "do { } while ( a )",
    {
      DoWhileStatement: { beforeBody: 1, beforeWhile: 3, beforeOpen: 4, beforeTest: 5, beforeClose: 6 },
      BlockStatement: block(2),
    },
  ],
  "a switch": [
    "switch ( a ) { case b : c ; default : d }",
    {
      SwitchStatement: {
        beforeOpen: 1,
        beforeDiscriminant: 2,
        beforeClose: 3,
        beforeCasesOpen: 4,
        cases: [{ before: 5 }, { before: 10 }],
        beforeCasesClose: 13,
      },
      SwitchCase: [
        { beforeTest: 6, beforeColon: 7, consequent: [{ before: 8 }] },
        { beforeColon: 11, consequent: [{ before: 12 }] },
      ],
      ExpressionStatement: [{ beforeSemicolon: 9 }, {}],
    },
  ],
  "an empty switch": [
    "switch ( a ) { }",
    {
      SwitchStatement: {
        beforeOpen: 1,
        beforeDiscriminant: 2,
        beforeClose: 3,
        beforeCasesOpen: 4,
        cases: [],
        beforeCasesClose: 5,
      },
    },
  ],
  "a switch case without statements": [
    "switch ( a ) { case b : }",
    {
      SwitchStatement: {
        beforeOpen: 1,
        beforeDiscriminant: 2,
        beforeClose: 3,
        beforeCasesOpen: 4,
        cases: [{ before: 5 }],
        beforeCasesClose: 8,
      },
      SwitchCase: { beforeTest: 6, beforeColon: 7, consequent: [] },
    },
  ],
  "a for": [
    "for ( a ; b ; c ) d ;",
    {
      ForStatement: {
        beforeOpen: 1,
        beforeInit: 2,
        beforeFirstSemicolon: 3,
        beforeTest: 4,
        beforeSecondSemicolon: 5,
        beforeUpdate: 6,
        beforeClose: 7,
        beforeBody: 8,
      },
      ExpressionStatement: { beforeSemicolon: 9 },
    },
  ],
  "an empty for": [
    "for ( ; ; ) ;",
    {
      ForStatement: {
        beforeOpen: 1,
        beforeFirstSemicolon: 2,
        beforeSecondSemicolon: 3,
        beforeClose: 4,
        beforeBody: 5,
      },
    },
  ],
  "a for with a declaration": [
    "for ( let a = 1 ; ; ) ;",
    {
      ForStatement: {
        beforeOpen: 1,
        beforeInit: 2,
        beforeFirstSemicolon: 6,
        beforeSecondSemicolon: 7,
        beforeClose: 8,
        beforeBody: 9,
      },
      VariableDeclaration: { declarations: [{ before: 3 }] },
      VariableDeclarator: { beforeOperator: 4, beforeInit: 5 },
    },
  ],
  "a for in": [
    "for ( a in b ) ;",
    {
      ForInStatement: {
        beforeOpen: 1,
        beforeLeft: 2,
        beforeOperator: 3,
        beforeRight: 4,
        beforeClose: 5,
        beforeBody: 6,
      },
    },
  ],
  "a for of with a declaration": [
    "for ( const a of b ) ;",
    {
      ForOfStatement: {
        beforeOpen: 1,
        beforeLeft: 2,
        beforeOperator: 4,
        beforeRight: 5,
        beforeClose: 6,
        beforeBody: 7,
      },
      VariableDeclaration: { declarations: [{ before: 3 }] },
      VariableDeclarator: {},
    },
  ],
  "a for await": [
    "for await ( a of b ) ;",
    {
      ForOfStatement: {
        beforeAwait: 1,
        beforeOpen: 2,
        beforeLeft: 3,
        beforeOperator: 4,
        beforeRight: 5,
        beforeClose: 6,
        beforeBody: 7,
      },
    },
  ],
  "a while": [
    "while ( a ) { }",
    {
      WhileStatement: { beforeOpen: 1, beforeTest: 2, beforeClose: 3, beforeBody: 4 },
      BlockStatement: block(5),
    },
  ],
  "a try with a catch and a finally": [
    "try { } catch ( a ) { } finally { }",
    {
      TryStatement: { beforeBlock: 1, beforeHandler: 3, beforeFinally: 9, beforeFinalizer: 10 },
      CatchClause: { beforeOpen: 4, beforeParam: 5, beforeClose: 6, beforeBody: 7 },
      BlockStatement: [block(2), block(8), block(11)],
    },
  ],
  "a try with a catch without a binding": [
    "try { } catch { }",
    {
      TryStatement: { beforeBlock: 1, beforeHandler: 3 },
      CatchClause: { beforeBody: 4 },
      BlockStatement: [block(2), block(5)],
    },
  ],
  "a try with a finally": [
    "try { } finally { }",
    {
      TryStatement: { beforeBlock: 1, beforeFinally: 3, beforeFinalizer: 4 },
      BlockStatement: [block(2), block(5)],
    },
  ],
}
