// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ProofreadPanel } from '../src/renderer/editor/ProofreadPanel'
import { useBook } from '../src/renderer/store/useBook'
import { newBook, addElement } from '../src/shared/bookOps'
import { defaultTextStyle } from '../src/shared/model'

const api = { spellCheck: vi.fn(), spellSuggest: vi.fn(), grammarCheck: vi.fn() }
const bookWith = (text: string, consent: boolean) => {
  const b = { ...newBook('x'), grammarConsent: consent }
  return addElement(b, b.pages[0].id, { id: 't1', type: 'text', x: 0, y: 0, w: 100, h: 50, rotation: 0, z: 1, text, style: defaultTextStyle() })
}
beforeEach(() => {
  Object.values(api).forEach(f => f.mockReset())
  window.api = { ...api, saveBook: vi.fn().mockResolvedValue(undefined) } as any
  api.spellCheck.mockResolvedValue([]); api.spellSuggest.mockResolvedValue([]); api.grammarCheck.mockResolvedValue([])
})

describe('grammaire et consentement', () => {
  it('sans consentement : aucun envoi de texte', async () => {
    useBook.getState().open(bookWith('Ils va bien', false))
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Relire tout le livre' }))
    await screen.findByText(/Aucune faute trouvée/)
    expect(api.grammarCheck).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Grammaire en ligne')).not.toBeChecked()
  })
  it('activer ouvre la boîte de consentement qui explique l\'envoi en ligne', async () => {
    useBook.getState().open(bookWith('Ils va bien', false))
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByLabelText('Grammaire en ligne'))
    expect(await screen.findByText(/envoyé/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Activer' }))
    await waitFor(() => expect(useBook.getState().book!.grammarConsent).toBe(true))
  })
  it('« Non merci » laisse la grammaire désactivée', async () => {
    useBook.getState().open(bookWith('Ils va bien', false))
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByLabelText('Grammaire en ligne'))
    fireEvent.click(await screen.findByRole('button', { name: 'Non merci' }))
    expect(useBook.getState().book!.grammarConsent).toBe(false)
  })
  it('avec consentement : les erreurs de grammaire sont listées et corrigeables', async () => {
    useBook.getState().open(bookWith('Ils va bien', true))
    api.grammarCheck.mockResolvedValueOnce([{ offset: 4, length: 2, message: 'Accord du verbe', replacements: ['vont'] }]).mockResolvedValue([])
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Relire tout le livre' }))
    expect(await screen.findByText('Accord du verbe')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'vont' }))
    await waitFor(() => expect((useBook.getState().book!.pages[0].elements[0] as any).text).toBe('Ils vont bien'))
  })
  it('grammaire indisponible : message, mais l\'orthographe est quand même listée', async () => {
    useBook.getState().open(bookWith('Bonjoure', true))
    api.spellCheck.mockResolvedValue([{ start: 0, end: 8, word: 'Bonjoure' }])
    api.grammarCheck.mockRejectedValue(new Error('Correcteur de grammaire indisponible.'))
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Relire tout le livre' }))
    expect(await screen.findByText('Bonjoure')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Correcteur de grammaire indisponible.')
  })
  it('une erreur de grammaire sur un mot déjà signalé en orthographe n\'est pas doublée', async () => {
    useBook.getState().open(bookWith('Bonjoure', true))
    api.spellCheck.mockResolvedValue([{ start: 0, end: 8, word: 'Bonjoure' }])
    api.grammarCheck.mockResolvedValue([{ offset: 0, length: 8, message: 'Doublon', replacements: ['Bonjour'] }])
    render(<ProofreadPanel />)
    fireEvent.click(screen.getByRole('button', { name: 'Relire tout le livre' }))
    await screen.findByText('Bonjoure')
    expect(screen.queryByText('Doublon')).toBeNull()
  })
})
