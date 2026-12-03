const parse = require('../parse')

// Completes a namespace with what packages provide, which is only known once
// they have loaded. As in the real thing a name the modules declare wins, a
// default is never forwarded, and a name the packages disagree on is left out.
const MERGE = `(target, ...packages) => {
  for (const source of packages) {
    for (const name of Object.keys(source)) {
      if (name === 'default' || name in target) continue
      if (packages.some((other) => name in other && other[name] !== source[name])) continue
      Object.defineProperty(target, name, { enumerable: true, get: () => source[name] })
    }
  }
  return Object.freeze(target)
}`

function freeze (object) {
  return {
    type: 'CallExpression',
    optional: false,
    callee: {
      type: 'MemberExpression',
      computed: false,
      optional: false,
      object: { type: 'Identifier', name: 'Object' },
      property: { type: 'Identifier', name: 'freeze' }
    },
    arguments: [object]
  }
}

function merge (object, packages) {
  return {
    type: 'CallExpression',
    optional: false,
    callee: parse(MERGE).body[0].expression,
    arguments: [object, ...packages.map((name) => ({ type: 'Identifier', name }))]
  }
}

function key (exported) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(exported)
    ? { type: 'Identifier', name: exported }
    : { type: 'Literal', value: exported }
}

function getter (exported, local) {
  return {
    type: 'Property',
    kind: 'get',
    computed: false,
    shorthand: false,
    method: false,
    key: key(exported),
    value: {
      type: 'FunctionExpression',
      id: null,
      params: [],
      generator: false,
      async: false,
      body: {
        type: 'BlockStatement',
        body: [{ type: 'ReturnStatement', argument: { type: 'Identifier', name: local } }]
      }
    }
  }
}

// A namespace object has to stay live, so every name is a getter rather than a
// snapshot, and it is frozen with a null prototype to match the real thing.
// `packages` are the namespaces of the packages forwarded with a star.
module.exports = function namespace (name, entries, packages = []) {
  const properties = [
    {
      type: 'Property',
      kind: 'init',
      computed: false,
      shorthand: false,
      method: false,
      key: { type: 'Identifier', name: '__proto__' },
      value: { type: 'Literal', value: null }
    }
  ]
  for (const entry of entries) {
    properties.push(getter(entry.exported, entry.local))
  }
  const object = { type: 'ObjectExpression', properties }
  return {
    type: 'VariableDeclaration',
    kind: 'const',
    declarations: [
      {
        type: 'VariableDeclarator',
        id: { type: 'Identifier', name },
        init: packages.length === 0 ? freeze(object) : merge(object, packages)
      }
    ]
  }
}
