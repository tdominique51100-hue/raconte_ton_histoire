# Raconte ton histoire — Carnet de vie (conception)

## Intention
Un logiciel Windows installable permettant à une grand-mère d'écrire son histoire pour ses petits-enfants :
textes et photos très personnalisables, illustrations web, couverture réglable, export en livre.
Hypothèse (à corriger) : cadeau de famille à imprimer ou offrir en PDF ; utilisatrice autonome, sans aide technique.

## Objectifs
- Installateur Windows classique (.exe), 100 % local, sans compte, sauvegarde automatique.
- Éditeur de pages libre : textes, photos, formes, déplacement/redimensionnement/rotation à la souris.
- Très large catalogue de réglages (texte, image, page, couverture).
- Recherche d'illustrations libres de droits (Wikimedia Commons, Openverse), crédit auteur automatique.
- Couverture : forme, couleurs, motifs, polices, titre.
- Export PDF haute qualité (impression) + export en images.
- Correcteur orthographe (hors ligne, Hunspell fr) et grammaire (LanguageTool en ligne, désactivable, choix validé : voie 1).
- Aide à l'écriture : chapitres suggérés avec questions.
- Tutoriel PDF illustré du fonctionnement complet, livré avec le logiciel (menu Aide), régénéré par script avec captures d'écran.
- Design chaleureux (crème/bois, serif), gros boutons, interface en français.

## Non-objectifs
Collaboration multi-utilisateurs, cloud/compte, impression à distance, application mobile, grammaire hors ligne.

## Anti-objectifs
Interface intimidante ; perte de données ; envoi de texte en ligne sans consentement explicite ; images sans crédit/licence.

## Contraintes
- Dév. sous Linux : pas de test sous Windows réel ; installateur NSIS généré via electron-builder, non vérifié sur Windows.
- Recherche d'images et grammaire nécessitent Internet ; le reste fonctionne hors ligne.
- Dépôt vide au départ (Node 22).

## Approches considérées
1. **Electron + React + TypeScript** (retenue) : installateur simple, rendu riche, PDF via moteur Chromium, écosystème large.
2. Tauri : plus léger mais chaîne Rust plus lourde à tester ici, PDF moins direct.
3. WPF/.NET : natif Windows, mais non buildable/testable sous Linux.
Grammaire : (1) LanguageTool en ligne + orthographe hors ligne — **choisie** ; (2) LanguageTool embarqué (+250 Mo, Java) ; (3) règles maison (trop limité).

## Conception (décidée)
- Projets = fichiers JSON locaux (dossier Documents/Raconte ton histoire) + images copiées dans le projet. Autosave.
- Modèle : Livre → Couverture + Pages → Éléments (texte, image, forme) avec propriétés de style.
- Éditeur : miniatures à gauche, canevas au centre (zoom), panneau de réglages contextuel à droite, annuler/rétablir.
- Texte : police (polices libres incluses), taille, couleur, gras/italique/souligné, interligne, espacement, alignement, ombre, contour, fond.
- Image : cadres (rond, ovale, cœur, polaroïd), bordure, filtres, rotation, ombre.
- Page : fond (couleur/dégradé/motif), marges, mises en page prêtes à l'emploi.
- Export : PDF via impression Chromium (printToPDF), PNG par page.
- Correcteur : Hunspell (nspell + dictionnaire fr) local, soulignement, menu clic droit, dictionnaire perso ; grammaire via API LanguageTool, appel uniquement si l'utilisatrice l'a activé (consentement à la première activation).
- Tests : Vitest pour le modèle/sérialisation/export de mise en page ; test de lancement Electron sous Playwright.

## Laissé au constructeur
Choix précis des polices incluses, motifs et modèles, découpage des chapitres suggérés, icônes.
