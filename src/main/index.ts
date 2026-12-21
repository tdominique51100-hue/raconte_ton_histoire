import { app, BrowserWindow, dialog, ipcMain, net, protocol } from 'electron'
import { join, normalize, sep } from 'path'
import { pathToFileURL } from 'url'
import { deleteBook, importImage, listBooks, loadBook, saveBook } from './storage'
import { importRemoteImage, searchImages } from './images'
import { createSpeller } from './spell'
import { checkGrammar } from './grammar'
import { exportPdf, exportPng } from './exporter'
import type { Speller } from './spell'

protocol.registerSchemesAsPrivileged([{ scheme: 'rth', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])

const booksRoot = (): string => process.env.RTH_DATA_DIR ?? join(app.getPath('documents'), 'Raconte ton histoire')

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 640,
    title: 'Raconte ton histoire', backgroundColor: '#FBF5E9',
    webPreferences: { preload: join(__dirname, '../preload/index.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  })
  win.setMenuBarVisibility(false)
  win.on('page-title-updated', (e) => e.preventDefault())
  if (process.env.ELECTRON_RENDERER_URL) void win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else void win.loadFile(join(__dirname, '../renderer/index.html'))
  return win
}

if (process.env.RTH_TEST_HOOKS) (globalThis as any).__rth = { exportPdf, exportPng }

const fileName = (t: string): string => t.replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'Mon livre'

let speller: Promise<Speller> | null = null
const getSpeller = (): Promise<Speller> => (speller ??= createSpeller([]))

app.whenReady().then(() => {
  // rth://book/<id>/<chemin relatif> → fichier du livre (protégé contre ../)
  protocol.handle('rth', req => {
    const u = new URL(req.url)
    const parts = decodeURIComponent(u.pathname).split('/').filter(Boolean)
    const file = normalize(join(booksRoot(), ...parts))
    if (!file.startsWith(booksRoot() + sep)) return new Response('Interdit', { status: 403 })
    return net.fetch(pathToFileURL(file).toString())
  })
  ipcMain.handle('books:list', () => listBooks(booksRoot()))
  ipcMain.handle('books:load', (_e, id: string) => loadBook(booksRoot(), id))
  ipcMain.handle('books:save', (_e, b) => saveBook(booksRoot(), b))
  ipcMain.handle('books:delete', (_e, id: string) => deleteBook(booksRoot(), id))
  ipcMain.handle('spell:check', async (_e, text: string, words: string[]) => { const sp = await getSpeller(); words.forEach(w => sp.add(w)); return sp.check(String(text)) })
  ipcMain.handle('export:pdf', async (e, id: string) => {
    const book = await loadBook(booksRoot(), id)
    const win = BrowserWindow.fromWebContents(e.sender)!
    const r = await dialog.showSaveDialog(win, { title: 'Enregistrer le livre en PDF', defaultPath: `${fileName(book.title)}.pdf`, filters: [{ name: 'Livre PDF', extensions: ['pdf'] }] })
    if (r.canceled || !r.filePath) return null
    const { warnings } = await exportPdf(book, booksRoot(), r.filePath)
    return { path: r.filePath, warnings }
  })
  ipcMain.handle('export:png', async (e, id: string) => {
    const book = await loadBook(booksRoot(), id)
    const win = BrowserWindow.fromWebContents(e.sender)!
    const r = await dialog.showOpenDialog(win, { title: 'Choisir le dossier où enregistrer les images', properties: ['openDirectory', 'createDirectory'] })
    if (r.canceled || !r.filePaths[0]) return null
    const out = join(r.filePaths[0], `${fileName(book.title)} (images)`)
    const { files, warnings } = await exportPng(book, booksRoot(), out)
    return { path: out, files, warnings }
  })
  ipcMain.handle('grammar:check', (_e, text: string) => checkGrammar(String(text)))
  ipcMain.handle('spell:suggest', async (_e, w: string) => (await getSpeller()).suggest(String(w)))
  ipcMain.handle('images:search', (_e, q: string) => searchImages(String(q)))
  ipcMain.handle('images:import-web', (_e, bookId: string, url: string) => importRemoteImage(booksRoot(), bookId, String(url)))
  ipcMain.handle('images:pick', async (e, bookId: string) => {
    const win = BrowserWindow.fromWebContents(e.sender)!
    const r = await dialog.showOpenDialog(win, {
      title: 'Choisir des photos', properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'] }]
    })
    if (r.canceled) return []
    return Promise.all(r.filePaths.map(f => importImage(booksRoot(), bookId, f)))
  })
  createWindow()
})
app.on('window-all-closed', () => app.quit())
