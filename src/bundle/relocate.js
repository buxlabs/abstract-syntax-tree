const { normalize, dirname } = require('../graph/resolve')

const RELATIVE = /^\.\.?\//
const ABSOLUTE = /^\//

function between (from, to) {
  if (ABSOLUTE.test(from) !== ABSOLUTE.test(to)) return ABSOLUTE.test(to) ? to : null
  const base = from === '' ? [] : from.split('/')
  const target = to.split('/')
  let shared = 0
  while (shared < base.length && base[shared] === target[shared]) shared++
  const climbed = base.slice(shared)
  if (climbed.includes('..')) return null
  const path = [...climbed.map(() => '..'), ...target.slice(shared)].join('/')
  return RELATIVE.test(path) ? path : `./${path}`
}

function rebase (specifier, importer, entry) {
  const home = dirname(entry)
  const folder = dirname(importer)
  if (!RELATIVE.test(specifier) || folder === home) return specifier
  const target = normalize(folder ? `${folder}/${specifier}` : specifier)
  return between(normalize(home), target) ?? specifier
}

module.exports = function relocate (entry, modules) {
  for (const module of modules) {
    for (const dependency of module.dependencies) {
      if (!dependency.missing) continue
      const specifier = rebase(dependency.specifier, module.id, entry)
      if (specifier === dependency.specifier) continue
      dependency.specifier = specifier
      dependency.node.source = { type: 'Literal', value: specifier }
    }
  }
}
