const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: []`\\\\8`", () => {
  assert.deepStrictEqual(parse("[]`\\8`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: { type: "ArrayExpression", elements: [] },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\8" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: \"s\"`\\\\01`", () => {
  assert.deepStrictEqual(parse("\"s\"`\\01`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: { type: "Literal", value: "s" },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\01" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: a`x``\\\\8`", () => {
  assert.deepStrictEqual(parse("a`x``\\8`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: {
          type: "TaggedTemplateExpression",
          tag: { type: "Identifier", name: "a" },
          quasi: {
            type: "TemplateLiteral",
            expressions: [],
            quasis: [
              {
                type: "TemplateElement",
                value: { cooked: "x", raw: "x" },
                tail: true,
              },
            ],
          },
        },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\8" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: `a${b=c}d`", () => {
  assert.deepStrictEqual(parse("`a${b=c}d`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TemplateLiteral",
        expressions: [
          {
            type: "AssignmentExpression",
            left: { type: "Identifier", name: "b" },
            operator: "=",
            right: { type: "Identifier", name: "c" },
          },
        ],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "a", raw: "a" },
            tail: false,
          },
          {
            type: "TemplateElement",
            value: { cooked: "d", raw: "d" },
            tail: true,
          },
        ],
      },
    },
  ])
})

