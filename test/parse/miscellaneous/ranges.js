const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

function span({ start, end, range, loc }) {
  return [
    start !== undefined && `${start}-${end}`,
    range && `[${range}]`,
    loc &&
      `${loc.start.line}:${loc.start.column}-${loc.end.line}:${loc.end.column}`,
  ]
    .filter(Boolean)
    .join(" ")
}

function outline(node) {
  const children = Object.values(node)
    .flat()
    .filter((child) => typeof child?.type === "string")
  return [`${node.type} ${span(node)}`, ...children.flatMap(outline)]
}

test("parse: {{}} with ranges", () => {
  assert.deepStrictEqual(outline(parse("{{}}", { ranges: true })), [
    "Program 0-4 [0,4]",
    "BlockStatement 0-4 [0,4]",
    "BlockStatement 1-3 [1,3]",
  ])
})

test("parse: if(a)b with ranges", () => {
  assert.deepStrictEqual(outline(parse("if(a)b", { ranges: true })), [
    "Program 0-6 [0,6]",
    "IfStatement 0-6 [0,6]",
    "Identifier 3-4 [3,4]",
    "ExpressionStatement 5-6 [5,6]",
    "Identifier 5-6 [5,6]",
  ])
})

test("parse: ({a:a}=1)() with ranges", () => {
  assert.deepStrictEqual(outline(parse("({a:a}=1)()", { ranges: true })), [
    "Program 0-11 [0,11]",
    "ExpressionStatement 0-11 [0,11]",
    "CallExpression 0-11 [0,11]",
    "AssignmentExpression 1-8 [1,8]",
    "ObjectPattern 1-6 [1,6]",
    "Property 2-5 [2,5]",
    "Identifier 2-3 [2,3]",
    "Identifier 4-5 [4,5]",
    "Literal 7-8 [7,8]",
  ])
})

test("parse: throw x * y with ranges", () => {
  assert.deepStrictEqual(outline(parse("throw x * y", { ranges: true })), [
    "Program 0-11 [0,11]",
    "ThrowStatement 0-11 [0,11]",
    "BinaryExpression 6-11 [6,11]",
    "Identifier 6-7 [6,7]",
    "Identifier 10-11 [10,11]",
  ])
})

test("parse: for ([x.y];;); with ranges", () => {
  assert.deepStrictEqual(outline(parse("for ([x.y];;);", { ranges: true })), [
    "Program 0-14 [0,14]",
    "ForStatement 0-14 [0,14]",
    "ArrayExpression 5-10 [5,10]",
    "MemberExpression 6-9 [6,9]",
    "Identifier 6-7 [6,7]",
    "Identifier 8-9 [8,9]",
    "EmptyStatement 13-14 [13,14]",
  ])
})

test("parse: ([1 || 1].a = 1) with ranges", () => {
  assert.deepStrictEqual(outline(parse("([1 || 1].a = 1)", { ranges: true })), [
    "Program 0-16 [0,16]",
    "ExpressionStatement 0-16 [0,16]",
    "AssignmentExpression 1-15 [1,15]",
    "MemberExpression 1-11 [1,11]",
    "ArrayExpression 1-9 [1,9]",
    "LogicalExpression 2-8 [2,8]",
    "Literal 2-3 [2,3]",
    "Literal 7-8 [7,8]",
    "Identifier 10-11 [10,11]",
    "Literal 14-15 [14,15]",
  ])
})

test("parse: for ( [x][0];;); with ranges and loc", () => {
  assert.deepStrictEqual(
    outline(parse("for (\n[x][0];;);", { ranges: true, loc: true })),
    [
      "Program 0-16 [0,16] 1:0-2:10",
      "ForStatement 0-16 [0,16] 1:0-2:10",
      "MemberExpression 6-12 [6,12] 2:0-2:6",
      "ArrayExpression 6-9 [6,9] 2:0-2:3",
      "Identifier 7-8 [7,8] 2:1-2:2",
      "Literal 10-11 [10,11] 2:4-2:5",
      "EmptyStatement 15-16 [15,16] 2:9-2:10",
    ]
  )
})

