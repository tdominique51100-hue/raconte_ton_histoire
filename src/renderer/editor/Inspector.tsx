import { updateElement } from '../../shared/bookOps'
import type { Element, Page } from '../../shared/model'
import { useBook } from '../store/useBook'
import { useUi } from '../store/useUi'
import { TextPanel } from './panels/TextPanel'
import { ImagePanel } from './panels/ImagePanel'
import { ShapePanel } from './panels/ShapePanel'
import { PagePanel } from './panels/PagePanel'
import { LayoutPicker } from './LayoutPicker'
import { ChapterGuide } from './ChapterGuide'

export function Inspector() {
  const book = useBook(s => s.book)!
  const apply = useBook(s => s.apply)
  const { pageIndex, selectedId } = useUi()
  const page = book.pages[pageIndex]
  const el = page?.elements.find(e => e.id === selectedId)
  if (!page) return null
  const patchEl = (patch: Partial<Element>) => apply(b => updateElement(b, page.id, el!.id, patch))
  const patchPage = (patch: Partial<Page>) => apply(b => ({ ...b, pages: b.pages.map(p => (p.id === page.id ? { ...p, ...patch } : p)) }))
  return (
    <>
      <h2 className="insp-title">{!el ? 'Cette page' : el.type === 'text' ? 'Texte' : el.type === 'image' ? 'Photo' : 'Forme'}</h2>
      {!el && <PagePanel page={page} onChange={patchPage} extra={<><LayoutPicker /><ChapterGuide /></>} />}
      {el?.type === 'text' && <TextPanel el={el} onChange={patchEl} />}
      {el?.type === 'image' && <ImagePanel el={el} onChange={patchEl} />}
      {el?.type === 'shape' && <ShapePanel el={el} onChange={patchEl} />}
    </>
  )
}
