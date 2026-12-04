module.exports = class Module {
  constructor (id, tree) {
    this.id = id
    this.tree = tree
    this.dependencies = []
    this.imports = []
    this.exports = []
    this.commonjs = false
  }

  get external () {
    return this.dependencies.filter((dependency) => dependency.external)
  }
}
