const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: for (a in b=c);", () => {
  assert.deepStrictEqual(parse("for (a in b=c);").body, [
    {
      type: "ForInStatement",
      body: { type: "EmptyStatement" },
      left: { type: "Identifier", name: "a" },
      right: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "b" },
        operator: "=",
        right: { type: "Identifier", name: "c" },
      },
    },
  ])
})

test("parse: for ({a,b} of x) a;", () => {
  assert.deepStrictEqual(parse("for ({a,b} of x) a;").body, [
    {
      type: "ForOfStatement",
      left: {
        type: "ObjectPattern",
        properties: [
          {
            type: "Property",
            key: { type: "Identifier", name: "a" },
            value: { type: "Identifier", name: "a" },
            kind: "init",
            computed: false,
            method: false,
            shorthand: true,
          },
          {
            type: "Property",
            key: { type: "Identifier", name: "b" },
            value: { type: "Identifier", name: "b" },
            kind: "init",
            computed: false,
            method: false,
            shorthand: true,
          },
        ],
      },
      right: { type: "Identifier", name: "x" },
      body: {
        type: "ExpressionStatement",
        expression: { type: "Identifier", name: "a" },
      },
      await: false,
    },
  ])
})

test("parse: for({a: a} in []){}", () => {
  assert.deepStrictEqual(parse("for({a: a} in []){}").body, [
    {
      type: "ForInStatement",
      body: { type: "BlockStatement", body: [] },
      left: {
        type: "ObjectPattern",
        properties: [
          {
            type: "Property",
            key: { type: "Identifier", name: "a" },
            value: { type: "Identifier", name: "a" },
            kind: "init",
            computed: false,
            method: false,
            shorthand: false,
          },
        ],
      },
      right: { type: "ArrayExpression", elements: [] },
    },
  ])
})

test("parse: for(x of \"foo\" in {}) {}", () => {
  assert.deepStrictEqual(parse("for(x of \"foo\" in {}) {}").body, [
    {
      type: "ForOfStatement",
      left: { type: "Identifier", name: "x" },
      right: {
        type: "BinaryExpression",
        left: { type: "Literal", value: "foo" },
        right: { type: "ObjectExpression", properties: [] },
        operator: "in",
      },
      body: { type: "BlockStatement", body: [] },
      await: false,
    },
  ])
})

test("parse: for ({a: b.c}.foo in d) e", () => {
  assert.deepStrictEqual(parse("for ({a: b.c}.foo in d) e").body, [
    {
      type: "ForInStatement",
      body: {
        type: "ExpressionStatement",
        expression: { type: "Identifier", name: "e" },
      },
      left: {
        type: "MemberExpression",
        object: {
          type: "ObjectExpression",
          properties: [
            {
              type: "Property",
              key: { type: "Identifier", name: "a" },
              value: {
                type: "MemberExpression",
                object: { type: "Identifier", name: "b" },
                computed: false,
                property: { type: "Identifier", name: "c" },
                optional: false,
              },
              kind: "init",
              computed: false,
              method: false,
              shorthand: false,
            },
          ],
        },
        computed: false,
        property: { type: "Identifier", name: "foo" },
        optional: false,
      },
      right: { type: "Identifier", name: "d" },
    },
  ])
})

test("parse: for (let x in null, { key: 0 }) {}", () => {
  assert.deepStrictEqual(parse("for (let x in null, { key: 0 }) {}").body, [
    {
      type: "ForInStatement",
      body: { type: "BlockStatement", body: [] },
      left: {
        type: "VariableDeclaration",
        kind: "let",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "x" },
            init: null,
          },
        ],
      },
      right: {
        type: "SequenceExpression",
        expressions: [
          { type: "Literal", value: null },
          {
            type: "ObjectExpression",
            properties: [
              {
                type: "Property",
                key: { type: "Identifier", name: "key" },
                value: { type: "Literal", value: 0 },
                kind: "init",
                computed: false,
                method: false,
                shorthand: false,
              },
            ],
          },
        ],
      },
    },
  ])
})

test("parse: for(const {[Symbol.iterator]: a} in []){}", () => {
  assert.deepStrictEqual(
    parse("for(const {[Symbol.iterator]: a} in []){}").body,
    [
      {
        type: "ForInStatement",
        body: { type: "BlockStatement", body: [] },
        left: {
          type: "VariableDeclaration",
          kind: "const",
          declarations: [
            {
              type: "VariableDeclarator",
              id: {
                type: "ObjectPattern",
                properties: [
                  {
                    type: "Property",
                    key: {
                      type: "MemberExpression",
                      object: { type: "Identifier", name: "Symbol" },
                      computed: false,
                      property: { type: "Identifier", name: "iterator" },
                      optional: false,
                    },
                    value: { type: "Identifier", name: "a" },
                    kind: "init",
                    computed: true,
                    method: false,
                    shorthand: false,
                  },
                ],
              },
              init: null,
            },
          ],
        },
        right: { type: "ArrayExpression", elements: [] },
      },
    ]
  )
})

test("parse: for (function* y() { new.target in /(?:()|[]|(?!))/iuy };...", () => {
  assert.deepStrictEqual(
    parse("for (function* y() { new.target in /(?:()|[]|(?!))/iuy };; (null))  {}").body,
    [
      {
        type: "ForStatement",
        init: {
          type: "FunctionExpression",
          id: { type: "Identifier", name: "y" },
          params: [],
          body: {
            type: "BlockStatement",
            body: [
              {
                type: "ExpressionStatement",
                expression: {
                  type: "BinaryExpression",
                  left: {
                    type: "MetaProperty",
                    meta: { type: "Identifier", name: "new" },
                    property: { type: "Identifier", name: "target" },
                  },
                  right: {
                    type: "Literal",
                    value: /(?:()|[]|(?!))/iuy,
                    regex: { pattern: "(?:()|[]|(?!))", flags: "iuy" },
                  },
                  operator: "in",
                },
              },
            ],
          },
          async: false,
          generator: true,
        },
        test: null,
        update: { type: "Literal", value: null },
        body: { type: "BlockStatement", body: [] },
      },
    ]
  )
})

test("parse: rejects for ([]=1 in x);", () => {
  assert.throws(() => parse("for ([]=1 in x);"), {
    name: "SyntaxError",
    message: "[1:10-1:12]: Expected ';'",
  })
})

test("parse: rejects for (var a = (x = b in c) => {} in {});", () => {
  assert.throws(() => parse("for (var a = (x = b in c) => {} in {});"), {
    name: "SyntaxError",
    message: "[1:9-1:34]: 'for-in' loop head declarations can not have an initializer",
  })
})
