import { BrowserWindow, app } from 'electron'
import { promises as fs, existsSync, readdirSync } from 'fs'
import { join } from 'path'
import { pathToFileURL } from 'url'
import type { Book } from '../shared/model'
import { pageSize } from '../shared/geometry'
import { renderBookToHtml } from '../shared/render'

export type ExportResult = { warnings: string[] }
export type PngResult = ExportResult & { files: string[] }

const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="150"><rect width="200" height="150" fill="#E8DCC6"/><text x="100" y="80" font-family="sans-serif" font-size="14" fill="#7A6554" text-anchor="middle">Image manquante</text></svg>')

/** Remplace les photos introuvables par un rectangle et liste les avertissements. */
function withPlaceholders(book: Book, root: string): { book: Book; warnings: string[] } {
  const warnings: string[] = []
  const check = (src: string): string => {
    if (/^(https?:|data:|rth:|file:)/.test(src) || existsSync(join(root, book.id, src))) return src
    warnings.push(`Image introuvable : ${src}`)
    return PLACEHOLDER
  }
  return {
    warnings,
    book: {
      ...book,
      cover: book.cover.image ? { ...book.cover, image: check(book.cover.image) } : book.cover,
      pages: book.pages.map(p => ({ ...p, elements: p.elements.map(e => (e.type === 'image' ? { ...e, src: check(e.src) } : e)) }))
    }
  }
}

/** Feuilles de style de l'interface (contiennent les polices embarquées) pour que l'export utilise les mêmes polices. */
function styleLinks(): string {
  const dir = join(__dirname, '../renderer/assets')
  if (!existsSync(dir)) return ''
  return readdirSync(dir).filter(f => f.endsWith('.css'))
    .map(f => `<link rel="stylesheet" href="${pathToFileURL(join(dir, f)).toString()}">`).join('')
}

async function withWindow<T>(book: Book, root: string, only: number | undefined, w: number, h: number, zoom: number,
  fn: (win: BrowserWindow) => Promise<T>): Promise<T> {
  const win = new BrowserWindow({ show: false, width: Math.round(w * zoom), height: Math.round(h * zoom), useContentSize: true,
    webPreferences: { sandbox: true, contextIsolation: true, backgroundThrottling: false } })
  const tmp = join(app.getPath('temp'), `rth-export-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}.html`)
  try {
    const html = renderBookToHtml(book, `rth://book/${book.id}/`, only)
      .replace('</head>', `${styleLinks()}<style>body{background:#fff}</style></head>`)
    await fs.writeFile(tmp, html, 'utf8')
    await win.loadFile(tmp)
    if (zoom !== 1) win.webContents.setZoomFactor(zoom)
    await win.webContents.executeJavaScript('document.fonts.ready.then(() => new Promise(r => setTimeout(r, 150)))')
    await win.webContents.executeJavaScript('Promise.all([...document.images].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r })))')
    return await fn(win)
  } finally {
    win.destroy()
    await fs.rm(tmp, { force: true })
  }
}

export async function exportPdf(book: Book, root: string, outPath: string): Promise<ExportResult> {
  const { book: safe, warnings } = withPlaceholders(book, root)
  const { w, h } = pageSize(safe.format)
  const data = await withWindow(safe, root, undefined, w, h, 1, win =>
    win.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true, margins: { top: 0, bottom: 0, left: 0, right: 0 } }))
  await fs.writeFile(outPath, data)
  return { warnings }
}

export async function exportPng(book: Book, root: string, outDir: string): Promise<PngResult> {
  const { book: safe, warnings } = withPlaceholders(book, root)
  const { w, h } = pageSize(safe.format)
  await fs.mkdir(outDir, { recursive: true })
  const files: string[] = []
  for (let i = 0; i <= safe.pages.length; i++) {
    const file = join(outDir, i === 0 ? '00-couverture.png' : `${String(i).padStart(2, '0')}-page.png`)
    const png = await withWindow(safe, root, i, w, h, 2, async win => (await win.webContents.capturePage()).toPNG())
    await fs.writeFile(file, png)
    files.push(file)
  }
  return { warnings, files }
}
