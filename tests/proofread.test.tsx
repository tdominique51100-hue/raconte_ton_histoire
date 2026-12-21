// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ProofreadPanel } from '../src/renderer/editor/ProofreadPanel'
import { useBook } from '../src/renderer/store/useBook'
import { newBook, addElement } from '../src/shared/bookOps'
import { defaultTextStyle } from '../src/shared/model'

const api = { spellCheck: vi.fn(), spellSuggest: vi.fn(), grammarCheck: vi.fn() }

function bookWith(text: string) {
  const b = newBook('x')
  return addElement(b, b.pages[0].id, { id: 't1', type: 'text', x: 0, y: 0, w: 100, h: 50, rotation: 0, z: 1, text, style: defaultTextStyle() })
}

beforeEach(() => {
  Object.values(api).forEach(f => f.mockReset())
  window.api = { ...api, saveBook: vi.fn().mockResolvedValue(undefined) } as any
  api.spellSuggest.mockResolvedValue(['Bonjour'])
  api.grammarCheck.mockResolvedValue([])
})

describe('relecture du livre (orthographe)', () => {
  it('liste les fautes avec leur page', async () => {
    useBook.getState().open(bookWith('Bonjoure mamie'))
    api.spellCheck.mockResolvedValue([{ start: 0, end: 8, word: 'Bonjoure' }])
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Relire tout le livre' }))
    expect(await screen.findByText('Bonjoure')).toBeInTheDocument()
    expect(screen.getByText(/Page 1/)).toBeInTheDocument()
  })
  it('cliquer une suggestion corrige le texte du livre', async () => {
    useBook.getState().open(bookWith('Bonjoure mamie'))
    api.spellCheck.mockResolvedValueOnce([{ start: 0, end: 8, word: 'Bonjoure' }]).mockResolvedValue([])
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Relire tout le livre' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Bonjour' }))
    await waitFor(() => expect((useBook.getState().book!.pages[0].elements[0] as any).text).toBe('Bonjour mamie'))
  })
  it('« Ajouter au dictionnaire » enregistre le mot dans le livre', async () => {
    useBook.getState().open(bookWith('Léontine est là'))
    api.spellCheck.mockResolvedValueOnce([{ start: 0, end: 8, word: 'Léontine' }]).mockResolvedValue([])
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Relire tout le livre' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Ajouter au dictionnaire' }))
    await waitFor(() => expect(useBook.getState().book!.userDictionary).toContain('Léontine'))
  })
  it('livre sans faute → message positif', async () => {
    useBook.getState().open(bookWith('Bonjour mamie'))
    api.spellCheck.mockResolvedValue([])
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Relire tout le livre' }))
    expect(await screen.findByText(/Aucune faute trouvée/)).toBeInTheDocument()
  })
  it('livre sans texte ne plante pas', async () => {
    useBook.getState().open(newBook('vide'))
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Relire tout le livre' }))
    expect(await screen.findByText(/Aucune faute trouvée/)).toBeInTheDocument()
    expect(api.spellCheck).not.toHaveBeenCalled()
  })
})
