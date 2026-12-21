import { useEffect, useState } from 'react'
import type { Book } from '../../shared/model'
import type { BookSummary } from '../../shared/ipc'
import { Button } from '../components/Button'
import { templates } from '../templates'

type Item = BookSummary

export function Library({ onOpen }: { onOpen: (b: Book) => void }) {
  const [items, setItems] = useState<Item[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [tpl, setTpl] = useState(templates[0].id)
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [update, setUpdate] = useState<{ version: string; url: string } | null>(null)
  useEffect(() => {
    if (localStorage.getItem('rth-no-update-check')) return
    let alive = true
    Promise.resolve(window.api.checkUpdate?.()).then(u => { if (alive && u) setUpdate(u) }).catch(() => {})
    return () => { alive = false }
  }, [])

  const refresh = () => window.api.listBooks().then(setItems).catch(() => setError('Impossible de lire vos livres.'))
  useEffect(() => { void refresh() }, [])

  const create = async () => {
    const book = templates.find(t => t.id === tpl)!.make(title.trim())
    try { await window.api.saveBook(book); onOpen(book) }
    catch { setError('Impossible de créer le livre.') }
  }
  const open = async (id: string) => {
    try { onOpen(await window.api.loadBook(id)) } catch (e) { setError((e as Error).message) }
  }
  const remove = async (it: Item) => {
    if (!window.confirm(`Supprimer définitivement « ${it.title} » ?`)) return
    await window.api.deleteBook(it.id); void refresh()
  }

  return (
    <main className="library">
      <header>
        <h1>Mes livres</h1>
        <div style={{ display: 'flex', gap: 12 }}>
          <Button onClick={() => window.api.openTutorial().catch((e: Error) => setError(e.message))}>Aide : tutoriel PDF</Button>
          <Button variant="primary" onClick={() => setCreating(true)}>Nouveau livre</Button>
        </div>
      </header>
      {update && (
        <p className="update-banner" role="status" style={{ background: '#FFF3D6', border: '1px solid #E8C36A', borderRadius: 10, padding: '12px 16px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <span>🎁 Une nouvelle version du logiciel est disponible : <strong>{update.version}</strong>.</span>
          <Button small variant="primary" onClick={() => { void window.api.openExternal(update.url) }}>Télécharger</Button>
          <Button small onClick={() => { localStorage.setItem('rth-no-update-check', '1'); setUpdate(null) }}>Ne plus vérifier</Button>
        </p>
      )}
      {error && <p role="alert" style={{ color: 'var(--accent)' }}>{error}</p>}
      {items && items.length === 0 && (
        <section className="empty"><h2>Commencez votre premier livre</h2><p>Racontez votre histoire à vos petits-enfants, page après page.</p></section>
      )}
      <div className="books">
        {items?.map(it => (
          <article key={it.id} className="card">
            {it.damaged
              ? <div className="cover" style={{ background: '#9A8F85' }}>Livre endommagé<small style={{ display: 'block', fontSize: 13, marginTop: 8 }}>{it.damaged}</small></div>
              : <div className="cover" style={{ background: '#8B5E3C' }} onClick={() => open(it.id)}>{it.title}</div>}
            <div className="row">
              {!it.damaged && <Button small onClick={() => open(it.id)}>Ouvrir</Button>}
              <Button small onClick={() => remove(it)}>Supprimer</Button>
            </div>
          </article>
        ))}
      </div>
      {creating && (
        <div className="modal-back"><div className="modal" role="dialog" aria-label="Nouveau livre">
          <h2>Quel style pour votre livre ?</h2>
          <div className="templates">
            {templates.map(t => (
              <button key={t.id} className="tpl" aria-pressed={tpl === t.id} onClick={() => setTpl(t.id)}>
                <div className="swatch" style={{ background: t.swatch }} />{t.name}
              </button>
            ))}
          </div>
          <label className="field">Titre du livre
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex. : L'histoire de ma vie" autoFocus />
          </label>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button onClick={() => setCreating(false)}>Annuler</Button>
            <Button variant="primary" disabled={!title.trim()} onClick={create}>Créer le livre</Button>
          </div>
        </div></div>
      )}
    </main>
  )
}
