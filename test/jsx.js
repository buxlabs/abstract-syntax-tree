const test = require("node:test")
const assert = require("node:assert")
const AbstractSyntaxTree = require("..")
const sourcemap = require("../src/sourcemap")

test("it works for jsx", () => {
  const tree = new AbstractSyntaxTree("<div>foo</div>;", { jsx: true })
  tree.replace((node) => {
    if (node.type === "JSXIdentifier") {
      return {
        ...node,
        name: "span",
      }
    }
  })
  assert.deepEqual(tree.source.trim(), "<span>foo</span>;")
})

test("it generates member expressions, attributes, namespaces and containers", () => {
  const { parse, generate } = AbstractSyntaxTree
  const source = '<a.b c="d" e:f={g} />'
  assert.deepEqual(generate(parse(source, { jsx: true })).trim(), source + ";")
})

const { parse, generate } = AbstractSyntaxTree
const jsx = (source) => parse(source, { jsx: true })
const regenerate = (source, options) => generate(parse(source, { jsx: true, ...options })).trim()
const element = (name, { attributes = [], children = [] } = {}) => ({
  type: "JSXElement",
  openingElement: { type: "JSXOpeningElement", name: { type: "JSXIdentifier", name }, attributes },
  closingElement: { type: "JSXClosingElement", name: { type: "JSXIdentifier", name } },
  children,
})
const attribute = (name, value) => ({
  type: "JSXAttribute",
  name: { type: "JSXIdentifier", name },
  value,
})

for (const [label, source] of [
  ["an attribute without a value", "<a hidden />;"],
  ["a spread attribute", "<a {...b} c=\"d\" {...e} />;"],
  ["an empty fragment", "<></>;"],
  ["a fragment with children", "<><a />b{c}<></></>;"],
  ["a spread child", "<a>{...b}</a>;"],
  ["an empty expression", "<a>{}</a>;"],
  ["a sequence inside braces", "<a {...(b, c)} d={(e, f)}>{...(g, h)}</a>;"],
  ["elements as attribute values", "<a b=<c /> d=<></> />;"],
  ["an element that is part of an expression", "x = y || <a />;\n(<a />).b;\n<a /> + 1;\n<a /> < b;"],
]) {
  test(`jsx: generates ${label}`, () => {
    const generated = regenerate(source)
    assert.deepStrictEqual(jsx(generated), jsx(source))
  })
}

test("jsx: writes the attributes and fragments the way they were", () => {
  const source = "<a hidden {...b}><>{...c}{}</></a>;"
  assert.strictEqual(regenerate(source), source)
})

for (const raw of [true, false]) {
  const withText = raw ? "with" : "without"

  test(`jsx: keeps the meaning of text ${withText} its raw form`, () => {
    const source = "<a>1 &lt; 2 &gt; 0 &#123;x&#125; &amp;amp; &amp;#38; & done &copy;</a>;"
    const generated = regenerate(source, { raw })
    assert.deepStrictEqual(jsx(generated), jsx(source))
  })

  test(`jsx: keeps the meaning of attribute values ${withText} their raw form`, () => {
    const source = "<a b='say \"hi\"' c=\"it's\" d=\"\\n \\\\\" e=\"&amp;amp; & &quot;'\" f=\"two\nlines\" />;"
    const generated = regenerate(source, { raw })
    assert.deepStrictEqual(
      parse(generated, { jsx: true }),
      parse(source, { jsx: true })
    )
  })
}

test("jsx: leaves an ampersand that cannot be taken for an entity", () => {
  const source = "<a b=\"c & d\">e && f</a>;"
  assert.strictEqual(regenerate(source), source)
})

test("jsx: escapes the characters that text cannot hold", () => {
  const tree = element("a", { children: [{ type: "JSXText", value: "<b> {c} &d;" }] })
  assert.strictEqual(generate(tree), "<a>&lt;b&gt; &#123;c&#125; &amp;d;</a>")
})

test("jsx: picks quotes that an attribute value allows", () => {
  const values = ["plain", "say \"hi\"", "both \" and '"]
  const attributes = values.map((value, index) => attribute(`a${index}`, { type: "Literal", value }))
  assert.strictEqual(
    generate(element("a", { attributes })),
    "<a a0=\"plain\" a1='say \"hi\"' a2='both \" and &#39;'></a>"
  )
})

test("jsx: writes the changed value of a text", () => {
  const tree = parse("<a>b</a>", { jsx: true, raw: true })
  tree.body[0].expression.children[0].value = "c"
  assert.strictEqual(generate(tree).trim(), "<a>c</a>;")
})

test("jsx: maps the position of an attribute value", () => {
  const tree = parse("<a b=\"c\" />", { jsx: true, loc: true })
  const { map } = sourcemap(tree)
  assert.ok(JSON.parse(map).mappings.length > 0)
})