test("parse: for ((x)=>{};;); with ranges", () => {
  assert.deepStrictEqual(outline(parse("for ((x)=>{};;);", { ranges: true })), [
    "Program 0-16 [0,16]",
    "ForStatement 0-16 [0,16]",
    "ArrowFunctionExpression 5-12 [5,12]",
    "Identifier 6-7 [6,7]",
    "BlockStatement 10-12 [10,12]",
    "EmptyStatement 15-16 [15,16]",
  ])
})

test("parse: for (/x/g + b;;); with ranges", () => {
  assert.deepStrictEqual(outline(parse("for (/x/g + b;;);", { ranges: true })), [
    "Program 0-17 [0,17]",
    "ForStatement 0-17 [0,17]",
    "BinaryExpression 5-13 [5,13]",
    "Literal 5-9 [5,9]",
    "Identifier 12-13 [12,13]",
    "EmptyStatement 16-17 [16,17]",
  ])
})

test("parse: ({a: 1 || 1}.a = 1) with ranges", () => {
  assert.deepStrictEqual(
    outline(parse("({a: 1 || 1}.a = 1)", { ranges: true })),
    [
      "Program 0-19 [0,19]",
      "ExpressionStatement 0-19 [0,19]",
      "AssignmentExpression 1-18 [1,18]",
      "MemberExpression 1-14 [1,14]",
      "ObjectExpression 1-12 [1,12]",
      "Property 2-11 [2,11]",
      "Identifier 2-3 [2,3]",
      "LogicalExpression 5-11 [5,11]",
      "Literal 5-6 [5,6]",
      "Literal 10-11 [10,11]",
      "Identifier 13-14 [13,14]",
      "Literal 17-18 [17,18]",
    ]
  )
})

test("parse: var x = (new Foo).x; with ranges", () => {
  assert.deepStrictEqual(
    outline(parse("var x = (new Foo).x;", { ranges: true })),
    [
      "Program 0-20 [0,20]",
      "VariableDeclaration 0-20 [0,20]",
      "VariableDeclarator 4-19 [4,19]",
      "Identifier 4-5 [4,5]",
      "MemberExpression 8-19 [8,19]",
      "NewExpression 9-16 [9,16]",
      "Identifier 13-16 [13,16]",
      "Identifier 18-19 [18,19]",
    ]
  )
})

test("parse: for ( let[x] of [[34]] ) {} with ranges", () => {
  assert.deepStrictEqual(
    outline(parse("for ( let[x] of [[34]] ) {}", { ranges: true })),
    [
      "Program 0-27 [0,27]",
      "ForOfStatement 0-27 [0,27]",
      "VariableDeclaration 6-12 [6,12]",
      "VariableDeclarator 9-12 [9,12]",
      "ArrayPattern 9-12 [9,12]",
      "Identifier 10-11 [10,11]",
      "ArrayExpression 16-22 [16,22]",
      "ArrayExpression 17-21 [17,21]",
      "Literal 18-20 [18,20]",
      "BlockStatement 25-27 [25,27]",
    ]
  )
})

test("parse: ({[\"a\"]: [b]} = 1 / (d = (e))) with ranges", () => {
  assert.deepStrictEqual(
    outline(parse("({[\"a\"]: [b]} = 1 / (d = (e)))", { ranges: true })),
    [
      "Program 0-30 [0,30]",
      "ExpressionStatement 0-30 [0,30]",
      "AssignmentExpression 1-29 [1,29]",
      "ObjectPattern 1-13 [1,13]",
      "Property 2-12 [2,12]",
      "Literal 3-6 [3,6]",
      "ArrayPattern 9-12 [9,12]",
      "Identifier 10-11 [10,11]",
      "BinaryExpression 16-29 [16,29]",
      "Literal 16-17 [16,17]",
      "AssignmentExpression 21-28 [21,28]",
      "Identifier 21-22 [21,22]",
      "Identifier 26-27 [26,27]",
    ]
  )
})

