const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: import(\"m\") with next", () => {
  assert.deepStrictEqual(parse("import(\"m\")", { next: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ImportExpression",
        source: { type: "Literal", value: "m" },
        options: null,
        phase: null,
      },
    },
  ])
})

test("parse: import.defer(\"m\") with next", () => {
  assert.deepStrictEqual(parse("import.defer(\"m\")", { next: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ImportExpression",
        source: { type: "Literal", value: "m" },
        options: null,
        phase: "defer",
      },
    },
  ])
})

test("parse: import.source(\"m\") with next", () => {
  assert.deepStrictEqual(parse("import.source(\"m\")", { next: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "ImportExpression",
        source: { type: "Literal", value: "m" },
        options: null,
        phase: "source",
      },
    },
  ])
})

test("parse: import defer from \"m\"; with next", () => {
  assert.deepStrictEqual(
    parse("import defer from \"m\";", { next: true }).body,
    [
      {
        type: "ImportDeclaration",
        specifiers: [
          {
            type: "ImportDefaultSpecifier",
            local: { type: "Identifier", name: "defer" },
          },
        ],
        source: { type: "Literal", value: "m" },
        attributes: [],
        phase: null,
      },
    ]
  )
})

test("parse: import source from \"m\"; with next", () => {
  assert.deepStrictEqual(
    parse("import source from \"m\";", { next: true }).body,
    [
      {
        type: "ImportDeclaration",
        specifiers: [
          {
            type: "ImportDefaultSpecifier",
            local: { type: "Identifier", name: "source" },
          },
        ],
        source: { type: "Literal", value: "m" },
        attributes: [],
        phase: null,
      },
    ]
  )
})

test("parse: import source x from \"m\"; with next", () => {
  assert.deepStrictEqual(
    parse("import source x from \"m\";", { next: true }).body,
    [
      {
        type: "ImportDeclaration",
        specifiers: [
          {
            type: "ImportDefaultSpecifier",
            local: { type: "Identifier", name: "x" },
          },
        ],
        source: { type: "Literal", value: "m" },
        attributes: [],
        phase: "source",
      },
    ]
  )
})

test("parse: import source from from \"m\"; with next", () => {
  assert.deepStrictEqual(
    parse("import source from from \"m\";", { next: true }).body,
    [
      {
        type: "ImportDeclaration",
        specifiers: [
          {
            type: "ImportDefaultSpecifier",
            local: { type: "Identifier", name: "from" },
          },
        ],
        source: { type: "Literal", value: "m" },
        attributes: [],
        phase: "source",
      },
    ]
  )
})

test("parse: import defer * as ns from \"m\"; with next", () => {
  assert.deepStrictEqual(
    parse("import defer * as ns from \"m\";", { next: true }).body,
    [
      {
        type: "ImportDeclaration",
        specifiers: [
          {
            type: "ImportNamespaceSpecifier",
            local: { type: "Identifier", name: "ns" },
          },
        ],
        source: { type: "Literal", value: "m" },
        attributes: [],
        phase: "defer",
      },
    ]
  )
})

test("parse: import source, * as ns from \"m\"; with next", () => {
  assert.deepStrictEqual(
    parse("import source, * as ns from \"m\";", { next: true }).body,
    [
      {
        type: "ImportDeclaration",
        specifiers: [
          {
            type: "ImportDefaultSpecifier",
            local: { type: "Identifier", name: "source" },
          },
          {
            type: "ImportNamespaceSpecifier",
            local: { type: "Identifier", name: "ns" },
          },
        ],
        source: { type: "Literal", value: "m" },
        attributes: [],
        phase: null,
      },
    ]
  )
})

test("parse: rejects import defer \"m\"; with next", () => {
  assert.throws(() => parse("import defer \"m\";", { next: true }), {
    name: "SyntaxError",
    message: "[1:13-1:16]: 'import defer' must be followed by a namespace import",
  })
})

test("parse: rejects import source \"m\"; with next", () => {
  assert.throws(() => parse("import source \"m\";", { next: true }), {
    name: "SyntaxError",
    message: "[1:14-1:17]: 'import source' must be followed by a default import",
  })
})

test("parse: rejects new import.defer(\"m\") with next", () => {
  assert.throws(() => parse("new import.defer(\"m\")", { next: true }), {
    name: "SyntaxError",
    message: "[1:11-1:16]: Cannot use new with import(...)",
  })
})
