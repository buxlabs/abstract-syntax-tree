const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: ![]", () => {
  assert.deepStrictEqual(parse("![]").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "!",
        argument: { type: "ArrayExpression", elements: [] },
        prefix: true,
      },
    },
  ])
})

test("parse: a = ++a", () => {
  assert.deepStrictEqual(parse("a = ++a").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "a" },
        operator: "=",
        right: {
          type: "UpdateExpression",
          argument: { type: "Identifier", name: "a" },
          operator: "++",
          prefix: true,
        },
      },
    },
  ])
})

test("parse: foo = ~b", () => {
  assert.deepStrictEqual(parse("foo = ~b").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "foo" },
        operator: "=",
        right: {
          type: "UnaryExpression",
          operator: "~",
          argument: { type: "Identifier", name: "b" },
          prefix: true,
        },
      },
    },
  ])
})

test("parse: if (++a);", () => {
  assert.deepStrictEqual(parse("if (++a);").body, [
    {
      type: "IfStatement",
      test: {
        type: "UpdateExpression",
        argument: { type: "Identifier", name: "a" },
        operator: "++",
        prefix: true,
      },
      consequent: { type: "EmptyStatement" },
      alternate: null,
    },
  ])
})

test("parse: delete foo()", () => {
  assert.deepStrictEqual(parse("delete foo()").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "delete",
        argument: {
          type: "CallExpression",
          callee: { type: "Identifier", name: "foo" },
          arguments: [],
          optional: false,
        },
        prefix: true,
      },
    },
  ])
})

test("parse: typeof void 0", () => {
  assert.deepStrictEqual(parse("typeof void 0").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "typeof",
        argument: {
          type: "UnaryExpression",
          operator: "void",
          argument: { type: "Literal", value: 0 },
          prefix: true,
        },
        prefix: true,
      },
    },
  ])
})

test("parse: delete ((a)=>b)", () => {
  assert.deepStrictEqual(parse("delete ((a)=>b)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "delete",
        argument: {
          type: "ArrowFunctionExpression",
          params: [{ type: "Identifier", name: "a" }],
          body: { type: "Identifier", name: "b" },
          async: false,
          expression: true,
          generator: false,
        },
        prefix: true,
      },
    },
  ])
})

test("parse: delete (a, b).c", () => {
  assert.deepStrictEqual(parse("delete (a, b).c").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "delete",
        argument: {
          type: "MemberExpression",
          object: {
            type: "SequenceExpression",
            expressions: [
              { type: "Identifier", name: "a" },
              { type: "Identifier", name: "b" },
            ],
          },
          computed: false,
          property: { type: "Identifier", name: "c" },
          optional: false,
        },
        prefix: true,
      },
    },
  ])
})

test("parse: x == 5 || y == 5", () => {
  assert.deepStrictEqual(parse("x == 5 || y == 5").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "LogicalExpression",
        left: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "x" },
          right: { type: "Literal", value: 5 },
          operator: "==",
        },
        right: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "y" },
          right: { type: "Literal", value: 5 },
          operator: "==",
        },
        operator: "||",
      },
    },
  ])
})

test("parse: delete (((a)=b).x)", () => {
  assert.deepStrictEqual(parse("delete (((a)=b).x)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "delete",
        argument: {
          type: "MemberExpression",
          object: {
            type: "AssignmentExpression",
            left: { type: "Identifier", name: "a" },
            operator: "=",
            right: { type: "Identifier", name: "b" },
          },
          computed: false,
          property: { type: "Identifier", name: "x" },
          optional: false,
        },
        prefix: true,
      },
    },
  ])
})

test("parse: let x = () => ++a;", () => {
  assert.deepStrictEqual(parse("let x = () => ++a;").body, [
    {
      type: "VariableDeclaration",
      kind: "let",
      declarations: [
        {
          type: "VariableDeclarator",
          id: { type: "Identifier", name: "x" },
          init: {
            type: "ArrowFunctionExpression",
            params: [],
            body: {
              type: "UpdateExpression",
              argument: { type: "Identifier", name: "a" },
              operator: "++",
              prefix: true,
            },
            async: false,
            expression: true,
            generator: false,
          },
        },
      ],
    },
  ])
})

test("parse: delete (((a)=>b).x)", () => {
  assert.deepStrictEqual(parse("delete (((a)=>b).x)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "delete",
        argument: {
          type: "MemberExpression",
          object: {
            type: "ArrowFunctionExpression",
            params: [{ type: "Identifier", name: "a" }],
            body: { type: "Identifier", name: "b" },
            async: false,
            expression: true,
            generator: false,
          },
          computed: false,
          property: { type: "Identifier", name: "x" },
          optional: false,
        },
        prefix: true,
      },
    },
  ])
})

test("parse: typeof {hi: \"world\"}", () => {
  assert.deepStrictEqual(parse("typeof {hi: \"world\"}").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "typeof",
        argument: {
          type: "ObjectExpression",
          properties: [
            {
              type: "Property",
              key: { type: "Identifier", name: "hi" },
              value: { type: "Literal", value: "world" },
              kind: "init",
              computed: false,
              method: false,
              shorthand: false,
            },
          ],
        },
        prefix: true,
      },
    },
  ])
})

test("parse: delete (\"foo\", \"bar\")", () => {
  assert.deepStrictEqual(parse("delete (\"foo\", \"bar\")").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "delete",
        argument: {
          type: "SequenceExpression",
          expressions: [
            { type: "Literal", value: "foo" },
            { type: "Literal", value: "bar" },
          ],
        },
        prefix: true,
      },
    },
  ])
})

test("parse: delete (\"foo\".bar = 20)", () => {
  assert.deepStrictEqual(parse("delete (\"foo\".bar = 20)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "delete",
        argument: {
          type: "AssignmentExpression",
          left: {
            type: "MemberExpression",
            object: { type: "Literal", value: "foo" },
            computed: false,
            property: { type: "Identifier", name: "bar" },
            optional: false,
          },
          operator: "=",
          right: { type: "Literal", value: 20 },
        },
        prefix: true,
      },
    },
  ])
})

test("parse: function f(){ return ++a; }", () => {
  assert.deepStrictEqual(parse("function f(){ return ++a; }").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "f" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ReturnStatement",
            argument: {
              type: "UpdateExpression",
              argument: { type: "Identifier", name: "a" },
              operator: "++",
              prefix: true,
            },
          },
        ],
      },
      async: false,
      generator: false,
    },
  ])
})

test("parse: rejects let", () => {
  assert.throws(() => parse("let"), {
    name: "SyntaxError",
    message: "[1:0-1:3]: `let` declaration not allowed here and `let` cannot be a regular var name in strict mode",
  })
})

test("parse: rejects delete x", () => {
  assert.throws(() => parse("delete x"), {
    name: "SyntaxError",
    message: "[1:7-1:8]: Calling delete on expression not allowed in strict mode",
  })
})