test("parse: (x, y = 9, {b}, z = 8, ...a) => {} with ranges and raw", () => {
  assert.deepStrictEqual(
    outline(parse("(x, y = 9, {b}, z = 8, ...a) => {}", { ranges: true, raw: true })),
    [
      "Program 0-34 [0,34]",
      "ExpressionStatement 0-34 [0,34]",
      "ArrowFunctionExpression 0-34 [0,34]",
      "Identifier 1-2 [1,2]",
      "AssignmentPattern 4-9 [4,9]",
      "Identifier 4-5 [4,5]",
      "Literal 8-9 [8,9]",
      "ObjectPattern 11-14 [11,14]",
      "Property 12-13 [12,13]",
      "Identifier 12-13 [12,13]",
      "Identifier 12-13 [12,13]",
      "AssignmentPattern 16-21 [16,21]",
      "Identifier 16-17 [16,17]",
      "Literal 20-21 [20,21]",
      "RestElement 23-27 [23,27]",
      "Identifier 26-27 [26,27]",
      "BlockStatement 32-34 [32,34]",
    ]
  )
})

test("parse: var {x: y, z: { a: b } } = { x: \"3\", z: { a: \"b\" } }; with ranges and raw", () => {
  assert.deepStrictEqual(
    outline(parse("var {x: y, z: { a: b } } = { x: \"3\", z: { a: \"b\" } };", { ranges: true, raw: true })),
    [
      "Program 0-53 [0,53]",
      "VariableDeclaration 0-53 [0,53]",
      "VariableDeclarator 4-52 [4,52]",
      "ObjectPattern 4-24 [4,24]",
      "Property 5-9 [5,9]",
      "Identifier 5-6 [5,6]",
      "Identifier 8-9 [8,9]",
      "Property 11-22 [11,22]",
      "Identifier 11-12 [11,12]",
      "ObjectPattern 14-22 [14,22]",
      "Property 16-20 [16,20]",
      "Identifier 16-17 [16,17]",
      "Identifier 19-20 [19,20]",
      "ObjectExpression 27-52 [27,52]",
      "Property 29-35 [29,35]",
      "Identifier 29-30 [29,30]",
      "Literal 32-35 [32,35]",
      "Property 37-50 [37,50]",
      "Identifier 37-38 [37,38]",
      "ObjectExpression 40-50 [40,50]",
      "Property 42-48 [42,48]",
      "Identifier 42-43 [42,43]",
      "Literal 45-48 [45,48]",
    ]
  )
})

test("parse: try { throw {x:10, z:[\"this is z\"]}; } catch({x, y, z:[z]... with ranges", () => {
  assert.deepStrictEqual(
    outline(parse("try { throw {x:10, z:[\"this is z\"]}; }  catch({x, y, z:[z]}) {x;}", { ranges: true })),
    [
      "Program 0-65 [0,65]",
      "TryStatement 0-65 [0,65]",
      "BlockStatement 4-38 [4,38]",
      "ThrowStatement 6-36 [6,36]",
      "ObjectExpression 12-35 [12,35]",
      "Property 13-17 [13,17]",
      "Identifier 13-14 [13,14]",
      "Literal 15-17 [15,17]",
      "Property 19-34 [19,34]",
      "Identifier 19-20 [19,20]",
      "ArrayExpression 21-34 [21,34]",
      "Literal 22-33 [22,33]",
      "CatchClause 40-65 [40,65]",
      "ObjectPattern 46-59 [46,59]",
      "Property 47-48 [47,48]",
      "Identifier 47-48 [47,48]",
      "Identifier 47-48 [47,48]",
      "Property 50-51 [50,51]",
      "Identifier 50-51 [50,51]",
      "Identifier 50-51 [50,51]",
      "Property 53-58 [53,58]",
      "Identifier 53-54 [53,54]",
      "ArrayPattern 55-58 [55,58]",
      "Identifier 56-57 [56,57]",
      "BlockStatement 61-65 [61,65]",
      "ExpressionStatement 62-64 [62,64]",
      "Identifier 62-63 [62,63]",
    ]
  )
})

