import type { Book } from './model'

export type WebImage = { thumb: string; full: string; author: string; license: string; sourceUrl: string; provider: 'wikimedia' | 'openverse' }

export interface Api {
  listBooks(): Promise<{ id: string; title: string; updatedAt: number }[]>
  loadBook(id: string): Promise<Book>
  saveBook(book: Book): Promise<void>
  deleteBook(id: string): Promise<void>
  pickImages(bookId: string): Promise<string[]>
  searchImages(query: string): Promise<WebImage[]>
  importWebImage(bookId: string, fullUrl: string): Promise<string>
}
declare global { interface Window { api: Api } }
