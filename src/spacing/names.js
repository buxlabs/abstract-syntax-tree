const separatedLists = ['params', 'arguments', 'elements', 'properties', 'specifiers', 'declarations', 'expressions', 'attributes', 'types', 'elementTypes', 'extends', 'implements', 'parameters']

const separators = { TSUnionType: '|', TSIntersectionType: '&' }

const listsAlwaysNamed = {
  Program: 'body',
  BlockStatement: 'body',
  ClassBody: 'body',
  StaticBlock: 'body',
  SwitchStatement: 'cases',
  SwitchCase: 'consequent',
  FunctionDeclaration: 'params',
  FunctionExpression: 'params',
  ArrowFunctionExpression: 'params',
  CallExpression: 'arguments',
  ArrayExpression: 'elements',
  ArrayPattern: 'elements',
  ObjectExpression: 'properties',
  ObjectPattern: 'properties',
  SequenceExpression: 'expressions',
  VariableDeclaration: 'declarations',
  TemplateLiteral: 'expressions',
  JSXOpeningElement: 'attributes',
  TSInterfaceBody: 'body',
  TSModuleBlock: 'body',
  TSTypeLiteral: 'members',
  TSEnumBody: 'members',
  TSTupleType: 'elementTypes',
  TSTemplateLiteralType: 'types',
  TSFunctionType: 'params',
  TSConstructorType: 'params',
  TSMethodSignature: 'params',
  TSCallSignatureDeclaration: 'params',
  TSConstructSignatureDeclaration: 'params',
  TSDeclareFunction: 'params',
  TSEmptyBodyFunctionExpression: 'params'
}

const punctuation = {
  '(': 'Open',
  ')': 'Close',
  '[': 'Open',
  ']': 'Close',
  '{': 'Open',
  '}': 'Close',
  ';': 'Semicolon',
  ':': 'Colon',
  ',': 'Comma',
  '.': 'Dot',
  '*': 'Star',
  '=>': 'Arrow',
  '?.': 'Optional',
  '?': 'Question',
  '...': 'Dots'
}

const typesOfOperators = ['BinaryExpression', 'LogicalExpression', 'AssignmentExpression', 'AssignmentPattern', 'UpdateExpression', 'ForInStatement', 'ForOfStatement']
const typesWithKeys = ['Property', 'MethodDefinition', 'PropertyDefinition', 'AccessorProperty', 'TSAbstractMethodDefinition', 'TSAbstractPropertyDefinition', 'TSAbstractAccessorProperty', 'TSPropertySignature', 'TSMethodSignature', 'TSMappedType']
const typesWithSpecifiers = ['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration']
const typesWithPhases = ['ImportDeclaration', 'ImportExpression']
const typesOfTags = ['JSXOpeningElement', 'JSXClosingElement', 'JSXOpeningFragment', 'JSXClosingFragment']

const tokensOfOperators = { ForInStatement: ['in'], ForOfStatement: ['of'] }
const tokensOfKeys = { '[': 'KeyOpen', ']': 'KeyClose', get: 'Kind', set: 'Kind' }
const tokensOfTags = { '/': 'Slash', '>': 'Close' }
const tokensOfCases = { '{': 'CasesOpen', '}': 'CasesClose' }

function capitalize (text) {
  return text[0].toUpperCase() + text.slice(1)
}

function isSeparated (type, key) {
  if (type === 'JSXOpeningElement' || type === 'TemplateLiteral' || type === 'TSTemplateLiteralType') return false
  if (type === 'TSEnumBody') return key === 'members'
  return separatedLists.includes(key)
}

function nameOfOperator (type, text) {
  if (!typesOfOperators.includes(type)) return undefined
  const tokens = tokensOfOperators[type]
  return tokens === undefined || tokens.includes(text) ? 'Operator' : undefined
}

function nameOfBrace (text, seen) {
  const side = text === '{' ? 'Open' : 'Close'
  return (seen.has('with') ? 'Attributes' : 'Specifiers') + side
}

function nameOfSpecial (type, text, seen, next) {
  if (type === 'ForStatement' && text === ';') return seen.has(';') ? 'SecondSemicolon' : 'FirstSemicolon'
  if (type === 'SwitchStatement' && tokensOfCases[text]) return tokensOfCases[text]
  if (typesWithSpecifiers.includes(type) && (text === '{' || text === '}')) return nameOfBrace(text, seen)
  if (typesWithPhases.includes(type) && (text === 'source' || text === 'defer')) return 'Phase'
  if (type === 'ImportExpression' && text === ',') return next === ')' ? 'TrailingComma' : 'Comma'
  if (typesWithKeys.includes(type) && tokensOfKeys[text]) return tokensOfKeys[text]
  if (typesOfTags.includes(type) && tokensOfTags[text]) return tokensOfTags[text]
  return nameOfOperator(type, text)
}

function nameOfToken (type, text, seen, next) {
  if (type === 'TSMappedType' && (text === '+' || text === '-')) return seen.has(']') ? 'OptionalSign' : 'ReadonlySign'
  if (text === '!') return 'Definite'
  if ((text === '<' || text === '>') && type.startsWith('TSType')) return text === '<' ? 'Open' : 'Close'
  const special = nameOfSpecial(type, text, seen, next)
  if (special !== undefined) return special
  if (punctuation[text]) return punctuation[text]
  if (/^[a-z]+$/.test(text)) return capitalize(text)
  return 'Operator'
}

function nameOfChild (key) {
  return capitalize(key)
}

module.exports = {
  listsAlwaysNamed,
  isSeparated,
  nameOfToken,
  nameOfChild,
  separatorOf: (type) => separators[type] ?? ','
}
