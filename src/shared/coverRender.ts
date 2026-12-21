import type { Cover, Format } from './model'
import { pageSize } from './geometry'
import { patterns } from './patterns'
import type { Css } from './render'

const RADIUS: Record<Cover['shape'], string> = {
  rect: '4px',
  rounded: '10px 34px 34px 10px',
  arch: '50% 50% 10px 10px / 32% 32% 10px 10px'
}

export function coverStyle(cover: Cover, format: Format): Css {
  const { w, h } = pageSize(format)
  const css: Css = {
    width: w, height: h, backgroundColor: cover.color, borderRadius: RADIUS[cover.shape] ?? RADIUS.rect,
    boxShadow: 'inset 12px 0 14px -8px rgba(0,0,0,.35)', boxSizing: 'border-box', overflow: 'hidden'
  }
  const p = patterns.find(x => x.id === cover.pattern)
  if (p && p.id !== 'aucun') {
    css.backgroundImage = `url("data:image/svg+xml;utf8,${encodeURIComponent(p.svg('#FFFFFF'))}")`
    css.backgroundRepeat = 'repeat'
  }
  return css
}
