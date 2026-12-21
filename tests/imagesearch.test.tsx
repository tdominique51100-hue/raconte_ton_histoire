// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ImageSearch } from '../src/renderer/editor/ImageSearch'

const api = { searchImages: vi.fn(), importWebImage: vi.fn() }
const result = (n: number) => ({ thumb: `https://t/${n}`, full: `https://f/${n}.png`, author: `Auteur ${n}`, license: 'CC BY 4.0', sourceUrl: `https://s/${n}`, provider: 'openverse' })
beforeEach(() => { api.searchImages.mockReset(); api.importWebImage.mockReset(); window.api = api as any })

describe('recherche d\'images (interface)', () => {
  it('affiche les résultats avec leur auteur', async () => {
    api.searchImages.mockResolvedValue([result(1), result(2)])
    render(<ImageSearch bookId="b" onPick={() => {}} onClose={() => {}} />)
    fireEvent.change(screen.getByLabelText('Que cherchez-vous ?'), { target: { value: 'rose' } })
    fireEvent.click(screen.getByRole('button', { name: 'Rechercher' }))
    expect(await screen.findByText(/Auteur 1/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Insérer/ })).toHaveLength(2)
  })
  it('aucun résultat → message', async () => {
    api.searchImages.mockResolvedValue([])
    render(<ImageSearch bookId="b" onPick={() => {}} onClose={() => {}} />)
    fireEvent.change(screen.getByLabelText('Que cherchez-vous ?'), { target: { value: 'zzzz' } })
    fireEvent.click(screen.getByRole('button', { name: 'Rechercher' }))
    expect(await screen.findByText('Aucune image trouvée. Essayez un autre mot.')).toBeInTheDocument()
  })
  it('erreur réseau → message d\'alerte', async () => {
    api.searchImages.mockRejectedValue(new Error('Impossible de chercher des images. Vérifiez votre connexion.'))
    render(<ImageSearch bookId="b" onPick={() => {}} onClose={() => {}} />)
    fireEvent.change(screen.getByLabelText('Que cherchez-vous ?'), { target: { value: 'x' } })
    fireEvent.click(screen.getByRole('button', { name: 'Rechercher' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Vérifiez votre connexion')
  })
  it('insérer télécharge puis appelle onPick avec le crédit', async () => {
    api.searchImages.mockResolvedValue([result(1)])
    api.importWebImage.mockResolvedValue('images/rose-1.png')
    const onPick = vi.fn()
    render(<ImageSearch bookId="b" onPick={onPick} onClose={() => {}} />)
    fireEvent.change(screen.getByLabelText('Que cherchez-vous ?'), { target: { value: 'rose' } })
    fireEvent.click(screen.getByRole('button', { name: 'Rechercher' }))
    fireEvent.click(await screen.findByRole('button', { name: /Insérer/ }))
    await waitFor(() => expect(onPick).toHaveBeenCalledWith('images/rose-1.png', { author: 'Auteur 1', license: 'CC BY 4.0', url: 'https://s/1' }))
    expect(api.importWebImage).toHaveBeenCalledWith('b', 'https://f/1.png')
  })
  it('recherche vide : bouton désactivé', () => {
    render(<ImageSearch bookId="b" onPick={() => {}} onClose={() => {}} />)
    expect(screen.getByRole('button', { name: 'Rechercher' })).toBeDisabled()
  })
})
