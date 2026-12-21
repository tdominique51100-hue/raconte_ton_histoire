import type { Book, Element, Format, ImageElement, TextElement, TextStyle } from './model'
import { defaultTextStyle } from './model'
import { pageSize } from './geometry'

export type Layout = { id: string; name: string; build: (f: Format, margin?: number) => Element[] }

const uid = (): string => crypto.randomUUID()

const text = (x: number, y: number, w: number, h: number, t: string, style: Partial<TextStyle> = {}, z = 1): TextElement =>
  ({ id: uid(), type: 'text', x, y, w, h, rotation: 0, z, text: t, style: { ...defaultTextStyle(), ...style } })
const image = (x: number, y: number, w: number, h: number, o: Partial<ImageElement> = {}, z = 0): ImageElement =>
  ({ id: uid(), type: 'image', src: '', frame: 'rect', border: { width: 0, color: '#FFFFFF' }, filter: { grayscale: 0, sepia: 0, brightness: 1 }, x, y, w, h, rotation: 0, z, ...o })

export const layouts: Layout[] = [
  { id: 'texte', name: 'Texte seul', build: (f, M = 40) => { const { w, h } = pageSize(f); return [text(M, M, w - 2 * M, h - 2 * M, 'Écrivez ici…')] } },
  { id: 'photo-texte', name: 'Photo et texte', build: (f, M = 40) => { const { w, h } = pageSize(f); const ih = Math.round(h * 0.45); return [image(M, M, w - 2 * M, ih), text(M, M + ih + 24, w - 2 * M, h - ih - 2 * M - 24, 'Racontez ce moment…')] } },
  { id: 'deux-photos', name: 'Deux photos', build: (f, M = 40) => { const { w, h } = pageSize(f); const iw = Math.round((w - 3 * M) / 2); const ih = Math.round(h * 0.38); return [image(M, M, iw, ih), image(2 * M + iw, M, iw, ih), text(M, M + ih + 24, w - 2 * M, h - ih - 2 * M - 24, 'Légende ou souvenir…')] } },
  { id: 'collage', name: 'Collage de 4 photos', build: (f, M = 40) => { const { w, h } = pageSize(f); const iw = Math.round((w - 3 * M) / 2); const ih = Math.round((h - 120 - 3 * M) / 2); return [text(M, M, w - 2 * M, 60, 'Titre du collage', { align: 'center', fontSize: 28, bold: true, fontFamily: 'Playfair Display' }), image(M, 120, iw, ih), image(2 * M + iw, 120, iw, ih), image(M, 120 + ih + M, iw, ih), image(2 * M + iw, 120 + ih + M, iw, ih)] } },
  { id: 'citation', name: 'Citation', build: (f, M = 40) => { const { w, h } = pageSize(f); return [text(M * 1.5, h * 0.3, w - 3 * M, h * 0.4, '« Une phrase qui compte pour moi… »', { align: 'center', italic: true, fontSize: 30, fontFamily: 'Playfair Display', lineHeight: 1.6 })] } },
  { id: 'titre-chapitre', name: 'Titre de chapitre', build: (f, M = 40) => { const { w, h } = pageSize(f); return [text(M, h * 0.32, w - 2 * M, 120, 'Titre du chapitre', { align: 'center', fontSize: 40, bold: true, fontFamily: 'Playfair Display', color: '#8B5E3C' }), text(M * 2, h * 0.32 + 130, w - 4 * M, 60, 'Quelques mots pour introduire', { align: 'center', italic: true, fontSize: 20, color: '#7A6554' })] } },
  { id: 'polaroids', name: 'Polaroïds', build: (f, M = 40) => { const { w, h } = pageSize(f); const s = Math.round(Math.min(w * 0.55, 280)); return [image(M, M, s, s, { frame: 'polaroid', rotation: -6 }), image(w - M - s, Math.round(h * 0.28), s, s, { frame: 'polaroid', rotation: 5 }, 1), image(M + 20, Math.round(h * 0.56), s, s, { frame: 'polaroid', rotation: -3 }, 2)] } },
  { id: 'pleine-page', name: 'Photo pleine page', build: (f, M = 40) => { const { w, h } = pageSize(f); return [image(0, 0, w, h)] } },
  { id: 'photo-ronde', name: 'Portrait et texte', build: (f, M = 40) => { const { w, h } = pageSize(f); const s = Math.round(Math.min(w * 0.5, 260)); return [image(Math.round((w - s) / 2), M, s, s, { frame: 'round', border: { width: 6, color: '#8B5E3C' } }), text(M, M + s + 30, w - 2 * M, h - s - 2 * M - 30, 'Qui est cette personne ?', { align: 'center' })] } }
]

/** Remplit les cases de la nouvelle mise en page avec les textes/photos existants (dans l'ordre) ; rien n'est perdu. */
export function applyLayout(book: Book, pageId: string, layoutId: string): Book {
  const layout = layouts.find(l => l.id === layoutId)
  if (!layout) return book
  return {
    ...book,
    pages: book.pages.map(p => {
      if (p.id !== pageId) return p
      const olds = [...p.elements].sort((a, b) => a.z - b.z)
      const oldTexts = olds.filter((e): e is TextElement => e.type === 'text')
      const oldImgs = olds.filter((e): e is ImageElement => e.type === 'image')
      const others = olds.filter(e => e.type === 'shape')
      const next = layout.build(book.format, p.margin).map((slot): Element => {
        if (slot.type === 'text') { const o = oldTexts.shift(); return o ? { ...slot, text: o.text, style: { ...slot.style, ...o.style, align: slot.style.align, fontSize: slot.style.fontSize } } : slot }
        if (slot.type === 'image') { const o = oldImgs.shift(); return o ? { ...slot, src: o.src, credit: o.credit, filter: o.filter } : slot }
        return slot
      })
      const z0 = Math.max(0, ...next.map(e => e.z)) + 1
      const leftovers = [...oldTexts, ...oldImgs, ...others].map((e, i) => ({ ...e, z: z0 + i }))
      return { ...p, elements: [...next, ...leftovers] }
    })
  }
}
