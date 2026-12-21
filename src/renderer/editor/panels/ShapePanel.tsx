import type { ShapeElement } from '../../../shared/model'
import { ColorPicker } from '../../components/ColorPicker'
import { Section, Slider } from '../../components/Controls'

export function ShapePanel({ el, onChange }: { el: ShapeElement; onChange: (patch: Partial<ShapeElement>) => void }) {
  return (
    <Section title="Forme">
      <ColorPicker label="Remplissage" value={el.fill} onChange={fill => onChange({ fill })} />
      <ColorPicker label="Couleur du contour" value={el.stroke} onChange={stroke => onChange({ stroke })} />
      <Slider label="Épaisseur du contour" value={el.strokeWidth} min={0} max={20} onChange={strokeWidth => onChange({ strokeWidth })} />
      <Slider label="Rotation" value={el.rotation} min={-180} max={180} onChange={rotation => onChange({ rotation })} />
    </Section>
  )
}
