const walk = require('../walk')
const equal = require('../equal')
const TYPES = require('../../types.json')
const query = require('../query')
const collectFromSpacing = require('./collectFromSpacing')
const typeKeptInSpacing = require('./typeKeptInSpacing')

function isTypeSelector (selector) {
  return TYPES.includes(selector)
}

function isWildcardSelector (selector) {
  return selector === '*'
}

function isQuerySelector (selector) {
  return typeof selector === 'string'
}

function findInSpacing (tree, type, selector) {
  const nodes = collectFromSpacing(tree, type)
  if (selector === type) return nodes
  if (isQuerySelector(selector)) return nodes.filter((node) => query(node, selector).length > 0)
  return nodes.filter((node) => equal(node, selector))
}

function findByType (tree, selector) {
  return findByComparison(tree, { type: selector })
}

function findByWildcard (tree) {
  const nodes = []
  walk(tree, (node) => {
    nodes.push(node)
  })
  return nodes
}

function findByQuery (tree, selector) {
  return query(tree, selector)
}

function findByComparison (tree, selector) {
  const nodes = []
  walk(tree, (node) => {
    if (equal(node, selector)) {
      nodes.push(node)
    }
  })
  return nodes
}

module.exports = function find (tree, selector) {
  const type = typeKeptInSpacing(selector)
  if (type) {
    return findInSpacing(tree, type, selector)
  }
  if (isTypeSelector(selector)) {
    return findByType(tree, selector)
  }
  if (isWildcardSelector(selector)) {
    return findByWildcard(tree)
  }
  if (isQuerySelector(selector)) {
    return findByQuery(tree, selector)
  }
  return findByComparison(tree, selector)
}
