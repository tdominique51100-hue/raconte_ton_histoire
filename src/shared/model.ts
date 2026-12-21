export type Format = 'A5' | 'A4' | 'square'

export type TextStyle = {
  fontFamily: string; fontSize: number; color: string
  bold: boolean; italic: boolean; underline: boolean
  lineHeight: number; letterSpacing: number
  align: 'left' | 'center' | 'right' | 'justify'
  shadow?: { x: number; y: number; blur: number; color: string }
  stroke?: { width: number; color: string }
  background?: string
}

export type Frame = 'rect' | 'round' | 'oval' | 'heart' | 'polaroid'

export type Background =
  | { kind: 'color'; color: string }
  | { kind: 'gradient'; from: string; to: string; angle: number }
  | { kind: 'pattern'; pattern: 'lignes' | 'pois' | 'papier' | 'fleurs'; color: string }

type Base = { id: string; x: number; y: number; w: number; h: number; rotation: number; z: number }

export type TextElement = Base & { type: 'text'; text: string; style: TextStyle }
export type ImageElement = Base & {
  type: 'image'; src: string; frame: Frame
  border: { width: number; color: string }
  filter: { grayscale: number; sepia: number; brightness: number }
  credit?: { author: string; license: string; url: string }
}
export type ShapeElement = Base & {
  type: 'shape'; shape: 'rect' | 'circle' | 'heart' | 'star'
  fill: string; stroke: string; strokeWidth: number
}
export type Element = TextElement | ImageElement | ShapeElement

export type Page = { id: string; background: Background; margin: number; elements: Element[] }

export type Cover = {
  shape: 'rect' | 'rounded' | 'arch'; color: string; pattern: string
  title: string; subtitle: string; author: string
  titleStyle: TextStyle; image?: string
  titlePlacement?: 'top' | 'center' | 'bottom'
}

export type Book = {
  version: 1; id: string; title: string; format: Format
  cover: Cover; pages: Page[]; userDictionary: string[]; grammarConsent: boolean
}

export const defaultTextStyle = (): TextStyle => ({
  fontFamily: 'Lora', fontSize: 18, color: '#3B2A1E', bold: false, italic: false, underline: false,
  lineHeight: 1.5, letterSpacing: 0, align: 'left'
})
