const features = [
  "annotations",
  "structures",
  "aliases",
  "generics",
  "arrows",
  "assertions",
  "advanced",
  "modules",
  "classes",
  "enums",
  "namespaces",
  "decorators",
  "tsx",
]

const done = {
  parse: features,
  generate: features,
}

function optionsOf(feature) {
  return feature === "tsx"
    ? { typescript: true, jsx: true, next: true }
    : { typescript: true, next: true }
}

module.exports = {
  features: features.map((name) => ({
    name,
    options: optionsOf(name),
    sources: require(`./${name}`),
  })),
  done,
}
