const Context = {
  InSwitch: 1 << 0,
  InGlobal: 1 << 1,
  InClass: 1 << 2,
  AllowRegExp: 1 << 3,
  TaggedTemplate: 1 << 4,
  InIteration: 1 << 5,
  SuperProperty: 1 << 6,
  SuperCall: 1 << 7,
  InYieldContext: 1 << 8,
  InAwaitContext: 1 << 9,
  InReturnContext: 1 << 10,
  InArgumentList: 1 << 11,
  InConstructor: 1 << 12,
  InMethodOrFunction: 1 << 13,
  AllowNewTarget: 1 << 14,
  DisallowIn: 1 << 15,
  AllowEscapedKeyword: 1 << 16,
  InStaticBlock: 1 << 17,
  InJSXTag: 1 << 18
}

const PropertyKind = {}
PropertyKind.None = 0
PropertyKind.Method = 1 << 0
PropertyKind.Computed = 1 << 1
PropertyKind.Shorthand = 1 << 2
PropertyKind.Generator = 1 << 3
PropertyKind.Async = 1 << 4
PropertyKind.Static = 1 << 5
PropertyKind.Constructor = 1 << 6
PropertyKind.ClassField = 1 << 7
PropertyKind.Getter = 1 << 8
PropertyKind.Setter = 1 << 9
PropertyKind.Accessor = 1 << 10
PropertyKind.Extends = 1 << 11
PropertyKind.Literal = 1 << 12
PropertyKind.PrivateField = 1 << 13
PropertyKind.GetSet = PropertyKind.Getter | PropertyKind.Setter

const BindingKind = {}
BindingKind.None = 0
BindingKind.ArgumentList = 1 << 0
BindingKind.Empty = 1 << 1
BindingKind.Variable = 1 << 2
BindingKind.Let = 1 << 3
BindingKind.Const = 1 << 4
BindingKind.Class = 1 << 5
BindingKind.FunctionLexical = 1 << 6
BindingKind.CatchPattern = 1 << 8
BindingKind.CatchIdentifier = 1 << 9
BindingKind.Async = 1 << 10
BindingKind.Generator = 1 << 10
BindingKind.AsyncFunctionLexical = BindingKind.Async | BindingKind.FunctionLexical
BindingKind.GeneratorFunctionLexical = BindingKind.Generator | BindingKind.FunctionLexical
BindingKind.AsyncGeneratorFunctionLexical = BindingKind.Async | BindingKind.Generator | BindingKind.FunctionLexical
BindingKind.CatchIdentifierOrPattern = BindingKind.CatchIdentifier | BindingKind.CatchPattern
BindingKind.LexicalBinding = BindingKind.Let | BindingKind.Const | BindingKind.FunctionLexical | BindingKind.Class

const Origin = {
  None: 0,
  Statement: 1 << 0,
  TopLevel: 1 << 2,
  Declaration: 1 << 3,
  Arrow: 1 << 4,
  ForStatement: 1 << 5,
  Export: 1 << 6
}

const AssignmentTargetKind = {
  None: 0,
  Simple: 1 << 0,
  Invalid: 1 << 1
}

const DestructuringKind = {
  None: 0,
  HasToDestruct: 1 << 3,

  CannotDestruct: 1 << 4,

  Assignable: 1 << 5,

  SeenProto: 1 << 6,
  Await: 1 << 7,
  Yield: 1 << 8
}

const Flags = {
  None: 0,
  NewLine: 1 << 0,
  HasConstructor: 1 << 5,
  NonSimpleParameterList: 1 << 7,
  HasStrictReserved: 1 << 8,
  StrictEvalArguments: 1 << 9,
  DisallowCall: 1 << 10,
  HasOptionalChaining: 1 << 11,
  DisallowInvoke: 1 << 13,
  DisallowContinuation: 1 << 14
}

const HoistedClassFlags = {
  None: 0,
  Hoisted: 1 << 0,
  Export: 1 << 1
}

const HoistedFunctionFlags = {
  None: 0,
  Hoisted: 1 << 0,
  Export: 1 << 1
}

module.exports = {
  Context,
  PropertyKind,
  BindingKind,
  Origin,
  AssignmentTargetKind,
  DestructuringKind,
  Flags,
  HoistedClassFlags,
  HoistedFunctionFlags
}
