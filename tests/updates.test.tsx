// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { isNewer, checkForUpdate } from '../src/main/updates'
import { Library } from '../src/renderer/screens/Library'

const json = (o: unknown, ok = true) => ({ ok, json: async () => o }) as unknown as Response

describe('comparaison de versions', () => {
  it('reconnaît une version plus récente', () => {
    expect(isNewer('v1.0.3', '1.0.2')).toBe(true)
    expect(isNewer('1.1.0', '1.0.9')).toBe(true)
    expect(isNewer('2.0.0', '1.9.9')).toBe(true)
  })
  it('ignore la même version, une plus ancienne ou un texte illisible', () => {
    expect(isNewer('v1.0.2', '1.0.2')).toBe(false)
    expect(isNewer('1.0.1', '1.0.2')).toBe(false)
    expect(isNewer('n/importe/quoi', '1.0.2')).toBe(false)
  })
})

describe('vérification de nouvelle version', () => {
  it('renvoie la version et la page de téléchargement quand une release plus récente existe', async () => {
    const f = vi.fn(async () => json({ tag_name: 'v1.0.3', html_url: 'https://github.com/o/r/releases/tag/v1.0.3', draft: false, prerelease: false }))
    expect(await checkForUpdate('1.0.2', f as any)).toEqual({ version: '1.0.3', url: 'https://github.com/o/r/releases/tag/v1.0.3' })
  })
  it('renvoie null si on est à jour', async () => {
    const f = async () => json({ tag_name: 'v1.0.2', html_url: 'https://github.com/o/r/releases/tag/v1.0.2' })
    expect(await checkForUpdate('1.0.2', f as any)).toBeNull()
  })
  it('reste silencieux sans internet, si GitHub répond mal ou si le lien n\'est pas un lien GitHub', async () => {
    expect(await checkForUpdate('1.0.2', (async () => { throw new Error('hors ligne') }) as any)).toBeNull()
    expect(await checkForUpdate('1.0.2', (async () => json({}, false)) as any)).toBeNull()
    expect(await checkForUpdate('1.0.2', (async () => json({ tag_name: 'v9.0.0', html_url: 'https://pirate.example/x' })) as any)).toBeNull()
  })
})

describe('bandeau dans « Mes livres »', () => {
  const api = { listBooks: vi.fn(), checkUpdate: vi.fn(), openExternal: vi.fn(), openTutorial: vi.fn() }
  beforeEach(() => { localStorage.clear(); Object.values(api).forEach(f => f.mockReset()); api.listBooks.mockResolvedValue([]); window.api = api as any })
  afterEach(cleanup)
  it('annonce la nouvelle version et ouvre la page de téléchargement', async () => {
    api.checkUpdate.mockResolvedValue({ version: '1.0.3', url: 'https://github.com/o/r/releases/tag/v1.0.3' })
    render(<Library onOpen={() => {}} />)
    expect((await screen.findByRole('status')).textContent).toMatch(/nouvelle version.*1\.0\.3/i)
    fireEvent.click(screen.getByRole('button', { name: /Télécharger/ }))
    expect(api.openExternal).toHaveBeenCalledWith('https://github.com/o/r/releases/tag/v1.0.3')
  })
  it('« Ne plus vérifier » masque le bandeau et n\'interroge plus GitHub', async () => {
    api.checkUpdate.mockResolvedValue({ version: '1.0.3', url: 'https://github.com/o/r/releases/tag/v1.0.3' })
    const { unmount } = render(<Library onOpen={() => {}} />)
    fireEvent.click(await screen.findByRole('button', { name: /Ne plus vérifier/ }))
    expect(screen.queryByText(/nouvelle version/i)).toBeNull()
    unmount(); api.checkUpdate.mockClear()
    render(<Library onOpen={() => {}} />)
    await new Promise(r => setTimeout(r, 30))
    expect(api.checkUpdate).not.toHaveBeenCalled()
  })
  it('pas de bandeau si rien de nouveau', async () => {
    api.checkUpdate.mockResolvedValue(null)
    render(<Library onOpen={() => {}} />)
    await waitFor(() => expect(api.checkUpdate).toHaveBeenCalled())
    expect(screen.queryByText(/nouvelle version/i)).toBeNull()
  })
})
