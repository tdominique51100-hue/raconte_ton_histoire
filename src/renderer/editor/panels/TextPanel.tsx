import type { TextElement, TextStyle } from '../../../shared/model'
import { ColorPicker } from '../../components/ColorPicker'
import { FontPicker } from '../../components/FontPicker'
import { Section, Segmented, Slider, Toggle } from '../../components/Controls'

export function TextPanel({ el, onChange }: { el: TextElement; onChange: (patch: Partial<TextElement>) => void }) {
  const s = el.style
  const set = (patch: Partial<TextStyle>) => onChange({ style: { ...s, ...patch } })
  return (
    <>
      <Section title="Police">
        <FontPicker value={s.fontFamily} onChange={fontFamily => set({ fontFamily })} />
        <Slider label="Taille" value={s.fontSize} min={8} max={120} onChange={fontSize => set({ fontSize })} />
        <div className="seg">
          <button aria-label="Gras" aria-pressed={s.bold} onClick={() => set({ bold: !s.bold })}><b>G</b></button>
          <button aria-label="Italique" aria-pressed={s.italic} onClick={() => set({ italic: !s.italic })}><i>I</i></button>
          <button aria-label="Souligné" aria-pressed={s.underline} onClick={() => set({ underline: !s.underline })}><u>S</u></button>
        </div>
        <ColorPicker label="Couleur du texte" value={s.color} onChange={color => set({ color })} />
      </Section>
      <Section title="Paragraphe">
        <Segmented label="Alignement" value={s.align} onChange={align => set({ align })}
          options={[{ v: 'left', text: 'Gauche' }, { v: 'center', text: 'Centré' }, { v: 'right', text: 'Droite' }, { v: 'justify', text: 'Justifié' }]} />
        <Slider label="Interligne" value={s.lineHeight} min={1} max={3} step={0.1} onChange={lineHeight => set({ lineHeight })} />
        <Slider label="Espacement des lettres" value={s.letterSpacing} min={-2} max={20} step={0.5} onChange={letterSpacing => set({ letterSpacing })} />
      </Section>
      <Section title="Effets">
        <Toggle label="Ombre" on={!!s.shadow} onChange={on => set({ shadow: on ? { x: 2, y: 2, blur: 4, color: '#00000066' } : undefined })} />
        {s.shadow && <Slider label="Flou de l'ombre" value={s.shadow.blur} min={0} max={20} onChange={blur => set({ shadow: { ...s.shadow!, blur } })} />}
        <Toggle label="Contour" on={!!s.stroke} onChange={on => set({ stroke: on ? { width: 1, color: '#FFFFFF' } : undefined })} />
        {s.stroke && <Slider label="Épaisseur du trait" value={s.stroke.width} min={0.5} max={6} step={0.5} onChange={width => set({ stroke: { ...s.stroke!, width } })} />}
        <Toggle label="Fond coloré" on={!!s.background} onChange={on => set({ background: on ? '#FFF3C4' : undefined })} />
        {s.background && <ColorPicker label="Couleur du fond" value={s.background} onChange={background => set({ background })} />}
      </Section>
      <Section title="Position">
        <Slider label="Rotation" value={el.rotation} min={-180} max={180} onChange={rotation => onChange({ rotation })} />
      </Section>
    </>
  )
}
