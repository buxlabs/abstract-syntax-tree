const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: <a/>==1 with jsx", () => {
  assert.deepStrictEqual(parse("<a/>==1", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "BinaryExpression",
        left: {
          type: "JSXElement",
          children: [],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "a" },
            attributes: [],
            selfClosing: true,
          },
          closingElement: null,
        },
        right: { type: "Literal", value: 1 },
        operator: "==",
      },
    },
  ])
})

test("parse: <a>{ }</a> with jsx", () => {
  assert.deepStrictEqual(parse("<a>{\r\n}</a>", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "JSXElement",
        children: [
          {
            type: "JSXExpressionContainer",
            expression: { type: "JSXEmptyExpression" },
          },
        ],
        openingElement: {
          type: "JSXOpeningElement",
          name: { type: "JSXIdentifier", name: "a" },
          attributes: [],
          selfClosing: false,
        },
        closingElement: {
          type: "JSXClosingElement",
          name: { type: "JSXIdentifier", name: "a" },
        },
      },
    },
  ])
})

test("parse: <n:a n:v /> with jsx", () => {
  assert.deepStrictEqual(parse("<n:a n:v />", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "JSXElement",
        children: [],
        openingElement: {
          type: "JSXOpeningElement",
          name: {
            type: "JSXNamespacedName",
            namespace: { type: "JSXIdentifier", name: "n" },
            name: { type: "JSXIdentifier", name: "a" },
          },
          attributes: [
            {
              type: "JSXAttribute",
              value: null,
              name: {
                type: "JSXNamespacedName",
                namespace: { type: "JSXIdentifier", name: "n" },
                name: { type: "JSXIdentifier", name: "v" },
              },
            },
          ],
          selfClosing: true,
        },
        closingElement: null,
      },
    },
  ])
})

test("parse: x = <></>>=1 with jsx", () => {
  assert.deepStrictEqual(parse("x = <></>>=1", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "AssignmentExpression",
        left: { type: "Identifier", name: "x" },
        operator: "=",
        right: {
          type: "BinaryExpression",
          left: {
            type: "JSXFragment",
            openingFragment: { type: "JSXOpeningFragment" },
            children: [],
            closingFragment: { type: "JSXClosingFragment" },
          },
          right: { type: "Literal", value: 1 },
          operator: ">=",
        },
      },
    },
  ])
})

test("parse: <a>{`${1}`}</a> with jsx", () => {
  assert.deepStrictEqual(parse("<a>{`${1}`}</a>", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "JSXElement",
        children: [
          {
            type: "JSXExpressionContainer",
            expression: {
              type: "TemplateLiteral",
              expressions: [{ type: "Literal", value: 1 }],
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
        ],
        openingElement: {
          type: "JSXOpeningElement",
          name: { type: "JSXIdentifier", name: "a" },
          attributes: [],
          selfClosing: false,
        },
        closingElement: {
          type: "JSXClosingElement",
          name: { type: "JSXIdentifier", name: "a" },
        },
      },
    },
  ])
})

test("parse: <a b=<></>>x</a> with jsx", () => {
  assert.deepStrictEqual(parse("<a b=<></>>x</a>", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "JSXElement",
        children: [{ type: "JSXText", value: "x" }],
        openingElement: {
          type: "JSXOpeningElement",
          name: { type: "JSXIdentifier", name: "a" },
          attributes: [
            {
              type: "JSXAttribute",
              value: {
                type: "JSXFragment",
                openingFragment: { type: "JSXOpeningFragment" },
                children: [],
                closingFragment: { type: "JSXClosingFragment" },
              },
              name: { type: "JSXIdentifier", name: "b" },
            },
          ],
          selfClosing: false,
        },
        closingElement: {
          type: "JSXClosingElement",
          name: { type: "JSXIdentifier", name: "a" },
        },
      },
    },
  ])
})

test("parse: for (<a/>.b of c); with jsx", () => {
  assert.deepStrictEqual(parse("for (<a/>.b of c);", { jsx: true }).body, [
    {
      type: "ForOfStatement",
      left: {
        type: "MemberExpression",
        object: {
          type: "JSXElement",
          children: [],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "a" },
            attributes: [],
            selfClosing: true,
          },
          closingElement: null,
        },
        computed: false,
        property: { type: "Identifier", name: "b" },
        optional: false,
      },
      right: { type: "Identifier", name: "c" },
      body: { type: "EmptyStatement" },
      await: false,
    },
  ])
})

