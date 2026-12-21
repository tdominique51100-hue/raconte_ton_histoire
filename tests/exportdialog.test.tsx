// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { ExportDialog } from '../src/renderer/screens/ExportDialog'
import { useBook } from '../src/renderer/store/useBook'
import { newBook } from '../src/shared/bookOps'

const api = { exportPdf: vi.fn(), exportPng: vi.fn(), saveBook: vi.fn() }
beforeEach(() => {
  Object.values(api).forEach(f => f.mockReset()); api.saveBook.mockResolvedValue(undefined)
  window.api = api as any
  useBook.getState().open(newBook('Ma vie'))
})

describe('export du livre', () => {
  it('PDF : enregistre d\'abord le livre puis exporte et confirme', async () => {
    api.exportPdf.mockResolvedValue({ path: '/docs/Ma vie.pdf', warnings: [] })
    render(<ExportDialog onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer en PDF' }))
    expect(await screen.findByText(/Ma vie\.pdf/)).toBeInTheDocument()
    expect(api.exportPdf).toHaveBeenCalledWith(useBook.getState().book!.id)
  })
  it('annulation de la boîte « Enregistrer sous » → aucun message de succès', async () => {
    api.exportPdf.mockResolvedValue(null)
    render(<ExportDialog onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer en PDF' }))
    await waitFor(() => expect(api.exportPdf).toHaveBeenCalled())
    expect(screen.queryByText(/Livre enregistré/)).toBeNull()
  })
  it('avertissements (photo manquante) affichés', async () => {
    api.exportPdf.mockResolvedValue({ path: '/x.pdf', warnings: ['Image introuvable : images/a.png'] })
    render(<ExportDialog onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer en PDF' }))
    expect(await screen.findByText(/Image introuvable/)).toBeInTheDocument()
  })
  it('erreur d\'export → message d\'alerte, le bouton redevient actif', async () => {
    api.exportPdf.mockRejectedValue(new Error('Disque plein'))
    render(<ExportDialog onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer en PDF' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible d\'exporter')
    expect(screen.getByRole('button', { name: 'Enregistrer en PDF' })).toBeEnabled()
  })
  it('images : appelle exportPng', async () => {
    api.exportPng.mockResolvedValue({ path: '/dossier', files: ['a', 'b'], warnings: [] })
    render(<ExportDialog onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les pages en images' }))
    expect(await screen.findByText(/2 images/)).toBeInTheDocument()
  })
  it('choisir le format A4 change le format du livre', () => {
    render(<ExportDialog onClose={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /A4/ }))
    expect(useBook.getState().book!.format).toBe('A4')
  })
})
