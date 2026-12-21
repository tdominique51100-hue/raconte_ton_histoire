import { existsSync } from 'fs'

/** Ouvre le tutoriel PDF avec le lecteur du système. `openPath` est `shell.openPath` d'Electron (renvoie '' si tout va bien). */
export async function openTutorial(path: string, openPath: (p: string) => Promise<string>): Promise<void> {
  if (!existsSync(path)) throw new Error('Tutoriel introuvable.')
  const err = await openPath(path)
  if (err) throw new Error('Impossible d\'ouvrir le tutoriel. Vérifiez qu\'un lecteur PDF est installé sur l\'ordinateur.')
}