test("parse: <A.B.C.D.E.foo-bar /> with jsx", () => {
  assert.deepStrictEqual(parse("<A.B.C.D.E.foo-bar />", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "JSXElement",
        children: [],
        openingElement: {
          type: "JSXOpeningElement",
          name: {
            type: "JSXMemberExpression",
            object: {
              type: "JSXMemberExpression",
              object: {
                type: "JSXMemberExpression",
                object: {
                  type: "JSXMemberExpression",
                  object: {
                    type: "JSXMemberExpression",
                    object: { type: "JSXIdentifier", name: "A" },
                    property: { type: "JSXIdentifier", name: "B" },
                  },
                  property: { type: "JSXIdentifier", name: "C" },
                },
                property: { type: "JSXIdentifier", name: "D" },
              },
              property: { type: "JSXIdentifier", name: "E" },
            },
            property: { type: "JSXIdentifier", name: "foo-bar" },
          },
          attributes: [],
          selfClosing: true,
        },
        closingElement: null,
      },
    },
  ])
})

test("parse: <div {...[<div/>]} /> with jsx", () => {
  assert.deepStrictEqual(parse("<div {...[<div/>]} />", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "JSXElement",
        children: [],
        openingElement: {
          type: "JSXOpeningElement",
          name: { type: "JSXIdentifier", name: "div" },
          attributes: [
            {
              type: "JSXSpreadAttribute",
              argument: {
                type: "ArrayExpression",
                elements: [
                  {
                    type: "JSXElement",
                    children: [],
                    openingElement: {
                      type: "JSXOpeningElement",
                      name: { type: "JSXIdentifier", name: "div" },
                      attributes: [],
                      selfClosing: true,
                    },
                    closingElement: null,
                  },
                ],
              },
            },
          ],
          selfClosing: true,
        },
        closingElement: null,
      },
    },
  ])
})

test("parse: <america state=<a/> /> with jsx", () => {
  assert.deepStrictEqual(parse("<america state=<a/> />", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "JSXElement",
        children: [],
        openingElement: {
          type: "JSXOpeningElement",
          name: { type: "JSXIdentifier", name: "america" },
          attributes: [
            {
              type: "JSXAttribute",
              value: {
                type: "JSXElement",
                children: [],
                openingElement: {
                  type: "JSXOpeningElement",
                  name: { type: "JSXIdentifier", name: "a" },
                  attributes: [],
                  selfClosing: true,
                },
                closingElement: null,
              },
              name: { type: "JSXIdentifier", name: "state" },
            },
          ],
          selfClosing: true,
        },
        closingElement: null,
      },
    },
  ])
})

test("parse: <div {...this.props}/> with jsx", () => {
  assert.deepStrictEqual(parse("<div {...this.props}/>", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "JSXElement",
        children: [],
        openingElement: {
          type: "JSXOpeningElement",
          name: { type: "JSXIdentifier", name: "div" },
          attributes: [
            {
              type: "JSXSpreadAttribute",
              argument: {
                type: "MemberExpression",
                object: { type: "ThisExpression" },
                computed: false,
                property: { type: "Identifier", name: "props" },
                optional: false,
              },
            },
          ],
          selfClosing: true,
        },
        closingElement: null,
      },
    },
  ])
})

test("parse: <a b=\"&notanentity;\" /> with jsx", () => {
  assert.deepStrictEqual(
    parse("<a b=\"&notanentity;\" />", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          children: [],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "a" },
            attributes: [
              {
                type: "JSXAttribute",
                value: { type: "Literal", value: "&notanentity;" },
                name: { type: "JSXIdentifier", name: "b" },
              },
            ],
            selfClosing: true,
          },
          closingElement: null,
        },
      },
    ]
  )
})

test("parse: <a:b><a:b></a:b></a:b>; with jsx", () => {
  assert.deepStrictEqual(parse("<a:b><a:b></a:b></a:b>;", { jsx: true }).body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "JSXElement",
        children: [
          {
            type: "JSXElement",
            children: [],
            openingElement: {
              type: "JSXOpeningElement",
              name: {
                type: "JSXNamespacedName",
                namespace: { type: "JSXIdentifier", name: "a" },
                name: { type: "JSXIdentifier", name: "b" },
              },
              attributes: [],
              selfClosing: false,
            },
            closingElement: {
              type: "JSXClosingElement",
              name: {
                type: "JSXNamespacedName",
                namespace: { type: "JSXIdentifier", name: "a" },
                name: { type: "JSXIdentifier", name: "b" },
              },
            },
          },
        ],
        openingElement: {
          type: "JSXOpeningElement",
          name: {
            type: "JSXNamespacedName",
            namespace: { type: "JSXIdentifier", name: "a" },
            name: { type: "JSXIdentifier", name: "b" },
          },
          attributes: [],
          selfClosing: false,
        },
        closingElement: {
          type: "JSXClosingElement",
          name: {
            type: "JSXNamespacedName",
            namespace: { type: "JSXIdentifier", name: "a" },
            name: { type: "JSXIdentifier", name: "b" },
          },
        },
      },
    },
  ])
})

