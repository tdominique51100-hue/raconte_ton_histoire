import { existsSync } from 'fs'
import { join } from 'path'
import type { Book } from '../shared/model'

const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150"><rect width="200" height="150" fill="#E8DCC6"/><text x="100" y="80" font-family="sans-serif" font-size="14" fill="#7A6554" text-anchor="middle">Image manquante</text></svg>')

/** Remplace les photos introuvables par un rectangle et liste les avertissements. */
export function withPlaceholders(book: Book, root: string): { book: Book; warnings: string[] } {
  const warnings: string[] = []
  const check = (src: string, where?: string): string => {
    if (!src) {
      warnings.push(`Photo non choisie (${where ?? 'couverture'})`)
      return PLACEHOLDER
    }
    if (/^(https?:|data:|rth:|file:)/.test(src) || existsSync(join(root, book.id, src))) return src
    warnings.push(`Image introuvable : ${src}`)
    return PLACEHOLDER
  }
  return {
    warnings,
    book: {
      ...book,
      cover: book.cover.image ? { ...book.cover, image: check(book.cover.image) } : book.cover,
      pages: book.pages.map((p, i) => ({ ...p, elements: p.elements.map(e => (e.type === 'image' ? { ...e, src: check(e.src, `page ${i + 1}`) } : e)) }))
    }
  }
}

