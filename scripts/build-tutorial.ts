/**
 * Génère le tutoriel PDF : lance l'application avec un livre de démonstration, prend les captures d'écran
 * de chaque étape (docs/tutoriel/img), puis transforme docs/tutoriel/tutoriel.html en resources/tutoriel.pdf.
 * Usage : xvfb-run -a -s "-screen 0 1400x900x24" npm run tutorial   (sous Linux sans écran)
 */
import { _electron as electron, chromium } from '@playwright/test'
import { mkdirSync, mkdtempSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { dirname, join, resolve } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import { newBook, addPage, addElement } from '../src/shared/bookOps'
import { applyLayout } from '../src/shared/layouts'
import { serializeBook } from '../src/shared/serialize'
import { templates } from '../src/renderer/templates'
import { defaultTextStyle } from '../src/shared/model'
import type { Book, Element } from '../src/shared/model'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const IMG = join(ROOT, 'docs/tutoriel/img')

const scene = (kind: string): string => ({
  paysage: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6C177"/><stop offset=".6" stop-color="#F3E6C4"/></linearGradient></defs><rect width="800" height="600" fill="url(#s)"/><circle cx="560" cy="210" r="70" fill="#F29E4C"/><path d="M0 420 Q200 300 400 400 T800 380 V600 H0Z" fill="#7BA05B"/><path d="M0 480 Q250 400 500 470 T800 450 V600 H0Z" fill="#5E8C61"/></svg>`,
  fleurs: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#F3E6C4"/><g fill="#C9503C"><circle cx="250" cy="260" r="60"/><circle cx="560" cy="330" r="75"/></g><g fill="#E8A33D"><circle cx="250" cy="260" r="24"/><circle cx="560" cy="330" r="30"/></g><g stroke="#5E8C61" stroke-width="10"><path d="M250 320 V560"/><path d="M560 405 V560"/></g></svg>`,
  maison: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#BFD8E8"/><rect y="440" width="800" height="160" fill="#7BA05B"/><rect x="250" y="260" width="300" height="200" fill="#E8D5B5"/><path d="M230 270 L400 150 L570 270Z" fill="#A5503C"/><rect x="370" y="340" width="60" height="120" fill="#8B5E3C"/><rect x="285" y="300" width="50" height="50" fill="#fff"/><rect x="465" y="300" width="50" height="50" fill="#fff"/></svg>`
}[kind] as string)

function demoBook(): Book {
  const title = 'Les souvenirs de Mamie Jeanne'
  let b = templates[1].make(title)
  b = { ...b, cover: { ...b.cover, subtitle: 'Pour mes petits-enfants', author: 'Jeanne Martin' } }
  const p1 = b.pages[0].id
  b = applyLayout(b, p1, 'titre-chapitre')
  b = addPage(b); const p2 = b.pages[1].id
  b = applyLayout(b, p2, 'photo-texte')
  b = addPage(b); const p3 = b.pages[2].id
  b = applyLayout(b, p3, 'polaroids')
  const fill = (pid: string, f: (e: Element, i: number) => Element): void => {
    b = { ...b, pages: b.pages.map(p => (p.id === pid ? { ...p, elements: p.elements.map(f) } : p)) }
  }
  fill(p1, e => (e.type === 'text' && e.text === 'Titre du chapitre' ? { ...e, text: 'Mon enfance' } : e.type === 'text' ? { ...e, text: 'Un petit village de Bourgogne, dans les années cinquante' } : e))
  fill(p2, e => (e.type === 'image' ? { ...e, src: 'images/paysage.png' } : e.type === 'text' ? { ...e, text: 'Je suis née en 1948 dans un petit village de Bourgogne. Chaque été, nous courions dans les champs jusqu\'à la tombée de la nuit, et ma grand-mère nous attendait avec une tarte aux prunes.', style: { ...e.style, fontSize: 19 } } : e))
  const srcs = ['images/maison.png', 'images/fleurs.png', 'images/paysage.png']
  let k = 0
  fill(p3, e => (e.type === 'image' ? { ...e, src: srcs[k++ % 3] } : e))
  return b
}

async function shot(win: import('@playwright/test').Page, name: string): Promise<void> {
  await win.waitForTimeout(350)
  await win.screenshot({ path: join(IMG, name) })
  console.log('capture', name)
}

async function capture(): Promise<void> {
  mkdirSync(IMG, { recursive: true })
  const data = mkdtempSync(join(tmpdir(), 'rth-tuto-'))
  const root = join(data, 'livres')
  const book = demoBook()
  mkdirSync(join(root, book.id, 'images'), { recursive: true })
  writeFileSync(join(root, book.id, 'book.json'), serializeBook(book))
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  for (const k of ['paysage', 'fleurs', 'maison']) {
    const pg = await browser.newPage({ viewport: { width: 800, height: 600 } })
    await pg.setContent(`<body style="margin:0">${scene(k)}</body>`)
    await pg.screenshot({ path: join(root, book.id, 'images', `${k}.png`) })
    await pg.close()
  }
  await browser.close()

  const app = await electron.launch({ args: ['.', '--no-sandbox'], cwd: ROOT, env: { ...process.env, RTH_DATA_DIR: root, RTH_DEMO: '1' } })
  const win = await app.firstWindow()
  await win.setViewportSize({ width: 1400, height: 880 }).catch(() => {})
  await win.waitForSelector('article.card')
  await shot(win, '01-accueil.png')
  await win.getByRole('button', { name: 'Nouveau livre' }).click()
  await win.getByRole('button', { name: /Chaleureux/ }).click()
  await win.getByLabel('Titre du livre').fill('L\'histoire de ma vie')
  await shot(win, '02-nouveau-livre.png')
  await win.getByRole('button', { name: 'Annuler' }).click()

  await win.getByRole('button', { name: 'Ouvrir' }).click()
  await win.getByLabel('Page 2').click()
  await win.locator('.canvas-wrap').click({ position: { x: 5, y: 5 } })
  await shot(win, '04-editeur.png')
  await win.getByRole('button', { name: 'Chapitres guidés' }).click()
  await shot(win, '03-chapitres.png')
  await win.getByRole('button', { name: 'Fermer' }).click()

  await win.locator('[data-el]').nth(1).click()
  await shot(win, '05-reglages-texte.png')
  await win.locator('[data-el]').first().click()
  await win.getByRole('button', { name: 'Cœur' }).click()
  await shot(win, '06-reglages-photo.png')
  await win.getByRole('button', { name: 'Rectangle' }).click()
  await win.locator('.canvas-wrap').click({ position: { x: 5, y: 5 } })
  await win.locator('.layouts').scrollIntoViewIfNeeded()
  await shot(win, '07-mises-en-page.png')

  await win.getByRole('button', { name: '＋ Image web' }).click()
  await win.getByLabel('Que cherchez-vous ?').fill('rose')
  await win.getByRole('button', { name: 'Rechercher' }).click()
  await win.locator('.results figure').first().waitFor()
  await shot(win, '08-images-web.png')
  await win.getByRole('button', { name: 'Fermer' }).click()

  await win.getByRole('button', { name: '+ Page' }).click()
  await win.getByRole('button', { name: '＋ Texte' }).click()
  await win.locator('[data-el]').first().dblclick()
  const ta = win.locator('textarea[data-editing]')
  await ta.fill('Nous habitions une petite maisson près de la rivière.')
  await win.locator('.misspelled').waitFor({ timeout: 20000 })
  await shot(win, '10-orthographe.png')
  await ta.click({ position: { x: 230, y: 12 }, button: 'right' })
  await win.locator('.spell-menu').waitFor()
  await shot(win, '10b-menu-correction.png')
  await win.keyboard.press('Escape')
  await win.locator('.canvas-wrap').click({ position: { x: 5, y: 5 } })
  await win.getByRole('button', { name: 'Relecture' }).click()
  await win.getByRole('button', { name: 'Relire tout le livre' }).click()
  await win.waitForTimeout(1500)
  await shot(win, '10c-relecture.png')
  await win.getByRole('button', { name: 'Réglages' }).click()

  await win.getByRole('button', { name: 'Couverture' }).click()
  await shot(win, '09-couverture.png')
  await win.getByRole('button', { name: /Retour au livre/ }).click()
  await win.getByRole('button', { name: 'Exporter le livre' }).click()
  await shot(win, '11-export.png')
  await app.close()
}

async function makePdf(): Promise<void> {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  const page = await browser.newPage()
  await page.goto(pathToFileURL(join(ROOT, 'docs/tutoriel/tutoriel.html')).toString())
  await page.evaluate(() => document.fonts.ready)
  await page.pdf({
    path: join(ROOT, 'resources/tutoriel.pdf'), format: 'A4', printBackground: true,
    margin: { top: '16mm', bottom: '18mm', left: '16mm', right: '16mm' }, displayHeaderFooter: true, headerTemplate: '<span></span>',
    footerTemplate: '<div style="font-size:9px;width:100%;text-align:center;color:#7A6554;font-family:sans-serif">Raconte ton histoire — tutoriel · page <span class="pageNumber"></span> / <span class="totalPages"></span></div>'
  })
  await browser.close()
  console.log('PDF : resources/tutoriel.pdf')
}

const only = process.argv[2]
;(async () => { if (only !== 'pdf') await capture(); await makePdf() })().catch(e => { console.error(e); process.exit(1) })
void addElement; void defaultTextStyle
