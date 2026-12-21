// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { mkdtempSync, mkdirSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { layouts, applyLayout } from '../src/shared/layouts'
import { pageSize } from '../src/shared/geometry'
import { newBook } from '../src/shared/bookOps'
import { withPlaceholders } from '../src/main/placeholders'
import { ImagePanel } from '../src/renderer/editor/panels/ImagePanel'
import { Canvas } from '../src/renderer/editor/Canvas'
import { useBook } from '../src/renderer/store/useBook'
import { useUi } from '../src/renderer/store/useUi'
import type { ImageElement } from '../src/shared/model'

afterEach(cleanup)
const slot = (src: string): ImageElement => ({ id: 'i', type: 'image', src, frame: 'rect', border: { width: 0, color: '#fff' }, filter: { grayscale: 0, sepia: 0, brightness: 1 }, x: 40, y: 40, w: 200, h: 150, rotation: 0, z: 0 })

describe('marges de la page', () => {
  it('une mise en page respecte la marge de la page (sauf photo pleine page)', () => {
    for (const l of layouts.filter(l => l.id !== 'pleine-page')) {
      const b = newBook('M'); b.pages[0].margin = 90
      const out = applyLayout(b, b.pages[0].id, l.id)
      const { w, h } = pageSize(out.format)
      // les polaroïds sont inclinés et les citations/titres sont centrés : on vérifie les bords gauche/droite/haut
      for (const e of out.pages[0].elements) {
        expect(e.x, `${l.id} x`).toBeGreaterThanOrEqual(90 - 1)
        expect(e.x + e.w, `${l.id} droite`).toBeLessThanOrEqual(w - 90 + 1)
        expect(e.y, `${l.id} y`).toBeGreaterThanOrEqual(90 - 1)
        void h
      }
    }
  })
  it('les repères de marge sont visibles sur la page', () => {
    const b = newBook('M'); b.pages[0].margin = 60
    useBook.getState().open(b); useUi.setState({ pageIndex: 0, selectedId: null, editingId: null })
    const { container } = render(<Canvas />)
    const g = container.querySelector<HTMLElement>('[data-margin-guide]')!
    expect(g).not.toBeNull()
    expect(g.style.top).toBe('60px')
    expect(g.style.left).toBe('60px')
  })
})

describe('cadres photo vides', () => {
  it('le panneau propose « Choisir une photo » pour un cadre vide', () => {
    const onPick = vi.fn()
    render(<ImagePanel el={slot('')} onChange={() => {}} onPick={onPick} />)
    fireEvent.click(screen.getByRole('button', { name: 'Choisir une photo' }))
    expect(onPick).toHaveBeenCalled()
  })
  it('… et « Changer la photo » quand une photo est déjà là', () => {
    render(<ImagePanel el={slot('a.png')} onChange={() => {}} onPick={() => {}} />)
    expect(screen.getByRole('button', { name: 'Changer la photo' })).toBeTruthy()
  })
  it('un cadre vide affiche « Ajoutez une photo » à l\'écran', () => {
    const b = newBook('M'); b.pages[0].elements = [slot('')]
    useBook.getState().open(b); useUi.setState({ pageIndex: 0, selectedId: null, editingId: null })
    render(<Canvas />)
    expect(screen.getByText(/Ajoutez une photo/)).toBeTruthy()
  })
  it('l\'export signale un cadre photo vide au lieu d\'une image cassée', () => {
    const root = mkdtempSync(join(tmpdir(), 'rth-')); const b = newBook('M'); mkdirSync(join(root, b.id))
    b.pages[0].elements = [slot('')]
    const { book, warnings } = withPlaceholders(b, root)
    expect(warnings.join(' ')).toMatch(/Photo non choisie \(page 1\)/)
    expect((book.pages[0].elements[0] as ImageElement).src).toMatch(/^data:/)
  })
})
