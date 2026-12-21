// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { Canvas } from '../src/renderer/editor/Canvas'
import { useBook } from '../src/renderer/store/useBook'
import { useUi } from '../src/renderer/store/useUi'
import { newBook, addElement } from '../src/shared/bookOps'
import type { Element } from '../src/shared/model'

afterEach(cleanup)
const img = (frame: 'heart' | 'polaroid'): Element => ({ id: 'i', type: 'image', src: 'a.png', frame, border: { width: 0, color: '#fff' }, filter: { grayscale: 0, sepia: 0, brightness: 1 }, x: 10, y: 10, w: 200, h: 150, rotation: 0, z: 1 })
const shape = (s: 'heart' | 'star'): Element => ({ id: 's', type: 'shape', shape: s, fill: '#f00', stroke: '#000', strokeWidth: 0, x: 10, y: 10, w: 100, h: 100, rotation: 0, z: 1 })

function mount(el: Element) {
  const base = newBook('L')
  const book = addElement(base, base.pages[0].id, el)
  useBook.getState().open(book); useUi.setState({ pageIndex: 0, selectedId: el.id, editingId: null })
  return render(<Canvas />)
}
const clippedAncestors = (n: Element | HTMLElement | null): number => {
  let c = 0
  for (let e = (n as HTMLElement | null)?.parentElement; e; e = e.parentElement) if (e.style.clipPath || e.style.filter) c++
  return c
}

describe('poignées de sélection', () => {
  for (const [name, el] of [['cœur', shape('heart')], ['étoile', shape('star')], ['photo en cœur', img('heart')], ['photo avec filtre', img('polaroid')]] as const) {
    it(`restent visibles autour d'un élément : ${name}`, () => {
      const { container } = mount(el)
      const handles = container.querySelectorAll('[data-handle]')
      expect(handles.length).toBe(9)
      handles.forEach(h => expect(clippedAncestors(h as HTMLElement)).toBe(0))
    })
  }
  it('le cadre polaroïd garde son marge intérieure à l\'écran comme à l\'export', () => {
    const { container } = mount(img('polaroid'))
    const inner = Array.from(container.querySelectorAll<HTMLElement>('[data-el] *')).find(n => n.style.padding)
    expect(inner?.style.padding).toBe('8px 8px 36px')
  })
})
void vi
