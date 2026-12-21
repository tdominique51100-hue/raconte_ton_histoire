import type { Book } from './model'

export type WebImage = { thumb: string; full: string; author: string; license: string; sourceUrl: string; provider: 'wikimedia' | 'openverse' }

export type SpellError = { start: number; end: number; word: string }
export type GrammarIssue = { offset: number; length: number; message: string; replacements: string[] }

export type ExportOutcome = { path: string; files?: string[]; warnings: string[] } | null

export interface Api {
  listBooks(): Promise<{ id: string; title: string; updatedAt: number }[]>
  loadBook(id: string): Promise<Book>
  saveBook(book: Book): Promise<void>
  deleteBook(id: string): Promise<void>
  pickImages(bookId: string): Promise<string[]>
  openTutorial(): Promise<void>
  exportPdf(bookId: string): Promise<ExportOutcome>
  exportPng(bookId: string): Promise<ExportOutcome>
  spellCheck(text: string, userWords: string[]): Promise<SpellError[]>
  spellSuggest(word: string): Promise<string[]>
  grammarCheck(text: string): Promise<GrammarIssue[]>
  searchImages(query: string): Promise<WebImage[]>
  importWebImage(bookId: string, fullUrl: string): Promise<string>
  onBeforeClose(cb: () => void): void
  closeReady(): void
}
declare global { interface Window { api: Api } }
