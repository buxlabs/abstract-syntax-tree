const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")
const { done } = require("../cases")

const body = (source) => parse(source, { typescript: true }).body
const id = (name) => ({ type: "Identifier", name })
const keyword = (name) => ({ type: `TS${name}Keyword` })
const reference = (name) => ({ type: "TSTypeReference", typeName: id(name) })
const annotation = (typeAnnotation) => ({ type: "TSTypeAnnotation", typeAnnotation })
const typed = (name, type) => ({ ...id(name), typeAnnotation: annotation(type) })

function check(feature, source, expected) {
  test(`typescript: the tree of ${source}`, { todo: !done.parse.includes(feature) }, () => {
    assert.deepStrictEqual(body(source), expected)
  })
}

check("annotations", "let foo: number", [
  {
    type: "VariableDeclaration",
    kind: "let",
    declarations: [{ type: "VariableDeclarator", id: typed("foo", keyword("Number")), init: null }],
  },
])

check("annotations", "let foo: Bar | Baz[]", [
  {
    type: "VariableDeclaration",
    kind: "let",
    declarations: [
      {
        type: "VariableDeclarator",
        id: typed("foo", {
          type: "TSUnionType",
          types: [reference("Bar"), { type: "TSArrayType", elementType: reference("Baz") }],
        }),
        init: null,
      },
    ],
  },
])

check("annotations", "function foo (bar?: string): void {}", [
  {
    type: "FunctionDeclaration",
    id: id("foo"),
    params: [{ ...typed("bar", keyword("String")), optional: true }],
    returnType: annotation(keyword("Void")),
    body: { type: "BlockStatement", body: [] },
    async: false,
    generator: false,
  },
])

check("structures", "type Foo = { readonly bar?: Baz }", [
  {
    type: "TSTypeAliasDeclaration",
    id: id("Foo"),
    typeAnnotation: {
      type: "TSTypeLiteral",
      members: [
        {
          type: "TSPropertySignature",
          key: id("bar"),
          computed: false,
          optional: true,
          readonly: true,
          typeAnnotation: annotation(reference("Baz")),
        },
      ],
    },
  },
])

check("structures", "type Foo = (bar: Baz) => Qux", [
  {
    type: "TSTypeAliasDeclaration",
    id: id("Foo"),
    typeAnnotation: {
      type: "TSFunctionType",
      params: [typed("bar", reference("Baz"))],
      returnType: annotation(reference("Qux")),
    },
  },
])

check("structures", "type Foo = [bar: Baz]", [
  {
    type: "TSTypeAliasDeclaration",
    id: id("Foo"),
    typeAnnotation: {
      type: "TSTupleType",
      elementTypes: [
        { type: "TSNamedTupleMember", label: id("bar"), elementType: reference("Baz"), optional: false },
      ],
    },
  },
])

check("aliases", "interface Foo extends Bar {}", [
  {
    type: "TSInterfaceDeclaration",
    id: id("Foo"),
    extends: [{ type: "TSInterfaceHeritage", expression: id("Bar") }],
    body: { type: "TSInterfaceBody", body: [] },
  },
])

check("generics", "foo<Bar>(baz)", [
  {
    type: "ExpressionStatement",
    expression: {
      type: "CallExpression",
      callee: id("foo"),
      typeArguments: { type: "TSTypeParameterInstantiation", params: [reference("Bar")] },
      arguments: [id("baz")],
      optional: false,
    },
  },
])

check("generics", "type Foo<Bar extends Baz = Qux> = Bar", [
  {
    type: "TSTypeAliasDeclaration",
    id: id("Foo"),
    typeParameters: {
      type: "TSTypeParameterDeclaration",
      params: [
        {
          type: "TSTypeParameter",
          name: id("Bar"),
          constraint: reference("Baz"),
          default: reference("Qux"),
        },
      ],
    },
    typeAnnotation: reference("Bar"),
  },
])

check("arrows", "(foo: Bar): Baz => foo", [
  {
    type: "ExpressionStatement",
    expression: {
      type: "ArrowFunctionExpression",
      params: [typed("foo", reference("Bar"))],
      returnType: annotation(reference("Baz")),
      body: id("foo"),
      async: false,
      expression: true,
      generator: false,
    },
  },
])

check("assertions", "foo as Bar", [
  {
    type: "ExpressionStatement",
    expression: { type: "TSAsExpression", expression: id("foo"), typeAnnotation: reference("Bar") },
  },
])

check("assertions", "foo!", [
  { type: "ExpressionStatement", expression: { type: "TSNonNullExpression", expression: id("foo") } },
])

check("assertions", "<Bar>foo", [
  {
    type: "ExpressionStatement",
    expression: { type: "TSTypeAssertion", typeAnnotation: reference("Bar"), expression: id("foo") },
  },
])

