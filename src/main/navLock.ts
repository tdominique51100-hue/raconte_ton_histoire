/** Empêche la fenêtre de quitter l'application (ex. fichier déposé depuis l'Explorateur) et d'ouvrir d'autres fenêtres. */
export function lockNavigation(wc: {
  on(event: 'will-navigate', cb: (e: { preventDefault(): void }, url: string) => void): void
  setWindowOpenHandler(cb: (d: { url: string }) => { action: 'deny' }): void
}): void {
  wc.on('will-navigate', e => e.preventDefault())
  wc.setWindowOpenHandler(() => ({ action: 'deny' }))
}
