# Raconte ton histoire

Un carnet de vie pour Windows : une grand-mère y raconte son histoire à ses petits-enfants, avec ses textes et ses photos, puis en fait un vrai livre (PDF à imprimer ou à envoyer).

## Installer le logiciel (Windows)

1. Sur GitHub, ouvrez l'onglet **Actions**, choisissez **Installateur Windows**, puis **Run workflow** (ou poussez une étiquette `v1.0.0`).
2. Une fois la construction terminée, téléchargez l'élément **installateur-windows** : il contient `Raconte ton histoire - Installation 1.0.0.exe`.
3. Double-cliquez sur ce fichier et suivez les étapes. Un raccourci est créé sur le bureau.

Vous pouvez aussi construire l'installateur vous-même sur un PC Windows : `npm ci` puis `npm run dist` (le fichier arrive dans `dist/`).

> **Important :** le développement a eu lieu sous Linux. Le code, les tests et l'application Windows empaquetée ont été vérifiés, mais l'installateur `.exe` n'a **pas** été essayé sur un vrai Windows. Si quelque chose se comporte mal, merci de le signaler.

## Ce que fait le logiciel

- **Livres** : plusieurs livres, trois styles de départ (Chaleureux, Vintage, Moderne), sauvegarde automatique, annuler / rétablir.
- **Pages libres** : textes, photos et formes que l'on déplace, agrandit et fait pivoter à la souris ; 8 mises en page toutes prêtes.
- **Beaucoup de réglages** : 30 polices libres (classiques, modernes, écriture à la main, fantaisie), taille, couleur, gras / italique / souligné, interligne, espacement, alignement, ombre, contour, fond coloré ; cadres de photo (rond, ovale, cœur, polaroïd), bordures et filtres ; fonds de page unis, dégradés ou motifs ; marges (repères visibles à l'écran) ; glisser-déposer de photos depuis l'Explorateur ; bandeau « nouvelle version disponible » dans Mes livres (désactivable).
- **Aide à l'écriture** : 12 chapitres guidés (enfance, famille, école, mariage, recettes, conseils de vie…) avec des questions pour ne jamais rester devant une page blanche.
- **Illustrations sur le web** : recherche dans Wikimedia Commons et Openverse (images libres de droits), auteur et licence conservés.
- **Couverture** : forme (rectangle, arrondie, arche), couleur, 8 motifs, titre / sous-titre / auteur avec police, taille, couleur et placement, photo de couverture.
- **Correcteur** : orthographe française hors ligne (fautes soulignées, clic droit pour corriger, dictionnaire personnel) ; grammaire via LanguageTool, **seulement si vous l'activez** (le texte vérifié est alors envoyé par internet).
- **Export** : PDF prêt à imprimer ou une image par page ; formats A5, A4 ou carré.

Vos livres sont enregistrés dans `Documents\Raconte ton histoire`. Rien n'est envoyé en ligne, sauf la recherche d'images et, si vous l'avez activée, la grammaire.

## Pour les développeurs

```bash
npm install
npm run dev          # lance l'application en mode développement
npm test             # tests unitaires et d'interface (Vitest)
npm run build && npx playwright test   # tests de bout en bout (sous Linux : xvfb-run -a npx playwright test)
npm run dist         # installateur Windows (à lancer sous Windows)
```

Organisation : `src/shared` (modèle du livre, rendu, mises en page, fonctions pures testées), `src/main` (fichiers, réseau, export, correcteurs), `src/preload` (pont sécurisé), `src/renderer` (interface React). La conception et le plan sont dans `docs/superpowers/`.
