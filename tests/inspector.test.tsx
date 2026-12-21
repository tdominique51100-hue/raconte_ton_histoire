// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TextPanel } from '../src/renderer/editor/panels/TextPanel'
import { ImagePanel } from '../src/renderer/editor/panels/ImagePanel'
import { PagePanel } from '../src/renderer/editor/panels/PagePanel'
import { ShapePanel } from '../src/renderer/editor/panels/ShapePanel'
import { defaultTextStyle } from '../src/shared/model'
import type { ImageElement, TextElement, ShapeElement } from '../src/shared/model'
import { newBook } from '../src/shared/bookOps'

const text: TextElement = { id: 't', type: 'text', x: 0, y: 0, w: 100, h: 50, rotation: 0, z: 0, text: 'a', style: defaultTextStyle() }
const img: ImageElement = { id: 'i', type: 'image', src: 'a.png', frame: 'rect', border: { width: 0, color: '#fff' }, filter: { grayscale: 0, sepia: 0, brightness: 1 }, x: 0, y: 0, w: 10, h: 10, rotation: 0, z: 0 }
const shape: ShapeElement = { id: 's', type: 'shape', shape: 'rect', fill: '#f00', stroke: '#000', strokeWidth: 0, x: 0, y: 0, w: 10, h: 10, rotation: 0, z: 0 }

describe('panneaux de réglages', () => {
  it('TextPanel : changer la taille met à jour style.fontSize', () => {
    const onChange = vi.fn()
    render(<TextPanel el={text} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Taille'), { target: { value: '30' } })
    expect(onChange).toHaveBeenCalledWith({ style: { ...text.style, fontSize: 30 } })
  })
  it('TextPanel : bouton Gras bascule bold', () => {
    const onChange = vi.fn()
    render(<TextPanel el={text} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Gras' }))
    expect(onChange).toHaveBeenCalledWith({ style: { ...text.style, bold: true } })
  })
  it('TextPanel : choisir une police', () => {
    const onChange = vi.fn()
    render(<TextPanel el={text} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Dancing Script' }))
    expect(onChange).toHaveBeenCalledWith({ style: { ...text.style, fontFamily: 'Dancing Script' } })
  })
  it('TextPanel : activer l\'ombre crée une ombre', () => {
    const onChange = vi.fn()
    render(<TextPanel el={text} onChange={onChange} />)
    fireEvent.click(screen.getByLabelText('Ombre'))
    expect(onChange.mock.calls[0][0].style.shadow).toBeDefined()
  })
  it('ImagePanel : choisir « Cœur » met frame heart', () => {
    const onChange = vi.fn()
    render(<ImagePanel el={img} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cœur' }))
    expect(onChange).toHaveBeenCalledWith({ frame: 'heart' })
  })
  it('ImagePanel : filtre sépia', () => {
    const onChange = vi.fn()
    render(<ImagePanel el={img} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Sépia'), { target: { value: '0.5' } })
    expect(onChange).toHaveBeenCalledWith({ filter: { ...img.filter, sepia: 0.5 } })
  })
  it('ShapePanel : épaisseur du contour', () => {
    const onChange = vi.fn()
    render(<ShapePanel el={shape} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Épaisseur du contour'), { target: { value: '4' } })
    expect(onChange).toHaveBeenCalledWith({ strokeWidth: 4 })
  })
  it('PagePanel : fond dégradé', () => {
    const onChange = vi.fn()
    render(<PagePanel page={newBook('x').pages[0]} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Dégradé' }))
    expect(onChange.mock.calls[0][0].background.kind).toBe('gradient')
  })
  it('PagePanel : marges', () => {
    const onChange = vi.fn()
    render(<PagePanel page={newBook('x').pages[0]} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Marges'), { target: { value: '60' } })
    expect(onChange).toHaveBeenCalledWith({ margin: 60 })
  })
})
