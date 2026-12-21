# Raconte ton histoire — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une application Windows installable (carnet de vie) pour écrire, illustrer, corriger et exporter un livre de souvenirs.

**Architecture:** Electron (main = fichiers, réseau, export, correcteur ; renderer = interface React). Le modèle de livre est un JSON pur et testable (`src/shared`). Un seul rendu HTML du livre (`renderBookToHtml`) sert à l'export PDF/PNG ; le canevas d'édition utilise les mêmes styles calculés (`elementStyle`).

**Tech Stack:** Electron, electron-vite, React 18, TypeScript, Zustand, Vitest, Playwright (smoke), nspell + dictionary-fr, electron-builder (NSIS).

**Spec:** `docs/superpowers/specs/2026-12-21-carnet-de-vie-design.md`

## Global Constraints

- Interface 100 % en français (menus, boutons, erreurs).
- Installateur Windows `.exe` (NSIS) via electron-builder ; pas de compte, tout local.
- Projets : fichiers JSON dans `Documents/Raconte ton histoire/<id>/book.json` + images copiées dans `<id>/images/` ; champ `version: 1`.
- Orthographe : hors ligne (nspell + dictionary-fr). Grammaire : LanguageTool `https://api.languagetool.org/v2/check`, `language=fr`, uniquement après consentement explicite, désactivable.
- Images web : Wikimedia Commons et Openverse (sans clé) ; crédit auteur + licence stockés avec l'image.
- Export : PDF (printToPDF, A5 par défaut, option A4/carré) + PNG par page.
- Style : fond crème `#FBF5E9`, bois `#8B5E3C`, accent `#C9503C`, titres en serif ; boutons ≥ 44 px.
- Un tutoriel PDF complet est livré avec le logiciel (menu Aide).
- Non testé sous Windows réel (dev sous Linux) : le dire dans le README.

## Review Focus

1. Export d'un livre vide ou sans couverture : produit quand même un PDF valide (couverture par défaut), pas de crash.
2. Photo énorme (> 20 Mo) ou format inattendu (HEIC/corrompu) : message clair, livre non corrompu.
3. Texte plus long que la page, mots très longs, accents/emoji : le texte reste dans son cadre (retour à la ligne, coupe), l'export correspond à l'écran.
4. Hors ligne / limite de débit : recherche d'images et grammaire échouent proprement (message), orthographe continue de marcher.
5. `book.json` corrompu, absent ou d'une version inconnue ; chemins Windows avec espaces/accents : ouverture protégée, copie de secours `.bak`.

---

### Task 1: Squelette Electron + test de lancement

**Files:**
- Create: `package.json`, `electron.vite.config.ts`, `tsconfig.json`, `vitest.config.ts`, `src/main/index.ts`, `src/preload/index.ts`, `src/renderer/index.html`, `src/renderer/main.tsx`, `src/renderer/App.tsx`, `.gitignore`
- Test: `tests/smoke.spec.ts`

**Interfaces:**
- Produces: scripts npm `dev`, `build`, `test` (vitest), `test:smoke` (Playwright Electron), `dist` (electron-builder) ; `window.api` exposé par preload (typé dans `src/shared/ipc.ts`, vide au départ : `export interface Api {}`).

