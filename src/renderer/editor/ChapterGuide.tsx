import { useState } from 'react'
import { addChapter, chapters } from '../../shared/chapters'
import { useBook } from '../store/useBook'
import { useUi } from '../store/useUi'
import { Button } from '../components/Button'

export function ChapterGuide() {
  const [open, setOpen] = useState(false)
  const [id, setId] = useState(chapters[0].id)
  const apply = useBook(s => s.apply)
  const setPage = useUi(s => s.setPage)
  const chapter = chapters.find(c => c.id === id)!
  const add = () => {
    const before = useBook.getState().book!.pages.length
    apply(b => addChapter(b, id))
    setPage(before + 1)
    setOpen(false)
  }
  return (
    <>
      <Button onClick={() => setOpen(true)}>Chapitres guidés</Button>
      {open && (
        <div className="modal-back"><div className="modal" role="dialog" aria-label="Chapitres guidés">
          <h2>Quel souvenir voulez-vous raconter ?</h2>
          <div className="chapter-grid">
            <ul className="chapter-list">
              {chapters.map(c => <li key={c.id}><button aria-pressed={c.id === id} onClick={() => setId(c.id)}>{c.title}</button></li>)}
            </ul>
            <div>
              <h3>{chapter.title}</h3>
              <p>Quelques questions pour vous aider :</p>
              <ul className="questions">{chapter.questions.map(q => <li key={q}>{q}</li>)}</ul>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button onClick={() => setOpen(false)}>Fermer</Button>
            <Button variant="primary" onClick={add}>Ajouter ce chapitre au livre</Button>
          </div>
        </div></div>
      )}
    </>
  )
}