test("parse: x`\\\\x\\\\ \\\\`` y", () => {
  assert.deepStrictEqual(parse("x`\\x\\\n\\``\ny").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: { type: "Identifier", name: "x" },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\x\\\n\\`" },
              tail: true,
            },
          ],
        },
      },
    },
    {
      type: "ExpressionStatement",
      expression: { type: "Identifier", name: "y" },
    },
  ])
})

test("parse: `${y, x`)`}`", () => {
  assert.deepStrictEqual(parse("`${y, x`)`}`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TemplateLiteral",
        expressions: [
          {
            type: "SequenceExpression",
            expressions: [
              { type: "Identifier", name: "y" },
              {
                type: "TaggedTemplateExpression",
                tag: { type: "Identifier", name: "x" },
                quasi: {
                  type: "TemplateLiteral",
                  expressions: [],
                  quasis: [
                    {
                      type: "TemplateElement",
                      value: { cooked: ")", raw: ")" },
                      tail: true,
                    },
                  ],
                },
              },
            ],
          },
        ],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "", raw: "" },
            tail: false,
          },
          {
            type: "TemplateElement",
            value: { cooked: "", raw: "" },
            tail: true,
          },
        ],
      },
    },
  ])
})

test("parse: import(a)`\\\\8`", () => {
  assert.deepStrictEqual(parse("import(a)`\\8`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: {
          type: "ImportExpression",
          source: { type: "Identifier", name: "a" },
          options: null,
        },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\8" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: (class {})`\\\\8`", () => {
  assert.deepStrictEqual(parse("(class {})`\\8`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: {
          type: "ClassExpression",
          id: null,
          superClass: null,
          body: { type: "ClassBody", body: [] },
        },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\8" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: `${b()}${c()}`", () => {
  assert.deepStrictEqual(parse("`${b()}${c()}`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TemplateLiteral",
        expressions: [
          {
            type: "CallExpression",
            callee: { type: "Identifier", name: "b" },
            arguments: [],
            optional: false,
          },
          {
            type: "CallExpression",
            callee: { type: "Identifier", name: "c" },
            arguments: [],
            optional: false,
          },
        ],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "", raw: "" },
            tail: false,
          },
          {
            type: "TemplateElement",
            value: { cooked: "", raw: "" },
            tail: false,
          },
          {
            type: "TemplateElement",
            value: { cooked: "", raw: "" },
            tail: true,
          },
        ],
      },
    },
  ])
})

test("parse: a[0]`\\\\8${b}\\\\x`", () => {
  assert.deepStrictEqual(parse("a[0]`\\8${b}\\x`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: {
          type: "MemberExpression",
          object: { type: "Identifier", name: "a" },
          computed: true,
          property: { type: "Literal", value: 0 },
          optional: false,
        },
        quasi: {
          type: "TemplateLiteral",
          expressions: [{ type: "Identifier", name: "b" }],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\8" },
              tail: false,
            },
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\x" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: `a ${()=>{}} b`", () => {
  assert.deepStrictEqual(parse("`a ${()=>{}} b`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TemplateLiteral",
        expressions: [
          {
            type: "ArrowFunctionExpression",
            params: [],
            body: { type: "BlockStatement", body: [] },
            async: false,
            expression: false,
            generator: false,
          },
        ],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "a ", raw: "a " },
            tail: false,
          },
          {
            type: "TemplateElement",
            value: { cooked: " b", raw: " b" },
            tail: true,
          },
        ],
      },
    },
  ])
})

test("parse: import.meta`\\\\8`", () => {
  assert.deepStrictEqual(parse("import.meta`\\8`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: {
          type: "MetaProperty",
          meta: { type: "Identifier", name: "import" },
          property: { type: "Identifier", name: "meta" },
        },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\8" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: `a${await foo}d`", () => {
  assert.deepStrictEqual(parse("`a${await foo}d`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TemplateLiteral",
        expressions: [
          {
            type: "AwaitExpression",
            argument: { type: "Identifier", name: "foo" },
          },
        ],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "a", raw: "a" },
            tail: false,
          },
          {
            type: "TemplateElement",
            value: { cooked: "d", raw: "d" },
            tail: true,
          },
        ],
      },
    },
  ])
})

test("parse: this /* c */ `\\\\8`", () => {
  assert.deepStrictEqual(parse("this /* c */ `\\8`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: { type: "ThisExpression" },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\8" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: var y = `{${x}}`;", () => {
  assert.deepStrictEqual(parse("var y = `{${x}}`;").body, [
    {
      type: "VariableDeclaration",
      kind: "var",
      declarations: [
        {
          type: "VariableDeclarator",
          id: { type: "Identifier", name: "y" },
          init: {
            type: "TemplateLiteral",
            expressions: [{ type: "Identifier", name: "x" }],
            quasis: [
              {
                type: "TemplateElement",
                value: { cooked: "{", raw: "{" },
                tail: false,
              },
              {
                type: "TemplateElement",
                value: { cooked: "}", raw: "}" },
                tail: true,
              },
            ],
          },
        },
      ],
    },
  ])
})

test("parse: (function(){})`\\\\8`", () => {
  assert.deepStrictEqual(parse("(function(){})`\\8`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: {
          type: "FunctionExpression",
          id: null,
          params: [],
          body: { type: "BlockStatement", body: [] },
          async: false,
          generator: false,
        },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "\\8" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: tag()(...a)`'\\\\00a0'`;", () => {
  assert.deepStrictEqual(parse("tag()(...a)`'\\00a0'`;").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: {
          type: "CallExpression",
          callee: {
            type: "CallExpression",
            callee: { type: "Identifier", name: "tag" },
            arguments: [],
            optional: false,
          },
          arguments: [
            {
              type: "SpreadElement",
              argument: { type: "Identifier", name: "a" },
            },
          ],
          optional: false,
        },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "'\\00a0'" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: `${/\\\\d/.exec(\"1\")[0]}`", () => {
  assert.deepStrictEqual(parse("`${/\\d/.exec(\"1\")[0]}`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TemplateLiteral",
        expressions: [
          {
            type: "MemberExpression",
            object: {
              type: "CallExpression",
              callee: {
                type: "MemberExpression",
                object: {
                  type: "Literal",
                  value: /\d/,
                  regex: { pattern: "\\d", flags: "" },
                },
                computed: false,
                property: { type: "Identifier", name: "exec" },
                optional: false,
              },
              arguments: [{ type: "Literal", value: "1" }],
              optional: false,
            },
            computed: true,
            property: { type: "Literal", value: 0 },
            optional: false,
          },
        ],
        quasis: [
          {
            type: "TemplateElement",
            value: { cooked: "", raw: "" },
            tail: false,
          },
          {
            type: "TemplateElement",
            value: { cooked: "", raw: "" },
            tail: true,
          },
        ],
      },
    },
  ])
})

test("parse: (tag = () => {})`'\\\\00a0'`", () => {
  assert.deepStrictEqual(parse("(tag = () => {})`'\\00a0'`").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "TaggedTemplateExpression",
        tag: {
          type: "AssignmentExpression",
          left: { type: "Identifier", name: "tag" },
          operator: "=",
          right: {
            type: "ArrowFunctionExpression",
            params: [],
            body: { type: "BlockStatement", body: [] },
            async: false,
            expression: false,
            generator: false,
          },
        },
        quasi: {
          type: "TemplateLiteral",
          expressions: [],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: null, raw: "'\\00a0'" },
              tail: true,
            },
          ],
        },
      },
    },
  ])
})