test("parse: <div {...a }>{...b}</div> with jsx", () => {
  assert.deepStrictEqual(
    parse("<div {...a }>{...b}</div>", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          children: [
            {
              type: "JSXSpreadChild",
              expression: { type: "Identifier", name: "b" },
            },
          ],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "div" },
            attributes: [
              {
                type: "JSXSpreadAttribute",
                argument: { type: "Identifier", name: "a" },
              },
            ],
            selfClosing: false,
          },
          closingElement: {
            type: "JSXClosingElement",
            name: { type: "JSXIdentifier", name: "div" },
          },
        },
      },
    ]
  )
})

test("parse: <title>{ {caption} }</title> with jsx", () => {
  assert.deepStrictEqual(
    parse("<title>{ {caption} }</title>", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          children: [
            {
              type: "JSXExpressionContainer",
              expression: {
                type: "ObjectExpression",
                properties: [
                  {
                    type: "Property",
                    key: { type: "Identifier", name: "caption" },
                    value: { type: "Identifier", name: "caption" },
                    kind: "init",
                    computed: false,
                    method: false,
                    shorthand: true,
                  },
                ],
              },
            },
          ],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "title" },
            attributes: [],
            selfClosing: false,
          },
          closingElement: {
            type: "JSXClosingElement",
            name: { type: "JSXIdentifier", name: "title" },
          },
        },
      },
    ]
  )
})

test("parse: /** @jsx CUSTOM_DOM */<a></a> with jsx", () => {
  assert.deepStrictEqual(
    parse("/** @jsx CUSTOM_DOM */<a></a>", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          children: [],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "a" },
            attributes: [],
            selfClosing: false,
          },
          closingElement: {
            type: "JSXClosingElement",
            name: { type: "JSXIdentifier", name: "a" },
          },
        },
      },
    ]
  )
})

test("parse: <Component {...props} y={1} /> with jsx", () => {
  assert.deepStrictEqual(
    parse("<Component {...props} y={1} />", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          children: [],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "Component" },
            attributes: [
              {
                type: "JSXSpreadAttribute",
                argument: { type: "Identifier", name: "props" },
              },
              {
                type: "JSXAttribute",
                value: {
                  type: "JSXExpressionContainer",
                  expression: { type: "Literal", value: 1 },
                },
                name: { type: "JSXIdentifier", name: "y" },
              },
            ],
            selfClosing: true,
          },
          closingElement: null,
        },
      },
    ]
  )
})

test("parse: let e1 = <EmptyProp {...{}} /> with jsx", () => {
  assert.deepStrictEqual(
    parse("let e1 = <EmptyProp {...{}} />", { jsx: true }).body,
    [
      {
        type: "VariableDeclaration",
        kind: "let",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "e1" },
            init: {
              type: "JSXElement",
              children: [],
              openingElement: {
                type: "JSXOpeningElement",
                name: { type: "JSXIdentifier", name: "EmptyProp" },
                attributes: [
                  {
                    type: "JSXSpreadAttribute",
                    argument: { type: "ObjectExpression", properties: [] },
                  },
                ],
                selfClosing: true,
              },
              closingElement: null,
            },
          },
        ],
      },
    ]
  )
})

test("parse: class C { static a = <C.z></C.z> } with jsx", () => {
  assert.deepStrictEqual(
    parse("class C {  static a = <C.z></C.z> }", { jsx: true }).body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "C" },
        superClass: null,
        body: {
          type: "ClassBody",
          body: [
            {
              type: "PropertyDefinition",
              key: { type: "Identifier", name: "a" },
              value: {
                type: "JSXElement",
                children: [],
                openingElement: {
                  type: "JSXOpeningElement",
                  name: {
                    type: "JSXMemberExpression",
                    object: { type: "JSXIdentifier", name: "C" },
                    property: { type: "JSXIdentifier", name: "z" },
                  },
                  attributes: [],
                  selfClosing: false,
                },
                closingElement: {
                  type: "JSXClosingElement",
                  name: {
                    type: "JSXMemberExpression",
                    object: { type: "JSXIdentifier", name: "C" },
                    property: { type: "JSXIdentifier", name: "z" },
                  },
                },
              },
              static: true,
              computed: false,
            },
          ],
        },
      },
    ]
  )
})

test("parse: <div>{() => <div text=\"wat\" />}</div> with jsx", () => {
  assert.deepStrictEqual(
    parse("<div>{() => <div text=\"wat\" />}</div>", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          children: [
            {
              type: "JSXExpressionContainer",
              expression: {
                type: "ArrowFunctionExpression",
                params: [],
                body: {
                  type: "JSXElement",
                  children: [],
                  openingElement: {
                    type: "JSXOpeningElement",
                    name: { type: "JSXIdentifier", name: "div" },
                    attributes: [
                      {
                        type: "JSXAttribute",
                        value: { type: "Literal", value: "wat" },
                        name: { type: "JSXIdentifier", name: "text" },
                      },
                    ],
                    selfClosing: true,
                  },
                  closingElement: null,
                },
                async: false,
                expression: true,
                generator: false,
              },
            },
          ],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "div" },
            attributes: [],
            selfClosing: false,
          },
          closingElement: {
            type: "JSXClosingElement",
            name: { type: "JSXIdentifier", name: "div" },
          },
        },
      },
    ]
  )
})

