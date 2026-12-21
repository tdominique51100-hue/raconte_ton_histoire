import { create } from 'zustand'
import type { Book } from '../../shared/model'

const HISTORY = 50
const AUTOSAVE_MS = 1000
const RETRY_MS = 5000
const MERGE_MS = 600

export function createBookStore(save: (b: Book) => Promise<void>) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let snapshot: Book | null = null
  let inflight: Promise<void> | null = null
  let lastKey: string | undefined
  let lastKeyAt = 0
  return create<{
    book: Book | null; past: Book[]; future: Book[]; dirty: boolean; saveError: string | null
    open: (b: Book) => void
    apply: (fn: (b: Book) => Book, mergeKey?: string) => void
    undo: () => void
    redo: () => void
    begin: () => void
    applyLive: (fn: (b: Book) => Book) => void
    commit: () => void
    flush: () => Promise<void>
  }>((set, get) => {
    const schedule = (ms = AUTOSAVE_MS) => {
      clearTimeout(timer)
      timer = setTimeout(() => { void get().flush() }, ms)
    }
    return {
      book: null, past: [], future: [], dirty: false, saveError: null,
      open: b => { lastKey = undefined; set({ book: b, past: [], future: [], dirty: false, saveError: null }) },
      apply: (fn, mergeKey) => {
        const cur = get().book
        if (!cur) return
        const now = Date.now()
        const merge = mergeKey !== undefined && mergeKey === lastKey && now - lastKeyAt < MERGE_MS && get().past.length > 0
        lastKey = mergeKey
        lastKeyAt = now
        set({
          book: fn(cur),
          past: merge ? get().past : [...get().past, cur].slice(-HISTORY),
          future: [], dirty: true
        })
        schedule()
      },
      undo: () => {
        const { past, book, future } = get()
        if (!past.length || !book) return
        lastKey = undefined
        set({ book: past[past.length - 1], past: past.slice(0, -1), future: [book, ...future], dirty: true })
        schedule()
      },
      redo: () => {
        const { past, book, future } = get()
        if (!future.length || !book) return
        lastKey = undefined
        set({ book: future[0], future: future.slice(1), past: [...past, book], dirty: true })
        schedule()
      },
      begin: () => { snapshot = get().book },
      applyLive: fn => {
        const cur = get().book
        if (!cur) return
        set({ book: fn(cur), dirty: true })
        schedule()
      },
      commit: () => {
        const cur = get().book
        if (snapshot && cur && cur !== snapshot) {
          lastKey = undefined
          set({ past: [...get().past, snapshot].slice(-HISTORY), future: [], dirty: true })
          schedule()
        }
        snapshot = null
      },
      flush: () => {
        clearTimeout(timer)
        if (inflight) return inflight
        inflight = (async () => {
          try {
            while (get().dirty && get().book) {
              const b = get().book!
              try {
                await save(b)
              } catch {
                set({ saveError: "L'enregistrement a échoué. Nouvel essai dans quelques secondes…" })
                schedule(RETRY_MS)
                return
              }
              set(get().book === b ? { dirty: false, saveError: null } : { saveError: null })
            }
          } finally { inflight = null }
        })()
        return inflight
      }
    }
  })
}

export const useBook = createBookStore(b => window.api.saveBook(b))
