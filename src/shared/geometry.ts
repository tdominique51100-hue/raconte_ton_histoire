import type { Element, Format } from './model'

const SIZES: Record<Format, { w: number; h: number }> = {
  A5: { w: 559, h: 794 }, A4: { w: 794, h: 1123 }, square: { w: 794, h: 794 }
}
export const pageSize = (f: Format): { w: number; h: number } => ({ ...SIZES[f] })

export const MIN_SIZE = 20
export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const clamp = (v: number, lo: number, hi: number): number => Math.min(Math.max(v, lo), hi)

export function moveBy(el: Element, dx: number, dy: number, page: { w: number; h: number }): Element {
  return { ...el, x: clamp(el.x + dx, 0, Math.max(0, page.w - el.w)), y: clamp(el.y + dy, 0, Math.max(0, page.h - el.h)) }
}

export function resizeBy(el: Element, handle: Handle, dx: number, dy: number): Element {
  let { x, y, w, h } = el
  if (handle.includes('e')) w = Math.max(MIN_SIZE, el.w + dx)
  if (handle.includes('s')) h = Math.max(MIN_SIZE, el.h + dy)
  if (handle.includes('w')) { w = Math.max(MIN_SIZE, el.w - dx); x = el.x + (el.w - w) }
  if (handle.includes('n')) { h = Math.max(MIN_SIZE, el.h - dy); y = el.y + (el.h - h) }
  return { ...el, x, y, w, h }
}

export const snap = (v: number, grid = 8): number => Math.round(v / grid) * grid
