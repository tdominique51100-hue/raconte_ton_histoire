// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, waitFor, fireEvent } from '@testing-library/react'
import { Editor } from '../src/renderer/screens/Editor'
import { ErrorBoundary } from '../src/renderer/ErrorBoundary'
import { useBook } from '../src/renderer/store/useBook'
import { useUi } from '../src/renderer/store/useUi'
import { newBook } from '../src/shared/bookOps'

afterEach(cleanup)

describe('page courante hors limites', () => {
  it('ne plante pas quand pageIndex dépasse le nombre de pages, et revient sur une page valide', async () => {
    useBook.getState().open(newBook('Mon livre'))
    useUi.setState({ pageIndex: 3, selectedId: null, editingId: null })
    render(<Editor onBack={() => {}} onCover={() => {}} onExport={() => {}} />)
    await waitFor(() => expect(useUi.getState().pageIndex).toBe(0))
    expect(screen.getByText('Mon livre')).toBeTruthy()
  })
})

describe('filet de sécurité', () => {
  it('affiche un message et un bouton pour revenir à Mes livres au lieu d\'un écran blanc', () => {
    const Boom = () => { throw new Error('boum') }
    const back = vi.fn()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<ErrorBoundary onReset={back}><Boom /></ErrorBoundary>)
    expect(screen.getByRole('alert').textContent).toMatch(/quelque chose/i)
    fireEvent.click(screen.getByRole('button', { name: /Mes livres/ }))
    expect(back).toHaveBeenCalled()
  })
})
