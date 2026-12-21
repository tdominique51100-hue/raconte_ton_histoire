import { useRef } from 'react'
import { addPage, movePage, removePage } from '../../shared/bookOps'
import { useBook } from '../store/useBook'
import { useUi } from '../store/useUi'
import { PageView } from './PageView'
import { Button } from '../components/Button'

export function Thumbnails() {
  const book = useBook(s => s.book)!
  const apply = useBook(s => s.apply)
  const { pageIndex, setPage } = useUi()
  const from = useRef<number | null>(null)

  const duplicate = () => apply(b => {
    const src = b.pages[pageIndex]
    const copy = structuredClone(src); copy.id = crypto.randomUUID(); copy.elements.forEach(e => { e.id = crypto.randomUUID() })
    const pages = [...b.pages]; pages.splice(pageIndex + 1, 0, copy)
    return { ...b, pages }
  })
  const remove = () => {
    if (book.pages.length <= 1) return
    if (!window.confirm('Supprimer cette page ?')) return
    apply(b => removePage(b, b.pages[pageIndex].id)); setPage(Math.max(0, pageIndex - 1))
  }

  return (
    <nav className="thumbs" aria-label="Pages">
      {book.pages.map((p, i) => (
        <div key={p.id} className={`thumb ${i === pageIndex ? 'on' : ''}`} draggable
          onDragStart={() => { from.current = i }} onDragOver={e => e.preventDefault()}
          onDrop={() => { if (from.current !== null && from.current !== i) { apply(b => movePage(b, from.current!, i)); setPage(i) } from.current = null }}
          onClick={() => setPage(i)} aria-label={`Page ${i + 1}`}>
          <PageView page={p} format={book.format} bookId={book.id} scale={0.17} />
          <span>{i + 1}</span>
        </div>
      ))}
      <div className="thumb-actions">
        <Button small onClick={() => { apply(b => addPage(b, pageIndex + 1)); setPage(pageIndex + 1) }}>+ Page</Button>
        <Button small onClick={duplicate}>Dupliquer</Button>
        <Button small onClick={remove} disabled={book.pages.length <= 1}>Supprimer</Button>
      </div>
    </nav>
  )
}
