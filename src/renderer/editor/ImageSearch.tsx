import { useState } from 'react'
import type { ImageElement } from '../../shared/model'
import type { WebImage } from '../../shared/ipc'
import { Button } from '../components/Button'

type Credit = NonNullable<ImageElement['credit']>

export function ImageSearch({ bookId, onPick, onClose }: { bookId: string; onPick: (src: string, credit: Credit) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<WebImage[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const search = async () => {
    setBusy(true); setError('')
    try { setResults(await window.api.searchImages(q)) } catch (e) { setResults(null); setError((e as Error).message) } finally { setBusy(false) }
  }
  const insert = async (r: WebImage) => {
    setBusy(true); setError('')
    try { const src = await window.api.importWebImage(bookId, r.full); onPick(src, { author: r.author, license: r.license, url: r.sourceUrl }) }
    catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="modal-back"><div className="modal wide" role="dialog" aria-label="Chercher des images">
      <h2>Chercher une illustration sur le web</h2>
      <form className="search-row" onSubmit={e => { e.preventDefault(); if (q.trim()) void search() }}>
        <label className="field grow">Que cherchez-vous ?<input value={q} onChange={e => setQ(e.target.value)} placeholder="Ex. : rose, vieux vélo, mer…" autoFocus /></label>
        <Button variant="primary" type="submit" disabled={!q.trim() || busy}>Rechercher</Button>
      </form>
      {error && <p role="alert" className="err">{error}</p>}
      {busy && <p>Un instant…</p>}
      {results && results.length === 0 && !busy && <p>Aucune image trouvée. Essayez un autre mot.</p>}
      <div className="results">
        {results?.map(r => (
          <figure key={r.full}>
            <img src={r.thumb} alt="" loading="lazy" />
            <figcaption>{r.author} · {r.license}</figcaption>
            <Button small disabled={busy} onClick={() => insert(r)}>Insérer</Button>
          </figure>
        ))}
      </div>
      <p className="credit">Images libres de droits (Wikimedia Commons, Openverse). Le nom de l'auteur est conservé avec la photo.</p>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}><Button onClick={onClose}>Fermer</Button></div>
    </div></div>
  )
}
