const closing = (beforeSlash) => ({
  beforeSlash,
  beforeName: beforeSlash + 1,
  beforeClose: beforeSlash + 2,
})

module.exports = {
  "a jsx element that closes itself": [
    "< a / >",
    { JSXOpeningElement: { beforeName: 1, attributes: [], beforeSlash: 2, beforeClose: 3 } },
  ],
  "a jsx element": [
    "< a > [none] < / a >",
    {
      JSXOpeningElement: { beforeName: 1, attributes: [], beforeClose: 2 },
      JSXClosingElement: closing(4),
    },
  ],
  "a jsx element with text": [
    "< a > [none] b [none] < / a >",
    {
      JSXOpeningElement: { beforeName: 1, attributes: [], beforeClose: 2 },
      JSXClosingElement: closing(5),
    },
  ],
  "jsx attributes": [
    '< a b c = "d" e = { f } { ... g } / >',
    {
      JSXOpeningElement: {
        beforeName: 1,
        attributes: [{ before: 2 }, { before: 3 }, { before: 6 }, { before: 11 }],
        beforeSlash: 15,
        beforeClose: 16,
      },
      JSXAttribute: [
        {},
        { beforeOperator: 4, beforeValue: 5 },
        { beforeOperator: 7, beforeValue: 8 },
      ],
      JSXExpressionContainer: { beforeExpression: 9, beforeClose: 10 },
      JSXSpreadAttribute: { beforeDots: 12, beforeArgument: 13, beforeClose: 14 },
    },
  ],
  "a jsx attribute whose value is an element": [
    "< a b = < c / > / >",
    {
      JSXOpeningElement: [
        { beforeName: 1, attributes: [{ before: 2 }], beforeSlash: 8, beforeClose: 9 },
        { beforeName: 5, attributes: [], beforeSlash: 6, beforeClose: 7 },
      ],
      JSXAttribute: { beforeOperator: 3, beforeValue: 4 },
    },
  ],
  "jsx children": [
    "< a > [none] { b } [none] { ... c } [none] { } [none] < d / > [none] < / a >",
    {
      JSXOpeningElement: [
        { beforeName: 1, attributes: [], beforeClose: 2 },
        { beforeName: 13, attributes: [], beforeSlash: 14, beforeClose: 15 },
      ],
      JSXExpressionContainer: [
        { beforeExpression: 4, beforeClose: 5 },
        { beforeClose: 11 },
      ],
      JSXSpreadChild: { beforeDots: 7, beforeExpression: 8, beforeClose: 9 },
      JSXClosingElement: closing(17),
    },
  ],
  "a jsx fragment": [
    "< > [none] < / >",
    {
      JSXOpeningFragment: { beforeClose: 1 },
      JSXClosingFragment: { beforeSlash: 3, beforeClose: 4 },
    },
  ],
  "a jsx member name": [
    "< a . b . c / >",
    {
      JSXOpeningElement: { beforeName: 1, attributes: [], beforeSlash: 6, beforeClose: 7 },
      JSXMemberExpression: [
        { beforeDot: 4, beforeProperty: 5 },
        { beforeDot: 2, beforeProperty: 3 },
      ],
    },
  ],
  "a jsx namespaced name": [
    "< a : b c : d = { e } / >",
    {
      JSXOpeningElement: {
        beforeName: 1,
        attributes: [{ before: 4 }],
        beforeSlash: 11,
        beforeClose: 12,
      },
      JSXNamespacedName: [
        { beforeColon: 2, beforeName: 3 },
        { beforeColon: 5, beforeName: 6 },
      ],
      JSXAttribute: { beforeOperator: 7, beforeValue: 8 },
      JSXExpressionContainer: { beforeExpression: 9, beforeClose: 10 },
    },
  ],
  "a jsx element in an expression": [
    "x = < a / > ;",
    {
      ExpressionStatement: { beforeSemicolon: 6 },
      AssignmentExpression: { beforeOperator: 1, beforeRight: 2 },
      JSXOpeningElement: { beforeName: 3, attributes: [], beforeSlash: 4, beforeClose: 5 },
    },
  ],
}
