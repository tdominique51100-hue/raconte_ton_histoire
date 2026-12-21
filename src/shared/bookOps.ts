import type { Book, Element, Format, Page } from './model'
import { pageSize } from './geometry'
import { defaultTextStyle } from './model'

const uid = (): string => globalThis.crypto.randomUUID()

export function newPage(): Page {
  return { id: uid(), background: { kind: 'color', color: '#FFFDF8' }, margin: 40, elements: [] }
}

export function newBook(title: string): Book {
  return {
    version: 1, id: uid(), title, format: 'A5',
    cover: {
      shape: 'rounded', color: '#8B5E3C', pattern: 'aucun', title, subtitle: '', author: '',
      titleStyle: { ...defaultTextStyle(), fontSize: 40, color: '#FBF5E9', align: 'center', bold: true }
    },
    pages: [newPage()], userDictionary: [], grammarConsent: false
  }
}

export function addPage(b: Book, index?: number): Book {
  const pages = [...b.pages]
  pages.splice(index ?? pages.length, 0, newPage())
  return { ...b, pages }
}

export const removePage = (b: Book, pageId: string): Book => ({ ...b, pages: b.pages.filter(p => p.id !== pageId) })

export function movePage(b: Book, from: number, to: number): Book {
  const pages = [...b.pages]
  const [p] = pages.splice(from, 1)
  pages.splice(to, 0, p)
  return { ...b, pages }
}

const mapPage = (b: Book, pageId: string, fn: (p: Page) => Page): Book =>
  ({ ...b, pages: b.pages.map(p => (p.id === pageId ? fn(p) : p)) })

export const addElement = (b: Book, pageId: string, el: Element): Book =>
  mapPage(b, pageId, p => ({ ...p, elements: [...p.elements, el] }))

export const updateElement = (b: Book, pageId: string, elId: string, patch: Partial<Element>): Book =>
  mapPage(b, pageId, p => ({ ...p, elements: p.elements.map(e => (e.id === elId ? ({ ...e, ...patch } as Element) : e)) }))

export const removeElement = (b: Book, pageId: string, elId: string): Book =>
  mapPage(b, pageId, p => ({ ...p, elements: p.elements.filter(e => e.id !== elId) }))

export function bringToFront(b: Book, pageId: string, elId: string): Book {
  const page = b.pages.find(p => p.id === pageId)
  const max = Math.max(0, ...(page?.elements.map(e => e.z) ?? []))
  return updateElement(b, pageId, elId, { z: max + 1 })
}

/** Change le format du livre en remettant tout le contenu à l'échelle (proportions conservées, contenu centré). */
export function changeFormat(b: Book, format: Format): Book {
  if (b.format === format) return b
  const from = pageSize(b.format), to = pageSize(format)
  const k = Math.min(to.w / from.w, to.h / from.h)
  const dx = (to.w - from.w * k) / 2, dy = (to.h - from.h * k) / 2
  const r = (n: number): number => Math.round(n * 100) / 100
  const scale = (e: Element): Element => {
    const base = { ...e, x: r(dx + e.x * k), y: r(dy + e.y * k), w: r(e.w * k), h: r(e.h * k) }
    if (base.type === 'text') {
      const st = base.style
      return { ...base, style: { ...st, fontSize: r(st.fontSize * k), letterSpacing: r(st.letterSpacing * k),
        shadow: st.shadow && { ...st.shadow, x: r(st.shadow.x * k), y: r(st.shadow.y * k), blur: r(st.shadow.blur * k) },
        stroke: st.stroke && { ...st.stroke, width: r(st.stroke.width * k) } } }
    }
    if (base.type === 'image') return { ...base, border: { ...base.border, width: r(base.border.width * k) } }
    return { ...base, strokeWidth: r(base.strokeWidth * k) }
  }
  return { ...b, format, pages: b.pages.map(p => ({ ...p, margin: r(p.margin * k), elements: p.elements.map(scale) })) }
}
