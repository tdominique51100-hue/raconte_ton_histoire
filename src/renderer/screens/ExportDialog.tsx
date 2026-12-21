import { useState } from 'react'
import { changeFormat } from '../../shared/bookOps'
import type { Format } from '../../shared/model'
import type { ExportOutcome } from '../../shared/ipc'
import { useBook } from '../store/useBook'
import { Button } from '../components/Button'

const FORMATS: { v: Format; text: string; hint: string }[] = [
  { v: 'A5', text: 'A5 (livre de poche)', hint: '14,8 × 21 cm' },
  { v: 'A4', text: 'A4 (grand format)', hint: '21 × 29,7 cm' },
  { v: 'square', text: 'Carré', hint: '21 × 21 cm' }
]

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const book = useBook(s => s.book)!
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<{ kind: 'pdf' | 'png'; outcome: NonNullable<ExportOutcome> } | null>(null)

  const run = async (kind: 'pdf' | 'png') => {
    setBusy(true); setError(''); setDone(null)
    try {
      await useBook.getState().flush() // l'export lit le livre enregistré
      const outcome = kind === 'pdf' ? await window.api.exportPdf(book.id) : await window.api.exportPng(book.id)
      if (outcome) setDone({ kind, outcome })
    } catch { setError('Impossible d\'exporter le livre. Vérifiez qu\'il reste de la place sur le disque et réessayez.') }
    finally { setBusy(false) }
  }

  return (
    <div className="modal-back"><div className="modal" role="dialog" aria-label="Exporter le livre">
      <h2>Exporter « {book.title} »</h2>
      <div className="ctl"><span className="ctl-label">Format du livre</span>
        <div className="seg wrap">
          {FORMATS.map(f => (
            <button key={f.v} aria-pressed={book.format === f.v} title={f.hint} onClick={() => useBook.getState().apply(b => changeFormat(b, f.v))}>{f.text}</button>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <Button variant="primary" disabled={busy} onClick={() => run('pdf')}>Enregistrer en PDF</Button>
        <Button disabled={busy} onClick={() => run('png')}>Enregistrer les pages en images</Button>
      </div>
      {busy && <p>Création du livre en cours… cela peut prendre un moment.</p>}
      {error && <p role="alert" className="err">{error}</p>}
      {done && (
        <p className="ok">✓ Livre enregistré : {done.outcome.path}{done.kind === 'png' && done.outcome.files ? ` (${done.outcome.files.length} images)` : ''}</p>
      )}
      {done && done.outcome.warnings.length > 0 && <ul className="warn">{done.outcome.warnings.map(w => <li key={w}>{w}</li>)}</ul>}
      <p className="credit">Le PDF est prêt pour l'impression chez un imprimeur ou à la maison, et se partage facilement par e-mail.</p>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><Button onClick={onClose}>Fermer</Button></div>
    </div></div>
  )
}
