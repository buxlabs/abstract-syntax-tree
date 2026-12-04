const Token = {}
Token.Type = 0xFF

Token.PrecedenceStart = 8
Token.Precedence = 15 << Token.PrecedenceStart

Token.Keyword = 1 << 12
Token.Contextual = 1 << 13 | Token.Keyword
Token.Reserved = 1 << 14 | Token.Keyword
Token.FutureReserved = 1 << 15 | Token.Keyword

Token.IsExpressionStart = 1 << 16
Token.IsIdentifier = 1 << 17 | Token.Contextual
Token.IsInOrOf = 1 << 18
Token.IsLogical = 1 << 19
Token.IsAutoSemicolon = 1 << 20
Token.IsPatternStart = 1 << 21
Token.IsAssignOp = 1 << 22
Token.IsBinaryOp = 1 << 23
Token.IsUnaryOp = 1 << 24 | Token.IsExpressionStart
Token.IsUpdateOp = 1 << 25 | Token.IsExpressionStart
Token.IsMemberOrCallExpression = 1 << 26
Token.IsStringOrNumber = 1 << 27
Token.IsCoalesce = 1 << 28
Token.IsEvalOrArguments = 1 << 29 | Token.IsExpressionStart | Token.IsIdentifier
Token.IsClassField = 1 << 30
Token.IsEscaped = 1 << 31

Token.EOF = 0 | Token.IsAutoSemicolon

Token.Identifier = 1 | Token.IsExpressionStart | Token.IsIdentifier
Token.NumericLiteral = 2 | Token.IsExpressionStart | Token.IsStringOrNumber
Token.StringLiteral = 3 | Token.IsExpressionStart | Token.IsStringOrNumber
Token.RegularExpression = 4 | Token.IsExpressionStart
Token.FalseKeyword = 5 | Token.Reserved | Token.IsExpressionStart
Token.TrueKeyword = 6 | Token.Reserved | Token.IsExpressionStart
Token.NullKeyword = 7 | Token.Reserved | Token.IsExpressionStart

Token.TemplateContinuation = 8 | Token.IsExpressionStart | Token.IsMemberOrCallExpression
Token.TemplateSpan = 9 | Token.IsExpressionStart | Token.IsMemberOrCallExpression

Token.Arrow = 10
Token.LeftParen = 11 | Token.IsExpressionStart | Token.IsMemberOrCallExpression
Token.LeftBrace = 12 | Token.IsExpressionStart | Token.IsPatternStart
Token.Period = 13 | Token.IsMemberOrCallExpression
Token.Ellipsis = 14
Token.RightBrace = 15 | Token.IsAutoSemicolon | Token.IsClassField
Token.RightParen = 16
Token.Semicolon = 17 | Token.IsAutoSemicolon | Token.IsClassField
Token.Comma = 18
Token.LeftBracket = 19 | Token.IsExpressionStart | Token.IsPatternStart | Token.IsMemberOrCallExpression
Token.RightBracket = 20
Token.Colon = 21
Token.QuestionMark = 22
Token.SingleQuote = 23
Token.DoubleQuote = 24

Token.Increment = 25 | Token.IsUpdateOp
Token.Decrement = 26 | Token.IsUpdateOp

Token.Assign = 27 | Token.IsAssignOp | Token.IsClassField
Token.ShiftLeftAssign = 28 | Token.IsAssignOp
Token.ShiftRightAssign = 29 | Token.IsAssignOp
Token.LogicalShiftRightAssign = 30 | Token.IsAssignOp
Token.ExponentiationAssign = 31 | Token.IsAssignOp
Token.AddAssign = 32 | Token.IsAssignOp
Token.SubtractAssign = 33 | Token.IsAssignOp
Token.MultiplyAssign = 34 | Token.IsAssignOp
Token.DivideAssign = 35 | Token.IsAssignOp | Token.IsExpressionStart
Token.ModuloAssign = 36 | Token.IsAssignOp
Token.BitwiseXorAssign = 37 | Token.IsAssignOp
Token.BitwiseOrAssign = 38 | Token.IsAssignOp
Token.BitwiseAndAssign = 39 | Token.IsAssignOp
Token.LogicalOrAssign = 40 | Token.IsAssignOp | Token.IsLogical
Token.LogicalAndAssign = 41 | Token.IsAssignOp | Token.IsLogical
Token.CoalesceAssign = 42 | Token.IsAssignOp | Token.IsLogical

