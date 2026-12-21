import { promises as fs } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { importImage } from './storage'
import type { WebImage } from '../shared/ipc'

const MAX = 40 * 1024 * 1024
const TIMEOUT = 12000
type F = typeof fetch

const strip = (html: string): string => html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim()

async function wikimedia(q: string, f: F): Promise<WebImage[]> {
  const url = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=20'
    + `&gsrsearch=${encodeURIComponent(q)}&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=800&format=json&origin=*`
  const res = await f(url, { signal: AbortSignal.timeout(TIMEOUT) })
  if (!res.ok) throw new Error('wikimedia')
  const data = (await res.json()) as { query?: { pages?: Record<string, { imageinfo?: any[] }> } }
  const out: WebImage[] = []
  for (const p of Object.values(data.query?.pages ?? {})) {
    const i = p.imageinfo?.[0]
    if (!i?.thumburl || !i.url || !/\.(jpe?g|png|gif|webp)$/i.test(i.url)) continue
    out.push({
      thumb: i.thumburl, full: i.url, provider: 'wikimedia',
      author: strip(i.extmetadata?.Artist?.value ?? '') || 'Auteur inconnu',
      license: strip(i.extmetadata?.LicenseShortName?.value ?? '') || 'Licence libre',
      sourceUrl: i.descriptionurl ?? i.url
    })
  }
  return out
}

async function openverse(q: string, f: F): Promise<WebImage[]> {
  const res = await f(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=20`, { signal: AbortSignal.timeout(TIMEOUT) })
  if (!res.ok) throw new Error('openverse')
  const data = (await res.json()) as { results?: any[] }
  return (data.results ?? []).filter(r => r.url && r.thumbnail).map(r => ({
    thumb: r.thumbnail, full: r.url, provider: 'openverse' as const,
    author: r.creator || 'Auteur inconnu',
    license: r.license ? `CC ${String(r.license).toUpperCase()}${r.license_version ? ' ' + r.license_version : ''}`.replace('CC CC', 'CC') : 'Licence libre',
    sourceUrl: r.foreign_landing_url ?? r.url
  }))
}

export async function searchImages(query: string, f: F = fetch): Promise<WebImage[]> {
  const q = query.trim()
  if (!q) return []
  const [a, b] = await Promise.allSettled([wikimedia(q, f), openverse(q, f)])
  if (a.status === 'rejected' && b.status === 'rejected') throw new Error('Impossible de chercher des images. Vérifiez votre connexion.')
  const results = [...(a.status === 'fulfilled' ? a.value : []), ...(b.status === 'fulfilled' ? b.value : [])]
  return results
}

const PRIVATE = /^(localhost|.*\.local|.*\.internal|\[.*\]|\d{1,3}(\.\d{1,3}){3})$/i

export async function downloadImage(url: string, f: F = fetch): Promise<Buffer> {
  let u: URL
  try { u = new URL(url) } catch { throw new Error('Adresse d\'image invalide.') }
  if (u.protocol !== 'https:') throw new Error('Seules les images en https sont acceptées.')
  if (PRIVATE.test(u.hostname)) throw new Error('Cette adresse d\'image n\'est pas autorisée.')
  let res: Response
  try { res = await f(u.toString(), { signal: AbortSignal.timeout(30000) }) } catch { throw new Error('Impossible de télécharger l\'image. Vérifiez votre connexion.') }
  if (!res.ok) throw new Error('Impossible de télécharger l\'image.')
  if (Number(res.headers.get('content-length') ?? 0) > MAX) throw new Error('Cette image est trop volumineuse (40 Mo maximum).')
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length > MAX) throw new Error('Cette image est trop volumineuse (40 Mo maximum).')
  return buf
}

export async function importRemoteImage(root: string, bookId: string, url: string, f: F = fetch): Promise<string> {
  const buf = await downloadImage(url, f)
  const tmp = join(tmpdir(), `rth-${Date.now().toString(36)}.img`)
  await fs.writeFile(tmp, buf)
  try { return await importImage(root, bookId, tmp) } finally { await fs.rm(tmp, { force: true }) }
}
