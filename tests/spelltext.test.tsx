// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { SpellTextarea } from '../src/renderer/editor/SpellTextarea'

const api = { spellCheck: vi.fn(), spellSuggest: vi.fn() }
beforeEach(() => {
  Object.values(api).forEach(f => f.mockReset())
  window.api = api as any
  api.spellCheck.mockResolvedValue([{ start: 0, end: 8, word: 'Bonjoure' }])
  api.spellSuggest.mockResolvedValue(['Bonjour'])
})

describe('zone de texte avec correcteur', () => {
  it('souligne le mot fautif', async () => {
    const { container } = render(<SpellTextarea value="Bonjoure mamie" style={{}} userWords={[]} debounceMs={0} onCommit={() => {}} onAddWord={() => {}} />)
    await waitFor(() => expect(container.querySelector('.misspelled')).toHaveTextContent('Bonjoure'))
  })
  it('n\'envoie aucun appel pour un texte vide', async () => {
    render(<SpellTextarea value="   " style={{}} userWords={[]} debounceMs={0} onCommit={() => {}} onAddWord={() => {}} />)
    await new Promise(r => setTimeout(r, 30))
    expect(api.spellCheck).not.toHaveBeenCalled()
  })
  it('clic droit sur la faute → suggestion qui corrige le texte', async () => {
    const onCommit = vi.fn()
    const { container } = render(<SpellTextarea value="Bonjoure mamie" style={{}} userWords={[]} debounceMs={0} onCommit={onCommit} onAddWord={() => {}} />)
    await waitFor(() => expect(container.querySelector('.misspelled')).not.toBeNull())
    const ta = screen.getByLabelText('Texte') as HTMLTextAreaElement
    ta.setSelectionRange(3, 3)
    fireEvent.contextMenu(ta, { clientX: 10, clientY: 10 })
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Bonjour' }))
    expect(ta.value).toBe('Bonjour mamie')
  })
  it('« Ajouter au dictionnaire » appelle onAddWord', async () => {
    const onAddWord = vi.fn()
    const { container } = render(<SpellTextarea value="Bonjoure mamie" style={{}} userWords={[]} debounceMs={0} onCommit={() => {}} onAddWord={onAddWord} />)
    await waitFor(() => expect(container.querySelector('.misspelled')).not.toBeNull())
    const ta = screen.getByLabelText('Texte') as HTMLTextAreaElement
    ta.setSelectionRange(2, 2)
    fireEvent.contextMenu(ta, { clientX: 10, clientY: 10 })
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Ajouter au dictionnaire' }))
    expect(onAddWord).toHaveBeenCalledWith('Bonjoure')
  })
  it('le correcteur en panne ne bloque pas la saisie', async () => {
    api.spellCheck.mockRejectedValue(new Error('boom'))
    const { container } = render(<SpellTextarea value="abc" style={{}} userWords={[]} debounceMs={0} onCommit={() => {}} onAddWord={() => {}} />)
    await new Promise(r => setTimeout(r, 30))
    expect(container.querySelector('.misspelled')).toBeNull()
    fireEvent.change(screen.getByLabelText('Texte'), { target: { value: 'abcd' } })
    expect((screen.getByLabelText('Texte') as HTMLTextAreaElement).value).toBe('abcd')
  })
})