Token.TypeofKeyword = 43 | Token.IsUnaryOp | Token.Reserved
Token.DeleteKeyword = 44 | Token.IsUnaryOp | Token.Reserved
Token.VoidKeyword = 45 | Token.IsUnaryOp | Token.Reserved
Token.Negate = 46 | Token.IsUnaryOp
Token.Complement = 47 | Token.IsUnaryOp
Token.Add = 48 | Token.IsUnaryOp | Token.IsBinaryOp | Token.IsExpressionStart | 10 << Token.PrecedenceStart
Token.Subtract = 49 | Token.IsUnaryOp | Token.IsBinaryOp | Token.IsExpressionStart | 10 << Token.PrecedenceStart
Token.InKeyword = 50 | Token.IsBinaryOp | 8 << Token.PrecedenceStart | Token.Reserved | Token.IsInOrOf
Token.InstanceofKeyword = 51 | Token.IsBinaryOp | 8 << Token.PrecedenceStart | Token.Reserved
Token.Multiply = 52 | Token.IsBinaryOp | 11 << Token.PrecedenceStart
Token.Modulo = 53 | Token.IsBinaryOp | 11 << Token.PrecedenceStart
Token.Divide = 54 | Token.IsBinaryOp | Token.IsExpressionStart | 11 << Token.PrecedenceStart
Token.Exponentiation = 55 | Token.IsBinaryOp | 12 << Token.PrecedenceStart
Token.LogicalAnd = 56 | Token.IsBinaryOp | Token.IsLogical | 3 << Token.PrecedenceStart
Token.LogicalOr = 57 | Token.IsBinaryOp | Token.IsLogical | 2 << Token.PrecedenceStart
Token.StrictEqual = 58 | Token.IsBinaryOp | 7 << Token.PrecedenceStart
Token.StrictNotEqual = 59 | Token.IsBinaryOp | 7 << Token.PrecedenceStart
Token.LooseEqual = 60 | Token.IsBinaryOp | 7 << Token.PrecedenceStart
Token.LooseNotEqual = 61 | Token.IsBinaryOp | 7 << Token.PrecedenceStart
Token.LessThanOrEqual = 62 | Token.IsBinaryOp | 8 << Token.PrecedenceStart
Token.GreaterThanOrEqual = 63 | Token.IsBinaryOp | 8 << Token.PrecedenceStart
Token.LessThan = 64 | Token.IsBinaryOp | Token.IsExpressionStart | 8 << Token.PrecedenceStart
Token.GreaterThan = 65 | Token.IsBinaryOp | 8 << Token.PrecedenceStart
Token.ShiftLeft = 66 | Token.IsBinaryOp | 9 << Token.PrecedenceStart
Token.ShiftRight = 67 | Token.IsBinaryOp | 9 << Token.PrecedenceStart
Token.LogicalShiftRight = 68 | Token.IsBinaryOp | 9 << Token.PrecedenceStart
Token.BitwiseAnd = 69 | Token.IsBinaryOp | 6 << Token.PrecedenceStart
Token.BitwiseOr = 70 | Token.IsBinaryOp | 4 << Token.PrecedenceStart
Token.BitwiseXor = 71 | Token.IsBinaryOp | 5 << Token.PrecedenceStart

Token.VarKeyword = 72 | Token.IsExpressionStart | Token.Reserved
Token.LetKeyword = 73 | Token.IsExpressionStart | Token.FutureReserved | Token.IsIdentifier
Token.ConstKeyword = 74 | Token.IsExpressionStart | Token.Reserved

