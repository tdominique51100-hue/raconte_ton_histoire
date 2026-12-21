export const RELEASES_API = 'https://api.github.com/repos/tdominique51100-hue/raconte_ton_histoire/releases/latest'

const parts = (v: string): number[] | null => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v.trim())
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
}

export function isNewer(latest: string, current: string): boolean {
  const a = parts(latest), b = parts(current)
  if (!a || !b) return false
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]
  return false
}

export type UpdateInfo = { version: string; url: string }

/** Cherche une release plus récente sur GitHub. Silencieux en cas de problème (hors ligne, réponse inattendue). */
export async function checkForUpdate(current: string, fetchFn: typeof fetch = fetch): Promise<UpdateInfo | null> {
  try {
    const res = await fetchFn(RELEASES_API, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000) })
    if (!res.ok) return null
    const r = (await res.json()) as { tag_name?: unknown; html_url?: unknown }
    if (typeof r.tag_name !== 'string' || typeof r.html_url !== 'string') return null
    if (!/^https:\/\/github\.com\//.test(r.html_url) || !isNewer(r.tag_name, current)) return null
    return { version: r.tag_name.replace(/^v/, ''), url: r.html_url }
  } catch { return null }
}