test("parse: function* test() { yield (<Hey />); } with jsx", () => {
  assert.deepStrictEqual(
    parse("function* test() { yield (<Hey />); }", { jsx: true }).body,
    [
      {
        type: "FunctionDeclaration",
        id: { type: "Identifier", name: "test" },
        params: [],
        body: {
          type: "BlockStatement",
          body: [
            {
              type: "ExpressionStatement",
              expression: {
                type: "YieldExpression",
                argument: {
                  type: "JSXElement",
                  children: [],
                  openingElement: {
                    type: "JSXOpeningElement",
                    name: { type: "JSXIdentifier", name: "Hey" },
                    attributes: [],
                    selfClosing: true,
                  },
                  closingElement: null,
                },
                delegate: false,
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

test("parse: var rewrites1 = <div>{() => this}</div> with jsx", () => {
  assert.deepStrictEqual(
    parse("var rewrites1 = <div>{() => this}</div>", { jsx: true }).body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "rewrites1" },
            init: {
              type: "JSXElement",
              children: [
                {
                  type: "JSXExpressionContainer",
                  expression: {
                    type: "ArrowFunctionExpression",
                    params: [],
                    body: { type: "ThisExpression" },
                    async: false,
                    expression: true,
                    generator: false,
                  },
                },
              ],
              openingElement: {
                type: "JSXOpeningElement",
                name: { type: "JSXIdentifier", name: "div" },
                attributes: [],
                selfClosing: false,
              },
              closingElement: {
                type: "JSXClosingElement",
                name: { type: "JSXIdentifier", name: "div" },
              },
            },
          },
        ],
      },
    ]
  )
})

test("parse: var selfClosed7 = <div x={p} y=\"p\" b /> with jsx", () => {
  assert.deepStrictEqual(
    parse("var selfClosed7 = <div x={p} y=\"p\" b />", { jsx: true }).body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "selfClosed7" },
            init: {
              type: "JSXElement",
              children: [],
              openingElement: {
                type: "JSXOpeningElement",
                name: { type: "JSXIdentifier", name: "div" },
                attributes: [
                  {
                    type: "JSXAttribute",
                    value: {
                      type: "JSXExpressionContainer",
                      expression: { type: "Identifier", name: "p" },
                    },
                    name: { type: "JSXIdentifier", name: "x" },
                  },
                  {
                    type: "JSXAttribute",
                    value: { type: "Literal", value: "p" },
                    name: { type: "JSXIdentifier", name: "y" },
                  },
                  {
                    type: "JSXAttribute",
                    value: null,
                    name: { type: "JSXIdentifier", name: "b" },
                  },
                ],
                selfClosing: true,
              },
              closingElement: null,
            },
          },
        ],
      },
    ]
  )
})

test("parse: <div attr=\"&#0123;&hellip;&#x7D;\"></div> with jsx", () => {
  assert.deepStrictEqual(
    parse("<div attr=\"&#0123;&hellip;&#x7D;\"></div>", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          children: [],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "div" },
            attributes: [
              {
                type: "JSXAttribute",
                value: { type: "Literal", value: "{…}" },
                name: { type: "JSXIdentifier", name: "attr" },
              },
            ],
            selfClosing: false,
          },
          closingElement: {
            type: "JSXClosingElement",
            name: { type: "JSXIdentifier", name: "div" },
          },
        },
      },
    ]
  )
})

test("parse: var rewrites2 = <div>{[p, ...p, p]}</div> with jsx", () => {
  assert.deepStrictEqual(
    parse("var rewrites2 = <div>{[p, ...p, p]}</div>", { jsx: true }).body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "rewrites2" },
            init: {
              type: "JSXElement",
              children: [
                {
                  type: "JSXExpressionContainer",
                  expression: {
                    type: "ArrayExpression",
                    elements: [
                      { type: "Identifier", name: "p" },
                      {
                        type: "SpreadElement",
                        argument: { type: "Identifier", name: "p" },
                      },
                      { type: "Identifier", name: "p" },
                    ],
                  },
                },
              ],
              openingElement: {
                type: "JSXOpeningElement",
                name: { type: "JSXIdentifier", name: "div" },
                attributes: [],
                selfClosing: false,
              },
              closingElement: {
                type: "JSXClosingElement",
                name: { type: "JSXIdentifier", name: "div" },
              },
            },
          },
        ],
      },
    ]
  )
})