check("advanced", "type Foo = Bar extends infer Baz ? Baz : never", [
  {
    type: "TSTypeAliasDeclaration",
    id: id("Foo"),
    typeAnnotation: {
      type: "TSConditionalType",
      checkType: reference("Bar"),
      extendsType: {
        type: "TSInferType",
        typeParameter: { type: "TSTypeParameter", name: id("Baz") },
      },
      trueType: reference("Baz"),
      falseType: keyword("Never"),
    },
  },
])

check("advanced", "type Foo = { [Bar in Baz]?: Qux }", [
  {
    type: "TSTypeAliasDeclaration",
    id: id("Foo"),
    typeAnnotation: {
      type: "TSMappedType",
      key: id("Bar"),
      constraint: reference("Baz"),
      nameType: null,
      optional: true,
      typeAnnotation: reference("Qux"),
    },
  },
])

check("advanced", "type Foo = keyof typeof bar", [
  {
    type: "TSTypeAliasDeclaration",
    id: id("Foo"),
    typeAnnotation: {
      type: "TSTypeOperator",
      operator: "keyof",
      typeAnnotation: { type: "TSTypeQuery", exprName: id("bar") },
    },
  },
])

check("modules", 'import type { Foo } from "bar"', [
  {
    type: "ImportDeclaration",
    importKind: "type",
    specifiers: [{ type: "ImportSpecifier", imported: id("Foo"), local: id("Foo") }],
    source: { type: "Literal", value: "bar" },
    attributes: [],
  },
])

check("modules", 'import { type Foo, bar } from "baz"', [
  {
    type: "ImportDeclaration",
    specifiers: [
      { type: "ImportSpecifier", importKind: "type", imported: id("Foo"), local: id("Foo") },
      { type: "ImportSpecifier", imported: id("bar"), local: id("bar") },
    ],
    source: { type: "Literal", value: "baz" },
    attributes: [],
  },
])

check("modules", 'import foo = require("bar")', [
  {
    type: "TSImportEqualsDeclaration",
    id: id("foo"),
    moduleReference: {
      type: "TSExternalModuleReference",
      expression: { type: "Literal", value: "bar" },
    },
  },
])

check("modules", "export = foo", [{ type: "TSExportAssignment", expression: id("foo") }])

check("classes", "class Foo { private readonly bar: Baz }", [
  {
    type: "ClassDeclaration",
    id: id("Foo"),
    superClass: null,
    body: {
      type: "ClassBody",
      body: [
        {
          type: "PropertyDefinition",
          accessibility: "private",
          readonly: true,
          key: id("bar"),
          typeAnnotation: annotation(reference("Baz")),
          value: null,
          computed: false,
          static: false,
        },
      ],
    },
  },
])

check("classes", "abstract class Foo implements Bar {}", [
  {
    type: "ClassDeclaration",
    abstract: true,
    id: id("Foo"),
    superClass: null,
    implements: [{ type: "TSClassImplements", expression: id("Bar") }],
    body: { type: "ClassBody", body: [] },
  },
])

check("classes", "function foo (): void", [
  {
    type: "TSDeclareFunction",
    id: id("foo"),
    params: [],
    returnType: annotation(keyword("Void")),
    async: false,
    generator: false,
  },
])

check("enums", "const enum Foo { Bar = 1, Baz }", [
  {
    type: "TSEnumDeclaration",
    const: true,
    id: id("Foo"),
    body: {
      type: "TSEnumBody",
      members: [
        { type: "TSEnumMember", id: id("Bar"), initializer: { type: "Literal", value: 1 } },
        { type: "TSEnumMember", id: id("Baz") },
      ],
    },
  },
])

check("namespaces", "namespace Foo.Bar {}", [
  {
    type: "TSModuleDeclaration",
    kind: "namespace",
    id: { type: "TSQualifiedName", left: id("Foo"), right: id("Bar") },
    body: { type: "TSModuleBlock", body: [] },
  },
])

check("namespaces", "declare const foo: Bar", [
  {
    type: "VariableDeclaration",
    declare: true,
    kind: "const",
    declarations: [{ type: "VariableDeclarator", id: typed("foo", reference("Bar")), init: null }],
  },
])

check("decorators", "class Foo { constructor (@bar baz) {} }", [
  {
    type: "ClassDeclaration",
    id: id("Foo"),
    superClass: null,
    body: {
      type: "ClassBody",
      body: [
        {
          type: "MethodDefinition",
          kind: "constructor",
          static: false,
          computed: false,
          key: id("constructor"),
          value: {
            type: "FunctionExpression",
            id: null,
            params: [{ ...id("baz"), decorators: [{ type: "Decorator", expression: id("bar") }] }],
            body: { type: "BlockStatement", body: [] },
            async: false,
            generator: false,
          },
        },
      ],
    },
  },
])