test("parse: for (let x in { a: a[i++] = () => eval(\"x\") }) { b[j++] =... with ranges", () => {
  assert.deepStrictEqual(
    outline(parse("for (let x in { a: a[i++] = () => eval(\"x\") }) { b[j++] = () => eval(\"x\"); }", { ranges: true })),
    [
      "Program 0-76 [0,76]",
      "ForInStatement 0-76 [0,76]",
      "BlockStatement 47-76 [47,76]",
      "ExpressionStatement 49-74 [49,74]",
      "AssignmentExpression 49-73 [49,73]",
      "MemberExpression 49-55 [49,55]",
      "Identifier 49-50 [49,50]",
      "UpdateExpression 51-54 [51,54]",
      "Identifier 51-52 [51,52]",
      "ArrowFunctionExpression 58-73 [58,73]",
      "CallExpression 64-73 [64,73]",
      "Identifier 64-68 [64,68]",
      "Literal 69-72 [69,72]",
      "VariableDeclaration 5-10 [5,10]",
      "VariableDeclarator 9-10 [9,10]",
      "Identifier 9-10 [9,10]",
      "ObjectExpression 14-45 [14,45]",
      "Property 16-43 [16,43]",
      "Identifier 16-17 [16,17]",
      "AssignmentExpression 19-43 [19,43]",
      "MemberExpression 19-25 [19,25]",
      "Identifier 19-20 [19,20]",
      "UpdateExpression 21-24 [21,24]",
      "Identifier 21-22 [21,22]",
      "ArrowFunctionExpression 28-43 [28,43]",
      "CallExpression 34-43 [34,43]",
      "Identifier 34-38 [34,38]",
      "Literal 39-42 [39,42]",
    ]
  )
})

test("parse: function z() { for (let c in new.target) for (let o in (-... with ranges", () => {
  assert.deepStrictEqual(
    outline(parse("function z() { for (let c in new.target) for (let o in (--((b)).debugger)) debugger; }", { ranges: true })),
    [
      "Program 0-86 [0,86]",
      "FunctionDeclaration 0-86 [0,86]",
      "Identifier 9-10 [9,10]",
      "BlockStatement 13-86 [13,86]",
      "ForInStatement 15-84 [15,84]",
      "ForInStatement 41-84 [41,84]",
      "DebuggerStatement 75-84 [75,84]",
      "VariableDeclaration 46-51 [46,51]",
      "VariableDeclarator 50-51 [50,51]",
      "Identifier 50-51 [50,51]",
      "UpdateExpression 56-72 [56,72]",
      "MemberExpression 58-72 [58,72]",
      "Identifier 60-61 [60,61]",
      "Identifier 64-72 [64,72]",
      "VariableDeclaration 20-25 [20,25]",
      "VariableDeclarator 24-25 [24,25]",
      "Identifier 24-25 [24,25]",
      "MetaProperty 29-39 [29,39]",
      "Identifier 29-32 [29,32]",
      "Identifier 33-39 [33,39]",
    ]
  )
})

test("parse: if ((b === undefined && c === undefined) || (this.b === u... with ranges", () => {
  assert.deepStrictEqual(
    outline(parse("if ((b === undefined && c === undefined) || (this.b === undefined && this.c === undefined)) {}", { ranges: true })),
    [
      "Program 0-94 [0,94]",
      "IfStatement 0-94 [0,94]",
      "LogicalExpression 4-90 [4,90]",
      "LogicalExpression 5-39 [5,39]",
      "BinaryExpression 5-20 [5,20]",
      "Identifier 5-6 [5,6]",
      "Identifier 11-20 [11,20]",
      "BinaryExpression 24-39 [24,39]",
      "Identifier 24-25 [24,25]",
      "Identifier 30-39 [30,39]",
      "LogicalExpression 45-89 [45,89]",
      "BinaryExpression 45-65 [45,65]",
      "MemberExpression 45-51 [45,51]",
      "ThisExpression 45-49 [45,49]",
      "Identifier 50-51 [50,51]",
      "Identifier 56-65 [56,65]",
      "BinaryExpression 69-89 [69,89]",
      "MemberExpression 69-75 [69,75]",
      "ThisExpression 69-73 [69,73]",
      "Identifier 74-75 [74,75]",
      "Identifier 80-89 [80,89]",
      "BlockStatement 92-94 [92,94]",
    ]
  )
})