Token.BreakKeyword = 75 | Token.Reserved
Token.CaseKeyword = 76 | Token.Reserved
Token.CatchKeyword = 77 | Token.Reserved
Token.ClassKeyword = 78 | Token.IsExpressionStart | Token.Reserved
Token.ContinueKeyword = 79 | Token.Reserved
Token.DebuggerKeyword = 80 | Token.Reserved
Token.DefaultKeyword = 81 | Token.Reserved
Token.DoKeyword = 82 | Token.Reserved
Token.ElseKeyword = 83 | Token.Reserved
Token.ExportKeyword = 84 | Token.Reserved
Token.ExtendsKeyword = 85 | Token.Reserved
Token.FinallyKeyword = 86 | Token.Reserved
Token.ForKeyword = 87 | Token.Reserved
Token.FunctionKeyword = 88 | Token.IsExpressionStart | Token.Reserved
Token.IfKeyword = 89 | Token.Reserved
Token.ImportKeyword = 90 | Token.IsExpressionStart | Token.Reserved
Token.NewKeyword = 91 | Token.IsExpressionStart | Token.Reserved
Token.ReturnKeyword = 92 | Token.Reserved
Token.SuperKeyword = 93 | Token.IsExpressionStart | Token.Reserved
Token.SwitchKeyword = 94 | Token.IsExpressionStart | Token.Reserved
Token.ThisKeyword = 95 | Token.IsExpressionStart | Token.Reserved
Token.ThrowKeyword = 96 | Token.IsExpressionStart | Token.Reserved
Token.TryKeyword = 97 | Token.Reserved
Token.WhileKeyword = 98 | Token.Reserved
Token.WithKeyword = 99 | Token.Reserved

Token.ImplementsKeyword = 100 | Token.FutureReserved
Token.InterfaceKeyword = 101 | Token.FutureReserved
Token.PackageKeyword = 102 | Token.FutureReserved
Token.PrivateKeyword = 103 | Token.FutureReserved
Token.ProtectedKeyword = 104 | Token.FutureReserved
Token.PublicKeyword = 105 | Token.FutureReserved
Token.StaticKeyword = 106 | Token.FutureReserved
Token.YieldKeyword = 107 | Token.FutureReserved | Token.IsExpressionStart | Token.IsIdentifier

Token.AsKeyword = 108 | Token.Contextual | Token.IsExpressionStart
Token.AsyncKeyword = 109 | Token.Contextual | Token.IsExpressionStart | Token.IsIdentifier
Token.AwaitKeyword = 110 | Token.Contextual | Token.IsExpressionStart | Token.IsIdentifier
Token.ConstructorKeyword = 111 | Token.Contextual | Token.IsExpressionStart | Token.IsIdentifier
Token.GetKeyword = 112 | Token.Contextual | Token.IsExpressionStart | Token.IsIdentifier
Token.SetKeyword = 113 | Token.Contextual | Token.IsExpressionStart | Token.IsIdentifier
Token.AccessorKeyword = 114 | Token.Contextual | Token.IsExpressionStart | Token.IsIdentifier
Token.FromKeyword = 115 | Token.Contextual | Token.IsExpressionStart | Token.IsIdentifier
Token.OfKeyword = 116 | Token.Contextual | Token.IsInOrOf | Token.IsExpressionStart | Token.IsIdentifier
Token.UsingKeyword = 117 | Token.Contextual | Token.IsExpressionStart | Token.IsIdentifier
Token.EnumKeyword = 118 | Token.Reserved | Token.IsExpressionStart

Token.Eval = 119 | Token.IsEvalOrArguments
Token.Arguments = 120 | Token.IsEvalOrArguments

Token.EscapedReserved = 121 | Token.IsEscaped
Token.EscapedFutureReserved = 122 | Token.IsEscaped
Token.AnyIdentifier = 123 | Token.IsExpressionStart | Token.IsIdentifier

Token.PrivateIdentifier = 124
Token.BigIntLiteral = 125 | Token.IsExpressionStart | Token.IsStringOrNumber
Token.Coalesce = 126 | Token.IsBinaryOp | Token.IsCoalesce | 1 << Token.PrecedenceStart
Token.QuestionMarkPeriod = 127 | Token.IsMemberOrCallExpression

Token.WhiteSpace = 128
Token.Illegal = 129
Token.CarriageReturn = 130
Token.PrivateField = 131
Token.Template = 132
Token.Decorator = 133
Token.Target = 134 | Token.IsExpressionStart | Token.IsIdentifier
Token.Meta = 135 | Token.IsExpressionStart | Token.IsIdentifier
Token.LineFeed = 136
Token.EscapeStart = 137

Token.JSXText = 138

