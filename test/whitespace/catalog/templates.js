module.exports = {
  "a template without expressions": ["`a`", { TemplateLiteral: { expressions: [] } }],
  "a template with expressions": [
    "`a${ b }c${ d }e`",
    {
      TemplateLiteral: {
        expressions: [
          { before: 1, after: 2 },
          { before: 3, after: 4 },
        ],
      },
    },
  ],
  "a template in a template": [
    "`${ `${ a }` }`",
    {
      TemplateLiteral: [
        { expressions: [{ before: 1, after: 4 }] },
        { expressions: [{ before: 2, after: 3 }] },
      ],
    },
  ],
  "a tagged template with expressions": [
    "a `${ b }`",
    {
      TaggedTemplateExpression: { beforeQuasi: 1 },
      TemplateLiteral: { expressions: [{ before: 2, after: 3 }] },
    },
  ],
}
