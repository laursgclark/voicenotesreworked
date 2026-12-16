const prohibitedWords = [
  'kys',
  'keys'
]

const prohibitedPhrases = [
  'i will kill you',
  'you should die',
  'go kill yourself',
  'i am going to hurt you',
  'you deserve to be hurt',
  'nobody wants you here',
  'people like you do not belong here',
  'you should be attacked',
  'i will find you and hurt you',
  'you deserve to be harassed'
]

// Normalize text before checking it
function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function containsProhibitedWords(message) {
  const text = normalizeText(message)

  const containsWord = prohibitedWords.some(word => {
    const normalizedWord = normalizeText(word)
    const escaped = normalizedWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(`\\b${escaped}\\b`, 'i')

    return pattern.test(text)
  })

  const containsPhrase = prohibitedPhrases.some(phrase => {
    const normalizedPhrase = normalizeText(phrase)
    const escaped = normalizedPhrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(`\\b${escaped}\\b`, 'i')

    return pattern.test(text)
  })

  return containsWord || containsPhrase
}

module.exports = containsProhibitedWords