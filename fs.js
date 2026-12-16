const fs = require('node:fs')
const { isBuiltin } = require('node:module')
const path = require('node:path')
const { sourcesOf } = require('./src/graph/resolve')

const EXTENSIONS = ['', '.js', '.mjs', '.ts', '.tsx', '.mts', '.cts']
const INDEXES = ['index.js', 'index.mjs', 'index.ts', 'index.tsx']

function file (id) {
  try {
    return fs.statSync(id).isFile()
  } catch (error) {
    return false
  }
}

function real (id) {
  try {
    return fs.realpathSync(id)
  } catch (error) {
    return id
  }
}

function candidates (id) {
  const result = []
  for (const extension of EXTENSIONS) result.push(id + extension)
  for (const index of INDEXES) result.push(path.join(id, index))
  result.push(...sourcesOf(id))
  return result
}

function modules (id) {
  try {
    return fs.readFileSync(id, 'utf8')
  } catch (error) {
    return undefined
  }
}

function bare (specifier) {
  return !specifier.startsWith('.') && !path.isAbsolute(specifier)
}

function installed (specifier, importer) {
  try {
    return require.resolve(specifier, { paths: [path.dirname(path.resolve(importer))] })
  } catch (error) {
    return undefined
  }
}

function resolver ({ packages = false } = {}) {
  return function resolve (specifier, importer) {
    if (bare(specifier)) {
      if (!packages) return null
      if (specifier.startsWith('node:') || isBuiltin(specifier)) return null
      const id = installed(specifier, importer)
      return id === undefined ? undefined : real(id)
    }
    const base = path.resolve(path.dirname(importer), specifier)
    for (const candidate of candidates(base)) {
      if (file(candidate)) return real(candidate)
    }
    return undefined
  }
}

module.exports = { modules, resolve: resolver(), resolver }
