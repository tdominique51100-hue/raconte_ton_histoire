import { create } from 'zustand'
import type { Element } from '../../shared/model'

type Ui = {
  pageIndex: number; selectedId: string | null; editingId: string | null; zoom: number; clipboard: Element | null; notice: string
  setNotice: (m: string) => void
  setPage: (i: number) => void
  select: (id: string | null) => void
  edit: (id: string | null) => void
  setZoom: (z: number) => void
  copy: (e: Element | null) => void
}

export const useUi = create<Ui>(set => ({
  pageIndex: 0, selectedId: null, editingId: null, zoom: 1, clipboard: null, notice: '',
  setNotice: m => set({ notice: m }),
  setPage: i => set({ pageIndex: i, selectedId: null, editingId: null }),
  select: id => set({ selectedId: id, editingId: null }),
  edit: id => set({ editingId: id, selectedId: id }),
  setZoom: z => set({ zoom: Math.min(2, Math.max(0.3, Math.round(z * 100) / 100)) }),
  copy: e => set({ clipboard: e })
}))
