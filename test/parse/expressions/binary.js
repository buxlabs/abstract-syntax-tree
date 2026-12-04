const test = require("node:test")
const assert = require("node:assert")
const { parse } = require("../../..")

test("parse: -(x ** y)", () => {
  assert.deepStrictEqual(parse("-(x ** y)").body, [
    {
      type: "ExpressionStatement",
      expression: {
        type: "UnaryExpression",
        operator: "-",
        argument: {
          type: "BinaryExpression",
          left: { type: "Identifier", name: "x" },
          right: { type: "Identifier", name: "y" },
          operator: "**",
        },
        prefix: true,
      },
    },
  ])
})

test("parse: a=b+=c-=d**=e*=f/=g%=h<<=i>>=j>>>=k&=l^=m|=n", () => {
  assert.deepStrictEqual(
    parse("a=b+=c-=d**=e*=f/=g%=h<<=i>>=j>>>=k&=l^=m|=n").body,
    [
      {
        type: "ExpressionStatement",
        expression: {
          type: "AssignmentExpression",
          left: { type: "Identifier", name: "a" },
          operator: "=",
          right: {
            type: "AssignmentExpression",
            left: { type: "Identifier", name: "b" },
            operator: "+=",
            right: {
              type: "AssignmentExpression",
              left: { type: "Identifier", name: "c" },
              operator: "-=",
              right: {
                type: "AssignmentExpression",
                left: { type: "Identifier", name: "d" },
                operator: "**=",
                right: {
                  type: "AssignmentExpression",
                  left: { type: "Identifier", name: "e" },
                  operator: "*=",
                  right: {
                    type: "AssignmentExpression",
                    left: { type: "Identifier", name: "f" },
                    operator: "/=",
                    right: {
                      type: "AssignmentExpression",
                      left: { type: "Identifier", name: "g" },
                      operator: "%=",
                      right: {
                        type: "AssignmentExpression",
                        left: { type: "Identifier", name: "h" },
                        operator: "<<=",
                        right: {
                          type: "AssignmentExpression",
                          left: { type: "Identifier", name: "i" },
                          operator: ">>=",
                          right: {
                            type: "AssignmentExpression",
                            left: { type: "Identifier", name: "j" },
                            operator: ">>>=",
                            right: {
                              type: "AssignmentExpression",
                              left: { type: "Identifier", name: "k" },
                              operator: "&=",
                              right: {
                                type: "AssignmentExpression",
                                left: { type: "Identifier", name: "l" },
                                operator: "^=",
                                right: {
                                  type: "AssignmentExpression",
                                  left: { type: "Identifier", name: "m" },
                                  operator: "|=",
                                  right: { type: "Identifier", name: "n" },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    ]
  )
})
