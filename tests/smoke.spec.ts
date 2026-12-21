import { test, expect, _electron as electron } from '@playwright/test'

test('l\'application démarre et affiche « Mes livres »', async () => {
  const app = await electron.launch({ args: ['.', '--no-sandbox'] })
  const win = await app.firstWindow()
  await expect(win).toHaveTitle('Raconte ton histoire')
  await expect(win.getByText('Mes livres')).toBeVisible()
  await app.close()
})
