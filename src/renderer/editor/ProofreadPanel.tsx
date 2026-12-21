import { useState } from 'react'
import { updateElement } from '../../shared/bookOps'
import { useBook } from '../store/useBook'
import { useUi } from '../store/useUi'
import { Button } from '../components/Button'

type Issue = {
  key: string; pageIndex: number; pageId: string; elId: string; start: number; end: number; word: string
  message: string; suggestions: string[]
}

export function ProofreadPanel() {
  const book = useBook(s => s.book)!
  const [issues, setIssues] = useState<Issue[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const setPage = useUi(s => s.setPage)

  const run = async () => {
    setBusy(true); setError('')
    try {
      const b = useBook.getState().book!
      const found: Issue[] = []
      for (let pi = 0; pi < b.pages.length; pi++) {
        for (const el of b.pages[pi].elements) {
          if (el.type !== 'text' || !el.text.trim()) continue
          const errs = await window.api.spellCheck(el.text, b.userDictionary)
          for (const e of errs) {
            found.push({
              key: `${el.id}:${e.start}`, pageIndex: pi, pageId: b.pages[pi].id, elId: el.id, start: e.start, end: e.end, word: e.word,
              message: 'Faute d\'orthographe', suggestions: await window.api.spellSuggest(e.word)
            })
          }
        }
      }
      setIssues(found)
    } catch { setError('La relecture a échoué. Réessayez.') } finally { setBusy(false) }
  }

  const fix = (i: Issue, replacement: string) => {
    const cur = useBook.getState().book!.pages[i.pageIndex]?.elements.find(e => e.id === i.elId)
    if (!cur || cur.type !== 'text' || cur.text.slice(i.start, i.end) !== i.word) { void run(); return }
    const text = cur.text.slice(0, i.start) + replacement + cur.text.slice(i.end)
    useBook.getState().apply(b => updateElement(b, i.pageId, i.elId, { text }))
    void run()
  }
  const addWord = (i: Issue) => {
    useBook.getState().apply(b => (b.userDictionary.includes(i.word) ? b : { ...b, userDictionary: [...b.userDictionary, i.word] }))
    void run()
  }
  const ignore = (i: Issue) => setIssues(list => list && list.filter(x => x.key !== i.key))

  return (
    <div className="proof">
      <h2 className="insp-title">Relecture</h2>
      <Button variant="primary" onClick={run} disabled={busy}>Relire tout le livre</Button>
      {busy && <p>Relecture en cours…</p>}
      {error && <p role="alert" className="err">{error}</p>}
      {issues && issues.length === 0 && !busy && <p className="ok">✓ Aucune faute trouvée. Bravo !</p>}
      <ul className="issues">
        {issues?.map(i => (
          <li key={i.key} className="issue">
            <div className="issue-head" onClick={() => setPage(i.pageIndex)}><span>Page {i.pageIndex + 1}</span> · {i.message}</div>
            <strong>{i.word}</strong>
            <div className="seg wrap">
              {i.suggestions.map(s => <button key={s} onClick={() => fix(i, s)}>{s}</button>)}
            </div>
            <div className="seg wrap">
              <button onClick={() => addWord(i)}>Ajouter au dictionnaire</button>
              <button onClick={() => ignore(i)}>Ignorer</button>
            </div>
          </li>
        ))}
      </ul>
      <p className="credit">{book.userDictionary.length} mot(s) dans votre dictionnaire personnel.</p>
    </div>
  )
}
