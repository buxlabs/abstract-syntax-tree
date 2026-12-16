const RELATIVE = /^\.\.?\//
const ABSOLUTE = /^\//
const SCHEME = /^[a-zA-Z][a-zA-Z\d+\-.]*:/

const EXTENSIONS = ['', '.js', '.mjs', '.ts', '.tsx', '.mts', '.cts']

const SOURCES_OF_EXTENSIONS = {
  '.js': ['.ts', '.tsx'],
  '.jsx': ['.tsx'],
  '.mjs': ['.mts'],
  '.cjs': ['.cts']
}

function sourcesOf (path) {
  const match = /\.[cm]?jsx?$/.exec(path)
  if (!match) return []
  const stem = path.slice(0, match.index)
  return (SOURCES_OF_EXTENSIONS[match[0]] || []).map((extension) => stem + extension)
}

function dirname (id) {
  const index = id.lastIndexOf('/')
  return index === -1 ? '' : id.slice(0, index)
}

function normalize (path) {
  const absolute = ABSOLUTE.test(path)
  const parts = []
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..' && parts.length && parts[parts.length - 1] !== '..') {
      parts.pop()
    } else {
      parts.push(part)
    }
  }
  return (absolute ? '/' : '') + parts.join('/')
}

function candidates (specifier, importer) {
  const base = dirname(importer)
  const joined = base ? normalize(base + '/' + specifier) : normalize(specifier)
  const paths = joined === specifier ? [specifier] : [specifier, joined]
  const result = []
  for (const path of paths) {
    for (const extension of EXTENSIONS) result.push(path + extension)
    for (const extension of EXTENSIONS) result.push(path + '/index' + extension)
  }
  for (const path of paths) result.push(...sourcesOf(path))
  return result
}

function external (specifier, importer, options) {
  const value = options.external
  if (!value) return false
  if (Array.isArray(value)) return value.includes(specifier)
  if (value instanceof RegExp) return value.test(specifier)
  if (typeof value === 'function') return Boolean(value(specifier, importer))
  return false
}

module.exports = function resolve (specifier, importer, options, has) {
  if (external(specifier, importer, options)) return { external: true }

  if (typeof options.resolve === 'function') {
    const id = options.resolve(specifier, importer)
    if (id === null) return { external: true }
    if (id === undefined) return { missing: true }
    return { id }
  }

  if (has(specifier)) return { id: specifier }

  if (!RELATIVE.test(specifier) && !ABSOLUTE.test(specifier) && !SCHEME.test(specifier)) {
    return { external: true }
  }
  if (SCHEME.test(specifier)) return { external: true }

  for (const candidate of candidates(specifier, importer)) {
    if (has(candidate)) return { id: candidate }
  }
  return { missing: true }
}

module.exports.normalize = normalize
module.exports.dirname = dirname
module.exports.sourcesOf = sourcesOf
