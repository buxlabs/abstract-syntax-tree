const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: export var x", () => {
  assert.deepStrictEqual(parse("export var x").body, [
    {
      type: "ExportNamedDeclaration",
      declaration: {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "x" },
            init: null,
          },
        ],
      },
      specifiers: [],
      source: null,
      attributes: [],
    },
  ])
})

test("parse: export * from \"a\"", () => {
  assert.deepStrictEqual(parse("export * from \"a\"").body, [
    {
      type: "ExportAllDeclaration",
      source: { type: "Literal", value: "a" },
      exported: null,
      attributes: [],
    },
  ])
})

test("parse: export default [];", () => {
  assert.deepStrictEqual(parse("export default [];").body, [
    {
      type: "ExportDefaultDeclaration",
      declaration: { type: "ArrayExpression", elements: [] },
    },
  ])
})

test("parse: export default async", () => {
  assert.deepStrictEqual(parse("export default async").body, [
    {
      type: "ExportDefaultDeclaration",
      declaration: { type: "Identifier", name: "async" },
    },
  ])
})

test("parse: export let [...x] = y", () => {
  assert.deepStrictEqual(parse("export let [...x] = y").body, [
    {
      type: "ExportNamedDeclaration",
      declaration: {
        type: "VariableDeclaration",
        kind: "let",
        declarations: [
          {
            type: "VariableDeclarator",
            id: {
              type: "ArrayPattern",
              elements: [
                {
                  type: "RestElement",
                  argument: { type: "Identifier", name: "x" },
                },
              ],
            },
            init: { type: "Identifier", name: "y" },
          },
        ],
      },
      specifiers: [],
      source: null,
      attributes: [],
    },
  ])
})

test("parse: export default [x] = y", () => {
  assert.deepStrictEqual(parse("export default [x] = y").body, [
    {
      type: "ExportDefaultDeclaration",
      declaration: {
        type: "AssignmentExpression",
        left: {
          type: "ArrayPattern",
          elements: [{ type: "Identifier", name: "x" }],
        },
        operator: "=",
        right: { type: "Identifier", name: "y" },
      },
    },
  ])
})

test("parse: export default async.x;", () => {
  assert.deepStrictEqual(parse("export default async.x;").body, [
    {
      type: "ExportDefaultDeclaration",
      declaration: {
        type: "MemberExpression",
        object: { type: "Identifier", name: "async" },
        computed: false,
        property: { type: "Identifier", name: "x" },
        optional: false,
      },
    },
  ])
})

test("parse: export default async (x)", () => {
  assert.deepStrictEqual(parse("export default async\n(x)").body, [
    {
      type: "ExportDefaultDeclaration",
      declaration: {
        type: "CallExpression",
        callee: { type: "Identifier", name: "async" },
        arguments: [{ type: "Identifier", name: "x" }],
        optional: false,
      },
    },
  ])
})

test("parse: export async function f(){}", () => {
  assert.deepStrictEqual(parse("export async function f(){}").body, [
    {
      type: "ExportNamedDeclaration",
      declaration: {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "f" },
        params: [],
        body: { type: "BlockStatement", body: [] },
        async: true,
        generator: false,
      },
      specifiers: [],
      source: null,
      attributes: [],
    },
  ])
})

test("parse: export default async x => y", () => {
  assert.deepStrictEqual(parse("export default async x => y").body, [
    {
      type: "ExportDefaultDeclaration",
      declaration: {
        type: "ArrowFunctionExpression",
        params: [{ type: "Identifier", name: "x" }],
        body: { type: "Identifier", name: "y" },
        async: true,
        expression: true,
        generator: false,
      },
    },
  ])
})

test("parse: export default async(1) + 2;", () => {
  assert.deepStrictEqual(parse("export default async(1) + 2;").body, [
    {
      type: "ExportDefaultDeclaration",
      declaration: {
        type: "BinaryExpression",
        left: {
          type: "CallExpression",
          callee: { type: "Identifier", name: "async" },
          arguments: [{ type: "Literal", value: 1 }],
          optional: false,
        },
        right: { type: "Literal", value: 2 },
        operator: "+",
      },
    },
  ])
})

test("parse: export default function* (){}", () => {
  assert.deepStrictEqual(parse("export default function* (){}").body, [
    {
      type: "ExportDefaultDeclaration",
      declaration: {
        type: "FunctionDeclaration",
        id: null,
        params: [],
        body: { type: "BlockStatement", body: [] },
        async: false,
        generator: true,
      },
    },
  ])
})

test("parse: export * as \"foo\" from \"./foo\";", () => {
  assert.deepStrictEqual(parse("export * as \"foo\" from \"./foo\";").body, [
    {
      type: "ExportAllDeclaration",
      source: { type: "Literal", value: "./foo" },
      exported: { type: "Literal", value: "foo" },
      attributes: [],
    },
  ])
})

test("parse: export default class f{}; export {f};", () => {
  assert.deepStrictEqual(parse("export default class f{}; export {f};").body, [
    {
      type: "ExportDefaultDeclaration",
      declaration: {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "f" },
        superClass: null,
        body: { type: "ClassBody", body: [] },
      },
    },
    { type: "EmptyStatement" },
    {
      type: "ExportNamedDeclaration",
      declaration: null,
      specifiers: [
        {
          type: "ExportSpecifier",
          local: { type: "Identifier", name: "f" },
          exported: { type: "Identifier", name: "f" },
        },
      ],
      source: null,
      attributes: [],
    },
  ])
})

