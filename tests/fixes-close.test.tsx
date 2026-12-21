// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import { SpellTextarea } from '../src/renderer/editor/SpellTextarea'
import { Editor } from '../src/renderer/screens/Editor'
import { useBook } from '../src/renderer/store/useBook'
import { useUi } from '../src/renderer/store/useUi'
import { newBook, addElement } from '../src/shared/bookOps'
import { registerCloseFlush } from '../src/renderer/closeFlush'
import { defaultTextStyle } from '../src/shared/model'

let saved: string[]
beforeEach(() => {
  saved = []
  window.api = { spellCheck: vi.fn().mockResolvedValue([]), spellSuggest: vi.fn().mockResolvedValue([]), saveBook: vi.fn(async (b: any) => { saved.push(JSON.stringify(b)) }) } as any
})
afterEach(cleanup)

describe('saisie en direct', () => {
  it('SpellTextarea prévient à chaque frappe (onChange) sans attendre la perte de focus', () => {
    const onChange = vi.fn()
    render(<SpellTextarea value="a" style={{}} userWords={[]} debounceMs={0} onChange={onChange} onCommit={() => {}} onAddWord={() => {}} />)
    fireEvent.change(screen.getByLabelText('Texte'), { target: { value: 'ab' } })
    expect(onChange).toHaveBeenCalledWith('ab')
  })

  it('dans l\'éditeur, le texte tapé est dans le livre et marqué « à enregistrer » avant toute perte de focus', async () => {
    let b = newBook('Livre')
    b = addElement(b, b.pages[0].id, { id: 't1', type: 'text', x: 10, y: 10, w: 300, h: 100, rotation: 0, z: 1, text: 'Bonjour', style: defaultTextStyle() })
    useBook.getState().open(b); useUi.setState({ pageIndex: 0, selectedId: null, editingId: 't1' })
    const { container } = render(<Editor onBack={() => {}} onCover={() => {}} onExport={() => {}} />)
    void container
    fireEvent.change(screen.getByLabelText('Texte'), { target: { value: 'Bonjour ma chère Léa' } })
    expect(useBook.getState().book!.pages[0].elements[0]).toMatchObject({ text: 'Bonjour ma chère Léa' })
    expect(useBook.getState().dirty).toBe(true)
    // annuler d'un coup ramène le texte d'origine (une seule étape)
    await act(async () => { screen.getByLabelText('Texte').blur() })
    useBook.getState().undo()
    expect((useBook.getState().book!.pages[0].elements[0] as any).text).toBe('Bonjour')
  })
})

describe('fermeture de la fenêtre', () => {
  it('valide la saisie en cours, enregistre, puis autorise la fermeture', async () => {
    let cb!: () => void
    const closeReady = vi.fn()
    const api = { onBeforeClose: (f: () => void) => { cb = f }, closeReady }
    const order: string[] = []
    const input = document.createElement('input'); document.body.appendChild(input); input.focus()
    input.addEventListener('blur', () => order.push('blur'))
    registerCloseFlush(api, async () => { order.push('flush') }, document)
    cb()
    await vi.waitFor(() => expect(closeReady).toHaveBeenCalled())
    expect(order).toEqual(['blur', 'flush'])
  })
  it('autorise quand même la fermeture si l\'enregistrement échoue', async () => {
    let cb!: () => void
    const closeReady = vi.fn()
    registerCloseFlush({ onBeforeClose: f => { cb = f }, closeReady }, async () => { throw new Error('x') }, document)
    cb()
    await vi.waitFor(() => expect(closeReady).toHaveBeenCalled())
  })
})
