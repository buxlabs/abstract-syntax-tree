const test = require('node:test')
const assert = require('node:assert')
const { readFileSync } = require('node:fs')
const { dirname, resolve } = require('node:path')
const vm = require('node:vm')

function loadWithoutNode (entry) {
  const context = vm.createContext({})
  const cache = new Map()
  const load = (path) => {
    if (cache.has(path)) return cache.get(path).exports
    const module = { exports: {} }
    cache.set(path, module)
    const source = readFileSync(path, 'utf8')
    if (path.endsWith('.json')) {
      module.exports = vm.runInContext(`(${source})`, context)
      return module.exports
    }
    const factory = vm.runInContext(`(function (module, exports, require) {\n${source}\n})`, context)
    factory(module, module.exports, (specifier) => {
      assert(specifier.startsWith('.'), `${path} requires ${specifier}`)
      return load(require.resolve(resolve(dirname(path), specifier)))
    })
    return module.exports
  }
  return load(entry)
}

const AbstractSyntaxTree = loadWithoutNode(require.resolve('..'))
const { parse, generate, find, rename, bundle, serialize, template } = AbstractSyntaxTree

test('browser: parses, searches, renames and generates without Node', () => {
  const tree = parse('const answer = 42')
  assert.equal(find(tree, 'Identifier[name="answer"]').length, 1)
  rename(tree, 'answer', 'result')
  assert.equal(generate(tree), 'const result = 42;\n')
})

test('browser: bundles modules held in memory without Node', () => {
  const tree = bundle('import a from "./a.js"; a()', {
    entry: '/main.js',
    modules: { '/a.js': 'export default () => 1' },
    resolve: () => '/a.js'
  })
  assert.equal(generate(tree), 'const a_default = () => 1;\na_default();\n')
})

test('browser: serializes without Node', () => {
  const expression = parse('({ a: [1] })').body[0].expression
  assert.equal(JSON.stringify(serialize(expression)), '{"a":[1]}')
})

test('browser: turns values into nodes without Node', () => {
  const values = [42, null, true, [1, 2], { a: 1 }, /x/, new Date(0), new Map([[1, 2]]), new Set([1]), new Uint8Array([1])]
  for (const value of values) {
    assert(template(value).type, `${value}`)
  }
})
