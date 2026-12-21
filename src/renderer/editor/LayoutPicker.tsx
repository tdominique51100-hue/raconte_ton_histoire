import { layouts, applyLayout } from '../../shared/layouts'
import type { Page } from '../../shared/model'
import { useBook } from '../store/useBook'
import { useUi } from '../store/useUi'
import { PageView } from './PageView'

export function LayoutPicker() {
  const book = useBook(s => s.book)!
  const apply = useBook(s => s.apply)
  const page = book.pages[useUi(s => s.pageIndex)]
  return (
    <div className="ctl">
      <span className="ctl-label">Mises en page prêtes à l'emploi</span>
      <div className="layouts">
        {layouts.map(l => {
          const preview: Page = { ...page, elements: l.build(book.format, page.margin).map(e => (e.type === 'image' ? { ...e, src: 'data:image/svg+xml;utf8,<svg xmlns=%27http://www.w3.org/2000/svg%27/>' } : e)) }
          return (
            <button key={l.id} className="layout" aria-label={l.name} title={l.name} onClick={() => apply(b => applyLayout(b, page.id, l.id))}>
              <PageView page={{ ...preview, background: { kind: 'color', color: '#FFFDF8' } }} format={book.format} bookId={book.id} scale={0.12} />
              <span>{l.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
