const areas = [
  "program",
  "statements",
  "declarations",
  "functions",
  "classes",
  "modules",
  "expressions",
  "patterns",
  "literals",
  "templates",
  "jsx",
]

const cases = Object.assign({}, ...areas.map((area) => require(`./${area}`)))

const options = { next: true, jsx: true, preserveParens: true }

const typesWithoutSpacing = [
  "Identifier",
  "PrivateIdentifier",
  "Literal",
  "ThisExpression",
  "Super",
  "EmptyStatement",
  "TemplateElement",
  "ChainExpression",
  "ImportDefaultSpecifier",
  "JSXElement",
  "JSXFragment",
  "JSXIdentifier",
  "JSXText",
  "JSXEmptyExpression",
]

const markers = {
  "[required]": { required: true },
  "[sameLine]": { sameLine: true },
  "[none]": { none: true },
}

const variants = [
  { label: "nothing", text: "" },
  { label: "a space", text: " " },
  { label: "two spaces", text: "  " },
  { label: "a tab", text: "\t" },
  { label: "a line feed", text: "\n", breaksLine: true },
  { label: "a carriage return and a line feed", text: "\r\n", breaksLine: true },
  { label: "a line separator", text: "\u2028", breaksLine: true },
  { label: "a no-break space", text: "\u00a0" },
  { label: "a block comment", text: "/*c*/" },
  { label: "a block comment between spaces", text: " /*c*/ " },
  { label: "two block comments", text: "/*a*//*b*/" },
  { label: "an empty block comment", text: "/**/" },
  { label: "a block comment with a line feed", text: "/*\n*/", breaksLine: true },
  { label: "a line comment", text: "//c\n", breaksLine: true },
  { label: "an indented line comment", text: " //c\r\n  ", breaksLine: true },
]

function touches(left, right) {
  return /[\w$]$/.test(left) && /^[\w$\\]/.test(right)
}

function read(text) {
  const tokens = []
  const gaps = [{}]
  for (const word of text.split(" ").filter(Boolean)) {
    if (Object.hasOwn(markers, word)) {
      Object.assign(gaps[gaps.length - 1], markers[word])
    } else {
      tokens.push(word)
      gaps.push({})
    }
  }
  for (let index = 1; index < tokens.length; index++) {
    if (touches(tokens[index - 1], tokens[index])) gaps[index].required = true
  }
  tokens.forEach((token, index) => {
    if (token === "/") gaps[index + 1].afterSlash = true
  })
  return { tokens, gaps }
}

function allows(gap, variant) {
  if (gap.none) return false
  if (gap.required && variant.text === "") return false
  if (gap.sameLine && variant.breaksLine) return false
  return true
}

function apart(gap, text) {
  return gap.afterSlash && text.startsWith("/") ? ` ${text}` : text
}

function write({ tokens, gaps }, fill) {
  return gaps.map((gap, index) => apart(gap, fill(gap, index)) + (tokens[index] ?? "")).join("")
}

function plain(text) {
  return write(read(text), (gap) => (gap.required ? " " : ""))
}

function numbered(text) {
  return write(read(text), (gap, index) => (gap.none ? "" : `/*${index}*/`))
}

function numbersOf(text) {
  return read(text)
    .gaps.map((gap, index) => (gap.none ? null : index))
    .filter((index) => index !== null)
}

function variantsOf(text) {
  const source = read(text)
  const spaced = (gap) => (gap.required ? " " : "")
  const sources = []
  for (const variant of variants) {
    source.gaps.forEach((gap, position) => {
      if (!allows(gap, variant)) return
      sources.push({
        label: `${variant.label} in gap ${position}`,
        source: write(source, (other, index) => (index === position ? variant.text : spaced(other))),
      })
    })
    sources.push({
      label: `${variant.label} in every gap`,
      source: write(source, (gap) => (allows(gap, variant) ? variant.text : spaced(gap))),
    })
  }
  return sources
}

function shapesOf(text, shapes) {
  if (shapes.Program) return shapes
  const { tokens } = read(text)
  return { Program: { body: [{ before: 0 }], end: tokens.length }, ...shapes }
}

function isNode(value) {
  return typeof value?.type === "string"
}

function nodesOf(tree) {
  const nodes = []
  const visit = (node) => {
    nodes.push(node)
    for (const [key, value] of Object.entries(node)) {
      if (key === "spacing") continue
      for (const child of [value].flat()) {
        if (isNode(child)) visit(child)
      }
    }
  }
  visit(tree)
  return nodes.sort((left, right) => left.start - right.start || right.end - left.end)
}

function textOf(section) {
  return section
    .map((node) => {
      if (node.type === "Whitespace") return node.value
      if (node.kind === "line") return `//${node.value}`
      if (node.kind === "hashbang") return `#!${node.value}`
      return `/*${node.value}*/`
    })
    .join("")
}

function isSection(key) {
  return key === "end" || key.startsWith("before") || key.startsWith("after")
}

function render(spacing) {
  return Object.fromEntries(
    Object.entries(spacing).map(([key, value]) => {
      if (key === "beforeSemicolons") return [key, value.map(textOf)]
      if (isSection(key)) return [key, textOf(value)]
      return [key, value.map(render)]
    })
  )
}

function expected(text, shape) {
  const { gaps } = read(text)
  const convert = (value) => {
    if (typeof value === "number") return apart(gaps[value], `/*${value}*/`)
    if (typeof value === "string") return value
    if (Array.isArray(value)) return value.map(convert)
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, convert(item)]))
  }
  return convert(shape)
}

const typesWithRawText = ["Identifier", "PrivateIdentifier", "TemplateElement"]

function withoutSpacing(value) {
  if (Array.isArray(value)) return value.map(withoutSpacing)
  if (value === null || typeof value !== "object" || value instanceof RegExp) return value
  const dropped = typesWithRawText.includes(value.type) ? ["spacing", "raw"] : ["spacing"]
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !dropped.includes(key))
      .map(([key, item]) => [key, withoutSpacing(item)])
  )
}

module.exports = {
  cases,
  options,
  variants,
  typesWithoutSpacing,
  withoutSpacing,
  read,
  plain,
  numbered,
  numbersOf,
  variantsOf,
  shapesOf,
  nodesOf,
  textOf,
  render,
  expected,
}
