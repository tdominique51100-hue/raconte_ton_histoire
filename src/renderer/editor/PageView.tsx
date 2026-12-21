import type { CSSProperties } from 'react'
import type { Format, Page } from '../../shared/model'
import { pageSize } from '../../shared/geometry'
import { backgroundStyle, elementStyle } from '../../shared/render'

export const imageUrl = (bookId: string, src: string): string =>
  /^(https?:|data:|rth:)/.test(src) ? src : `rth://book/${bookId}/${src}`

/** Rendu statique d'une page (miniatures et canevas). Les éléments sont rendus par le même `elementStyle` que l'export. */
export function PageView({ page, format, bookId, scale = 1, children }: {
  page: Page; format: Format; bookId: string; scale?: number; children?: React.ReactNode
}) {
  const { w, h } = pageSize(format)
  return (
    <div style={{ width: w * scale, height: h * scale, position: 'relative', overflow: 'hidden', flex: 'none' }}>
      <div style={{ ...(backgroundStyle(page.background) as CSSProperties), width: w, height: h, transform: `scale(${scale})`, transformOrigin: '0 0', position: 'absolute' }}>
        {[...page.elements].sort((a, b) => a.z - b.z).map(el =>
          el.type === 'text' ? <div key={el.id} style={elementStyle(el) as CSSProperties}>{el.text}</div>
          : el.type === 'image' && !el.src ? <div key={el.id} style={{ ...(elementStyle(el) as CSSProperties), background: '#F1E6D3', border: '2px dashed #B79B7A' }} />
          : el.type === 'image' ? <img key={el.id} alt="" src={imageUrl(bookId, el.src)} style={elementStyle(el) as CSSProperties} />
          : <div key={el.id} style={elementStyle(el) as CSSProperties} />)}
        {children}
      </div>
    </div>
  )
}
