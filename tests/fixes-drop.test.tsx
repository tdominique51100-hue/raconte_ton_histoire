// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, fireEvent, cleanup, waitFor, screen } from '@testing-library/react'
import { Canvas } from '../src/renderer/editor/Canvas'
import { Library } from '../src/renderer/screens/Library'
import { useBook } from '../src/renderer/store/useBook'
import { useUi } from '../src/renderer/store/useUi'
import { newBook } from '../src/shared/bookOps'

afterEach(cleanup)
beforeEach(() => {
  window.api = {
    pathForFile: vi.fn((f: File) => 'C:\\Photos\\' + f.name),
    importPhotos: vi.fn(async (_id: string, paths: string[]) => ({ srcs: paths.filter(p => !p.includes('mauvais')).map((_p, i) => `images/p${i}.png`), errors: paths.some(p => p.includes('mauvais')) ? ['mauvais.png : pas une image.'] : [] })),
    listBooks: vi.fn(async () => [{ id: 'ok', title: 'Mon livre', updatedAt: 2 }, { id: 'ko', title: 'ko', updatedAt: 1, damaged: 'Le fichier du livre est illisible.' }]),
    deleteBook: vi.fn(async () => {}), openTutorial: vi.fn()
  } as any
})

describe('glisser-déposer de photos', () => {
  it('déposer des photos sur la page les ajoute au livre (et empêche la navigation du navigateur)', async () => {
    useBook.getState().open(newBook('D')); useUi.setState({ pageIndex: 0, selectedId: null, editingId: null, notice: '' })
    const { container } = render(<Canvas />)
    const page = container.querySelector('[data-page]')!
    const files = [new File(['x'], 'a.png', { type: 'image/png' }), new File(['x'], 'mauvais.png', { type: 'image/png' })]
    const ev = new Event('drop', { bubbles: true, cancelable: true }) as any
    ev.dataTransfer = { files, types: ['Files'] }
    fireEvent(page, ev)
    expect(ev.defaultPrevented).toBe(true)
    await waitFor(() => expect(useBook.getState().book!.pages[0].elements.filter(e => e.type === 'image')).toHaveLength(1))
    expect(window.api.importPhotos).toHaveBeenCalledWith(expect.any(String), ['C:\\Photos\\a.png', 'C:\\Photos\\mauvais.png'])
    expect(useUi.getState().notice).toMatch(/mauvais\.png/)
  })
})

describe('bibliothèque', () => {
  it('montre un livre endommagé avec son explication et permet de le supprimer', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<Library onOpen={() => {}} />)
    expect(await screen.findByText(/endommagé/i)).toBeTruthy()
    fireEvent.click(screen.getAllByRole('button', { name: 'Supprimer' })[1])
    await waitFor(() => expect(window.api.deleteBook).toHaveBeenCalledWith('ko'))
  })
})
