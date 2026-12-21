import { promises as fs } from 'fs'
import { join, extname, basename } from 'path'
import type { Book } from '../shared/model'
import type { BookSummary, PhotoImport } from '../shared/ipc'
import { parseBook, serializeBook, BookFormatError } from '../shared/serialize'

const MAX_IMAGE = 40 * 1024 * 1024
const safeId = (id: string): string => {
  if (!/^[A-Za-z0-9-]+$/.test(id)) throw new Error('Identifiant de livre invalide.')
  return id
}
const dir = (root: string, id: string): string => join(root, safeId(id))

export async function listBooks(root: string): Promise<BookSummary[]> {
  let names: string[] = []
  try { names = await fs.readdir(root) } catch { return [] }
  const out: BookSummary[] = []
  for (const id of names) {
    const base = join(root, id, 'book.json')
    // quel fichier existe réellement ? (le principal, ou seulement la copie de secours)
    let file = ''
    for (const f of [base, base + '.bak']) { try { await fs.stat(f); file = f; break } catch { /* absent */ } }
    if (!file) continue // dossier étranger : ignoré
    try {
      const b = await loadBook(root, id)
      out.push({ id, title: b.title, updatedAt: (await fs.stat(file)).mtimeMs })
    } catch (e) {
      let updatedAt = 0
      try { updatedAt = (await fs.stat(file)).mtimeMs } catch { /* ignoré */ }
      out.push({ id, title: id, updatedAt, damaged: (e as Error).message || 'Le fichier du livre est illisible.' })
    }
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function loadBook(root: string, id: string): Promise<Book> {
  const file = join(dir(root, id), 'book.json')
  try { return parseBook(await fs.readFile(file, 'utf8')) }
  catch (err) {
    try { return parseBook(await fs.readFile(file + '.bak', 'utf8')) }
    catch { throw err instanceof BookFormatError ? err : new BookFormatError('Le fichier du livre est illisible.') }
  }
}

export async function saveBook(root: string, book: Book): Promise<void> {
  const d = dir(root, book.id)
  await fs.mkdir(join(d, 'images'), { recursive: true })
  const file = join(d, 'book.json')
  try { await fs.copyFile(file, file + '.bak') } catch { /* premier enregistrement */ }
  const tmp = file + '.tmp'
  await fs.writeFile(tmp, serializeBook(book), 'utf8')
  await fs.rename(tmp, file)
}

export async function deleteBook(root: string, id: string): Promise<void> {
  await fs.rm(dir(root, id), { recursive: true, force: true })
}

function sniffExt(buf: Buffer): string | null {
  if (buf.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return '.png'
  if (buf[0] === 0xff && buf[1] === 0xd8) return '.jpg'
  if (buf.subarray(0, 3).toString() === 'GIF') return '.gif'
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return '.webp'
  if (buf.subarray(0, 2).toString() === 'BM') return '.bmp'
  return null
}

export async function importImage(root: string, bookId: string, srcPath: string): Promise<string> {
  const st = await fs.stat(srcPath)
  if (st.size > MAX_IMAGE) throw new Error('Cette image est trop volumineuse (40 Mo maximum).')
  const buf = await fs.readFile(srcPath)
  const ext = sniffExt(buf)
  if (!ext) throw new Error('Ce fichier n\'est pas une image reconnue (PNG, JPEG, GIF, WEBP, BMP).')
  const base = basename(srcPath, extname(srcPath)).replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 40) || 'image'
  const name = `${base}-${Date.now().toString(36)}${ext}`
  const imgDir = join(dir(root, bookId), 'images')
  await fs.mkdir(imgDir, { recursive: true })
  await fs.writeFile(join(imgDir, name), buf)
  return `images/${name}`
}

/** Importe plusieurs photos : celles qui marchent sont gardées, les autres sont expliquées en français. */
export async function importMany(root: string, bookId: string, paths: string[]): Promise<PhotoImport> {
  const res = await Promise.allSettled(paths.map(p => importImage(root, bookId, p)))
  const out: PhotoImport = { srcs: [], errors: [] }
  res.forEach((r, i) => {
    const name = basename(paths[i])
    if (r.status === 'fulfilled') out.srcs.push(r.value)
    else {
      const code = (r.reason as NodeJS.ErrnoException)?.code
      out.errors.push(`${name} : ${code === 'ENOENT' ? 'fichier introuvable.' : (r.reason as Error)?.message ?? 'import impossible.'}`)
    }
  })
  return out
}
