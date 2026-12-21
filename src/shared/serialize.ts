import type { Book } from './model'

export class BookFormatError extends Error {
  constructor(message: string) { super(message); this.name = 'BookFormatError' }
}

export const serializeBook = (b: Book): string => JSON.stringify(b, null, 2)

export function parseBook(json: string): Book {
  let data: unknown
  try { data = JSON.parse(json) } catch { throw new BookFormatError('Le fichier du livre est illisible.') }
  const b = data as Partial<Book> | null
  if (!b || typeof b !== 'object' || b.version !== 1) throw new BookFormatError('Ce livre a été créé avec une version inconnue du logiciel.')
  if (!Array.isArray(b.pages) || !b.cover || typeof b.id !== 'string' || !b.pages.every(p => p && Array.isArray((p as { elements?: unknown }).elements))) throw new BookFormatError('Le fichier du livre est incomplet.')
  return b as Book
}
