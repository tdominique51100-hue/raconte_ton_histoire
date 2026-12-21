import { useRef } from 'react'
import type { CSSProperties, PointerEvent as RPointerEvent } from 'react'
import type { Element } from '../../shared/model'
import { moveBy, resizeBy, snap, pageSize } from '../../shared/geometry'
import type { Handle } from '../../shared/geometry'
import { updateElement } from '../../shared/bookOps'
import { elementStyle, backgroundStyle } from '../../shared/render'
import { useBook } from '../store/useBook'
import { useUi } from '../store/useUi'
import { imageUrl } from './PageView'
import { SpellTextarea } from './SpellTextarea'
import { choosePhoto, dropPhotos } from '../photos'

const HANDLES: Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
const pos: Record<Handle, CSSProperties> = {
  nw: { left: -7, top: -7, cursor: 'nwse-resize' }, n: { left: 'calc(50% - 7px)', top: -7, cursor: 'ns-resize' },
  ne: { right: -7, top: -7, cursor: 'nesw-resize' }, e: { right: -7, top: 'calc(50% - 7px)', cursor: 'ew-resize' },
  se: { right: -7, bottom: -7, cursor: 'nwse-resize' }, s: { left: 'calc(50% - 7px)', bottom: -7, cursor: 'ns-resize' },
  sw: { left: -7, bottom: -7, cursor: 'nesw-resize' }, w: { left: -7, top: 'calc(50% - 7px)', cursor: 'ew-resize' }
}

type Drag = { mode: 'move' | 'resize' | 'rotate'; handle?: Handle; sx: number; sy: number; orig: Element }

export function Canvas() {
  const book = useBook(s => s.book)!
  const { begin, applyLive, commit, apply } = useBook.getState()
  const { pageIndex, selectedId, editingId, zoom, select, edit } = useUi()
  const drag = useRef<Drag | null>(null)
  const typing = useRef(false)
  const page = book.pages[pageIndex]
  if (!page) return null
  const size = pageSize(book.format)

  const start = (e: RPointerEvent, el: Element, mode: Drag['mode'], handle?: Handle) => {
    e.stopPropagation()
    select(el.id)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    begin()
    drag.current = { mode, handle, sx: e.clientX, sy: e.clientY, orig: el }
  }
  const move = (e: RPointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.sx) / zoom, dy = (e.clientY - d.sy) / zoom
    let next: Element = d.orig
    if (d.mode === 'move') next = moveBy(d.orig, e.altKey ? dx : snap(dx, 4), e.altKey ? dy : snap(dy, 4), size)
    else if (d.mode === 'resize') next = resizeBy(d.orig, d.handle!, dx, dy)
    else {
      const cx = d.orig.x + d.orig.w / 2, cy = d.orig.y + d.orig.h / 2
      const host = (e.currentTarget as HTMLElement).closest('[data-page]')!.getBoundingClientRect()
      const px = (e.clientX - host.left) / zoom, py = (e.clientY - host.top) / zoom
      let deg = (Math.atan2(py - cy, px - cx) * 180) / Math.PI + 90
      if (!e.shiftKey) deg = Math.round(deg / 5) * 5
      next = { ...d.orig, rotation: Math.round(deg) }
    }
    applyLive(b => updateElement(b, page.id, d.orig.id, { x: next.x, y: next.y, w: next.w, h: next.h, rotation: next.rotation }))
  }
  const end = () => { if (drag.current) { drag.current = null; commit() } }

  return (
    <div className="canvas-wrap" onPointerDown={() => select(null)}>
      <div data-page
        onDragOver={e => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault() }}
        onDrop={e => { e.preventDefault(); void dropPhotos(page.id, Array.from(e.dataTransfer.files)) }}
        style={{ ...(backgroundStyle(page.background) as CSSProperties), width: size.w, height: size.h, position: 'relative', transform: `scale(${zoom})`, transformOrigin: 'top center', boxShadow: '0 10px 40px rgba(94,59,34,.3)', flex: 'none', marginBottom: size.h * (zoom - 1) }}>
        <div data-margin-guide aria-hidden style={{ position: 'absolute', top: page.margin, left: page.margin, right: page.margin, bottom: page.margin, border: '1px dashed rgba(139,94,60,.35)', pointerEvents: 'none', zIndex: 9999 }} />
        {[...page.elements].sort((a, b) => a.z - b.z).map(el => {
          const selected = el.id === selectedId
          const common = { onPointerDown: (e: RPointerEvent) => editingId !== el.id && start(e, el, 'move'), onPointerMove: move, onPointerUp: end }
          if (el.type === 'text' && editingId === el.id) {
            return <SpellTextarea key={el.id} value={el.text} userWords={book.userDictionary}
              style={{ ...(elementStyle(el) as CSSProperties), overflow: 'visible' }}
              onChange={text => { if (!typing.current) { begin(); typing.current = true } applyLive(b => updateElement(b, page.id, el.id, { text })) }}
              onCommit={text => { if (!typing.current) begin(); applyLive(b => updateElement(b, page.id, el.id, { text })); commit(); typing.current = false }} onDone={() => edit(null)}
              onAddWord={word => apply(b => (b.userDictionary.includes(word) ? b : { ...b, userDictionary: [...b.userDictionary, word] }))} />
          }
          const wrap: CSSProperties = { position: 'absolute', left: el.x, top: el.y, width: el.w, height: el.h, transform: `rotate(${el.rotation}deg)`, zIndex: el.z, boxSizing: 'border-box', cursor: 'move', outline: selected ? '2px solid var(--accent)' : 'none', outlineOffset: 2 }
          // Le visuel (découpe en cœur, filtres…) est dans un cadre intérieur ; les poignées restent dans l'enveloppe pour ne jamais être rognées.
          const inner: CSSProperties = { ...(elementStyle(el) as CSSProperties), position: 'relative', left: 0, top: 0, width: '100%', height: '100%', transform: 'none', zIndex: 'auto', overflow: 'visible', pointerEvents: 'none' }
          return (
            <div key={el.id} data-el={el.id} style={wrap} {...common}
              onDoubleClick={() => { if (el.type === 'text') edit(el.id); else if (el.type === 'image' && !el.src) void choosePhoto(page.id, el.id) }}>
              <div style={inner}>
                {el.type === 'text' && <span style={{ display: 'block', width: '100%', height: '100%', overflow: 'hidden' }}>{el.text}</span>}
                {el.type === 'image' && !el.src && <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', background: '#F1E6D3', border: '2px dashed #B79B7A', borderRadius: 'inherit', color: '#7A6554', fontSize: 16, boxSizing: 'border-box' }}>📷 Ajoutez une photo<br />(double-clic)</div>}
                {el.type === 'image' && !!el.src && <img alt="" draggable={false} src={imageUrl(book.id, el.src)} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit', clipPath: 'inherit' }} />}
              </div>
              {selected && HANDLES.map(h => (
                <div key={h} data-handle={h} style={{ position: 'absolute', width: 14, height: 14, background: '#fff', border: '2px solid var(--accent)', borderRadius: 3, ...pos[h] }}
                  onPointerDown={e => start(e, el, 'resize', h)} onPointerMove={move} onPointerUp={end} />
              ))}
              {selected && <div data-handle="rotate" title="Tourner" style={{ position: 'absolute', left: 'calc(50% - 9px)', top: -34, width: 18, height: 18, borderRadius: '50%', background: 'var(--accent)', cursor: 'grab' }}
                onPointerDown={e => start(e, el, 'rotate')} onPointerMove={move} onPointerUp={end} />}
            </div>
          )
        })}
      </div>
    </div>
  )
}