test("parse: var openClosed4 = <div n=\"m\">{p < p}</div> with jsx", () => {
  assert.deepStrictEqual(
    parse("var openClosed4 = <div n=\"m\">{p < p}</div>", { jsx: true }).body,
    [
      {
        type: "VariableDeclaration",
        kind: "var",
        declarations: [
          {
            type: "VariableDeclarator",
            id: { type: "Identifier", name: "openClosed4" },
            init: {
              type: "JSXElement",
              children: [
                {
                  type: "JSXExpressionContainer",
                  expression: {
                    type: "BinaryExpression",
                    left: { type: "Identifier", name: "p" },
                    right: { type: "Identifier", name: "p" },
                    operator: "<",
                  },
                },
              ],
              openingElement: {
                type: "JSXOpeningElement",
                name: { type: "JSXIdentifier", name: "div" },
                attributes: [
                  {
                    type: "JSXAttribute",
                    value: { type: "Literal", value: "m" },
                    name: { type: "JSXIdentifier", name: "n" },
                  },
                ],
                selfClosing: false,
              },
              closingElement: {
                type: "JSXClosingElement",
                name: { type: "JSXIdentifier", name: "div" },
              },
            },
          },
        ],
      },
    ]
  )
})

test("parse: <> <> <> Ghost! </> </> </> with jsx", () => {
  assert.deepStrictEqual(
    parse("<>\n  <>\n    <>\n     Ghost!\n    </>\n  </>\n</>", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXFragment",
          openingFragment: { type: "JSXOpeningFragment" },
          children: [
            { type: "JSXText", value: "\n  " },
            {
              type: "JSXFragment",
              openingFragment: { type: "JSXOpeningFragment" },
              children: [
                { type: "JSXText", value: "\n    " },
                {
                  type: "JSXFragment",
                  openingFragment: { type: "JSXOpeningFragment" },
                  children: [{ type: "JSXText", value: "\n     Ghost!\n    " }],
                  closingFragment: { type: "JSXClosingFragment" },
                },
                { type: "JSXText", value: "\n  " },
              ],
              closingFragment: { type: "JSXClosingFragment" },
            },
            { type: "JSXText", value: "\n" },
          ],
          closingFragment: { type: "JSXClosingFragment" },
        },
      },
    ]
  )
})

test("parse: <X data-prop={x ? <Y prop={2} /> : <Z> </Z>}></X> with jsx", () => {
  assert.deepStrictEqual(
    parse("<X data-prop={x ? <Y prop={2} /> : <Z>\n</Z>}></X>", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          children: [],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "X" },
            attributes: [
              {
                type: "JSXAttribute",
                value: {
                  type: "JSXExpressionContainer",
                  expression: {
                    type: "ConditionalExpression",
                    test: { type: "Identifier", name: "x" },
                    consequent: {
                      type: "JSXElement",
                      children: [],
                      openingElement: {
                        type: "JSXOpeningElement",
                        name: { type: "JSXIdentifier", name: "Y" },
                        attributes: [
                          {
                            type: "JSXAttribute",
                            value: {
                              type: "JSXExpressionContainer",
                              expression: { type: "Literal", value: 2 },
                            },
                            name: { type: "JSXIdentifier", name: "prop" },
                          },
                        ],
                        selfClosing: true,
                      },
                      closingElement: null,
                    },
                    alternate: {
                      type: "JSXElement",
                      children: [{ type: "JSXText", value: "\n" }],
                      openingElement: {
                        type: "JSXOpeningElement",
                        name: { type: "JSXIdentifier", name: "Z" },
                        attributes: [],
                        selfClosing: false,
                      },
                      closingElement: {
                        type: "JSXClosingElement",
                        name: { type: "JSXIdentifier", name: "Z" },
                      },
                    },
                  },
                },
                name: { type: "JSXIdentifier", name: "data-prop" },
              },
            ],
            selfClosing: false,
          },
          closingElement: {
            type: "JSXClosingElement",
            name: { type: "JSXIdentifier", name: "X" },
          },
        },
      },
    ]
  )
})

test("parse: <><div>JSXElement</div>JSXText{'JSXExpressionContainer'}</> with jsx", () => {
  assert.deepStrictEqual(
    parse("<><div>JSXElement</div>JSXText{'JSXExpressionContainer'}</>", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXFragment",
          openingFragment: { type: "JSXOpeningFragment" },
          children: [
            {
              type: "JSXElement",
              children: [{ type: "JSXText", value: "JSXElement" }],
              openingElement: {
                type: "JSXOpeningElement",
                name: { type: "JSXIdentifier", name: "div" },
                attributes: [],
                selfClosing: false,
              },
              closingElement: {
                type: "JSXClosingElement",
                name: { type: "JSXIdentifier", name: "div" },
              },
            },
            { type: "JSXText", value: "JSXText" },
            {
              type: "JSXExpressionContainer",
              expression: { type: "Literal", value: "JSXExpressionContainer" },
            },
          ],
          closingFragment: { type: "JSXClosingFragment" },
        },
      },
    ]
  )
})

