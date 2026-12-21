import type { Book } from './model'

export type WebImage = { thumb: string; full: string; author: string; license: string; sourceUrl: string; provider: 'wikimedia' | 'openverse' }

export type SpellError = { start: number; end: number; word: string }
export type GrammarIssue = { offset: number; length: number; message: string; replacements: string[] }

export type BookSummary = { id: string; title: string; updatedAt: number; damaged?: string }
export type PhotoImport = { srcs: string[]; errors: string[] }

export type ExportOutcome = { path: string; files?: string[]; warnings: string[] } | null

export interface Api {
  listBooks(): Promise<BookSummary[]>
  loadBook(id: string): Promise<Book>
  saveBook(book: Book): Promise<void>
  deleteBook(id: string): Promise<void>
  pickImages(bookId: string): Promise<PhotoImport>
  importPhotos(bookId: string, paths: string[]): Promise<PhotoImport>
  pathForFile(file: File): string
  openTutorial(): Promise<void>
  checkUpdate(): Promise<{ version: string; url: string } | null>
  openExternal(url: string): Promise<void>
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
