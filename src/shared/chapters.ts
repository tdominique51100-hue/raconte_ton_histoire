import type { Book } from './model'
import { newPage } from './bookOps'
import { applyLayout } from './layouts'

export type Chapter = { id: string; title: string; questions: string[] }

export const chapters: Chapter[] = [
  { id: 'enfance', title: 'Mon enfance', questions: ['Où êtes-vous née, et comment était la maison de votre enfance ?', 'Quel est votre tout premier souvenir ?', 'À quoi jouiez-vous avec vos frères, sœurs ou amis ?', 'Quelle odeur ou quelle saveur vous ramène à cette époque ?', 'Quelle bêtise vous a valu une punition inoubliable ?'] },
  { id: 'famille', title: 'Ma famille', questions: ['Parlez-moi de vos parents : qui étaient-ils ?', 'Que savez-vous de vos grands-parents ?', 'Quelles traditions de famille se transmettaient chez vous ?', 'Quel repas de fête reste dans votre mémoire ?', 'Quelle phrase vos parents répétaient-ils souvent ?'] },
  { id: 'ecole', title: 'L\'école', questions: ['Comment se passait le chemin de l\'école ?', 'Quel maître ou quelle maîtresse vous a marquée ?', 'Quelle matière préfériez-vous, et laquelle vous donnait du mal ?', 'Racontez une récréation ou une sortie de classe.', 'Qu\'avez-vous rêvé de devenir en grandissant ?'] },
  { id: 'jeunesse', title: 'Ma jeunesse', questions: ['Comment étiez-vous à vingt ans ?', 'Quelle musique ou quelle danse aimiez-vous ?', 'Quels étaient vos meilleurs amis, et que sont-ils devenus ?', 'Quel moment de liberté vous a rendue heureuse ?', 'Quelle mode portiez-vous alors ?'] },
  { id: 'metier', title: 'Mon travail', questions: ['Quel a été votre premier travail ?', 'Qu\'avez-vous aimé le plus dans votre métier ?', 'Quelle journée de travail vous a marquée ?', 'Quels collègues sont devenus des amis ?', 'De quoi êtes-vous la plus fière dans votre vie professionnelle ?'] },
  { id: 'mariage', title: 'Mon mariage et mes amours', questions: ['Comment avez-vous rencontré votre époux ?', 'Quel a été le premier cadeau ou le premier mot doux ?', 'Racontez le jour de votre mariage.', 'Quels obstacles avez-vous surmontés ensemble ?', 'Qu\'est-ce qui rend un couple heureux, selon vous ?'] },
  { id: 'enfants', title: 'Mes enfants', questions: ['Quel a été le jour de la naissance de votre premier enfant ?', 'Quels étaient leurs caractères quand ils étaient petits ?', 'Quelle berceuse ou quelle histoire racontiez-vous le soir ?', 'Quelles vacances en famille gardez-vous en mémoire ?', 'Quel souhait avez-vous toujours fait pour eux ?'] },
  { id: 'voyages', title: 'Mes voyages', questions: ['Quel est le plus beau voyage de votre vie ?', 'Quel pays ou quelle région vous a le plus surprise ?', 'Quelle rencontre inattendue avez-vous faite en chemin ?', 'Qu\'avez-vous rapporté comme souvenir ?', 'Où rêvez-vous encore d\'aller ?'] },
  { id: 'recettes', title: 'Mes recettes et ma cuisine', questions: ['Quelle est la recette dont toute la famille raffole ?', 'Qui vous a appris à cuisiner ?', 'Quel plat sent le dimanche chez vous ?', 'Quelle recette ratée vous fait encore rire ?', 'Quel secret de cuisine voulez-vous transmettre ?'] },
  { id: 'epreuves', title: 'Les grands moments et les épreuves', questions: ['Quelle période difficile avez-vous traversée ?', 'Qui vous a aidée à tenir bon ?', 'Quelle leçon en avez-vous retirée ?', 'Quel grand événement de l\'histoire avez-vous vécu ?', 'Quel moment de joie immense vous reste en mémoire ?'] },
  { id: 'conseils', title: 'Mes conseils de vie', questions: ['Quel conseil aimeriez-vous donner à vos petits-enfants ?', 'Qu\'est-ce qui compte vraiment, au bout du compte ?', 'Quelle erreur referiez-vous quand même ?', 'Quelles valeurs vous ont guidée ?', 'Quel proverbe vous accompagne depuis toujours ?'] },
  { id: 'lettre', title: 'Une lettre à mes petits-enfants', questions: ['Que voulez-vous leur dire de vous-même ?', 'Quel souvenir partagé avec eux vous est le plus cher ?', 'Qu\'espérez-vous pour leur avenir ?', 'Quel mot d\'amour voulez-vous leur laisser ?', 'Comment aimeriez-vous qu\'ils se souviennent de vous ?'] }
]

/** Ajoute une page de titre et une page d'écriture (avec la première question en aide) à la fin du livre. */
export function addChapter(book: Book, chapterId: string): Book {
  const c = chapters.find(x => x.id === chapterId)
  if (!c) return book
  const a = newPage(), b = newPage()
  let out: Book = { ...book, pages: [...book.pages, a, b] }
  out = applyLayout(out, a.id, 'titre-chapitre')
  out = applyLayout(out, b.id, 'texte')
  const setText = (pid: string, idx: number, t: string): void => {
    out = { ...out, pages: out.pages.map(p => p.id !== pid ? p : { ...p, elements: p.elements.map((e, i) => (i === idx && e.type === 'text' ? { ...e, text: t } : e)) }) }
  }
  setText(a.id, 0, c.title)
  setText(a.id, 1, `${c.questions.length} questions pour vous aider à raconter`)
  setText(b.id, 0, c.questions[0])
  return out
}
