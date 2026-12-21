import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { SpellError } from '../../shared/ipc'

type Props = {
  value: string; style: CSSProperties; userWords: string[]; debounceMs?: number
  onChange?: (text: string) => void; onCommit: (text: string) => void; onAddWord: (word: string) => void; onDone?: () => void
}

/** Zone de texte avec fautes soulignées en rouge (calque derrière le texte) et menu de correction au clic droit. */
export function SpellTextarea({ value, style, userWords, debounceMs = 400, onChange, onCommit, onAddWord, onDone }: Props) {
  const [text, setTextState] = useState(value)
  const setText = (t: string): void => { latest.current = t; setTextState(t) }
  const [errors, setErrors] = useState<SpellError[]>([])
  const [ignored, setIgnored] = useState<string[]>([])
  const [menu, setMenu] = useState<{ x: number; y: number; err: SpellError; suggestions: string[] } | null>(null)
  const ref = useRef<HTMLTextAreaElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  // Le champ peut disparaître sans perdre le focus (clic sur la page) : on enregistre alors à la fermeture.
  const latest = useRef(value)
  const committed = useRef(value)
  const commitRef = useRef(onCommit)
  commitRef.current = onCommit
  const commit = (t: string): void => { if (t !== committed.current) { committed.current = t; commitRef.current(t) } }
  useEffect(() => () => { commit(latest.current) }, [])

  useEffect(() => {
    if (!text.trim()) { setErrors([]); return }
    let cancelled = false
    const t = setTimeout(() => {
      window.api.spellCheck(text, userWords).then(e => { if (!cancelled) setErrors(e) }).catch(() => { if (!cancelled) setErrors([]) })
    }, debounceMs)
    return () => { cancelled = true; clearTimeout(t) }
  }, [text, userWords, debounceMs])

  const shown = errors.filter(e => !ignored.includes(e.word))
  const parts: React.ReactNode[] = []
  const shownInOrder: SpellError[] = []
  let pos = 0
  for (const e of shown) {
    if (e.start < pos || e.end > text.length) continue
    shownInOrder.push(e)
    parts.push(text.slice(pos, e.start))
    parts.push(<span key={e.start} className="misspelled">{text.slice(e.start, e.end)}</span>)
    pos = e.end
  }
  parts.push(text.slice(pos) + '\n')

  const onContext = (ev: React.MouseEvent) => {
    const { clientX: x, clientY: y } = ev
    // 1) mot sous la souris (position à l'écran) ; 2) à défaut, mot sous le curseur de saisie
    const spans = Array.from(backdrop.current?.querySelectorAll('.misspelled') ?? [])
    const hit = spans.findIndex(sp => Array.from(sp.getClientRects()).some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom))
    const caret = ref.current?.selectionStart ?? 0
    const err = hit >= 0 ? shownInOrder[hit] : shown.find(e => caret >= e.start && caret <= e.end)
    if (!err) return
    ev.preventDefault()
    void window.api.spellSuggest(err.word).then(suggestions => setMenu({ x, y, err, suggestions })).catch(() => setMenu({ x, y, err, suggestions: [] }))
  }
  const replace = (err: SpellError, word: string) => {
    const next = text.slice(0, err.start) + word + text.slice(err.end)
    setText(next); onChange?.(next); commit(next); setMenu(null); ref.current?.focus()
  }

  const common: CSSProperties = { ...style, position: 'absolute', inset: 0, margin: 0, left: 0, top: 0, width: '100%', height: '100%', transform: 'none', zIndex: 'auto' }
  return (
    <div style={{ ...style, background: 'none', border: 'none', padding: 0, overflow: 'visible' }}>
      <div style={{ position: 'relative', width: '100%', height: '100%' }}>
        <div ref={backdrop} aria-hidden className="spell-backdrop" style={{ ...common, color: 'transparent', pointerEvents: 'none', overflow: 'hidden', border: '2px dashed transparent' }}>{parts}</div>
        <textarea ref={ref} aria-label="Texte" autoFocus value={text} spellCheck={false} data-editing
          style={{ ...common, background: 'transparent', border: '2px dashed var(--accent)', resize: 'none', outline: 'none', zIndex: 1 }}
          onChange={e => { setText(e.target.value); onChange?.(e.target.value) }} onBlur={e => { if (menuRef.current?.contains(e.relatedTarget as Node | null)) return; commit(text); onDone?.() }}
          onKeyDown={e => { if (e.key === 'Escape') setMenu(null) }} onContextMenu={onContext}
          onPointerDown={e => e.stopPropagation()} />
      </div>
      {menu && (
        <div ref={menuRef} className="menu spell-menu" role="menu" onPointerDown={e => e.stopPropagation()} style={{ position: 'fixed', left: menu.x, top: menu.y }}>
          {menu.suggestions.length === 0 && <span style={{ padding: '10px 16px', color: 'var(--ink-soft)' }}>Aucune suggestion</span>}
          {menu.suggestions.map(s => <button key={s} role="menuitem" onClick={() => replace(menu.err, s)}>{s}</button>)}
          <button role="menuitem" onClick={() => { onAddWord(menu.err.word); setMenu(null); ref.current?.focus() }}>Ajouter au dictionnaire</button>
          <button role="menuitem" onClick={() => { setIgnored(i => [...i, menu.err.word]); setMenu(null); ref.current?.focus() }}>Ignorer</button>
        </div>
      )}
    </div>
  )
}
