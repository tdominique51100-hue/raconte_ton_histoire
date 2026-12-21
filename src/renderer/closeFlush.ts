/** À la fermeture de la fenêtre : valider la saisie en cours, enregistrer, puis laisser la fenêtre se fermer. */
export function registerCloseFlush(
  api: { onBeforeClose(cb: () => void): void; closeReady(): void },
  flush: () => Promise<void>,
  doc: Document
): void {
  api.onBeforeClose(() => {
    void (async () => {
      try {
        ;(doc.activeElement as HTMLElement | null)?.blur?.()
        await flush()
      } catch { /* on ferme quand même : la fenêtre ne doit jamais rester bloquée */ } finally {
        api.closeReady()
      }
    })()
  })
}
