import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createBookStore } from '../src/renderer/store/useBook'
import { newBook } from '../src/shared/bookOps'
import type { Book } from '../src/shared/model'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })
const title = (t: string) => (b: Book): Book => ({ ...b, title: t })

describe('historique regroupé (curseurs)', () => {
  it('100 changements rapides de la même clé = une seule étape annulable', () => {
    const s = createBookStore(async () => {})
    s.getState().open(newBook('A'))
    for (let i = 0; i < 100; i++) s.getState().apply(title('v' + i), 'taille')
    s.getState().undo()
    expect(s.getState().book!.title).toBe('A')
  })
  it('des clés différentes restent des étapes séparées', () => {
    const s = createBookStore(async () => {})
    s.getState().open(newBook('A'))
    s.getState().apply(title('B'), 'x'); s.getState().apply(title('C'), 'y')
    s.getState().undo()
    expect(s.getState().book!.title).toBe('B')
  })
  it('la même clé après une pause redevient une nouvelle étape', () => {
    const s = createBookStore(async () => {})
    s.getState().open(newBook('A'))
    s.getState().apply(title('B'), 'x')
    vi.advanceTimersByTime(2000)
    s.getState().apply(title('C'), 'x')
    s.getState().undo()
    expect(s.getState().book!.title).toBe('B')
  })
  it('sans clé, chaque changement est une étape', () => {
    const s = createBookStore(async () => {})
    s.getState().open(newBook('A'))
    s.getState().apply(title('B')); s.getState().apply(title('C'))
    s.getState().undo()
    expect(s.getState().book!.title).toBe('B')
  })
})

describe('enregistrement automatique', () => {
  it('applyLive (saisie, glisser) déclenche aussi l\'enregistrement', async () => {
    const save = vi.fn(async (_b: Book) => {})
    const s = createBookStore(save)
    s.getState().open(newBook('A'))
    s.getState().begin(); s.getState().applyLive(title('B'))
    expect(s.getState().dirty).toBe(true)
    await vi.advanceTimersByTimeAsync(1100)
    expect(save).toHaveBeenCalledTimes(1)
    expect(save.mock.calls[0][0].title).toBe('B')
    expect(s.getState().dirty).toBe(false)
  })
  it('une modification faite pendant un enregistrement est enregistrée ensuite', async () => {
    const saved: string[] = []
    let release!: () => void
    const save = vi.fn((b: Book) => new Promise<void>(res => { release = () => { saved.push(b.title); res() } }))
    const s = createBookStore(save)
    s.getState().open(newBook('v0'))
    s.getState().apply(title('v1'))
    const p = s.getState().flush()
    s.getState().apply(title('v2'))      // pendant l'enregistrement de v1
    release(); await vi.advanceTimersByTimeAsync(0)
    release(); await p
    expect(saved).toEqual(['v1', 'v2'])
    expect(s.getState().dirty).toBe(false)
  })
  it('deux enregistrements ne tournent jamais en même temps', async () => {
    let running = 0, max = 0
    const save = vi.fn(async () => { running++; max = Math.max(max, running); await new Promise(r => setTimeout(r, 50)); running-- })
    const s = createBookStore(save)
    s.getState().open(newBook('A')); s.getState().apply(title('B'))
    const a = s.getState().flush(), b = s.getState().flush()
    await vi.advanceTimersByTimeAsync(500)
    await Promise.all([a, b])
    expect(max).toBe(1)
  })
  it('un échec est signalé puis réessayé automatiquement', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('disque plein')).mockResolvedValue(undefined)
    const s = createBookStore(save)
    s.getState().open(newBook('A')); s.getState().apply(title('B'))
    await vi.advanceTimersByTimeAsync(1100)
    expect(s.getState().saveError).toMatch(/enregistr/i)
    expect(s.getState().dirty).toBe(true)
    await vi.advanceTimersByTimeAsync(6000)
    expect(save).toHaveBeenCalledTimes(2)
    expect(s.getState().saveError).toBeNull()
    expect(s.getState().dirty).toBe(false)
  })
})
