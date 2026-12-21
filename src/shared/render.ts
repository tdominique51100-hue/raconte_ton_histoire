import type { Background, Book, Element, Page } from './model'
import { pageSize } from './geometry'
import { coverStyle } from './coverRender'

export type Css = Record<string, string | number>

function heartPolygon(): string {
  const pts: string[] = []
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2
    const x = 16 * Math.sin(t) ** 3
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))
    pts.push(`${(50 + (x / 34) * 100).toFixed(1)}% ${(45 + (y / 34) * 100).toFixed(1)}%`)
  }
  return `polygon(${pts.join(',')})`
}
function starPolygon(): string {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 50 : 20, a = (Math.PI / 5) * i - Math.PI / 2
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)}% ${(50 + r * Math.sin(a)).toFixed(1)}%`)
  }
  return `polygon(${pts.join(',')})`
}
const HEART = heartPolygon()
const STAR = starPolygon()

export function backgroundStyle(bg: Background): Css {
  if (bg.kind === 'color') return { background: bg.color }
  if (bg.kind === 'gradient') return { background: `linear-gradient(${bg.angle}deg, ${bg.from}, ${bg.to})` }
  const c = bg.color
  switch (bg.pattern) {
    case 'lignes': return { background: `repeating-linear-gradient(0deg, ${c}, ${c} 31px, rgba(0,0,0,.12) 32px)` }
    case 'pois': return { backgroundColor: c, backgroundImage: 'radial-gradient(rgba(0,0,0,.10) 2px, transparent 2px)', backgroundSize: '24px 24px' }
    case 'fleurs': return { backgroundColor: c, backgroundImage: 'radial-gradient(circle, rgba(201,80,60,.18) 5px, transparent 6px), radial-gradient(circle, rgba(139,94,60,.14) 3px, transparent 4px)', backgroundSize: '48px 48px, 48px 48px', backgroundPosition: '0 0, 24px 24px' }
    default: return { backgroundColor: c, backgroundImage: 'repeating-linear-gradient(45deg, rgba(120,90,50,.05) 0 2px, transparent 2px 5px)' }
  }
}

export function elementStyle(el: Element): Css {
  const base: Css = {
    position: 'absolute', left: el.x, top: el.y, width: el.w, height: el.h,
    transform: `rotate(${el.rotation}deg)`, zIndex: el.z, boxSizing: 'border-box'
  }
  if (el.type === 'text') {
    const s = el.style
    const css: Css = {
      ...base, fontFamily: `'${s.fontFamily}', serif`, fontSize: s.fontSize, color: s.color,
      fontWeight: s.bold ? 700 : 400, fontStyle: s.italic ? 'italic' : 'normal',
      textDecoration: s.underline ? 'underline' : 'none', lineHeight: s.lineHeight,
      letterSpacing: `${s.letterSpacing}px`, textAlign: s.align,
      whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', overflow: 'hidden'
    }
    if (s.shadow) css.textShadow = `${s.shadow.x}px ${s.shadow.y}px ${s.shadow.blur}px ${s.shadow.color}`
    if (s.stroke) css.WebkitTextStroke = `${s.stroke.width}px ${s.stroke.color}`
    if (s.background) css.background = s.background
    return css
  }
  if (el.type === 'image') {
    const css: Css = {
      ...base, objectFit: 'cover',
      filter: `grayscale(${el.filter.grayscale}) sepia(${el.filter.sepia}) brightness(${el.filter.brightness})`
    }
    if (el.border.width > 0) css.border = `${el.border.width}px solid ${el.border.color}`
    if (el.frame === 'round' || el.frame === 'oval') css.borderRadius = '50%'
    if (el.frame === 'heart') css.clipPath = HEART
    if (el.frame === 'polaroid') { css.background = '#fff'; css.padding = '8px 8px 36px'; css.boxShadow = '0 3px 10px rgba(0,0,0,.35)' }
    return css
  }
  const css: Css = { ...base, background: el.fill }
  if (el.strokeWidth > 0) css.border = `${el.strokeWidth}px solid ${el.stroke}`
  if (el.shape === 'circle') css.borderRadius = '50%'
  if (el.shape === 'heart') css.clipPath = HEART
  if (el.shape === 'star') css.clipPath = STAR
  return css
}

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const kebab = (k: string): string => k.replace(/[A-Z]/g, m => '-' + m.toLowerCase()).replace(/^webkit-/, '-webkit-')
const px = new Set(['left', 'top', 'width', 'height', 'fontSize', 'padding'])
export const cssText = (c: Css): string =>
  Object.entries(c).map(([k, v]) => `${kebab(k)}:${typeof v === 'number' && px.has(k) ? v + 'px' : v}`).join(';')

const resolveSrc = (base: string, src: string): string => (/^(https?:|data:|rth:|file:)/.test(src) ? src : base + src)

function elementHtml(el: Element, imageBase: string): string {
  const style = esc(cssText(elementStyle(el)))
  if (el.type === 'text') return `<div style="${style}">${esc(el.text)}</div>`
  if (el.type === 'image') return `<img alt="" style="${style}" src="${esc(resolveSrc(imageBase, el.src))}">`
  return `<div style="${style}"></div>`
}

function pageHtml(p: Page, w: number, h: number, imageBase: string): string {
  const els = [...p.elements].sort((a, b) => a.z - b.z).map(e => elementHtml(e, imageBase)).join('')
  return `<section data-role="page" class="page" style="${esc(cssText({ ...backgroundStyle(p.background), width: w, height: h }))}">${els}</section>`
}

export function coverHtml(book: Book, w: number, h: number, imageBase = ''): string {
  const c = book.cover, t = c.titleStyle
  const title = esc(c.title.trim() || 'Sans titre')
  const justify = { top: 'flex-start', center: 'center', bottom: 'flex-end' }[c.titlePlacement ?? 'center']
  const font = `display:flex;flex-direction:column;align-items:center;height:100%;padding:48px;box-sizing:border-box;font-family:'${t.fontFamily}',serif;color:${t.color};text-align:${t.align};justify-content:${justify}`
  const hs = 'color:inherit;font-family:inherit;margin:8px 0'
  const img = c.image ? `<img alt="" src="${esc(resolveSrc(imageBase, c.image))}" style="max-width:70%;max-height:40%;margin-bottom:24px;border-radius:8px">` : ''
  const shape = esc(cssText(coverStyle(c, book.format)))
  return `<section data-role="cover" class="page" style="${esc(`width:${w}px;height:${h}px;background:#fff`)}"><div style="${shape}"><div class="cover-in" style="${esc(font)}">${img}<h1 style="${hs};font-size:${t.fontSize}px;font-weight:${t.bold ? 700 : 400}">${title}</h1><h2 style="${hs};font-size:${Math.round(t.fontSize * 0.5)}px;font-weight:400">${esc(c.subtitle)}</h2><p style="${hs};font-size:${Math.round(t.fontSize * 0.4)}px">${esc(c.author)}</p></div></div></section>`
}

/** `only` : 0 = couverture seule, n ≥ 1 = n-ième page seule ; absent = tout le livre. */
export function renderBookToHtml(book: Book, imageBase: string, only?: number): string {
  const { w, h } = pageSize(book.format)
  const pages = book.pages.map((p, i) => (only === undefined || only === i + 1 ? pageHtml(p, w, h, imageBase) : '')).join('\n')
  const cover = only === undefined || only === 0 ? coverHtml(book, w, h, imageBase) : ''
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
@page{size:${w}px ${h}px;margin:0}
html,body{margin:0;padding:0}
.page{position:relative;overflow:hidden;page-break-after:always;break-after:page}
.cover-in{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:48px;box-sizing:border-box}
.cover-in h1,.cover-in h2,.cover-in p{margin:8px 0}
</style></head><body>${cover}\n${pages}</body></html>`
}
