const rewrite = require("./traverse/replace")

function adapt(method) {
  if (!method) return
  return (node, parent) => {
    const replacement = method(node, parent)
    if (replacement === null) return []
    return replacement || undefined
  }
}

module.exports = function replace(tree, options) {
  const enter = typeof options === "function" ? options : options.enter
  const leave = options && options.leave
  return rewrite(tree, { enter: adapt(enter), leave: adapt(leave) })
}