test("parse: var probeBefore = function() { return x; }; var probeTest... with ranges", () => {
  assert.deepStrictEqual(
    outline(parse("var probeBefore = function() { return x; };\nvar probeTest, probeIncr, probeBody;\nvar run = true;\nfor (\n    var _ = eval('var x = 1;');\n    run && (probeTest = function() { return x; });\n    probeIncr = function() { return x; }\n  )\n  probeBody = function() { return x; }, run = false;\nvar x = 2;", { ranges: true })),
    [
      "Program 0-294 [0,294]",
      "VariableDeclaration 0-43 [0,43]",
      "VariableDeclarator 4-42 [4,42]",
      "Identifier 4-15 [4,15]",
      "FunctionExpression 18-42 [18,42]",
      "BlockStatement 29-42 [29,42]",
      "ReturnStatement 31-40 [31,40]",
      "Identifier 38-39 [38,39]",
      "VariableDeclaration 44-80 [44,80]",
      "VariableDeclarator 48-57 [48,57]",
      "Identifier 48-57 [48,57]",
      "VariableDeclarator 59-68 [59,68]",
      "Identifier 59-68 [59,68]",
      "VariableDeclarator 70-79 [70,79]",
      "Identifier 70-79 [70,79]",
      "VariableDeclaration 81-96 [81,96]",
      "VariableDeclarator 85-95 [85,95]",
      "Identifier 85-88 [85,88]",
      "Literal 91-95 [91,95]",
      "ForStatement 97-283 [97,283]",
      "VariableDeclaration 107-133 [107,133]",
      "VariableDeclarator 111-133 [111,133]",
      "Identifier 111-112 [111,112]",
      "CallExpression 115-133 [115,133]",
      "Identifier 115-119 [115,119]",
      "Literal 120-132 [120,132]",
      "LogicalExpression 139-184 [139,184]",
      "Identifier 139-142 [139,142]",
      "AssignmentExpression 147-183 [147,183]",
      "Identifier 147-156 [147,156]",
      "FunctionExpression 159-183 [159,183]",
      "BlockStatement 170-183 [170,183]",
      "ReturnStatement 172-181 [172,181]",
      "Identifier 179-180 [179,180]",
      "AssignmentExpression 190-226 [190,226]",
      "Identifier 190-199 [190,199]",
      "FunctionExpression 202-226 [202,226]",
      "BlockStatement 213-226 [213,226]",
      "ReturnStatement 215-224 [215,224]",
      "Identifier 222-223 [222,223]",
      "ExpressionStatement 233-283 [233,283]",
      "SequenceExpression 233-282 [233,282]",
      "AssignmentExpression 233-269 [233,269]",
      "Identifier 233-242 [233,242]",
      "FunctionExpression 245-269 [245,269]",
      "BlockStatement 256-269 [256,269]",
      "ReturnStatement 258-267 [258,267]",
      "Identifier 265-266 [265,266]",
      "AssignmentExpression 271-282 [271,282]",
      "Identifier 271-274 [271,274]",
      "Literal 277-282 [277,282]",
      "VariableDeclaration 284-294 [284,294]",
      "VariableDeclarator 288-293 [288,293]",
      "Identifier 288-289 [288,289]",
      "Literal 292-293 [292,293]",
    ]
  )
})

