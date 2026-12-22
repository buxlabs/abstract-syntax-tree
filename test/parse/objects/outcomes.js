const { createHash } = require("node:crypto")
const { parse } = require("../../..")
const { contexts, objects } = require("./cases")

const serialize = (tree) => JSON.stringify(tree, (key, value) => (typeof value === "bigint" || value instanceof RegExp ? String(value) : value))

function outcomeOf (source, options) {
  try {
    return serialize(parse(source, options))
  } catch (error) {
    return `${error.name} ${error.message}`
  }
}

function outcomes (context, options) {
  return objects().map((object) => {
    const source = contexts[context](object)
    return `${source}\t${outcomeOf(source, options)}`
  })
}

const variants = {
  javascript: { next: true, ranges: true },
  typescript: { typescript: true, ranges: true },
}

function hashes () {
  const result = {}
  for (const context of Object.keys(contexts)) {
    for (const [variant, options] of Object.entries(variants)) {
      result[`${variant} ${context}`] = createHash("sha256").update(outcomes(context, options).join("\n")).digest("hex")
    }
  }
  return result
}

module.exports = { hashes, outcomes, variants }
