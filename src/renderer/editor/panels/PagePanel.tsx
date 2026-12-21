import type { Background, Page } from '../../../shared/model'
import { ColorPicker } from '../../components/ColorPicker'
import { Section, Slider } from '../../components/Controls'

const PATTERNS = ['lignes', 'pois', 'papier', 'fleurs'] as const
const baseColor = (b: Background): string => (b.kind === 'color' ? b.color : b.kind === 'gradient' ? b.from : b.color)

export function PagePanel({ page, onChange, extra }: { page: Page; onChange: (patch: Partial<Page>) => void; extra?: React.ReactNode }) {
  const bg = page.background
  const set = (background: Background) => onChange({ background })
  const c = baseColor(bg)
  return (
    <>
      <Section title="Fond de la page">
        <div className="seg">
          <button aria-pressed={bg.kind === 'color'} onClick={() => set({ kind: 'color', color: c })}>Uni</button>
          <button aria-pressed={bg.kind === 'gradient'} onClick={() => set({ kind: 'gradient', from: c, to: '#F3E6C4', angle: 180 })}>Dégradé</button>
          <button aria-pressed={bg.kind === 'pattern'} onClick={() => set({ kind: 'pattern', pattern: 'papier', color: c })}>Motif</button>
        </div>
        {bg.kind === 'color' && <ColorPicker label="Couleur du fond" value={bg.color} onChange={color => set({ kind: 'color', color })} />}
        {bg.kind === 'gradient' && <>
          <ColorPicker label="Couleur de départ" value={bg.from} onChange={from => set({ ...bg, from })} />
          <ColorPicker label="Couleur d'arrivée" value={bg.to} onChange={to => set({ ...bg, to })} />
          <Slider label="Angle" value={bg.angle} min={0} max={360} onChange={angle => set({ ...bg, angle })} />
        </>}
        {bg.kind === 'pattern' && <>
          <div className="seg wrap">{PATTERNS.map(p => <button key={p} aria-pressed={bg.pattern === p} onClick={() => set({ ...bg, pattern: p })}>{p[0].toUpperCase() + p.slice(1)}</button>)}</div>
          <ColorPicker label="Couleur du papier" value={bg.color} onChange={color => set({ ...bg, color })} />
        </>}
      </Section>
      <Section title="Mise en page">
        <Slider label="Marges" value={page.margin} min={0} max={120} onChange={margin => onChange({ margin })} />
        {extra}
      </Section>
    </>
  )
}
