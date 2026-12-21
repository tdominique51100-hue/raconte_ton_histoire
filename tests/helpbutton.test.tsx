// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { Library } from '../src/renderer/screens/Library'

const api = { listBooks: vi.fn(), openTutorial: vi.fn() }
beforeEach(() => { api.listBooks.mockResolvedValue([]); api.openTutorial.mockReset(); window.api = api as any })

describe('aide', () => {
  it('le bouton Aide ouvre le tutoriel PDF', async () => {
    api.openTutorial.mockResolvedValue(undefined)
    render(<Library onOpen={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Aide : tutoriel PDF' }))
    expect(api.openTutorial).toHaveBeenCalled()
  })
  it('tutoriel introuvable → message d\'alerte', async () => {
    api.openTutorial.mockRejectedValue(new Error('Tutoriel introuvable.'))
    render(<Library onOpen={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Aide : tutoriel PDF' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Tutoriel introuvable.')
  })
})
