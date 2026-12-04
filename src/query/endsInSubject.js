module.exports = function endsInSubject (selector) {
  return Boolean(selector.subject || (selector.right && selector.right.subject))
}
