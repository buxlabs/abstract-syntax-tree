const base64Characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const valuesPerCharacter = 32

module.exports = function encodeNumber (number) {
  let remaining = number < 0 ? -number * 2 + 1 : number * 2
  let encoded = ''
  do {
    let characterValue = remaining % valuesPerCharacter
    remaining = Math.floor(remaining / valuesPerCharacter)
    if (remaining > 0) characterValue += valuesPerCharacter
    encoded += base64Characters[characterValue]
  } while (remaining > 0)
  return encoded
}
