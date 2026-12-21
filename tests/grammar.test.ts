import { describe, it, expect, vi } from 'vitest'
import { checkGrammar, chunkText } from '../src/main/grammar'

const lt = (matches: unknown[] = [], status = 200): Response =>
  new Response(JSON.stringify({ matches }), { status, headers: { 'content-type': 'application/json' } })
const match = (offset: number, length: number) => ({ message: 'Accord incorrect', offset, length, replacements: [{ value: 'vont' }, { value: 'va' }] })

describe('grammaire LanguageTool', () => {
  it('mappe offset, message et remplacements', async () => {
    const f = vi.fn(async () => lt([match(3, 2)])) as any
    const r = await checkGrammar('Ils va bien.', f)
    expect(r).toEqual([{ offset: 3, length: 2, message: 'Accord incorrect', replacements: ['vont', 'va'] }])
  })
  it('envoie un POST formulaire en français sans les fautes de frappe', async () => {
    const f = vi.fn(async () => lt()) as any
    await checkGrammar('Bonjour à tous', f)
    const [url, init] = f.mock.calls[0]
    expect(String(url)).toBe('https://api.languagetool.org/v2/check')
    expect(init.method).toBe('POST')
    const body = String(init.body)
    expect(body).toContain('language=fr')
    expect(body).toContain('text=Bonjour')
    expect(body).toContain('disabledCategories=TYPOS')
  })
  it('429 → message français', async () => {
    const f = vi.fn(async () => lt([], 429)) as any
    await expect(checkGrammar('Bonjour', f)).rejects.toThrow('Correcteur de grammaire indisponible.')
  })
  it('réseau coupé → même message', async () => {
    const f = vi.fn(async () => { throw new Error('offline') }) as any
    await expect(checkGrammar('Bonjour', f)).rejects.toThrow('Correcteur de grammaire indisponible.')
  })
  it('texte vide ou espaces → aucun appel', async () => {
    const f = vi.fn() as any
    expect(await checkGrammar('  \n ', f)).toEqual([])
    expect(f).not.toHaveBeenCalled()
  })
  it('texte de 40 000 caractères → 3 appels, offsets recalés', async () => {
    const f = vi.fn(async () => lt([match(0, 3)])) as any
    const text = 'Bonjour mamie. '.repeat(2667)
    const r = await checkGrammar(text, f)
    expect(f).toHaveBeenCalledTimes(3)
    expect(r).toHaveLength(3)
    const starts = chunkText(text, 15000).map(c => c.start)
    expect(r.map(m => m.offset)).toEqual(starts)
  })
})

describe('découpage', () => {
  it('les morceaux recollés redonnent le texte, aucun ne dépasse la limite', () => {
    const text = ('Une phrase assez longue pour remplir. ' + 'x'.repeat(50) + '\n').repeat(500)
    const chunks = chunkText(text, 1000)
    expect(chunks.map(c => c.text).join('')).toBe(text)
    expect(Math.max(...chunks.map(c => c.text.length))).toBeLessThanOrEqual(1000)
    chunks.forEach(c => expect(text.slice(c.start, c.start + c.text.length)).toBe(c.text))
  })
  it('un seul mot géant est coupé de force', () => {
    const chunks = chunkText('a'.repeat(2500), 1000)
    expect(chunks).toHaveLength(3)
  })
})
