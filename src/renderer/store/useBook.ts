import { create } from 'zustand'
import type { Book } from '../../shared/model'

const HISTORY = 50
const AUTOSAVE_MS = 1000

export function createBookStore(save: (b: Book) => Promise<void>) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let snapshot: Book | null = null
  return create<{
    book: Book | null; past: Book[]; future: Book[]; dirty: boolean
    open: (b: Book) => void
    apply: (fn: (b: Book) => Book) => void
    undo: () => void
    redo: () => void
    begin: () => void
    applyLive: (fn: (b: Book) => Book) => void
    commit: () => void
    flush: () => Promise<void>
  }>((set, get) => {
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(() => { void get().flush() }, AUTOSAVE_MS)
    }
    return {
      book: null, past: [], future: [], dirty: false,
      open: b => set({ book: b, past: [], future: [], dirty: false }),
      apply: fn => {
        const cur = get().book
        if (!cur) return
        set({ book: fn(cur), past: [...get().past, cur].slice(-HISTORY), future: [], dirty: true })
        schedule()
      },
      undo: () => {
        const { past, book, future } = get()
        if (!past.length || !book) return
        set({ book: past[past.length - 1], past: past.slice(0, -1), future: [book, ...future], dirty: true })
        schedule()
      },
      redo: () => {
        const { past, book, future } = get()
        if (!future.length || !book) return
        set({ book: future[0], future: future.slice(1), past: [...past, book], dirty: true })
        schedule()
      },
      begin: () => { snapshot = get().book },
      applyLive: fn => { const cur = get().book; if (cur) set({ book: fn(cur) }) },
      commit: () => {
        const cur = get().book
        if (snapshot && cur && cur !== snapshot) {
          set({ past: [...get().past, snapshot].slice(-HISTORY), future: [], dirty: true })
          schedule()
        }
        snapshot = null
      },
      flush: async () => {
        clearTimeout(timer)
        const b = get().book
        if (b && get().dirty) { await save(b); set({ dirty: false }) }
      }
    }
  })
}

export const useBook = createBookStore(b => window.api.saveBook(b))
