export type Pattern = { id: string; name: string; svg: (color: string) => string }

const tile = (size: number, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`

/** Motifs répétés sur la couverture ; `color` est la couleur d'encre (appliquée avec transparence). */
export const patterns: Pattern[] = [
  { id: 'aucun', name: 'Aucun', svg: c => tile(8, `<rect width="8" height="8" fill="${c}" fill-opacity="0"/>`) },
  { id: 'lignes', name: 'Lignes', svg: c => tile(16, `<path d="M0 8H16" stroke="${c}" stroke-opacity=".25" stroke-width="2"/>`) },
  { id: 'pois', name: 'Pois', svg: c => tile(24, `<circle cx="12" cy="12" r="3" fill="${c}" fill-opacity=".28"/>`) },
  { id: 'fleurs', name: 'Fleurs', svg: c => tile(48, `<g fill="${c}" fill-opacity=".25"><circle cx="24" cy="14" r="6"/><circle cx="34" cy="24" r="6"/><circle cx="24" cy="34" r="6"/><circle cx="14" cy="24" r="6"/></g><circle cx="24" cy="24" r="4" fill="${c}" fill-opacity=".45"/>`) },
  { id: 'vagues', name: 'Vagues', svg: c => tile(40, `<path d="M0 20Q10 8 20 20T40 20" fill="none" stroke="${c}" stroke-opacity=".28" stroke-width="2"/>`) },
  { id: 'cuir', name: 'Cuir', svg: c => tile(20, `<g fill="${c}" fill-opacity=".18"><circle cx="4" cy="5" r="1.4"/><circle cx="13" cy="11" r="1.1"/><circle cx="7" cy="16" r="1.6"/><circle cx="17" cy="3" r="1"/></g>`) },
  { id: 'toile', name: 'Toile', svg: c => tile(8, `<path d="M0 0H8M0 4H8M0 0V8M4 0V8" stroke="${c}" stroke-opacity=".16" stroke-width="1"/>`) },
  { id: 'etoiles', name: 'Étoiles', svg: c => tile(40, `<path d="M20 8l3 7 7 .6-5.3 4.7 1.6 7.2L20 23.700 13.700 27.500l1.600-7.200L10 15.600 17 15z" fill="${c}" fill-opacity=".3"/>`) }
]