test("parse: <div >xxx{function(){return <div id={aaa}>111</div>}}xxx{... with jsx", () => {
  assert.deepStrictEqual(
    parse("<div >xxx{function(){return <div id={aaa}>111</div>}}xxx{222}</div>", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          children: [
            { type: "JSXText", value: "xxx" },
            {
              type: "JSXExpressionContainer",
              expression: {
                type: "FunctionExpression",
                id: null,
                params: [],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ReturnStatement",
                      argument: {
                        type: "JSXElement",
                        children: [{ type: "JSXText", value: "111" }],
                        openingElement: {
                          type: "JSXOpeningElement",
                          name: { type: "JSXIdentifier", name: "div" },
                          attributes: [
                            {
                              type: "JSXAttribute",
                              value: {
                                type: "JSXExpressionContainer",
                                expression: { type: "Identifier", name: "aaa" },
                              },
                              name: { type: "JSXIdentifier", name: "id" },
                            },
                          ],
                          selfClosing: false,
                        },
                        closingElement: {
                          type: "JSXClosingElement",
                          name: { type: "JSXIdentifier", name: "div" },
                        },
                      },
                    },
                  ],
                },
                async: false,
                generator: false,
              },
            },
            { type: "JSXText", value: "xxx" },
            {
              type: "JSXExpressionContainer",
              expression: { type: "Literal", value: 222 },
            },
          ],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "div" },
            attributes: [],
            selfClosing: false,
          },
          closingElement: {
            type: "JSXClosingElement",
            name: { type: "JSXIdentifier", name: "div" },
          },
        },
      },
    ]
  )
})

test("parse: ReactDOM.render( <CommentBox url=\"/api/comments\" pollInte... with jsx", () => {
  assert.deepStrictEqual(
    parse("ReactDOM.render(\n  <CommentBox url=\"/api/comments\" pollInterval={2000} />,\n  document.getElementById('content')\n);", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "CallExpression",
          callee: {
            type: "MemberExpression",
            object: { type: "Identifier", name: "ReactDOM" },
            computed: false,
            property: { type: "Identifier", name: "render" },
            optional: false,
          },
          arguments: [
            {
              type: "JSXElement",
              children: [],
              openingElement: {
                type: "JSXOpeningElement",
                name: { type: "JSXIdentifier", name: "CommentBox" },
                attributes: [
                  {
                    type: "JSXAttribute",
                    value: { type: "Literal", value: "/api/comments" },
                    name: { type: "JSXIdentifier", name: "url" },
                  },
                  {
                    type: "JSXAttribute",
                    value: {
                      type: "JSXExpressionContainer",
                      expression: { type: "Literal", value: 2000 },
                    },
                    name: { type: "JSXIdentifier", name: "pollInterval" },
                  },
                ],
                selfClosing: true,
              },
              closingElement: null,
            },
            {
              type: "CallExpression",
              callee: {
                type: "MemberExpression",
                object: { type: "Identifier", name: "document" },
                computed: false,
                property: { type: "Identifier", name: "getElementById" },
                optional: false,
              },
              arguments: [{ type: "Literal", value: "content" }],
              optional: false,
            },
          ],
          optional: false,
        },
      },
    ]
  )
})

test("parse: class Columns extends React.Component { render() { return... with jsx", () => {
  assert.deepStrictEqual(
    parse("class Columns extends React.Component {\n  render() {\n    return (\n      <>\n        <td>Hello</td>\n        <td>World</td>\n      </>\n    );\n  }\n}", { jsx: true }).body,
    [
      {
        type: "ClassDeclaration",
        id: { type: "Identifier", name: "Columns" },
        superClass: {
          type: "MemberExpression",
          object: { type: "Identifier", name: "React" },
          computed: false,
          property: { type: "Identifier", name: "Component" },
          optional: false,
        },
        body: {
          type: "ClassBody",
          body: [
            {
              type: "MethodDefinition",
              kind: "method",
              static: false,
              computed: false,
              key: { type: "Identifier", name: "render" },
              value: {
                type: "FunctionExpression",
                params: [],
                body: {
                  type: "BlockStatement",
                  body: [
                    {
                      type: "ReturnStatement",
                      argument: {
                        type: "JSXFragment",
                        openingFragment: { type: "JSXOpeningFragment" },
                        children: [
                          { type: "JSXText", value: "\n        " },
                          {
                            type: "JSXElement",
                            children: [{ type: "JSXText", value: "Hello" }],
                            openingElement: {
                              type: "JSXOpeningElement",
                              name: { type: "JSXIdentifier", name: "td" },
                              attributes: [],
                              selfClosing: false,
                            },
                            closingElement: {
                              type: "JSXClosingElement",
                              name: { type: "JSXIdentifier", name: "td" },
                            },
                          },
                          { type: "JSXText", value: "\n        " },
                          {
                            type: "JSXElement",
                            children: [{ type: "JSXText", value: "World" }],
                            openingElement: {
                              type: "JSXOpeningElement",
                              name: { type: "JSXIdentifier", name: "td" },
                              attributes: [],
                              selfClosing: false,
                            },
                            closingElement: {
                              type: "JSXClosingElement",
                              name: { type: "JSXIdentifier", name: "td" },
                            },
                          },
                          { type: "JSXText", value: "\n      " },
                        ],
                        closingFragment: { type: "JSXClosingFragment" },
                      },
                    },
                  ],
                },
                async: false,
                generator: false,
                id: null,
              },
            },
          ],
        },
      },
    ]
  )
})