- [ ] **Step 1: Écrire `tests/smoke.spec.ts`** : lance l'app construite avec `_electron.launch`, attend la 1re fenêtre, vérifie `title` = « Raconte ton histoire » et la présence du texte « Mes livres ».
- [ ] **Step 2: Lancer** `npm run test:smoke` — attendu : FAIL (pas d'app).
- [ ] **Step 3: Mettre en place le projet** (electron-vite, React, `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, titre de fenêtre fixé) ; `App` affiche « Mes livres ». Ajouter `--no-sandbox` au lancement Playwright seulement.
- [ ] **Step 4: `npm run build && npm run test:smoke`** — attendu : PASS.
- [ ] **Step 5: Commit** `feat: squelette electron`.

### Task 2: Modèle de livre (pur, testé)

**Files:**
- Create: `src/shared/model.ts`, `src/shared/bookOps.ts`, `src/shared/serialize.ts`
- Test: `tests/model.test.ts`

**Interfaces:**
- Produces (`model.ts`) :
  `type TextStyle = { fontFamily:string; fontSize:number; color:string; bold:boolean; italic:boolean; underline:boolean; lineHeight:number; letterSpacing:number; align:'left'|'center'|'right'|'justify'; shadow?:{x:number;y:number;blur:number;color:string}; stroke?:{width:number;color:string}; background?:string }`
  `type Frame = 'rect'|'round'|'oval'|'heart'|'polaroid'`
  `type Element = {id:string;x:number;y:number;w:number;h:number;rotation:number;z:number} & ( {type:'text';text:string;style:TextStyle} | {type:'image';src:string;frame:Frame;border:{width:number;color:string};filter:{grayscale:number;sepia:number;brightness:number};credit?:{author:string;license:string;url:string}} | {type:'shape';shape:'rect'|'circle'|'heart'|'star';fill:string;stroke:string;strokeWidth:number} )`
  `type Page = {id:string;background:Background;margin:number;elements:Element[]}` ; `type Cover = {shape:'rect'|'rounded'|'arch';color:string;pattern:string;title:string;subtitle:string;author:string;titleStyle:TextStyle;image?:string}` ; `type Book = {version:1;id:string;title:string;format:'A5'|'A4'|'square';cover:Cover;pages:Page[];userDictionary:string[];grammarConsent:boolean}`
  (`bookOps.ts`) `newBook(title:string):Book`, `addPage(b,index?):Book`, `removePage(b,pageId):Book`, `movePage(b,from,to):Book`, `addElement(b,pageId,el):Book`, `updateElement(b,pageId,elId,patch):Book`, `removeElement(b,pageId,elId):Book`, `bringToFront(b,pageId,elId):Book` — tous immuables.
  (`serialize.ts`) `serializeBook(b):string`, `parseBook(json:string):Book` (lève `BookFormatError` en français si JSON invalide ou `version` inconnue).

- [ ] **Step 1: Tests** : `newBook('Ma vie')` a 1 page et couverture avec ce titre ; `addPage` à l'index 0 insère en tête ; `movePage(b,0,1)` échange ; `updateElement` ne mute pas l'entrée (`expect(old).toEqual(copy)`) ; `bringToFront` donne le `z` max+1 ; round-trip `parseBook(serializeBook(b))` égal à `b` ; `parseBook('{')` et `parseBook('{"version":99}')` lèvent `BookFormatError`.
- [ ] **Step 2: `npx vitest run tests/model.test.ts`** — attendu : FAIL.
- [ ] **Step 3: Implémenter** les signatures ci-dessus (ids via `crypto.randomUUID()`).
- [ ] **Step 4: Relancer** — attendu : PASS.
- [ ] **Step 5: Commit** `feat: modèle de livre`.

### Task 3: Stockage local + sauvegarde automatique

**Files:**
- Create: `src/main/storage.ts`, `src/shared/ipc.ts` (étendre `Api`), `src/renderer/store/useBook.ts`
- Test: `tests/storage.test.ts`

**Interfaces:**
- Consumes: `serializeBook/parseBook`, `newBook`.
- Produces: `listBooks(root):Promise<{id:string;title:string;updatedAt:number}[]>`, `loadBook(root,id):Promise<Book>`, `saveBook(root,book):Promise<void>` (écriture atomique : fichier temp puis rename ; copie précédente en `book.json.bak`), `importImage(root,bookId,srcPath):Promise<string>` (copie dans `images/`, renvoie le chemin relatif ; refuse > 40 Mo ou non-image avec une erreur française), `deleteBook(root,id)`. `useBook` (Zustand) : `book`, `dirty`, `apply(fn)` avec historique annuler/rétablir (50 niveaux), `undo()`, `redo()`, et autosave 1 s après modification via `window.api.saveBook`.

- [ ] **Step 1: Tests** (dossier temporaire, y compris nom avec espace et accent « Dossier é ») : save puis list/load identique ; `book.json` corrompu → `loadBook` retombe sur `.bak` ; sans `.bak` → erreur française ; `importImage` d'un fichier texte renommé `.png` → rejet ; fichier de 41 Mo → rejet.
- [ ] **Step 2: Lancer** — attendu : FAIL.
- [ ] **Step 3: Implémenter** `storage.ts`, exposer en IPC (`ipcMain.handle`) via preload ; racine = `app.getPath('documents')/Raconte ton histoire`. Test unitaire séparé du store : `apply` puis `undo` restaure l'état ; `apply` 60 fois garde 50 niveaux.
- [ ] **Step 4: Lancer** — attendu : PASS.
- [ ] **Step 5: Commit** `feat: stockage et autosave`.

### Task 4: Thème, bibliothèque « Mes livres », navigation

**Files:**
- Create: `src/renderer/theme.css`, `src/renderer/screens/Library.tsx`, `src/renderer/components/Button.tsx`, `src/renderer/templates.ts`
- Modify: `src/renderer/App.tsx`
- Test: `tests/library.test.tsx` (Vitest + Testing Library)

**Interfaces:**
- Produces: `templates: {id:string;name:string;make:(title:string)=>Book}[]` (3 modèles : « Chaleureux », « Vintage », « Moderne » : polices, couleurs, fond de page) ; route simple `screen: 'library'|'editor'|'cover'`.

- [ ] **Step 1: Test** : liste vide → bouton « Nouveau livre » visible et texte « Commencez votre premier livre » ; avec 2 livres simulés, deux cartes ; clic « Nouveau livre » → choix d'un modèle puis titre → appelle `saveBook` et ouvre l'éditeur ; chaque modèle produit un `Book` valide (`parseBook(serializeBook(make('x')))`).
- [ ] **Step 2: Lancer** — FAIL.
- [ ] **Step 3: Implémenter** écran + thème (grands boutons, serif pour titres, cartes de livre avec aperçu de couverture) ; confirmation avant suppression.
- [ ] **Step 4: Lancer** — PASS.
- [ ] **Step 5: Commit** `feat: bibliothèque et thème`.

### Task 5: Éditeur — canevas, miniatures, manipulation

**Files:**
- Create: `src/renderer/screens/Editor.tsx`, `src/renderer/editor/Canvas.tsx`, `src/renderer/editor/Thumbnails.tsx`, `src/renderer/editor/Toolbar.tsx`, `src/shared/geometry.ts`, `src/shared/render.ts`
- Test: `tests/geometry.test.ts`, `tests/render.test.ts`

**Interfaces:**
- Produces (`geometry.ts`) : `pageSize(format):{w:number;h:number}` (px à 96 dpi : A5 559×794, A4 794×1123, carré 794×794), `moveBy(el,dx,dy,page):Element` (limite aux bords de page), `resizeBy(el,handle,dx,dy):Element` (min 20×20), `snap(value,grid=8):number`. (`render.ts`) : `elementStyle(el):Record<string,string|number>` (CSS partagé écran/export : position, rotation, police, ombre, contour, filtres, cadre `clip-path`), `renderBookToHtml(book,imageBase:string):string` (couverture + pages, une `section` par page, retour à la ligne `overflow-wrap:anywhere`).
- UI : ajout texte/photo/forme, sélection, déplacement/redim/rotation à la souris, Suppr, copier/coller, avant/arrière-plan, zoom, boutons annuler/rétablir, pages (ajout, duplication, suppression, glisser pour réordonner).

- [ ] **Step 1: Tests** : `moveBy` ne sort jamais de la page ; `resizeBy` n'passe pas sous 20 px ; `snap(13)` = 16 ; `elementStyle` d'un texte avec `bold` contient `fontWeight:700`, `shadow` → `textShadow` ; cadre `round` → `borderRadius:'50%'` ; `renderBookToHtml` d'un livre vide contient une section couverture et ≥ 1 page, et échappe `<script>` dans un texte.
- [ ] **Step 2: Lancer** — FAIL.
- [ ] **Step 3: Implémenter** les fonctions pures puis les composants (poignées de redimensionnement, drag via pointer events).
- [ ] **Step 4: Lancer** — PASS ; vérification manuelle `npm run dev` : créer texte, déplacer, annuler.
- [ ] **Step 5: Commit** `feat: éditeur de pages`.

### Task 6: Panneau de réglages (texte, image, forme, page)

**Files:**
- Create: `src/renderer/editor/Inspector.tsx`, `src/renderer/editor/panels/TextPanel.tsx`, `ImagePanel.tsx`, `ShapePanel.tsx`, `PagePanel.tsx`, `src/renderer/components/ColorPicker.tsx`, `FontPicker.tsx`, `src/renderer/fonts.ts`, `resources/fonts/*` (polices libres incluses)
- Test: `tests/fonts.test.ts`, `tests/inspector.test.tsx`

**Interfaces:**
- Produces: `fonts: {family:string;file:string;category:'serif'|'manuscrite'|'sans'|'fantaisie'}[]` (≥ 25 polices libres SIL OFL, dont plusieurs manuscrites) chargées par `@font-face` ; `Background = {kind:'color';color:string}|{kind:'gradient';from:string;to:string;angle:number}|{kind:'pattern';pattern:'lignes'|'pois'|'papier'|'fleurs';color:string}`.
- Réglages : voir spec (texte : police, taille, couleur, B/I/S, interligne, espacement, alignement, ombre, contour, fond ; image : cadre, bordure, filtres, rotation ; forme : remplissage, contour ; page : fond, marges, mise en page).

- [ ] **Step 1: Tests** : chaque entrée de `fonts` a un fichier existant dans `resources/fonts` ; modifier la taille dans `TextPanel` appelle `updateElement` avec `style.fontSize` ; choisir « Cœur » dans `ImagePanel` met `frame:'heart'` ; changer le fond de page à dégradé met à jour `page.background`.
- [ ] **Step 2: Lancer** — FAIL.
- [ ] **Step 3: Implémenter** panneaux ; libellés français (« Police », « Taille », « Interligne », « Ombre »…) ; aperçu de chaque police dans son propre style.
- [ ] **Step 4: Lancer** — PASS.
- [ ] **Step 5: Commit** `feat: réglages texte image page`.

### Task 7: Mises en page prêtes à l'emploi + aide à l'écriture

**Files:**
- Create: `src/shared/layouts.ts`, `src/shared/chapters.ts`, `src/renderer/editor/LayoutPicker.tsx`, `src/renderer/editor/ChapterGuide.tsx`
- Test: `tests/layouts.test.ts`

**Interfaces:**
- Produces: `layouts: {id:string;name:string;build:(format:Format)=>Element[]}[]` (≥ 8 : texte seul, photo+texte, 2 photos, collage 4 photos, citation, titre de chapitre, polaroïds, pleine page photo) ; `applyLayout(book,pageId,layoutId):Book` (remplace les éléments, garde les textes/photos existants quand c'est possible) ; `chapters: {id:string;title:string;questions:string[]}[]` (≥ 10 chapitres : enfance, famille, école, métier, mariage, enfants, voyages, recettes, conseils de vie, lettre à mes petits-enfants ; ≥ 5 questions chacun) ; `addChapter(book,chapterId):Book` ajoute une page titre + une page de texte avec la 1re question en texte d'aide.

- [ ] **Step 1: Tests** : chaque layout, pour chaque format, produit des éléments entièrement dans `pageSize` ; `applyLayout` conserve un texte saisi ; `addChapter('enfance')` ajoute exactement 2 pages ; aucune question vide ni dupliquée dans `chapters`.
- [ ] **Step 2: Lancer** — FAIL. **Step 3: Implémenter.** **Step 4: Lancer** — PASS.
- [ ] **Step 5: Commit** `feat: mises en page et chapitres guidés`.

### Task 8: Éditeur de couverture

**Files:**
- Create: `src/renderer/screens/CoverEditor.tsx`, `src/shared/coverRender.ts`, `src/shared/patterns.ts`
- Test: `tests/cover.test.ts`

**Interfaces:**
- Produces: `coverStyle(cover:Cover,format):Record<string,string|number>` (forme → `borderRadius`/`clip-path` ; motif → image de fond SVG) ; `patterns: {id:string;name:string;svg:(color:string)=>string}[]` (≥ 8 : aucun, lignes, pois, fleurs, vagues, cuir, toile, étoiles) ; l'éditeur permet : forme, couleur, motif, titre/sous-titre/auteur avec police, taille, couleur, placement, image de couverture ; aperçu en grand à l'écran.

- [ ] **Step 1: Tests** : `coverStyle` forme `rounded` → rayon > 0 ; `arch` → `clip-path` ou rayon haut défini ; chaque motif renvoie un SVG valide contenant la couleur passée ; couverture sans titre → rendu sans crash avec « Sans titre ».
- [ ] **Step 2: Lancer** — FAIL. **Step 3: Implémenter** (et brancher `renderBookToHtml` sur `coverStyle`). **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat: couverture personnalisable`.

### Task 9: Recherche d'images web

**Files:**
- Create: `src/main/images.ts`, `src/renderer/editor/ImageSearch.tsx`
- Test: `tests/images.test.ts`

**Interfaces:**
- Produces: `searchImages(query:string,fetchImpl=fetch):Promise<{thumb:string;full:string;author:string;license:string;sourceUrl:string;provider:'wikimedia'|'openverse'}[]>` (fusionne les deux fournisseurs, échec d'un fournisseur toléré) ; `downloadImage(url,destDir):Promise<string>` (https uniquement, limite 40 Mo). L'insertion appelle `importImage` puis crée un élément image avec `credit`.
- Endpoints : `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=<q>&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json&origin=*` ; `https://api.openverse.org/v1/images/?q=<q>&page_size=20`.

- [ ] **Step 1: Tests** (fetch simulé) : réponses des deux fournisseurs → liste fusionnée avec auteur/licence ; Wikimedia en erreur 500 → résultats Openverse seuls ; les deux en erreur → lève « Impossible de chercher des images. Vérifiez votre connexion. » ; requête vide → `[]` sans appel réseau ; `downloadImage('http://…')` rejeté.
- [ ] **Step 2: Lancer** — FAIL. **Step 3: Implémenter** + panneau de recherche (grille de vignettes, clic = insertion). **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat: recherche d'images`.

### Task 10: Correcteur orthographique hors ligne

**Files:**
- Create: `src/main/spell.ts`, `src/renderer/editor/SpellText.tsx`, `src/renderer/editor/ProofreadPanel.tsx`
- Test: `tests/spell.test.ts`

**Interfaces:**
- Produces: `createSpeller(userWords:string[]):Promise<{check(text:string):{start:number;end:number;word:string}[];suggest(word:string):string[]}>` (nspell + dictionary-fr ; ignore nombres, ponctuation, mots de 1 lettre) ; l'éditeur de texte souligne en rouge ondulé, clic droit → suggestions + « Ajouter au dictionnaire » (met à jour `book.userDictionary`) + « Ignorer ».

- [ ] **Step 1: Tests** : `check('Bonjour mamie')` → `[]` ; `check('Bonjoure mamie')` → 1 erreur sur « Bonjoure » aux bons indices ; `suggest('Bonjoure')` contient « Bonjour » ; avec `userWords:['Léontine']`, `check('Léontine')` → `[]` ; apostrophes (« l’école », « aujourd’hui ») et accents ne génèrent pas de fausse erreur ; texte de 20 000 caractères vérifié en < 1 s.
- [ ] **Step 2: Lancer** — FAIL. **Step 3: Implémenter** (le renderer appelle `window.api.spellCheck` ; vérification déclenchée 400 ms après la frappe). **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat: correcteur orthographique`.

### Task 11: Grammaire LanguageTool avec consentement

**Files:**
- Create: `src/main/grammar.ts`, `src/renderer/editor/GrammarConsent.tsx`
- Modify: `src/renderer/editor/ProofreadPanel.tsx`
- Test: `tests/grammar.test.ts`

**Interfaces:**
- Produces: `checkGrammar(text:string,fetchImpl=fetch):Promise<{offset:number;length:number;message:string;replacements:string[]}[]>` (POST form `text`, `language=fr` ; découpe en blocs ≤ 15 000 caractères ; lève « Correcteur de grammaire indisponible. » en cas d'échec ou de 429). Aucun appel tant que `book.grammarConsent` est faux ; la boîte de dialogue de consentement explique que le texte vérifié est envoyé à un service en ligne, avec « Activer » / « Non merci » ; interrupteur permanent « Grammaire en ligne » dans le panneau de relecture.

- [ ] **Step 1: Tests** : sans consentement, `ProofreadPanel` n'appelle pas `checkGrammar` (espion) ; avec consentement, réponse simulée → matches mappés (offset, message, remplacements) ; 429 → erreur française et l'orthographe continue ; texte de 40 000 caractères → 3 appels, offsets recalés ; texte vide → aucun appel.
- [ ] **Step 2: Lancer** — FAIL. **Step 3: Implémenter** ; bouton « Relire tout le livre » regroupant orthographe + grammaire, avec navigation faute par faute. **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat: grammaire en ligne avec consentement`.

### Task 12: Export PDF et images

**Files:**
- Create: `src/main/exporter.ts`, `src/renderer/screens/ExportDialog.tsx`
- Test: `tests/exporter.test.ts`

**Interfaces:**
- Consumes: `renderBookToHtml`, `pageSize`.
- Produces: `exportPdf(book,booksRoot,outPath):Promise<void>` (fenêtre cachée, `printToPDF` avec `pageSize` du format, `printBackground:true`, polices chargées avant impression) ; `exportPng(book,booksRoot,outDir):Promise<string[]>` (un PNG par page + couverture, `deviceScaleFactor:2`). Le dialogue propose format (A5/A4/carré), PDF/PNG, avec « Enregistrer sous » natif.

- [ ] **Step 1: Tests** (Electron via Playwright ou module de rendu mocké) : export d'un livre vide → fichier PDF commençant par `%PDF`, ≥ 2 pages (couverture + page) ; livre de 3 pages → PDF de 4 pages ; livre avec photo inexistante sur disque → export réussit avec un rectangle de remplacement et renvoie un avertissement ; PNG : N+1 fichiers non vides ; chemin de sortie avec espaces/accents accepté.
- [ ] **Step 2: Lancer** — FAIL. **Step 3: Implémenter.** **Step 4: PASS.**
- [ ] **Step 5: Commit** `feat: export pdf et png`.

### Task 13: Installateur Windows, finitions, README

**Files:**
- Create: `electron-builder.yml`, `build/icon.png`, `README.md` (mise à jour)
- Test: `tests/smoke.spec.ts` (étendre)

**Interfaces:**
- Produces: `npm run dist` → `dist/Raconte ton histoire Setup <version>.exe` (NSIS, installation par utilisateur, raccourci bureau, menu démarrer, nom du produit « Raconte ton histoire »).

- [ ] **Step 1: Étendre le smoke test** : créer un livre via l'UI, ajouter un texte, vérifier le fichier `book.json` sur disque, ouvrir l'export (dialogue visible).
- [ ] **Step 2: Lancer** — FAIL tant que le parcours n'est pas complet. **Step 3: Corriger/compléter** le parcours ; configurer `electron-builder.yml` (cible `nsis`, `win`, `x64`, ressources polices incluses, dictionnaire fr inclus).
- [ ] **Step 4:** `npm test && npm run test:smoke` — PASS ; `npm run dist -- --win` — attendu : génération de l'installateur (si Wine absent, consigner dans le README la commande à lancer sous Windows).
- [ ] **Step 5: README** : installation, fonctionnalités, limite « non testé sous Windows réel ». **Commit** `feat: installateur windows et documentation`.

### Task 14: Tutoriel PDF du fonctionnement complet

**Files:**
- Create: `docs/tutoriel/tutoriel.html`, `docs/tutoriel/tutoriel.css`, `scripts/build-tutorial.ts`, `resources/tutoriel.pdf` (généré), `src/main/help.ts`
- Modify: `src/main/index.ts` (menu « Aide »), `electron-builder.yml` (inclure `resources/tutoriel.pdf`), `package.json` (script `tutorial`)
- Test: `tests/tutorial.test.ts`

**Interfaces:**
- Produces: `npm run tutorial` : lance l'app, capture une copie d'écran de chaque étape (Playwright, `deviceScaleFactor:2`) dans `docs/tutoriel/img/`, puis génère `resources/tutoriel.pdf` via printToPDF ; `openTutorial():Promise<void>` (`src/main/help.ts`) ouvre le PDF avec `shell.openPath` ; menu « Aide > Ouvrir le tutoriel (PDF) » et bouton « Aide » dans la bibliothèque.
- Contenu (en français, ton simple, captures annotées) : 1 Installer et démarrer ; 2 Créer un livre et choisir un modèle ; 3 Écrire avec les chapitres guidés ; 4 Ajouter textes, photos, formes ; 5 Tous les réglages (texte, image, page) ; 6 Mises en page ; 7 Chercher des images sur le web et les crédits ; 8 Concevoir la couverture ; 9 Correcteur d'orthographe et de grammaire (dont le consentement) ; 10 Annuler/rétablir et sauvegarde automatique ; 11 Exporter en PDF/PNG et imprimer ; 12 Questions fréquentes.

- [ ] **Step 1: Test** : le PDF généré commence par `%PDF`, compte ≥ 12 pages ; `tutoriel.html` contient chacune des 12 sections (titres listés ci-dessus) ; chaque `<img>` référencé existe sur disque ; `openTutorial` appelle `shell.openPath` avec le chemin du PDF (simulé) et lève « Tutoriel introuvable. » si absent.
- [ ] **Step 2: Lancer** `npx vitest run tests/tutorial.test.ts` — attendu : FAIL.
- [ ] **Step 3: Implémenter** le script de captures, le gabarit HTML/CSS (page de garde, sommaire, numérotation) et le menu Aide.
- [ ] **Step 4: Lancer** `npm run tutorial && npx vitest run tests/tutorial.test.ts` — attendu : PASS.
- [ ] **Step 5: Commit** `feat: tutoriel pdf intégré`.
