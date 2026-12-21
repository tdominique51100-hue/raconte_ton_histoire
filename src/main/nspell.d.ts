declare module 'nspell' {
  interface NSpell { correct(word: string): boolean; suggest(word: string): string[]; add(word: string): NSpell }
  export default function nspell(dict: { aff: Uint8Array; dic: Uint8Array }): NSpell
}
