import type { GrammarIssue } from '../shared/ipc'

type F = typeof fetch
const ENDPOINT = 'https://api.languagetool.org/v2/check'
const MAX_CHUNK = 15000
const UNAVAILABLE = 'Correcteur de grammaire indisponible.'

/** Découpe sans rien perdre : coupe de préférence après un saut de ligne ou une fin de phrase. */
export function chunkText(text: string, max = MAX_CHUNK): { start: number; text: string }[] {
  const out: { start: number; text: string }[] = []
  let pos = 0
  while (pos < text.length) {
    let end = Math.min(pos + max, text.length)
    if (end < text.length) {
      const slice = text.slice(pos, end)
      const cut = Math.max(slice.lastIndexOf('\n'), slice.lastIndexOf('. '))
      if (cut > max / 2) end = pos + cut + (slice[cut] === '\n' ? 1 : 2)
    }
    out.push({ start: pos, text: text.slice(pos, end) })
    pos = end
  }
  return out
}

export async function checkGrammar(text: string, f: F = fetch): Promise<GrammarIssue[]> {
  if (!text.trim()) return []
  const issues: GrammarIssue[] = []
  for (const chunk of chunkText(text)) {
    if (!chunk.text.trim()) continue
    let res: Response
    try {
      res = await f(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({ text: chunk.text, language: 'fr', disabledCategories: 'TYPOS' }).toString(),
        signal: AbortSignal.timeout(20000)
      })
    } catch { throw new Error(UNAVAILABLE) }
    if (!res.ok) throw new Error(UNAVAILABLE)
    const data = (await res.json()) as { matches?: { message: string; offset: number; length: number; replacements?: { value: string }[] }[] }
    for (const m of data.matches ?? []) {
      issues.push({ offset: chunk.start + m.offset, length: m.length, message: m.message, replacements: (m.replacements ?? []).map(r => r.value) })
    }
  }
  return issues
}
