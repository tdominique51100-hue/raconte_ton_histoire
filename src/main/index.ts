import { app, BrowserWindow, dialog, ipcMain, Menu, net, protocol, shell } from 'electron'
import { join, normalize, sep } from 'path'
import { pathToFileURL } from 'url'
import { deleteBook, importMany, listBooks, loadBook, saveBook } from './storage'
import { lockNavigation } from './navLock'
import { importRemoteImage, searchImages } from './images'
import { createSpeller } from './spell'
import { checkGrammar } from './grammar'
import { exportPdf, exportPng } from './exporter'
import { openTutorial } from './help'
import { checkForUpdate } from './updates'
import type { Speller } from './spell'
import type { WebImage } from '../shared/ipc'

protocol.registerSchemesAsPrivileged([{ scheme: 'rth', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])

const booksRoot = (): string => process.env.RTH_DATA_DIR ?? join(app.getPath('documents'), 'Raconte ton histoire')

/** Avant de fermer : le rendu enregistre la saisie en cours ; on ferme dès qu'il répond (ou après 3 s au plus). */
function attachCloseGuard(win: BrowserWindow): void {
  let ready = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const finish = (): void => { ready = true; clearTimeout(timer); if (!win.isDestroyed()) win.close() }
  win.on('close', e => {
    if (ready || win.webContents.isDestroyed()) return
    e.preventDefault()
    if (timer) return
    win.webContents.send('app:before-close')
    timer = setTimeout(finish, 3000)
  })
  ipcMain.on('app:close-ready', ev => { if (ev.sender === win.webContents) finish() })
}

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 960, minHeight: 640,
    title: 'Raconte ton histoire', backgroundColor: '#FBF5E9',
    webPreferences: { preload: join(__dirname, '../preload/index.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  })
  win.setMenuBarVisibility(false)
  win.on('page-title-updated', (e) => e.preventDefault())
  attachCloseGuard(win)
  lockNavigation(win.webContents)
  if (process.env.ELECTRON_RENDERER_URL) void win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else void win.loadFile(join(__dirname, '../renderer/index.html'))
  return win
}

if (process.env.RTH_TEST_HOOKS) (globalThis as any).__rth = { exportPdf, exportPng }

const tutorialPath = (): string => (app.isPackaged ? join(process.resourcesPath, 'tutoriel.pdf') : join(app.getAppPath(), 'resources', 'tutoriel.pdf'))

const demoImages = (): WebImage[] => ['#C9503C', '#5E8C61', '#2F4B7C', '#E8A33D', '#7B4B94', '#8B5E3C'].map((c, i) => ({
  thumb: 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="220"><rect width="300" height="220" fill="${c}"/><circle cx="150" cy="100" r="55" fill="#fff" opacity=".35"/></svg>`),
  full: `https://exemple.org/${i}.png`, author: ['Jean Dupont', 'Marie Curie', 'Paul Martin', 'Claire Roy', 'Luc Petit', 'Anne Blanc'][i], license: 'CC BY 4.0', sourceUrl: 'https://exemple.org', provider: 'wikimedia' as const
}))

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
  ipcMain.handle('app:check-update', () => (process.env.RTH_TEST_HOOKS || process.env.RTH_DEMO ? null : checkForUpdate(app.getVersion())))
  ipcMain.handle('app:open-external', (_e, url: string) => { if (/^https:\/\/github\.com\//.test(String(url))) return shell.openExternal(String(url)) })
  ipcMain.handle('help:tutorial', () => openTutorial(tutorialPath(), p => shell.openPath(p)))
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Aide', submenu: [{ label: 'Ouvrir le tutoriel (PDF)', click: () => { void openTutorial(tutorialPath(), p => shell.openPath(p)).catch(e => dialog.showErrorBox('Aide', (e as Error).message)) } }] }
  ]))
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
  ipcMain.handle('images:search', (_e, q: string) => (process.env.RTH_DEMO ? demoImages() : searchImages(String(q))))
  ipcMain.handle('images:import-web', (_e, bookId: string, url: string) => importRemoteImage(booksRoot(), bookId, String(url)))
  ipcMain.handle('images:pick', async (e, bookId: string) => {
    const win = BrowserWindow.fromWebContents(e.sender)!
    const r = await dialog.showOpenDialog(win, {
      title: 'Choisir des photos', properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'] }]
    })
    if (r.canceled) return { srcs: [], errors: [] }
    return importMany(booksRoot(), bookId, r.filePaths)
  })
  ipcMain.handle('images:import-paths', (_e, bookId: string, paths: string[]) => importMany(booksRoot(), bookId, (Array.isArray(paths) ? paths : []).map(String)))
  createWindow()
})
app.on('window-all-closed', () => app.quit())