test("parse: function a() { return `1234${b}`; }", () => {
  assert.deepStrictEqual(parse("function a() {\nreturn `1234${b}`;\n}\n").body, [
    {
      type: "FunctionDeclaration",
      id: { type: "Identifier", name: "a" },
      params: [],
      body: {
        type: "BlockStatement",
        body: [
          {
            type: "ReturnStatement",
            argument: {
              type: "TemplateLiteral",
              expressions: [{ type: "Identifier", name: "b" }],
              quasis: [
                {
                  type: "TemplateElement",
                  value: { cooked: "1234", raw: "1234" },
                  tail: false,
                },
                {
                  type: "TemplateElement",
                  value: { cooked: "", raw: "" },
                  tail: true,
                },
              ],
            },
          },
        ],
      },
      async: false,
      generator: false,
    },
  ])
})

test("parse: function *f(){ x = `1 ${ yield } 2` }", () => {
  assert.deepStrictEqual(
    parse("function *f(){   x = `1 ${ yield } 2`   }").body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "f" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ExpressionStatement",
              expression: {
                type: "AssignmentExpression",
                left: { type: "Identifier", name: "x" },
                operator: "=",
                right: {
                  type: "TemplateLiteral",
                  expressions: [
                    {
                      type: "YieldExpression",
                      argument: null,
                      delegate: false,
                    },
                  ],
                  quasis: [
                    {
                      type: "TemplateElement",
                      value: { cooked: "1 ", raw: "1 " },
                      tail: false,
                    },
                    {
                      type: "TemplateElement",
                      value: { cooked: " 2", raw: " 2" },
                      tail: true,
                    },
                  ],
                },
              },
            },
          ],
        },
        async: false,
        generator: true,
      },
    ]
  )
})

test("parse: `${x} + ${y} = ${x + y}` === \"5 + 10 = 15\"", () => {
  assert.deepStrictEqual(
    parse("`${x} + ${y} = ${x + y}` === \"5 + 10 = 15\"").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "BinaryExpression",
          left: {
            type: "TemplateLiteral",
            expressions: [
              { type: "Identifier", name: "x" },
              { type: "Identifier", name: "y" },
              {
                type: "BinaryExpression",
                left: { type: "Identifier", name: "x" },
                right: { type: "Identifier", name: "y" },
                operator: "+",
              },
            ],
            quasis: [
              {
                type: "TemplateElement",
                value: { cooked: "", raw: "" },
                tail: false,
              },
              {
                type: "TemplateElement",
                value: { cooked: " + ", raw: " + " },
                tail: false,
              },
              {
                type: "TemplateElement",
                value: { cooked: " = ", raw: " = " },
                tail: false,
              },
              {
                type: "TemplateElement",
                value: { cooked: "", raw: "" },
                tail: true,
              },
            ],
          },
          right: { type: "Literal", value: "5 + 10 = 15" },
          operator: "===",
        },
      },
    ]
  )
})

test("parse: String.raw`{ tf1adeflang1025ansiansicpg1252\\\\uc1`;", () => {
  assert.deepStrictEqual(
    parse("String.raw`{\rtf1adeflang1025ansiansicpg1252\\uc1`;").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "TaggedTemplateExpression",
          tag: {
            type: "MemberExpression",
            object: { type: "Identifier", name: "String" },
            computed: false,
            property: { type: "Identifier", name: "raw" },
            optional: false,
          },
          quasi: {
            type: "TemplateLiteral",
            expressions: [],
            quasis: [
              {
                type: "TemplateElement",
                value: {
                  cooked: null,
                  raw: "{\ntf1adeflang1025ansiansicpg1252\\uc1",
                },
                tail: true,
              },
            ],
          },
        },
      },
    ]
  )
})