const KeywordDescTable = [
  'end of source',

  'identifier', 'number', 'string', 'regular expression',
  'false', 'true', 'null',

  'template continuation', 'template tail',

  '=>', '(', '{', '.', '...', '}', ')', ';', ',', '[', ']', ':', '?', '\'', '"',

  '++', '--',

  '=', '<<=', '>>=', '>>>=', '**=', '+=', '-=', '*=', '/=', '%=', '^=', '|=',
  '&=', '||=', '&&=', '??=',

  'typeof', 'delete', 'void', '!', '~', '+', '-', 'in', 'instanceof', '*', '%', '/', '**', '&&',
  '||', '===', '!==', '==', '!=', '<=', '>=', '<', '>', '<<', '>>', '>>>', '&', '|', '^',

  'var', 'let', 'const',

  'break', 'case', 'catch', 'class', 'continue', 'debugger', 'default', 'do', 'else', 'export',
  'extends', 'finally', 'for', 'function', 'if', 'import', 'new', 'return', 'super', 'switch',
  'this', 'throw', 'try', 'while', 'with',

  'implements', 'interface', 'package', 'private', 'protected', 'public', 'static', 'yield',

  'as', 'async', 'await', 'constructor', 'get', 'set', 'accessor', 'from', 'of', 'using',

  'enum', 'eval', 'arguments', 'escaped keyword', 'escaped future reserved keyword', 'reserved if strict', '#',

  'BigIntLiteral', '??', '?.', 'WhiteSpace', 'Illegal', 'LineTerminator', 'PrivateField',

  'Template', '@', 'target', 'meta', 'LineFeed', 'Escaped', 'JSXText'
]

const descKeywordTable = new Map([
  ['this', Token.ThisKeyword],
  ['function', Token.FunctionKeyword],
  ['if', Token.IfKeyword],
  ['return', Token.ReturnKeyword],
  ['var', Token.VarKeyword],
  ['else', Token.ElseKeyword],
  ['for', Token.ForKeyword],
  ['new', Token.NewKeyword],
  ['in', Token.InKeyword],
  ['typeof', Token.TypeofKeyword],
  ['while', Token.WhileKeyword],
  ['case', Token.CaseKeyword],
  ['break', Token.BreakKeyword],
  ['try', Token.TryKeyword],
  ['catch', Token.CatchKeyword],
  ['delete', Token.DeleteKeyword],
  ['throw', Token.ThrowKeyword],
  ['switch', Token.SwitchKeyword],
  ['continue', Token.ContinueKeyword],
  ['default', Token.DefaultKeyword],
  ['instanceof', Token.InstanceofKeyword],
  ['do', Token.DoKeyword],
  ['void', Token.VoidKeyword],
  ['finally', Token.FinallyKeyword],
  ['async', Token.AsyncKeyword],
  ['await', Token.AwaitKeyword],
  ['class', Token.ClassKeyword],
  ['const', Token.ConstKeyword],
  ['constructor', Token.ConstructorKeyword],
  ['debugger', Token.DebuggerKeyword],
  ['export', Token.ExportKeyword],
  ['extends', Token.ExtendsKeyword],
  ['false', Token.FalseKeyword],
  ['from', Token.FromKeyword],
  ['get', Token.GetKeyword],
  ['implements', Token.ImplementsKeyword],
  ['import', Token.ImportKeyword],
  ['interface', Token.InterfaceKeyword],
  ['let', Token.LetKeyword],
  ['null', Token.NullKeyword],
  ['of', Token.OfKeyword],
  ['using', Token.UsingKeyword],
  ['package', Token.PackageKeyword],
  ['private', Token.PrivateKeyword],
  ['protected', Token.ProtectedKeyword],
  ['public', Token.PublicKeyword],
  ['set', Token.SetKeyword],
  ['static', Token.StaticKeyword],
  ['super', Token.SuperKeyword],
  ['true', Token.TrueKeyword],
  ['with', Token.WithKeyword],
  ['yield', Token.YieldKeyword],
  ['enum', Token.EnumKeyword],
  ['eval', Token.Eval],
  ['as', Token.AsKeyword],
  ['arguments', Token.Arguments],
  ['target', Token.Target],
  ['meta', Token.Meta],
  ['accessor', Token.AccessorKeyword]
])

const keywordLengths = [...descKeywordTable.keys()].map((keyword) => keyword.length)

const minKeywordLength = Math.min(...keywordLengths)
const maxKeywordLength = Math.max(...keywordLengths)

module.exports = {
  Token,
  KeywordDescTable,
  descKeywordTable,
  minKeywordLength,
  maxKeywordLength
}
