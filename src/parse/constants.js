const Context = {
  None: 0,
  Strict: 1 << 0,
  Module: 1 << 1,
  InSwitch: 1 << 2,
  InGlobal: 1 << 3,
  InClass: 1 << 4,
  AllowRegExp: 1 << 5,
  TaggedTemplate: 1 << 6,
  InIteration: 1 << 7,
  SuperProperty: 1 << 8,
  SuperCall: 1 << 9,
  InYieldContext: 1 << 10,
  InAwaitContext: 1 << 11,
  InReturnContext: 1 << 12,
  InArgumentList: 1 << 13,
  InConstructor: 1 << 14,
  InMethodOrFunction: 1 << 15,
  AllowNewTarget: 1 << 16,
  DisallowIn: 1 << 17,
  AllowEscapedKeyword: 1 << 18,
  InStaticBlock: 1 << 19,
  InJSXTag: 1 << 20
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
BindingKind.FunctionStatement = 1 << 7
BindingKind.CatchPattern = 1 << 8
BindingKind.CatchIdentifier = 1 << 9
BindingKind.Async = 1 << 10
BindingKind.Generator = 1 << 10
BindingKind.AsyncFunctionLexical = BindingKind.Async | BindingKind.FunctionLexical
BindingKind.GeneratorFunctionLexical = BindingKind.Generator | BindingKind.FunctionLexical
BindingKind.AsyncGeneratorFunctionLexical = BindingKind.Async | BindingKind.Generator | BindingKind.FunctionLexical
BindingKind.CatchIdentifierOrPattern = BindingKind.CatchIdentifier | BindingKind.CatchPattern
BindingKind.LexicalOrFunction = BindingKind.Variable | BindingKind.FunctionLexical
BindingKind.LexicalBinding = BindingKind.Let | BindingKind.Const | BindingKind.FunctionLexical | BindingKind.FunctionStatement | BindingKind.Class

const Origin = {
  None: 0,
  Statement: 1 << 0,
  BlockStatement: 1 << 1,
  TopLevel: 1 << 2,
  Declaration: 1 << 3,
  Arrow: 1 << 4,
  ForStatement: 1 << 5,
  Export: 1 << 6
}

const AssignmentTargetKind = {
  None: 0,
  Simple: 1 << 0,
  Invalid: 1 << 1,
  WebCompat: 1 << 2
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
  Octal: 1 << 6,
  NonSimpleParameterList: 1 << 7,
  HasStrictReserved: 1 << 8,
  StrictEvalArguments: 1 << 9,
  DisallowCall: 1 << 10,
  HasOptionalChaining: 1 << 11,
  EightAndNine: 1 << 12,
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