test("parse: function bind_bindFunction0(fun, thisArg, boundArgs) { re... with ranges and raw", () => {
  assert.deepStrictEqual(
    outline(parse("function bind_bindFunction0(fun, thisArg, boundArgs) {\n  return function bound() {\n      // Ensure we allocate a call-object slot for |boundArgs|, so the\n      // debugger can access this value.\n      if (false) void boundArgs;\n\n      var newTarget;\n      if (_IsConstructing()) {\n          newTarget = new.target;\n          if (newTarget === bound)\n              newTarget = fun;\n          switch (arguments.length) {\n            case 0:\n              return constructContentFunction(fun, newTarget);\n            case 1:\n              return constructContentFunction(fun, newTarget, SPREAD(arguments, 1));\n            case 2:\n              return constructContentFunction(fun, newTarget, SPREAD(arguments, 2));\n            case 3:\n              return constructContentFunction(fun, newTarget, SPREAD(arguments, 3));\n            case 4:\n              return constructContentFunction(fun, newTarget, SPREAD(arguments, 4));\n            case 5:\n              return constructContentFunction(fun, newTarget, SPREAD(arguments, 5));\n            default:\n              var args = FUN_APPLY(bind_mapArguments, null, arguments);\n              return bind_constructFunctionN(fun, newTarget, args);\n          }\n      } else {\n          switch (arguments.length) {\n            case 0:\n              return callContentFunction(fun, thisArg);\n            case 1:\n              return callContentFunction(fun, thisArg, SPREAD(arguments, 1));\n            case 2:\n              return callContentFunction(fun, thisArg, SPREAD(arguments, 2));\n            case 3:\n              return callContentFunction(fun, thisArg, SPREAD(arguments, 3));\n            case 4:\n              return callContentFunction(fun, thisArg, SPREAD(arguments, 4));\n            case 5:\n              return callContentFunction(fun, thisArg, SPREAD(arguments, 5));\n            default:\n              return FUN_APPLY(fun, thisArg, arguments);\n          }\n      }\n  };\n}", { ranges: true, raw: true })),
    [
      "Program 0-1923 [0,1923]",
      "FunctionDeclaration 0-1923 [0,1923]",
      "Identifier 9-27 [9,27]",
      "Identifier 28-31 [28,31]",
      "Identifier 33-40 [33,40]",
      "Identifier 42-51 [42,51]",
      "BlockStatement 53-1923 [53,1923]",
      "ReturnStatement 57-1921 [57,1921]",
      "FunctionExpression 64-1920 [64,1920]",
      "Identifier 73-78 [73,78]",
      "BlockStatement 81-1920 [81,1920]",
      "IfStatement 201-227 [201,227]",
      "Literal 205-210 [205,210]",
      "ExpressionStatement 212-227 [212,227]",
      "UnaryExpression 212-226 [212,226]",
      "Identifier 217-226 [217,226]",
      "VariableDeclaration 235-249 [235,249]",
      "VariableDeclarator 239-248 [239,248]",
      "Identifier 239-248 [239,248]",
      "IfStatement 256-1916 [256,1916]",
      "CallExpression 260-277 [260,277]",
      "Identifier 260-275 [260,275]",
      "BlockStatement 279-1207 [279,1207]",
      "ExpressionStatement 291-314 [291,314]",
      "AssignmentExpression 291-313 [291,313]",
      "Identifier 291-300 [291,300]",
      "MetaProperty 303-313 [303,313]",
      "Identifier 303-306 [303,306]",
      "Identifier 307-313 [307,313]",
      "IfStatement 325-380 [325,380]",
      "BinaryExpression 329-348 [329,348]",
      "Identifier 329-338 [329,338]",
      "Identifier 343-348 [343,348]",
      "ExpressionStatement 364-380 [364,380]",
      "AssignmentExpression 364-379 [364,379]",
      "Identifier 364-373 [364,373]",
      "Identifier 376-379 [376,379]",
      "SwitchStatement 391-1199 [391,1199]",
      "MemberExpression 399-415 [399,415]",
      "Identifier 399-408 [399,408]",
      "Identifier 409-415 [409,415]",
      "SwitchCase 431-501 [431,501]",
      "Literal 436-437 [436,437]",
      "ReturnStatement 453-501 [453,501]",
      "CallExpression 460-500 [460,500]",
      "Identifier 460-484 [460,484]",
      "Identifier 485-488 [485,488]",
      "Identifier 490-499 [490,499]",
      "SwitchCase 514-606 [514,606]",
      "Literal 519-520 [519,520]",
      "ReturnStatement 536-606 [536,606]",
      "CallExpression 543-605 [543,605]",
      "Identifier 543-567 [543,567]",
      "Identifier 568-571 [568,571]",
      "Identifier 573-582 [573,582]",
      "CallExpression 584-604 [584,604]",
      "Identifier 584-590 [584,590]",
      "Identifier 591-600 [591,600]",
      "Literal 602-603 [602,603]",
      "SwitchCase 619-711 [619,711]",
      "Literal 624-625 [624,625]",
      "ReturnStatement 641-711 [641,711]",
      "CallExpression 648-710 [648,710]",
      "Identifier 648-672 [648,672]",
      "Identifier 673-676 [673,676]",
      "Identifier 678-687 [678,687]",
      "CallExpression 689-709 [689,709]",
      "Identifier 689-695 [689,695]",
      "Identifier 696-705 [696,705]",
      "Literal 707-708 [707,708]",
      "SwitchCase 724-816 [724,816]",
      "Literal 729-730 [729,730]",
      "ReturnStatement 746-816 [746,816]",
      "CallExpression 753-815 [753,815]",
      "Identifier 753-777 [753,777]",
      "Identifier 778-781 [778,781]",
      "Identifier 783-792 [783,792]",
      "CallExpression 794-814 [794,814]",
      "Identifier 794-800 [794,800]",
      "Identifier 801-810 [801,810]",
      "Literal 812-813 [812,813]",
      "SwitchCase 829-921 [829,921]",
      "Literal 834-835 [834,835]",
      "ReturnStatement 851-921 [851,921]",
      "CallExpression 858-920 [858,920]",
      "Identifier 858-882 [858,882]",
      "Identifier 883-886 [883,886]",
      "Identifier 888-897 [888,897]",
      "CallExpression 899-919 [899,919]",
      "Identifier 899-905 [899,905]",
      "Identifier 906-915 [906,915]",
      "Literal 917-918 [917,918]",
      "SwitchCase 934-1026 [934,1026]",
      "Literal 939-940 [939,940]",
      "ReturnStatement 956-1026 [956,1026]",
      "CallExpression 963-1025 [963,1025]",
      "Identifier 963-987 [963,987]",
      "Identifier 988-991 [988,991]",
      "Identifier 993-1002 [993,1002]",
      "CallExpression 1004-1024 [1004,1024]",
      "Identifier 1004-1010 [1004,1010]",
      "Identifier 1011-1020 [1011,1020]",
      "Literal 1022-1023 [1022,1023]",
      "SwitchCase 1039-1187 [1039,1187]",
      "VariableDeclaration 1062-1119 [1062,1119]",
      "VariableDeclarator 1066-1118 [1066,1118]",
      "Identifier 1066-1070 [1066,1070]",
      "CallExpression 1073-1118 [1073,1118]",
      "Identifier 1073-1082 [1073,1082]",
      "Identifier 1083-1100 [1083,1100]",
      "Literal 1102-1106 [1102,1106]",
      "Identifier 1108-1117 [1108,1117]",
      "ReturnStatement 1134-1187 [1134,1187]",
      "CallExpression 1141-1186 [1141,1186]",
      "Identifier 1141-1164 [1141,1164]",
      "Identifier 1165-1168 [1165,1168]",
      "Identifier 1170-1179 [1170,1179]",
      "Identifier 1181-1185 [1181,1185]",
      "BlockStatement 1213-1916 [1213,1916]",
      "SwitchStatement 1225-1908 [1225,1908]",
      "MemberExpression 1233-1249 [1233,1249]",
      "Identifier 1233-1242 [1233,1242]",
      "Identifier 1243-1249 [1243,1249]",
      "SwitchCase 1265-1328 [1265,1328]",
      "Literal 1270-1271 [1270,1271]",
      "ReturnStatement 1287-1328 [1287,1328]",
      "CallExpression 1294-1327 [1294,1327]",
      "Identifier 1294-1313 [1294,1313]",
      "Identifier 1314-1317 [1314,1317]",
      "Identifier 1319-1326 [1319,1326]",
      "SwitchCase 1341-1426 [1341,1426]",
      "Literal 1346-1347 [1346,1347]",
      "ReturnStatement 1363-1426 [1363,1426]",
      "CallExpression 1370-1425 [1370,1425]",
      "Identifier 1370-1389 [1370,1389]",
      "Identifier 1390-1393 [1390,1393]",
      "Identifier 1395-1402 [1395,1402]",
      "CallExpression 1404-1424 [1404,1424]",
      "Identifier 1404-1410 [1404,1410]",
      "Identifier 1411-1420 [1411,1420]",
      "Literal 1422-1423 [1422,1423]",
      "SwitchCase 1439-1524 [1439,1524]",
      "Literal 1444-1445 [1444,1445]",
      "ReturnStatement 1461-1524 [1461,1524]",
      "CallExpression 1468-1523 [1468,1523]",
      "Identifier 1468-1487 [1468,1487]",
      "Identifier 1488-1491 [1488,1491]",
      "Identifier 1493-1500 [1493,1500]",
      "CallExpression 1502-1522 [1502,1522]",
      "Identifier 1502-1508 [1502,1508]",
      "Identifier 1509-1518 [1509,1518]",
      "Literal 1520-1521 [1520,1521]",
      "SwitchCase 1537-1622 [1537,1622]",
      "Literal 1542-1543 [1542,1543]",
      "ReturnStatement 1559-1622 [1559,1622]",
      "CallExpression 1566-1621 [1566,1621]",
      "Identifier 1566-1585 [1566,1585]",
      "Identifier 1586-1589 [1586,1589]",
      "Identifier 1591-1598 [1591,1598]",
      "CallExpression 1600-1620 [1600,1620]",
      "Identifier 1600-1606 [1600,1606]",
      "Identifier 1607-1616 [1607,1616]",
      "Literal 1618-1619 [1618,1619]",
      "SwitchCase 1635-1720 [1635,1720]",
      "Literal 1640-1641 [1640,1641]",
      "ReturnStatement 1657-1720 [1657,1720]",
      "CallExpression 1664-1719 [1664,1719]",
      "Identifier 1664-1683 [1664,1683]",
      "Identifier 1684-1687 [1684,1687]",
      "Identifier 1689-1696 [1689,1696]",
      "CallExpression 1698-1718 [1698,1718]",
      "Identifier 1698-1704 [1698,1704]",
      "Identifier 1705-1714 [1705,1714]",
      "Literal 1716-1717 [1716,1717]",
      "SwitchCase 1733-1818 [1733,1818]",
      "Literal 1738-1739 [1738,1739]",
      "ReturnStatement 1755-1818 [1755,1818]",
      "CallExpression 1762-1817 [1762,1817]",
      "Identifier 1762-1781 [1762,1781]",
      "Identifier 1782-1785 [1782,1785]",
      "Identifier 1787-1794 [1787,1794]",
      "CallExpression 1796-1816 [1796,1816]",
      "Identifier 1796-1802 [1796,1802]",
      "Identifier 1803-1812 [1803,1812]",
      "Literal 1814-1815 [1814,1815]",
      "SwitchCase 1831-1896 [1831,1896]",
      "ReturnStatement 1854-1896 [1854,1896]",
      "CallExpression 1861-1895 [1861,1895]",
      "Identifier 1861-1870 [1861,1870]",
      "Identifier 1871-1874 [1871,1874]",
      "Identifier 1876-1883 [1876,1883]",
      "Identifier 1885-1894 [1885,1894]",
    ]
  )
})

test("parse: rejects let", () => {
  assert.throws(() => parse("let"), {
    name: "SyntaxError",
    message: "[1:0-1:3]: `let` declaration not allowed here and `let` cannot be a regular var name in strict mode",
  })
})
