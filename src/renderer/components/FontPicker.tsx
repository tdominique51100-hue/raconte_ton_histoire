import { categoryLabels, fonts } from '../fonts'
import type { FontEntry } from '../fonts'

export function FontPicker({ value, onChange }: { value: string; onChange: (family: string) => void }) {
  const cats = Object.keys(categoryLabels) as FontEntry['category'][]
  return (
    <div className="ctl">
      <span className="ctl-label">Police</span>
      <div className="fontlist" role="listbox" aria-label="Police">
        {cats.map(c => (
          <div key={c}>
            <div className="fontcat">{categoryLabels[c]}</div>
            {fonts.filter(f => f.category === c).map(f => (
              <button key={f.family} aria-label={f.family} aria-pressed={value === f.family} style={{ fontFamily: `'${f.family}'` }} onClick={() => onChange(f.family)}>{f.family}</button>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
