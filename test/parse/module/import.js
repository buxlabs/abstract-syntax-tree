const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: import \"y\"", () => {
  assert.deepStrictEqual(parse("import \"y\"").body, [
    {
      type: "ImportDeclaration",
      specifiers: [],
      source: { type: "Literal", value: "y" },
      attributes: [],
    },
  ])
})

test("parse: import {x as z,} from \"y\"", () => {
  assert.deepStrictEqual(parse("import {x as z,} from \"y\"").body, [
    {
      type: "ImportDeclaration",
      specifiers: [
        {
          type: "ImportSpecifier",
          local: { type: "Identifier", name: "z" },
          imported: { type: "Identifier", name: "x" },
        },
      ],
      source: { type: "Literal", value: "y" },
      attributes: [],
    },
  ])
})

test("parse: import { default as f2, \"foo\" as foo } from \"./foo\";", () => {
  assert.deepStrictEqual(
    parse("import { default as f2, \"foo\" as foo } from \"./foo\";").body,
    [
      {
        type: "ImportDeclaration",
        specifiers: [
          {
            type: "ImportSpecifier",
            local: { type: "Identifier", name: "f2" },
            imported: { type: "Identifier", name: "default" },
          },
          {
            type: "ImportSpecifier",
            local: { type: "Identifier", name: "foo" },
            imported: { type: "Literal", value: "foo" },
          },
        ],
        source: { type: "Literal", value: "./foo" },
        attributes: [],
      },
    ]
  )
})

test("parse: rejects import", () => {
  assert.throws(() => parse("import"), {
    name: "SyntaxError",
    message: "[1:0-1:6]: Unexpected token: 'end of source'",
  })
})

test("parse: rejects import {} from;", () => {
  assert.throws(() => parse("import {} from;"), {
    name: "SyntaxError",
    message: "[1:14-1:15]: Import source must be string",
  })
})

test("parse: rejects import {eval} from 'x'", () => {
  assert.throws(() => parse("import {eval} from 'x'"), {
    name: "SyntaxError",
    message: "[1:12-1:13]: Unexpected eval or arguments in strict mode",
  })
})

test("parse: rejects import await from 'foo'", () => {
  assert.throws(() => parse("import await from 'foo'"), {
    name: "SyntaxError",
    message: "[1:7-1:12]: Unexpected strict mode reserved word",
  })
})

test("parse: rejects import foo, from \"bar\";", () => {
  assert.throws(() => parse("import foo, from \"bar\";"), {
    name: "SyntaxError",
    message: "[1:12-1:16]: Only '*' or '{...}' can be imported after default",
  })
})

test("parse: rejects import a, {a} from \"foo\" with lexical", () => {
  assert.throws(() => parse("import a, {a} from \"foo\"", { lexical: true }), {
    name: "SyntaxError",
    message: "[1:11-1:12]: Duplicate binding 'a'",
  })
})

test("parse: rejects import a, * as let from \"a\"", () => {
  assert.throws(() => parse("import a, * as let from \"a\""), {
    name: "SyntaxError",
    message: "[1:15-1:18]: Unexpected strict mode reserved word",
  })
})

test("parse: rejects import eval, * as foo from \"foo\";", () => {
  assert.throws(() => parse("import eval, * as foo from \"foo\";"), {
    name: "SyntaxError",
    message: "[1:7-1:11]: Unexpected eval or arguments in strict mode",
  })
})

test("parse: rejects import * as \"foo\" from \"./f\"; import { foo } from \"./m\";", () => {
  assert.throws(() => parse("import * as \"foo\" from \"./f\"; import { foo } from \"./m\";"), {
    name: "SyntaxError",
    message: "[1:7-1:17]: Unexpected token: 'string'",
  })
})
