const block = (beforeClose) => ({ body: [], beforeClose })

module.exports = {
  "an import of a module": ['import "a" ;', { ImportDeclaration: { beforeSource: 1, beforeSemicolon: 2 } }],
  "an import of a default": [
    'import a from "b"',
    { ImportDeclaration: { specifiers: [{ before: 1 }], beforeFrom: 2, beforeSource: 3 } },
  ],
  "an import of a default and a namespace": [
    'import a , * as b from "c" ;',
    {
      ImportDeclaration: {
        specifiers: [{ before: 1, after: 2 }, { before: 3 }],
        beforeFrom: 6,
        beforeSource: 7,
        beforeSemicolon: 8,
      },
      ImportNamespaceSpecifier: { beforeAs: 4, beforeLocal: 5 },
    },
  ],
  "an import of names": [
    'import { a , b as c , } from "d"',
    {
      ImportDeclaration: {
        beforeSpecifiersOpen: 1,
        specifiers: [
          { before: 2, after: 3 },
          { before: 4, after: 7 },
        ],
        beforeSpecifiersClose: 8,
        beforeFrom: 9,
        beforeSource: 10,
      },
      ImportSpecifier: [{}, { beforeAs: 5, beforeLocal: 6 }],
    },
  ],
  "an import of a default and names": [
    'import a , { b } from "c"',
    {
      ImportDeclaration: {
        specifiers: [{ before: 1, after: 2 }, { before: 4 }],
        beforeSpecifiersOpen: 3,
        beforeSpecifiersClose: 5,
        beforeFrom: 6,
        beforeSource: 7,
      },
      ImportSpecifier: {},
    },
  ],
  "an import of a default and no names": [
    'import a , { } from "b"',
    {
      ImportDeclaration: {
        specifiers: [{ before: 1, after: 2 }],
        beforeSpecifiersOpen: 3,
        beforeSpecifiersClose: 4,
        beforeFrom: 5,
        beforeSource: 6,
      },
    },
  ],
  "an import of no names": [
    'import { } from "a"',
    {
      ImportDeclaration: {
        beforeSpecifiersOpen: 1,
        specifiers: [],
        beforeSpecifiersClose: 2,
        beforeFrom: 3,
        beforeSource: 4,
      },
    },
  ],
  "an import of a name written as a string": [
    'import { "a" as b } from "c"',
    {
      ImportDeclaration: {
        beforeSpecifiersOpen: 1,
        specifiers: [{ before: 2 }],
        beforeSpecifiersClose: 5,
        beforeFrom: 6,
        beforeSource: 7,
      },
      ImportSpecifier: { beforeAs: 3, beforeLocal: 4 },
    },
  ],
  "an import with attributes": [
    'import a from "b" with { type : "json" , c : "d" , }',
    {
      ImportDeclaration: {
        specifiers: [{ before: 1 }],
        beforeFrom: 2,
        beforeSource: 3,
        beforeWith: 4,
        beforeAttributesOpen: 5,
        attributes: [
          { before: 6, after: 9 },
          { before: 10, after: 13 },
        ],
        beforeAttributesClose: 14,
      },
      ImportAttribute: [
        { beforeColon: 7, beforeValue: 8 },
        { beforeColon: 11, beforeValue: 12 },
      ],
    },
  ],
  "an import of a module with attributes": [
    'import "a" with { }',
    {
      ImportDeclaration: {
        beforeSource: 1,
        beforeWith: 2,
        beforeAttributesOpen: 3,
        attributes: [],
        beforeAttributesClose: 4,
      },
    },
  ],
  "an import of a source phase": [
    'import source a from "b"',
    {
      ImportDeclaration: {
        beforePhase: 1,
        specifiers: [{ before: 2 }],
        beforeFrom: 3,
        beforeSource: 4,
      },
    },
  ],
  "an import of a deferred namespace": [
    'import defer * as a from "b"',
    {
      ImportDeclaration: {
        beforePhase: 1,
        specifiers: [{ before: 2 }],
        beforeFrom: 5,
        beforeSource: 6,
      },
      ImportNamespaceSpecifier: { beforeAs: 3, beforeLocal: 4 },
    },
  ],
  "an exported declaration": [
    "export const a = 1 ;",
    {
      ExportNamedDeclaration: { beforeDeclaration: 1 },
      VariableDeclaration: { declarations: [{ before: 2 }], beforeSemicolon: 5 },
      VariableDeclarator: { beforeOperator: 3, beforeInit: 4 },
    },
  ],
  "an exported function": [
    "export function a ( ) { }",
    {
      ExportNamedDeclaration: { beforeDeclaration: 1 },
      FunctionDeclaration: { beforeId: 2, beforeOpen: 3, params: [], beforeClose: 4, beforeBody: 5 },
      BlockStatement: block(6),
    },
  ],
  "exported names": [
    "var a ; export { a , a as b , } ;",
    {
      Program: { body: [{ before: 0 }, { before: 3 }], end: 13 },
      VariableDeclaration: { declarations: [{ before: 1 }], beforeSemicolon: 2 },
      VariableDeclarator: {},
      ExportNamedDeclaration: {
        beforeSpecifiersOpen: 4,
        specifiers: [
          { before: 5, after: 6 },
          { before: 7, after: 10 },
        ],
        beforeSpecifiersClose: 11,
        beforeSemicolon: 12,
      },
      ExportSpecifier: [{}, { beforeAs: 8, beforeExported: 9 }],
    },
  ],
  "names exported from a module": [
    'export { a , b as c } from "d" ;',
    {
      ExportNamedDeclaration: {
        beforeSpecifiersOpen: 1,
        specifiers: [{ before: 2, after: 3 }, { before: 4 }],
        beforeSpecifiersClose: 7,
        beforeFrom: 8,
        beforeSource: 9,
        beforeSemicolon: 10,
      },
      ExportSpecifier: [{}, { beforeAs: 5, beforeExported: 6 }],
    },
  ],
  "no names exported from a module with attributes": [
    'export { } from "a" with { b : "c" }',
    {
      ExportNamedDeclaration: {
        beforeSpecifiersOpen: 1,
        specifiers: [],
        beforeSpecifiersClose: 2,
        beforeFrom: 3,
        beforeSource: 4,
        beforeWith: 5,
        beforeAttributesOpen: 6,
        attributes: [{ before: 7 }],
        beforeAttributesClose: 10,
      },
      ImportAttribute: { beforeColon: 8, beforeValue: 9 },
    },
  ],
  "an exported default expression": [
    "export default a ;",
    { ExportDefaultDeclaration: { beforeDefault: 1, beforeDeclaration: 2, beforeSemicolon: 3 } },
  ],
  "an exported default expression without a semicolon": [
    "export default a",
    { ExportDefaultDeclaration: { beforeDefault: 1, beforeDeclaration: 2 } },
  ],
  "an exported default function": [
    "export default function ( ) { }",
    {
      ExportDefaultDeclaration: { beforeDefault: 1, beforeDeclaration: 2 },
      FunctionDeclaration: { beforeOpen: 3, params: [], beforeClose: 4, beforeBody: 5 },
      BlockStatement: block(6),
    },
  ],
  "an exported default class": [
    "export default class { }",
    {
      ExportDefaultDeclaration: { beforeDefault: 1, beforeDeclaration: 2 },
      ClassDeclaration: { beforeBody: 3 },
      ClassBody: block(4),
    },
  ],
  "everything exported from a module": [
    'export * from "a" ;',
    { ExportAllDeclaration: { beforeStar: 1, beforeFrom: 2, beforeSource: 3, beforeSemicolon: 4 } },
  ],
  "a namespace exported from a module": [
    'export * as a from "b"',
    {
      ExportAllDeclaration: {
        beforeStar: 1,
        beforeAs: 2,
        beforeExported: 3,
        beforeFrom: 4,
        beforeSource: 5,
      },
    },
  ],
  "everything exported from a module with attributes": [
    'export * from "a" with { }',
    {
      ExportAllDeclaration: {
        beforeStar: 1,
        beforeFrom: 2,
        beforeSource: 3,
        beforeWith: 4,
        beforeAttributesOpen: 5,
        attributes: [],
        beforeAttributesClose: 6,
      },
    },
  ],
  "an import expression": [
    "import ( a )",
    { ImportExpression: { beforeOpen: 1, beforeSource: 2, beforeClose: 3 } },
  ],
  "an import expression with options": [
    "import ( a , b , )",
    {
      ImportExpression: {
        beforeOpen: 1,
        beforeSource: 2,
        beforeComma: 3,
        beforeOptions: 4,
        beforeTrailingComma: 5,
        beforeClose: 6,
      },
    },
  ],
  "an import expression with a comma after its source": [
    "import ( a , )",
    {
      ImportExpression: { beforeOpen: 1, beforeSource: 2, beforeTrailingComma: 3, beforeClose: 4 },
    },
  ],
  "an import expression of a source phase": [
    "import . source ( a )",
    {
      ImportExpression: {
        beforeDot: 1,
        beforePhase: 2,
        beforeOpen: 3,
        beforeSource: 4,
        beforeClose: 5,
      },
    },
  ],
  "the meta of an import": ["import . meta", { MetaProperty: { beforeDot: 1, beforeProperty: 2 } }],
}