test("parse: `outer${{x: {y: 10}}}bar${`nested${function(){return 1;}}...", () => {
  assert.deepStrictEqual(
    parse("`outer${{x: {y: 10}}}bar${`nested${function(){return 1;}}endnest`}end`;").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "TemplateLiteral",
          expressions: [
            {
              type: "ObjectExpression",
              properties: [
                {
                  type: "Property",
                  key: { type: "Identifier", name: "x" },
                  value: {
                    type: "ObjectExpression",
                    properties: [
                      {
                        type: "Property",
                        key: { type: "Identifier", name: "y" },
                        value: { type: "Literal", value: 10 },
                        kind: "init",
                        computed: false,
                        method: false,
                        shorthand: false,
                      },
                    ],
                  },
                  kind: "init",
                  computed: false,
                  method: false,
                  shorthand: false,
                },
              ],
            },
            {
              type: "TemplateLiteral",
              expressions: [
                {
                  type: "FunctionExpression",
                  id: null,
                  params: [],
                  body: {
                    type: "BlockStatement",
                    body: [
                      {
                        type: "ReturnStatement",
                        argument: { type: "Literal", value: 1 },
                      },
                    ],
                  },
                  async: false,
                  generator: false,
                },
              ],
              quasis: [
                {
                  type: "TemplateElement",
                  value: { cooked: "nested", raw: "nested" },
                  tail: false,
                },
                {
                  type: "TemplateElement",
                  value: { cooked: "endnest", raw: "endnest" },
                  tail: true,
                },
              ],
            },
          ],
          quasis: [
            {
              type: "TemplateElement",
              value: { cooked: "outer", raw: "outer" },
              tail: false,
            },
            {
              type: "TemplateElement",
              value: { cooked: "bar", raw: "bar" },
              tail: false,
            },
            {
              type: "TemplateElement",
              value: { cooked: "end", raw: "end" },
              tail: true,
            },
          ],
        },
      },
    ]
  )
})

test("parse: rejects `", () => {
  assert.throws(() => parse("`"), {
    name: "SyntaxError",
    message: "[1:0-1:1]: Unterminated template literal",
  })
})

test("parse: rejects `\\\\1`", () => {
  assert.throws(() => parse("`\\1`"), {
    name: "SyntaxError",
    message: "[1:0-1:2]: Octal escape sequences are not allowed in template strings",
  })
})

test("parse: rejects `\\\\4`", () => {
  assert.throws(() => parse("`\\4`"), {
    name: "SyntaxError",
    message: "[1:0-1:2]: Octal escape sequences are not allowed in template strings",
  })
})

test("parse: rejects `\\\\uAA`", () => {
  assert.throws(() => parse("`\\uAA`"), {
    name: "SyntaxError",
    message: "[1:0-1:3]: Invalid hexadecimal escape sequence",
  })
})

test("parse: rejects x`\\\\x\\\\`", () => {
  assert.throws(() => parse("x`\\x\\`"), {
    name: "SyntaxError",
    message: "[1:1-1:6]: Unterminated template literal",
  })
})

test("parse: rejects `\\\\ufffg${", () => {
  assert.throws(() => parse("`\\ufffg${"), {
    name: "SyntaxError",
    message: "[1:0-1:3]: Invalid hexadecimal escape sequence",
  })
})

test("parse: rejects (`\\\\unicode`)", () => {
  assert.throws(() => parse("(`\\unicode`)"), {
    name: "SyntaxError",
    message: "[1:1-1:4]: Invalid hexadecimal escape sequence",
  })
})

test("parse: rejects `\\\\u{110000}${", () => {
  assert.throws(() => parse("`\\u{110000}${"), {
    name: "SyntaxError",
    message: "[1:0-1:9]: Unicode codepoint must not be greater than 0x10FFFF",
  })
})

test("parse: rejects x`\\\\u{0${`\\\\8`}`", () => {
  assert.throws(() => parse("x`\\u{0${`\\8`}`"), {
    name: "SyntaxError",
    message: "[1:8-1:10]: \\8 and \\9 are not allowed in template strings",
  })
})

test("parse: rejects `foo ${a b} bar`", () => {
  assert.throws(() => parse("`foo ${a b} bar`"), {
    name: "SyntaxError",
    message: "[1:9-1:10]: The first token after the template expression should be a continuation of the template",
  })
})
