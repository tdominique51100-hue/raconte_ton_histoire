import { addElement, updateElement } from '../shared/bookOps'
import type { Element } from '../shared/model'
import { useBook } from './store/useBook'
import { useUi } from './store/useUi'

/** Ouvre le sélecteur de photos et met la première dans un cadre existant (cadre vide ou « Changer la photo »). */
export async function choosePhoto(pageId: string, elId: string): Promise<void> {
  const book = useBook.getState().book
  if (!book) return
  try {
    const r = await window.api.pickImages(book.id)
    if (r.srcs[0]) useBook.getState().apply(b => updateElement(b, pageId, elId, { src: r.srcs[0], credit: undefined }))
    useUi.getState().setNotice(r.errors.join(' '))
  } catch (e) { useUi.getState().setNotice((e as Error).message) }
}

export const newPhoto = (src: string, i: number, z: number): Element => ({
  id: crypto.randomUUID(), type: 'image', src, x: 60 + i * 20, y: 120 + i * 20, w: 260, h: 200, rotation: 0, z: z + i,
  frame: 'rect', border: { width: 0, color: '#FFFFFF' }, filter: { grayscale: 0, sepia: 0, brightness: 1 }
})

/** Ajoute à la page des photos déposées depuis l'Explorateur (ou choisies) ; signale celles qui ne passent pas. */
export async function dropPhotos(pageId: string, files: File[]): Promise<void> {
  const book = useBook.getState().book
  if (!book || !files.length) return
  try {
    const paths = files.map(f => window.api.pathForFile(f)).filter(Boolean)
    const r = await window.api.importPhotos(book.id, paths)
    const page = useBook.getState().book?.pages.find(p => p.id === pageId)
    const z = Math.max(0, ...(page?.elements ?? []).map(e => e.z)) + 1
    r.srcs.forEach((src, i) => useBook.getState().apply(b => addElement(b, pageId, newPhoto(src, i, z))))
    useUi.getState().setNotice(r.errors.join(' '))
  } catch (e) { useUi.getState().setNotice((e as Error).message) }
}