test("parse: export { \"\\\\uD83C\\\\uDF19\" as \"a\"} from \"./foo\";", () => {
  assert.deepStrictEqual(
    parse("export { \"\\uD83C\\uDF19\" as \"a\"} from \"./foo\";").body,
    [
      {
        type: "ExportNamedDeclaration",
        declaration: null,
        specifiers: [
          {
            type: "ExportSpecifier",
            local: { type: "Literal", value: "🌙" },
            exported: { type: "Literal", value: "a" },
          },
        ],
        source: { type: "Literal", value: "./foo" },
        attributes: [],
      },
    ]
  )
})

test("parse: [function* (...{}) { switch (yield) {} }] a = (u) => {}", () => {
  assert.deepStrictEqual(
    parse("[function* (...{}) {  switch (yield) {}  }]\na = (u) => {}").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "ArrayExpression",
          elements: [
            {
              type: "FunctionExpression",
              id: null,
              params: [
                {
                  type: "RestElement",
                  argument: { type: "ObjectPattern", properties: [] },
                },
              ],
              body: {
                type: "BlockStatement",
                body: [
                  {
                    type: "SwitchStatement",
                    discriminant: {
                      type: "YieldExpression",
                      argument: null,
                      delegate: false,
                    },
                    cases: [],
                  },
                ],
              },
              async: false,
              generator: true,
            },
          ],
        },
      },
      {
        type: "ExpressionStatement",
        expression: {
          type: "AssignmentExpression",
          left: { type: "Identifier", name: "a" },
          operator: "=",
          right: {
            type: "ArrowFunctionExpression",
            params: [{ type: "Identifier", name: "u" }],
            body: { type: "BlockStatement", body: [] },
            async: false,
            expression: false,
            generator: false,
          },
        },
      },
    ]
  )
})

test("parse: rejects export", () => {
  assert.throws(() => parse("export "), {
    name: "SyntaxError",
    message: "[1:6-1:7]: Unexpected token: 'end of source'",
  })
})

test("parse: rejects export * as;", () => {
  assert.throws(() => parse("export * as;"), {
    name: "SyntaxError",
    message: "[1:11-1:12]: Unexpected token: ';'",
  })
})

test("parse: rejects {export {x};}", () => {
  assert.throws(() => parse("{export {x};}"), {
    name: "SyntaxError",
    message: "[1:1-1:7]: The export keyword can only be used with the module goal",
  })
})

test("parse: rejects export { Q } from;", () => {
  assert.throws(() => parse("export { Q } from;"), {
    name: "SyntaxError",
    message: "[1:17-1:18]: Export source must be string",
  })
})

test("parse: rejects export { \"a\" as b };", () => {
  assert.throws(() => parse("export { \"a\" as b };"), {
    name: "SyntaxError",
    message: "[1:19-1:20]: A string literal cannot be used as an exported binding without `from`",
  })
})

test("parse: rejects export * as foo from;", () => {
  assert.throws(() => parse("export * as foo from;"), {
    name: "SyntaxError",
    message: "[1:20-1:21]: Export source must be string",
  })
})

test("parse: rejects export default function", () => {
  assert.throws(() => parse("export default function"), {
    name: "SyntaxError",
    message: "[1:15-1:23]: Unexpected token: 'end of source'",
  })
})

test("parse: rejects var a; export { a as };", () => {
  assert.throws(() => parse("var a; export { a as };"), {
    name: "SyntaxError",
    message: "[1:21-1:22]: Only a identifier or string can be used to indicate alias",
  })
})

test("parse: rejects export const x = y; export {f}; with lexical", () => {
  assert.throws(() => parse("export const x = y; export {f};", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:30-1:31]: Exported binding 'f' needs to refer to a top-level declared variable",
  })
})

test("parse: rejects export function f(){}; class f{}; with lexical", () => {
  assert.throws(() => parse("export function f(){}; class f{};", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:29-1:30]: Duplicate binding 'f'",
  })
})

test("parse: rejects export default async x => { let x; }; with lexical", () => {
  assert.throws(() => parse("export default async x => { let x; };", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:32-1:33]: Duplicate binding 'x'",
  })
})

test("parse: rejects export { \"\\\\uD83C\" as b } from \"./foo\";", () => {
  assert.throws(() => parse("export { \"\\uD83C\" as b } from \"./foo\";"), {
    name: "SyntaxError",
    message: "[1:9-1:17]: An export name cannot include a lone surrogate",
  })
})

test("parse: rejects export { a }; export { \"\\\\u0061\" } from \"./m\"; with lexical", () => {
  assert.throws(() => parse("export { a }; export { \"\\u0061\" } from \"./m\";", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:44-1:45]: Cannot export a duplicate name 'a'",
  })
})

test("parse: rejects export class x{}; export default async function x(){}; with lexical", () => {
  assert.throws(() => parse("export class x{}; export default async function x(){};", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:48-1:49]: Duplicate binding 'x'",
  })
})

test("parse: rejects export * as foo from \"./f\"; export { \"a\" as \"foo\" } from ... with lexical", () => {
  assert.throws(() => parse("export * as foo from \"./f\"; export { \"a\" as \"foo\" } from \"./m\";", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:62-1:63]: Cannot export a duplicate name 'foo'",
  })
})
