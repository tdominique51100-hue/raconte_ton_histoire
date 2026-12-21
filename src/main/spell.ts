import nspell from 'nspell'
import dictionary from 'dictionary-fr'

export type SpellError = { start: number; end: number; word: string }
export type Speller = {
  check(text: string): SpellError[]
  suggest(word: string): string[]
  add(word: string): void
}

const WORD = /\p{L}[\p{L}'’-]*/gu

export async function createSpeller(userWords: string[]): Promise<Speller> {
  const dict = nspell(dictionary)
  userWords.forEach(w => dict.add(w))
  const norm = (w: string): string => w.replace(/’/g, "'")

  const ok = (word: string): boolean => {
    const w = norm(word)
    if (w.length < 2 || dict.correct(w)) return true
    // élisions et mots composés : chaque morceau doit être correct (« l'école », « êtes-vous »)
    const parts = w.split(/['-]/).filter(p => p.length > 0)
    return parts.length > 1 && parts.every(p => p.length < 2 || dict.correct(p) || dict.correct(p[0].toUpperCase() + p.slice(1).toLowerCase()))
  }

  return {
    check(text) {
      const errors: SpellError[] = []
      for (const m of text.matchAll(WORD)) {
        const start = m.index!, word = m[0], end = start + word.length
        if (/\d/.test(text[start - 1] ?? '') || /\d/.test(text[end] ?? '')) continue // « 2ème », « 3h »
        const trimmed = word.replace(/['’-]+$/, '')
        if (!ok(trimmed)) errors.push({ start, end: start + trimmed.length, word: trimmed })
      }
      return errors
    },
    suggest: word => dict.suggest(norm(word)).slice(0, 6),
    add: word => { dict.add(word) }
  }
}
