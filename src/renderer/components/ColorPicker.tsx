const PALETTE = ['#3B2A1E', '#8B5E3C', '#C9503C', '#E8A33D', '#5E8C61', '#2F4B7C', '#7B4B94', '#E8B4A0', '#F3E6C4', '#FFFFFF', '#888888', '#000000']

export function ColorPicker({ label, value, onChange }: { label: string; value: string; onChange: (c: string) => void }) {
  return (
    <div className="ctl">
      <span className="ctl-label">{label}</span>
      <div className="swatches">
        {PALETTE.map(c => (
          <button key={c} className="swatch" aria-label={`${label} ${c}`} aria-pressed={value.toLowerCase() === c.toLowerCase()} style={{ background: c }} onClick={() => onChange(c)} />
        ))}
        <input type="color" aria-label={`${label} personnalisée`} value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={e => onChange(e.target.value)} />
      </div>
    </div>
  )
}
