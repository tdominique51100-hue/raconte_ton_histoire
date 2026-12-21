import type { Book } from './model'

export interface Api {
  listBooks(): Promise<{ id: string; title: string; updatedAt: number }[]>
  loadBook(id: string): Promise<Book>
  saveBook(book: Book): Promise<void>
  deleteBook(id: string): Promise<void>
  pickImages(bookId: string): Promise<string[]>
}
declare global { interface Window { api: Api } }
