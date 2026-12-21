import type { Book, Background } from '../shared/model'
import { newBook } from '../shared/bookOps'

export type Template = { id: string; name: string; swatch: string; make: (title: string) => Book }

function styled(title: string, o: { cover: string; shape: Book['cover']['shape']; pattern: string; font: string; titleColor: string; bg: Background }): Book {
  const b = newBook(title)
  return {
    ...b,
    cover: { ...b.cover, color: o.cover, shape: o.shape, pattern: o.pattern, titleStyle: { ...b.cover.titleStyle, fontFamily: o.font, color: o.titleColor } },
    pages: b.pages.map(p => ({ ...p, background: o.bg }))
  }
}

export const templates: Template[] = [
  { id: 'chaleureux', name: 'Chaleureux', swatch: '#8B5E3C',
    make: t => styled(t, { cover: '#8B5E3C', shape: 'rounded', pattern: 'toile', font: 'Lora', titleColor: '#FBF5E9', bg: { kind: 'color', color: '#FFFDF8' } }) },
  { id: 'vintage', name: 'Vintage', swatch: '#4F6D5B',
    make: t => styled(t, { cover: '#4F6D5B', shape: 'arch', pattern: 'fleurs', font: 'Playfair Display', titleColor: '#F3E6C4', bg: { kind: 'pattern', pattern: 'papier', color: '#F1E4C8' } }) },
  { id: 'moderne', name: 'Moderne', swatch: '#2F4B7C',
    make: t => styled(t, { cover: '#2F4B7C', shape: 'rect', pattern: 'aucun', font: 'Montserrat', titleColor: '#FFFFFF', bg: { kind: 'color', color: '#FFFFFF' } }) }
]
