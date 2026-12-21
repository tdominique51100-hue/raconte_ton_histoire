import { describe, it, expect, vi } from 'vitest'
import { searchImages, downloadImage } from '../src/main/images'

const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const wikimedia = { query: { pages: { '1': { title: 'File:Rose.jpg', imageinfo: [{ thumburl: 'https://upload.wikimedia.org/t/rose.jpg', url: 'https://upload.wikimedia.org/rose.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Rose.jpg', extmetadata: { Artist: { value: '<a href="x">Jean Dupont</a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' } } }] } } } }
const openverse = { results: [{ thumbnail: 'https://api.openverse.org/t/1', url: 'https://example.org/chat.png', creator: 'Marie', license: 'by', license_version: '2.0', foreign_landing_url: 'https://example.org/chat' }] }

const fakeFetch = (routes: { wiki?: () => Response; ov?: () => Response }) =>
  vi.fn(async (url: string | URL | Request) => {
    const u = String(url)
    if (u.includes('commons.wikimedia.org')) { if (!routes.wiki) throw new Error('réseau'); return routes.wiki() }
    if (u.includes('openverse.org')) { if (!routes.ov) throw new Error('réseau'); return routes.ov() }
    throw new Error('hôte inattendu ' + u)
  }) as unknown as typeof fetch

describe('recherche d\'images', () => {
  it('fusionne Wikimedia et Openverse avec auteur et licence', async () => {
    const r = await searchImages('rose', fakeFetch({ wiki: () => json(wikimedia), ov: () => json(openverse) }))
    expect(r).toHaveLength(2)
    const w = r.find(x => x.provider === 'wikimedia')!
    expect(w.author).toBe('Jean Dupont')
    expect(w.license).toBe('CC BY-SA 4.0')
    expect(w.full).toBe('https://upload.wikimedia.org/rose.jpg')
    const o = r.find(x => x.provider === 'openverse')!
    expect(o.author).toBe('Marie')
    expect(o.license).toBe('CC BY 2.0')
  })
  it('Wikimedia en erreur 500 → résultats Openverse seuls', async () => {
    const r = await searchImages('chat', fakeFetch({ wiki: () => json({}, 500), ov: () => json(openverse) }))
    expect(r.map(x => x.provider)).toEqual(['openverse'])
  })
  it('les deux en erreur → message français', async () => {
    await expect(searchImages('chat', fakeFetch({}))).rejects.toThrow('Impossible de chercher des images. Vérifiez votre connexion.')
  })
  it('requête vide → [] sans appel réseau', async () => {
    const f = fakeFetch({ wiki: () => json(wikimedia) })
    expect(await searchImages('   ', f)).toEqual([])
    expect(f).not.toHaveBeenCalled()
  })
  it('requête avec caractères spéciaux est encodée', async () => {
    const f = fakeFetch({ wiki: () => json({}), ov: () => json({ results: [] }) })
    await searchImages('café & thé', f)
    const urls = (f as any).mock.calls.map((c: any[]) => String(c[0]))
    expect(urls.every((u: string) => u.includes('caf%C3%A9%20%26%20th%C3%A9'))).toBe(true)
  })
  it('résultat sans auteur → « Auteur inconnu », jamais de crash', async () => {
    const r = await searchImages('x', fakeFetch({ wiki: () => json({}), ov: () => json({ results: [{ thumbnail: 'https://a/t', url: 'https://a/u.png', license: 'cc0', license_version: '1.0' }] }) }))
    expect(r[0].author).toBe('Auteur inconnu')
  })
})

describe('téléchargement', () => {
  it('http:// est refusé', async () => {
    await expect(downloadImage('http://example.org/a.png', vi.fn() as any)).rejects.toThrow(/https/)
  })
  it('adresse locale refusée', async () => {
    await expect(downloadImage('https://localhost/a.png', vi.fn() as any)).rejects.toThrow(/adresse/)
    await expect(downloadImage('https://192.168.1.5/a.png', vi.fn() as any)).rejects.toThrow(/adresse/)
  })
  it('plus de 40 Mo refusé', async () => {
    const f = vi.fn(async () => new Response('x', { headers: { 'content-length': String(41 * 1024 * 1024) } })) as any
    await expect(downloadImage('https://example.org/big.png', f)).rejects.toThrow(/volumineuse/)
  })
  it('téléchargement correct renvoie les octets', async () => {
    const f = vi.fn(async () => new Response(Buffer.from([1, 2, 3]))) as any
    expect([...(await downloadImage('https://example.org/a.png', f))]).toEqual([1, 2, 3])
  })
  it('erreur HTTP → message français', async () => {
    const f = vi.fn(async () => new Response('', { status: 404 })) as any
    await expect(downloadImage('https://example.org/a.png', f)).rejects.toThrow(/télécharger/)
  })
})
