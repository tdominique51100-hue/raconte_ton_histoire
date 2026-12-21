import type { Book, Element, Page } from './model'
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