test("parse: <dl> {props.items.map(item => ( <React.Fragment key={item... with jsx", () => {
  assert.deepStrictEqual(
    parse("<dl>\n  {props.items.map(item => (\n    <React.Fragment key={item.id}>\n      <dt>{item.term}</dt>\n      <dd>{item.description}</dd>\n    </React.Fragment>\n  ))}\n</dl>", { jsx: true }).body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "JSXElement",
          children: [
            { type: "JSXText", value: "\n  " },
            {
              type: "JSXExpressionContainer",
              expression: {
                type: "CallExpression",
                callee: {
                  type: "MemberExpression",
                  object: {
                    type: "MemberExpression",
                    object: { type: "Identifier", name: "props" },
                    computed: false,
                    property: { type: "Identifier", name: "items" },
                    optional: false,
                  },
                  computed: false,
                  property: { type: "Identifier", name: "map" },
                  optional: false,
                },
                arguments: [
                  {
                    type: "ArrowFunctionExpression",
                    params: [{ type: "Identifier", name: "item" }],
                    body: {
                      type: "JSXElement",
                      children: [
                        { type: "JSXText", value: "\n      " },
                        {
                          type: "JSXElement",
                          children: [
                            {
                              type: "JSXExpressionContainer",
                              expression: {
                                type: "MemberExpression",
                                object: { type: "Identifier", name: "item" },
                                computed: false,
                                property: { type: "Identifier", name: "term" },
                                optional: false,
                              },
                            },
                          ],
                          openingElement: {
                            type: "JSXOpeningElement",
                            name: { type: "JSXIdentifier", name: "dt" },
                            attributes: [],
                            selfClosing: false,
                          },
                          closingElement: {
                            type: "JSXClosingElement",
                            name: { type: "JSXIdentifier", name: "dt" },
                          },
                        },
                        { type: "JSXText", value: "\n      " },
                        {
                          type: "JSXElement",
                          children: [
                            {
                              type: "JSXExpressionContainer",
                              expression: {
                                type: "MemberExpression",
                                object: { type: "Identifier", name: "item" },
                                computed: false,
                                property: {
                                  type: "Identifier",
                                  name: "description",
                                },
                                optional: false,
                              },
                            },
                          ],
                          openingElement: {
                            type: "JSXOpeningElement",
                            name: { type: "JSXIdentifier", name: "dd" },
                            attributes: [],
                            selfClosing: false,
                          },
                          closingElement: {
                            type: "JSXClosingElement",
                            name: { type: "JSXIdentifier", name: "dd" },
                          },
                        },
                        { type: "JSXText", value: "\n    " },
                      ],
                      openingElement: {
                        type: "JSXOpeningElement",
                        name: {
                          type: "JSXMemberExpression",
                          object: { type: "JSXIdentifier", name: "React" },
                          property: { type: "JSXIdentifier", name: "Fragment" },
                        },
                        attributes: [
                          {
                            type: "JSXAttribute",
                            value: {
                              type: "JSXExpressionContainer",
                              expression: {
                                type: "MemberExpression",
                                object: { type: "Identifier", name: "item" },
                                computed: false,
                                property: { type: "Identifier", name: "id" },
                                optional: false,
                              },
                            },
                            name: { type: "JSXIdentifier", name: "key" },
                          },
                        ],
                        selfClosing: false,
                      },
                      closingElement: {
                        type: "JSXClosingElement",
                        name: {
                          type: "JSXMemberExpression",
                          object: { type: "JSXIdentifier", name: "React" },
                          property: { type: "JSXIdentifier", name: "Fragment" },
                        },
                      },
                    },
                    async: false,
                    expression: true,
                    generator: false,
                  },
                ],
                optional: false,
              },
            },
            { type: "JSXText", value: "\n" },
          ],
          openingElement: {
            type: "JSXOpeningElement",
            name: { type: "JSXIdentifier", name: "dl" },
            attributes: [],
            selfClosing: false,
          },
          closingElement: {
            type: "JSXClosingElement",
            name: { type: "JSXIdentifier", name: "dl" },
          },
        },
      },
    ]
  )
})

test("parse: rejects <> with jsx", () => {
  assert.throws(() => parse("<>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:2-1:2]: Unexpected token",
  })
})

test("parse: rejects <p> with jsx", () => {
  assert.throws(() => parse("<p>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:3-1:3]: Unexpected token",
  })
})

