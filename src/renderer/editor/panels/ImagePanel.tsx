import type { Frame, ImageElement } from '../../../shared/model'
import { ColorPicker } from '../../components/ColorPicker'
import { Section, Slider } from '../../components/Controls'

const FRAMES: { v: Frame; text: string }[] = [
  { v: 'rect', text: 'Rectangle' }, { v: 'round', text: 'Rond' }, { v: 'oval', text: 'Ovale' }, { v: 'heart', text: 'Cœur' }, { v: 'polaroid', text: 'Polaroïd' }
]

export function ImagePanel({ el, onChange, onPick }: { el: ImageElement; onChange: (patch: Partial<ImageElement>) => void; onPick?: () => void }) {
  return (
    <>
      {onPick && <Section title="Photo"><button className="btn primary" onClick={onPick}>{el.src ? 'Changer la photo' : 'Choisir une photo'}</button></Section>}
      <Section title="Cadre">
        <div className="seg wrap">
          {FRAMES.map(f => <button key={f.v} aria-label={f.text} aria-pressed={el.frame === f.v} onClick={() => onChange({ frame: f.v })}>{f.text}</button>)}
        </div>
        <Slider label="Épaisseur de la bordure" value={el.border.width} min={0} max={20} onChange={width => onChange({ border: { ...el.border, width } })} />
        <ColorPicker label="Couleur de la bordure" value={el.border.color} onChange={color => onChange({ border: { ...el.border, color } })} />
      </Section>
      <Section title="Filtres">
        <Slider label="Noir et blanc" value={el.filter.grayscale} min={0} max={1} step={0.05} onChange={grayscale => onChange({ filter: { ...el.filter, grayscale } })} />
        <Slider label="Sépia" value={el.filter.sepia} min={0} max={1} step={0.05} onChange={sepia => onChange({ filter: { ...el.filter, sepia } })} />
        <Slider label="Luminosité" value={el.filter.brightness} min={0.4} max={1.6} step={0.05} onChange={brightness => onChange({ filter: { ...el.filter, brightness } })} />
      </Section>
      <Section title="Position">
        <Slider label="Rotation" value={el.rotation} min={-180} max={180} onChange={rotation => onChange({ rotation })} />
      </Section>
      {el.credit && <p className="credit">Photo : {el.credit.author} — {el.credit.license}</p>}
    </>
  )
}
