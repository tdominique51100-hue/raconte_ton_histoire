export type FontEntry = { family: string; id: string; category: 'serif' | 'manuscrite' | 'sans' | 'fantaisie' }

/** Polices libres (licence SIL OFL), embarquées via @fontsource : aucune connexion nécessaire. */
export const fonts: FontEntry[] = [
  { family: 'Lora', id: 'lora', category: 'serif' },
  { family: 'Playfair Display', id: 'playfair-display', category: 'serif' },
  { family: 'Merriweather', id: 'merriweather', category: 'serif' },
  { family: 'Crimson Text', id: 'crimson-text', category: 'serif' },
  { family: 'Libre Baskerville', id: 'libre-baskerville', category: 'serif' },
  { family: 'EB Garamond', id: 'eb-garamond', category: 'serif' },
  { family: 'Cormorant Garamond', id: 'cormorant-garamond', category: 'serif' },
  { family: 'Montserrat', id: 'montserrat', category: 'sans' },
  { family: 'Lato', id: 'lato', category: 'sans' },
  { family: 'Open Sans', id: 'open-sans', category: 'sans' },
  { family: 'Nunito', id: 'nunito', category: 'sans' },
  { family: 'Poppins', id: 'poppins', category: 'sans' },
  { family: 'Raleway', id: 'raleway', category: 'sans' },
  { family: 'Source Sans 3', id: 'source-sans-3', category: 'sans' },
  { family: 'Dancing Script', id: 'dancing-script', category: 'manuscrite' },
  { family: 'Pacifico', id: 'pacifico', category: 'manuscrite' },
  { family: 'Caveat', id: 'caveat', category: 'manuscrite' },
  { family: 'Satisfy', id: 'satisfy', category: 'manuscrite' },
  { family: 'Great Vibes', id: 'great-vibes', category: 'manuscrite' },
  { family: 'Indie Flower', id: 'indie-flower', category: 'manuscrite' },
  { family: 'Shadows Into Light', id: 'shadows-into-light', category: 'manuscrite' },
  { family: 'Kaushan Script', id: 'kaushan-script', category: 'manuscrite' },
  { family: 'Homemade Apple', id: 'homemade-apple', category: 'manuscrite' },
  { family: 'Patrick Hand', id: 'patrick-hand', category: 'manuscrite' },
  { family: 'Amatic SC', id: 'amatic-sc', category: 'fantaisie' },
  { family: 'Lobster', id: 'lobster', category: 'fantaisie' },
  { family: 'Fredericka the Great', id: 'fredericka-the-great', category: 'fantaisie' },
  { family: 'Cinzel Decorative', id: 'cinzel-decorative', category: 'fantaisie' },
  { family: 'Special Elite', id: 'special-elite', category: 'fantaisie' },
  { family: 'Baloo 2', id: 'baloo-2', category: 'fantaisie' }
]

export const categoryLabels: Record<FontEntry['category'], string> = {
  serif: 'Classiques', sans: 'Modernes', manuscrite: 'Écriture à la main', fantaisie: 'Fantaisie'
}
