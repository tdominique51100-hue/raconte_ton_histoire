import { useState } from 'react'
import type { Cover } from '../../shared/model'
import { pageSize } from '../../shared/geometry'
import { coverHtml } from '../../shared/render'
import { patterns } from '../../shared/patterns'
import { useBook } from '../store/useBook'
import { Button } from '../components/Button'
import { ColorPicker } from '../components/ColorPicker'
import { FontPicker } from '../components/FontPicker'
import { Section, Segmented, Slider } from '../components/Controls'

export function CoverEditor({ onBack }: { onBack: () => void }) {
  const book = useBook(s => s.book)!
  const apply = useBook(s => s.apply)
  const [error, setError] = useState('')
  const c = book.cover
  const set = (patch: Partial<Cover>) => apply(b => ({ ...b, cover: { ...b.cover, ...patch } }), `cover:${Object.keys(patch).join(',')}`)
  const setTitleStyle = (patch: Partial<Cover['titleStyle']>) => set({ titleStyle: { ...c.titleStyle, ...patch } })
  const { w, h } = pageSize(book.format)
  const scale = Math.min(560 / h, 420 / w)

  const pickImage = async () => {
    setError('')
    try { const r = await window.api.pickImages(book.id); if (r.srcs[0]) set({ image: r.srcs[0] }); if (r.errors.length) setError(r.errors.join(' ')) } catch (e) { setError((e as Error).message) }
  }

  return (
    <div className="editor">
      <header className="toolbar">
        <Button small onClick={async () => { await useBook.getState().flush(); onBack() }}>← Retour au livre</Button>
        <strong className="book-title">Couverture du livre</strong>
        <span className="grow" />
        <Button small onClick={useBook.getState().undo}>↶ Annuler</Button>
      </header>
      <div className="cover-body">
        <aside className="inspector">
          <Section title="Textes">
            <label className="field">Titre<input value={c.title} onChange={e => set({ title: e.target.value })} /></label>
            <label className="field">Sous-titre<input value={c.subtitle} onChange={e => set({ subtitle: e.target.value })} /></label>
            <label className="field">Auteur<input value={c.author} onChange={e => set({ author: e.target.value })} /></label>
          </Section>
          <Section title="Forme et couleur">
            <Segmented label="Forme" value={c.shape} onChange={shape => set({ shape })} options={[{ v: 'rect', text: 'Rectangle' }, { v: 'rounded', text: 'Arrondie' }, { v: 'arch', text: 'Arche' }]} />
            <ColorPicker label="Couleur de la couverture" value={c.color} onChange={color => set({ color })} />
            <div className="ctl"><span className="ctl-label">Motif</span>
              <div className="seg wrap">{patterns.map(p => <button key={p.id} aria-pressed={c.pattern === p.id} onClick={() => set({ pattern: p.id })}>{p.name}</button>)}</div>
            </div>
          </Section>
          <Section title="Police du titre">
            <FontPicker value={c.titleStyle.fontFamily} onChange={fontFamily => setTitleStyle({ fontFamily })} />
            <Slider label="Taille du titre" value={c.titleStyle.fontSize} min={16} max={96} onChange={fontSize => setTitleStyle({ fontSize })} />
            <ColorPicker label="Couleur du titre" value={c.titleStyle.color} onChange={color => setTitleStyle({ color })} />
            <Segmented label="Placement" value={c.titlePlacement ?? 'center'} onChange={titlePlacement => set({ titlePlacement })} options={[{ v: 'top', text: 'Haut' }, { v: 'center', text: 'Milieu' }, { v: 'bottom', text: 'Bas' }]} />
          </Section>
          <Section title="Image de couverture">
            <div style={{ display: 'flex', gap: 8 }}>
              <Button small onClick={pickImage}>{c.image ? 'Changer la photo' : 'Ajouter une photo'}</Button>
              {c.image && <Button small onClick={() => set({ image: undefined })}>Retirer</Button>}
            </div>
            {error && <p role="alert" className="err">{error}</p>}
          </Section>
        </aside>
        <div className="cover-preview">
          <div style={{ width: w * scale, height: h * scale }}>
            <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: '0 0', boxShadow: '0 10px 40px rgba(94,59,34,.35)' }}
              dangerouslySetInnerHTML={{ __html: coverHtml(book, w, h, `rth://book/${book.id}/`) }} />
          </div>
        </div>
      </div>
    </div>
  )
}
