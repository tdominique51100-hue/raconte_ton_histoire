import type { ReactNode } from 'react'

export function Slider({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <div className="ctl">
      <span className="ctl-label">{label} <output>{Math.round(value * 100) / 100}</output></span>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} />
    </div>
  )
}

export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="ctl row"><input type="checkbox" checked={on} onChange={e => onChange(e.target.checked)} /> <span>{label}</span></label>
  )
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; text: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="ctl">
      <span className="ctl-label">{label}</span>
      <div className="seg">
        {options.map(o => <button key={o.v} aria-pressed={value === o.v} onClick={() => onChange(o.v)}>{o.text}</button>)}
      </div>
    </div>
  )
}

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="panel-section"><h3>{title}</h3>{children}</section>
)
