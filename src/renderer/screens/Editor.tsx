import { useEffect, useState } from 'react'
import { addElement, removeElement } from '../../shared/bookOps'
import { useBook } from '../store/useBook'
import { useUi } from '../store/useUi'
import { Canvas } from '../editor/Canvas'
import { Thumbnails } from '../editor/Thumbnails'
import { Toolbar } from '../editor/Toolbar'
import { Inspector } from '../editor/Inspector'
import { ProofreadPanel } from '../editor/ProofreadPanel'

export function Editor({ onBack, onCover, onExport }: { onBack: () => void; onCover: () => void; onExport: () => void }) {
  const book = useBook(s => s.book)
  const saving = useBook(s => s.dirty)
  const [tab, setTab] = useState<'settings' | 'proof'>('settings')
  const saveError = useBook(s => s.saveError)
  const notice = useUi(s => s.notice)
  const pageIndex = useUi(s => s.pageIndex)
  const pageCount = book?.pages.length ?? 0
  const outOfRange = !!book && (pageIndex >= pageCount || pageIndex < 0)
  useEffect(() => { if (outOfRange) useUi.getState().setPage(Math.max(0, Math.min(pageIndex, pageCount - 1))) }, [outOfRange, pageIndex, pageCount])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable) return
      const st = useBook.getState(), ui = useUi.getState()
      const page = st.book?.pages[ui.pageIndex]
      const sel = page?.elements.find(x => x.id === ui.selectedId)
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); st.undo() }
      else if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); st.redo() }
      else if (mod && e.key.toLowerCase() === 'c' && sel) ui.copy(sel)
      else if (mod && e.key.toLowerCase() === 'v' && ui.clipboard && page) {
        const el = { ...structuredClone(ui.clipboard), id: crypto.randomUUID(), x: 40, y: 40 }
        st.apply(b => addElement(b, page.id, el)); ui.select(el.id)
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && sel && page) { st.apply(b => removeElement(b, page.id, sel.id)); ui.select(null) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!book || outOfRange) return null
  const back = async () => { await useBook.getState().flush(); onBack() }
  return (
    <div className="editor">
      <Toolbar onBack={back} onCover={onCover} onExport={onExport} />
      <div className="editor-body">
        <Thumbnails />
        <Canvas />
        <aside className="inspector" aria-label="Panneau latéral">
          <div className="tabs">
            <button aria-pressed={tab === 'settings'} onClick={() => setTab('settings')}>Réglages</button>
            <button aria-pressed={tab === 'proof'} onClick={() => setTab('proof')}>Relecture</button>
          </div>
          {tab === 'settings' ? <Inspector /> : <ProofreadPanel />}
        </aside>
      </div>
      {notice && <div role="alert" className="err" style={{ padding: '6px 16px' }}>{notice} <button className="btn small" onClick={() => useUi.getState().setNotice('')}>OK</button></div>}
      <footer className="status" role="status">{saveError ? <span className="err">⚠ {saveError}</span> : saving ? 'Enregistrement…' : '✓ Tout est enregistré'}</footer>
    </div>
  )
}
