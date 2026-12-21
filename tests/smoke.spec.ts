import { test, expect, _electron as electron } from '@playwright/test'

test('l\'application démarre et affiche « Mes livres »', async () => {
  const app = await electron.launch({ args: ['.', '--no-sandbox'] })
  const win = await app.firstWindow()
  await expect(win).toHaveTitle('Raconte ton histoire')
  await expect(win.getByText('Mes livres')).toBeVisible()
  await app.close()
})

test('parcours complet : livre, texte, format A4, enregistrement sur disque', async () => {
  const { mkdtempSync, readdirSync, readFileSync } = await import('fs')
  const { tmpdir } = await import('os')
  const { join } = await import('path')
  const root = join(mkdtempSync(join(tmpdir(), 'rth-smoke-')), 'livres')
  const app = await electron.launch({ args: ['.', '--no-sandbox'], env: { ...process.env, RTH_DATA_DIR: root } })
  const win = await app.firstWindow()
  await win.getByRole('button', { name: 'Nouveau livre' }).click()
  await win.getByLabel('Titre du livre').fill('Ma grand-mère')
  await win.getByRole('button', { name: 'Créer le livre' }).click()
  await win.getByRole('button', { name: '＋ Texte' }).click()
  await win.getByRole('button', { name: 'Exporter le livre' }).click()
  await expect(win.getByRole('dialog', { name: 'Exporter le livre' })).toBeVisible()
  await win.getByRole('button', { name: /A4/ }).click()
  await win.getByRole('button', { name: 'Fermer' }).click()
  await expect(win.getByText('✓ Tout est enregistré')).toBeVisible({ timeout: 5000 })
  const id = readdirSync(root)[0]
  const book = JSON.parse(readFileSync(join(root, id, 'book.json'), 'utf8'))
  expect(book.title).toBe('Ma grand-mère')
  expect(book.format).toBe('A4')
  expect(book.pages[0].elements).toHaveLength(1)
  await app.close()
})
