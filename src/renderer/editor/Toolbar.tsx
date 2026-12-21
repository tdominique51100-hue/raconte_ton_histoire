import { useState } from 'react'
import { addElement, bringToFront, removeElement } from '../../shared/bookOps'
import { pageSize } from '../../shared/geometry'
import { defaultTextStyle } from '../../shared/model'
import type { Element, ShapeElement } from '../../shared/model'
import { useBook } from '../store/useBook'
import { useUi } from '../store/useUi'
import { Button } from '../components/Button'
import { ImageSearch } from './ImageSearch'

const uid = (): string => crypto.randomUUID()
const nextZ = (els: Element[]): number => Math.max(0, ...els.map(e => e.z)) + 1

export function Toolbar({ onBack, onCover, onExport }: { onBack: () => void; onCover: () => void; onExport: () => void }) {
  const book = useBook(s => s.book)!
  const { apply, undo, redo, past, future } = { ...useBook.getState(), past: useBook(s => s.past), future: useBook(s => s.future) }
  const { pageIndex, selectedId, zoom, setZoom, select, copy, clipboard } = useUi()
  const [shapeMenu, setShapeMenu] = useState(false)
  const [error, setError] = useState('')
  const [searching, setSearching] = useState(false)
  const page = book.pages[pageIndex]
  const size = pageSize(book.format)
  const sel = page.elements.find(e => e.id === selectedId) ?? null

  const add = (el: Element) => { apply(b => addElement(b, page.id, el)); select(el.id) }
  const addText = () => add({ id: uid(), type: 'text', x: 60, y: 80, w: size.w - 120, h: 160, rotation: 0, z: nextZ(page.elements), text: 'Double-cliquez pour écrire votre texte…', style: defaultTextStyle() })
  const addPhotos = async () => {
    setError('')
    try {
      const paths = await window.api.pickImages(book.id)
      paths.forEach((src, i) => add({ id: uid(), type: 'image', src, x: 60 + i * 20, y: 120 + i * 20, w: 260, h: 200, rotation: 0, z: nextZ(page.elements) + i, frame: 'rect', border: { width: 0, color: '#FFFFFF' }, filter: { grayscale: 0, sepia: 0, brightness: 1 } }))
    } catch (e) { setError((e as Error).message) }
  }
  const addShape = (shape: ShapeElement['shape']) => {
    setShapeMenu(false)
    add({ id: uid(), type: 'shape', shape, x: 100, y: 200, w: 120, h: 120, rotation: 0, z: nextZ(page.elements), fill: '#E8B4A0', stroke: '#8B5E3C', strokeWidth: 0 })
  }
  const duplicate = () => sel && add({ ...structuredClone(sel), id: uid(), x: Math.min(sel.x + 20, size.w - sel.w), y: Math.min(sel.y + 20, size.h - sel.h), z: nextZ(page.elements) })

  return (
    <header className="toolbar">
      <Button small onClick={onBack}>← Mes livres</Button>
      <strong className="book-title">{book.title}</strong>
      <span className="sep" />
      <Button small onClick={addText}>＋ Texte</Button>
      <Button small onClick={addPhotos}>＋ Photo</Button>
      <Button small onClick={() => setSearching(true)}>＋ Image web</Button>
      <span style={{ position: 'relative' }}>
        <Button small onClick={() => setShapeMenu(v => !v)}>＋ Forme</Button>
        {shapeMenu && <div className="menu" role="menu">
          {([['rect', 'Rectangle'], ['circle', 'Cercle'], ['heart', 'Cœur'], ['star', 'Étoile']] as const).map(([k, l]) => <button key={k} role="menuitem" onClick={() => addShape(k)}>{l}</button>)}
        </div>}
      </span>
      <span className="sep" />
      <Button small onClick={undo} disabled={!past.length} title="Annuler (Ctrl+Z)">↶ Annuler</Button>
      <Button small onClick={redo} disabled={!future.length} title="Rétablir (Ctrl+Y)">↷ Rétablir</Button>
      <span className="sep" />
      <Button small disabled={!sel} onClick={() => copy(sel)}>Copier</Button>
      <Button small disabled={!clipboard} onClick={() => clipboard && add({ ...structuredClone(clipboard), id: uid(), x: 40, y: 40, z: nextZ(page.elements) })}>Coller</Button>
      <Button small disabled={!sel} onClick={duplicate}>Dupliquer</Button>
      <Button small disabled={!sel} onClick={() => sel && apply(b => bringToFront(b, page.id, sel.id))}>Premier plan</Button>
      <Button small disabled={!sel} onClick={() => { if (sel) { apply(b => removeElement(b, page.id, sel.id)); select(null) } }}>Supprimer</Button>
      <span className="grow" />
      {error && <span role="alert" className="err">{error}</span>}
      <Button small onClick={() => setZoom(zoom - 0.1)} aria-label="Réduire">－</Button>
      <span style={{ width: 52, textAlign: 'center', whiteSpace: 'nowrap' }}>{Math.round(zoom * 100)} %</span>
      <Button small onClick={() => setZoom(zoom + 0.1)} aria-label="Agrandir">＋</Button>
      <span className="sep" />
      <Button small onClick={() => window.api.openTutorial().catch((e: Error) => setError(e.message))}>Aide</Button>
      <Button small onClick={onCover}>Couverture</Button>
      <Button small variant="primary" onClick={onExport}>Exporter le livre</Button>
      {searching && <ImageSearch bookId={book.id} onClose={() => setSearching(false)} onPick={(src, credit) => {
        add({ id: uid(), type: 'image', src, credit, x: 60, y: 120, w: 280, h: 210, rotation: 0, z: nextZ(page.elements), frame: 'rect', border: { width: 0, color: '#FFFFFF' }, filter: { grayscale: 0, sepia: 0, brightness: 1 } })
        setSearching(false)
      }} />}
    </header>
  )
}