test("parse: rejects <p></> with jsx", () => {
  assert.throws(() => parse("<p></>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:5-1:6]: Unexpected token: '>'",
  })
})

test("parse: rejects <a></b> with jsx", () => {
  assert.throws(() => parse("<a></b>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:6-1:7]: Expected corresponding JSX closing tag for b",
  })
})

test("parse: rejects <p></q> with jsx", () => {
  assert.throws(() => parse("<p></q>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:6-1:7]: Expected corresponding JSX closing tag for q",
  })
})

test("parse: rejects <a b=}>; with jsx", () => {
  assert.throws(() => parse("<a b=}>;", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:5-1:6]: JSX value should be either an expression or a quoted JSX text",
  })
})

test("parse: rejects <a>></a> with jsx", () => {
  assert.throws(() => parse("<a>></a>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:3-1:3]: Unexpected token `>`. Did you mean `&gt;` or `{'>'}`?",
  })
})

test("parse: rejects <a b=\"x y with jsx", () => {
  assert.throws(() => parse("<a b=\"x\ny", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:5-2:1]: Unterminated string literal",
  })
})

test("parse: rejects <a b={}>; with jsx", () => {
  assert.throws(() => parse("<a b={}>;", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:6-1:7]: JSX attributes must only be assigned a non-empty 'expression'",
  })
})

test("parse: rejects <!--ccc--> with jsx", () => {
  assert.throws(() => parse("<!--ccc-->", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:1-1:2]: Unexpected token",
  })
})

test("parse: rejects <p><q></p> with jsx", () => {
  assert.throws(() => parse("<p><q></p>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:10-1:10]: Expected corresponding JSX closing tag for p",
  })
})

test("parse: rejects <p>{/}</p> with jsx", () => {
  assert.throws(() => parse("<p>{/}</p>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:4-1:8]: Unexpected regular expression flag",
  })
})

test("parse: rejects <Foo></Bar> with jsx", () => {
  assert.throws(() => parse("<Foo></Bar>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Expected corresponding JSX closing tag for Bar",
  })
})

test("parse: rejects <a b=\"x y\" with jsx", () => {
  assert.throws(() => parse("<a b=\"x\r\ny\"", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:5-2:2]: Expected '>'",
  })
})

test("parse: rejects <a:b></c:d> with jsx", () => {
  assert.throws(() => parse("<a:b></c:d>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Expected corresponding JSX closing tag for c:d",
  })
})

test("parse: rejects <a:x></b:x> with jsx", () => {
  assert.throws(() => parse("<a:x></b:x>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Expected corresponding JSX closing tag for b:x",
  })
})

test("parse: rejects <x:a></x:b> with jsx", () => {
  assert.throws(() => parse("<x:a></x:b>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:10-1:11]: Expected corresponding JSX closing tag for x:b",
  })
})

test("parse: rejects <a.b.c></a>; with jsx", () => {
  assert.throws(() => parse("<a.b.c></a>;", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:11-1:12]: Expected corresponding JSX closing tag for a",
  })
})

test("parse: rejects <div>}</div> with jsx", () => {
  assert.throws(() => parse("<div>}</div>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:5-1:5]: Unexpected token `}`. Did you mean `&rbrace;` or `{'}'}`?",
  })
})

test("parse: rejects <a:b-c></a:b> with jsx", () => {
  assert.throws(() => parse("<a:b-c></a:b>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:12-1:13]: Expected corresponding JSX closing tag for a:b",
  })
})

test("parse: rejects <f><g/></ff>; with jsx", () => {
  assert.throws(() => parse("<f><g/></ff>;", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:12-1:13]: Expected corresponding JSX closing tag for ff",
  })
})

test("parse: rejects <a:b-c></a:b-d> with jsx", () => {
  assert.throws(() => parse("<a:b-c></a:b-d>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:14-1:15]: Expected corresponding JSX closing tag for a:b-d",
  })
})

test("parse: rejects <path></svg:path> with jsx", () => {
  assert.throws(() => parse("<path></svg:path>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:16-1:17]: Expected corresponding JSX closing tag for svg:path",
  })
})

test("parse: rejects <dd><e></e></dddd>; with jsx", () => {
  assert.throws(() => parse("<dd><e></e></dddd>;", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:18-1:19]: Expected corresponding JSX closing tag for dddd",
  })
})

test("parse: rejects <foo.bar></foo.baz> with jsx", () => {
  assert.throws(() => parse("<foo.bar></foo.baz>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:18-1:19]: Expected corresponding JSX closing tag for foo.baz",
  })
})

test("parse: rejects <div {...props}>stuff</div {...props}> with jsx", () => {
  assert.throws(() => parse("<div {...props}>stuff</div {...props}>", { jsx: true }), {
    name: "SyntaxError",
    message: "[1:27-1:28]: Expected '>'",
  })
})
