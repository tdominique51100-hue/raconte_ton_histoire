// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { Library } from '../src/renderer/screens/Library'
import { templates } from '../src/renderer/templates'
import { parseBook, serializeBook } from '../src/shared/serialize'

const api = { listBooks: vi.fn(), saveBook: vi.fn(), deleteBook: vi.fn(), loadBook: vi.fn(), pickImages: vi.fn(), openTutorial: vi.fn() }
beforeEach(() => { Object.values(api).forEach(f => f.mockReset()); window.api = api as any; api.saveBook.mockResolvedValue(undefined) })

describe('bibliothèque', () => {
  it('liste vide : invitation + bouton Nouveau livre', async () => {
    api.listBooks.mockResolvedValue([])
    render(<Library onOpen={() => {}} />)
    expect(await screen.findByText('Commencez votre premier livre')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nouveau livre' })).toBeInTheDocument()
  })
  it('deux livres → deux cartes', async () => {
    api.listBooks.mockResolvedValue([{ id: 'a', title: 'Enfance', updatedAt: 2 }, { id: 'b', title: 'Voyages', updatedAt: 1 }])
    render(<Library onOpen={() => {}} />)
    expect(await screen.findByText('Enfance')).toBeInTheDocument()
    expect(screen.getByText('Voyages')).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })
  it('Nouveau livre → modèle + titre → saveBook et onOpen', async () => {
    api.listBooks.mockResolvedValue([])
    const onOpen = vi.fn()
    render(<Library onOpen={onOpen} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Nouveau livre' }))
    fireEvent.click(screen.getByRole('button', { name: /Vintage/ }))
    fireEvent.change(screen.getByLabelText('Titre du livre'), { target: { value: 'Ma vie' } })
    fireEvent.click(screen.getByRole('button', { name: 'Créer le livre' }))
    await waitFor(() => expect(onOpen).toHaveBeenCalled())
    expect(api.saveBook).toHaveBeenCalledTimes(1)
    expect(onOpen.mock.calls[0][0].title).toBe('Ma vie')
  })
  it('titre vide : bouton Créer désactivé', async () => {
    api.listBooks.mockResolvedValue([])
    render(<Library onOpen={() => {}} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Nouveau livre' }))
    expect(screen.getByRole('button', { name: 'Créer le livre' })).toBeDisabled()
  })
})

describe('modèles', () => {
  it('3 modèles, chacun produit un livre valide', () => {
    expect(templates.map(t => t.name)).toEqual(['Chaleureux', 'Vintage', 'Moderne'])
    for (const t of templates) {
      const b = t.make('x')
      expect(parseBook(serializeBook(b))).toEqual(b)
      expect(b.cover.title).toBe('x')
    }
  })
})
