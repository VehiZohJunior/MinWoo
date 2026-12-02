# MinWoo — Règles de design

Ce fichier documente le système visuel de MinWoo pour que tout futur travail (code ou design) reste cohérent. À lire avant de créer un nouvel écran.

## Principe directeur

Habiller l'app des couleurs/matières des tenues traditionnelles ivoiriennes, avec élégance — jamais folklorique. Deux univers :
- **Pagne tissé indigo** — calme, concentration, usage quotidien (navigation, leçons, contenu)
- **Kita/kente** — célébration, énergie, récompense, réservé aux moments forts uniquement

**Règle de proportion stricte : 70% indigo/coton, 20% ivoire/raphia, 10% kita.** Le kita n'apparaît que lors des réussites (fin de leçon, badge, montée de niveau) — jamais comme couleur d'interface permanente.

## Ne jamais faire (leçon apprise, voir historique du projet)

Un premier jet de palette a été jugé "trop générique" par le fondateur car il reproduisait le gabarit SaaS par défaut : bleu = couleur principale, orange = CTA, vert = bonne réponse. **Ce gabarit est interdit ici.** Règles qui en découlent :
- L'indigo (`--encre`, `--indigo-tisse`) est un **neutre**, jamais "la couleur de marque".
- La **Braise** (`--braise`, `#B7431E`) est LA couleur signature — sobre, utilisée pour l'identité (logo, CTA, liens, focus), jamais diluée en la mélangeant à d'autres accents chauds sur un même écran.
- **Jamais de vert pour "bonne réponse"** (cliché Duolingo). Le feedback positif passe par le cauris qui se remplit d'or — un mécanisme, pas une couleur importée d'un concurrent.
- `--corail-alerte` (erreur) est une teinte volontairement différente de `--braise` pour ne jamais confondre "erreur" et "identité".

## Design tokens

Fichiers sources : `css/tokens.css` (couleurs, typographie, espacements, ombres, mouvement), `css/patterns.css` (motifs génératifs), `css/components.css` (composants de base).

Palette complète et mesures d'origine : `references/analysis.md`. Les 8 photos de référence (personnes réelles) et `palette-preview.html` sont gardées sur le PC seulement, dans `references/prive/` (ignoré par git) : ne jamais les republier.

**Ne jamais coder une couleur en dur** — toujours passer par les variables CSS (`var(--braise)`, etc.), y compris dans un nouveau composant.

## Typographie

- **Titres** : Fraunces (Google Fonts, variable) — courbes "wonky" qui évoquent le tissage sans jamais citer un motif littéral.
- **Texte courant, UI, contenu linguistique** : Noto Sans — choisie spécifiquement pour sa couverture Unicode quasi-totale (tons, voyelles ouvertes ɛ/ɔ, ŋ, diacritiques combinés). Ne jamais utiliser une autre police pour du contenu en langue Yacouba/Toura/Gouro sans vérifier sa couverture IPA au préalable.
- Clash Display et Space Grotesk ont été testés (voir `references/prive/palette-preview.html`, sur le PC seulement) mais écartés du système actif : couverture diacritique incertaine (Clash Display) et système à 2 familles suffisant pour la performance mobile visée.

## Motifs génératifs (jamais de photo)

- `.motif-tisse` — bandeau de rayures irrégulières, en-têtes/séparateurs, univers indigo quotidien.
- `.motif-grain` — grain textile léger en surimpression sur surfaces claires, très subtil par design.
- `.motif-kita` — damier, réservé aux célébrations.
- Chaque langue a son propre motif tissé de tuile (`.motif-yacouba`, `.motif-toura`, voir `app/index.html`) — variation de rayures colorées par langue, jamais une photo de pagne.

## Composants signature

- **Cauris** (`.cauris`) — monnaie de progression. Contour = à gagner, plein or = obtenu. Un cauris se remplit par leçon terminée.
- **Collier de perles** (`.collier`/`.perle`) — barre de progression d'un exercice, perles dorées qui s'enfilent au fil des réponses.
- **Damier kita** — animation de célébration fin de leçon/badge/niveau (< 2s, transform/opacity uniquement).

## Contraintes techniques

- Mobile-first, cible Android milieu de gamme + 3G/4G — pas de framework, CSS/SVG uniquement pour les motifs (aucune image de fond).
- Mode clair (coton) par défaut, mode sombre (indigo nuit) via `prefers-color-scheme` + override manuel `data-theme`.
- Animations en `transform`/`opacity` uniquement ; `prefers-reduced-motion` respecté globalement (voir `tokens.css`).
- Contraste WCAG AA : `--braise` et `--jaune-kita` ne servent jamais de texte fin sur fond clair — uniquement fond de bouton/badge avec texte blanc ou `--encre`.

## À éviter

Photos en fond, mélange de toutes les couleurs kita en même temps hors célébration, clichés "Afrique générique" (silhouettes savane, masques décoratifs, motifs tribaux inventés), dégradés violets, polices par défaut (Inter/Roboto) pour les titres.

## Écrans construits

1. **Accueil / choix de langue** (`app/index.html`) — tuiles tissées par langue, lien vers le programme.
2. **Parcours d'apprentissage** (`app/parcours.html`) — bandes 0 et 1 du programme ; une unité s'ouvre dès que le comité y a validé 2 mots avec voix ; progression et cauris stockés sur l'appareil (localStorage).
3. **Exercice** (`app/exercice.html`) — écoute un mot validé et choisis son sens (5 questions max, leurres tirés des autres mots validés) ; état « bientôt » honnête s'il y a moins de 2 mots avec voix.
4. **Écran de réussite** (`app/reussite.html`) — moment signature kita, 1,8 s.
5. **Profil** (`app/profil.html`).
8. **Page de la langue** (`app/langue.html?langue=dan|toura`) — point d'entrée de chaque langue : Apprendre (parcours, lexique, révision), Découvrir (histoire, carte), Créer et pratiquer (conversation, musique, cinéma : « en préparation », voir ci-dessous).
9. **Histoire** (`app/histoire.html`) — fiche de la langue tirée de `programme.json > specificites` (sourcée), villes, récits validés (`histoire.json`).
11. **Conversation guidée** (`app/conversation.html`) — scènes = situations de communication validées (`pragmatique.json`, au moins 2 répliques) : écouter réplique par réplique, puis jouer un rôle (choisir la bonne réplique parmi d'autres phrases VALIDÉES, jamais générées) ; s'enregistrer pour se réécouter (rien n'est envoyé). Dans la console, chaque énoncé a « Qui le dit ? » (`parle`) et chaque voix peut être rattachée à un énoncé (`contenu.voixEnonces`, exporté en `enregistrements[].enonce`).
12. **Atelier musique** (`app/musique.html`) — 1 paroles (brouillon sur l'appareil, mots validés à insérer), 2 rythme créé dans le navigateur (`app/studio-rythme.js`, Web Audio, 4 rythmes, tempo, note tenue), 3 chant enregistré et mixé avec le rythme (limiteur, fichier téléchargeable, rien n'est envoyé). Étape 4 clip vidéo (`app/studio-clip.js`) : canvas + MediaRecorder, fond pagne animé ou photos de l'utilisateur, paroles + traduction calées à la main ou réparties, format vertical 720×1280 ou horizontal, fabrication en temps réel sur l'appareil. Aide IA aux paroles et images IA : prévues via un Worker Cloudflare (Workers AI gratuit) — aucune IA ne compose la musique ni n'écrit dans la langue.
14. **Librairie** (`app/librairie.html?langue=dan|toura`) — vitrine (2026-12-02) : rayons par thème (étagères à dos de livres, pointillés = places à remplir), ouvrages en accès libre chez leur éditeur (liens vérifiés, rien d'hébergé ni de vendu), étapes « choisir, obtenir, lire », appel aux auteurs (accord écrit + visa du comité). Vente et paiement Mobile Money : à construire APRÈS le colloque (décision du fondateur) ; aucun document payant ne doit jamais être déposé sur GitHub (public).
13. **Atelier cinéma** (`app/cinema.html` + `app/studio-film.js`) — film, personnages (nom + couleur), scènes (décor tissé ou photo, lieu), répliques (personnage, texte en langue, sous-titre FR, voix enregistrée par réplique) ; projet gardé sur l'appareil (texte : localStorage ; voix et photos : IndexedDB `mindewoo-cinema`) ; fabrication canvas + MediaRecorder avec génériques de début et de fin.
## Cadre commun du site public (2026-12-02)

- Menu en 5 parties (Apprendre, Découvrir, Pratiquer, Recherche, Le projet), fil d'Ariane et pied de page identiques sur toutes les pages publiques (sauf exercice et réussite, écrans immersifs, et la console du comité).
- Le HTML est écrit entre les repères <!-- cadre:entete --> / <!-- cadre:pied --> par **outils/cadre.py** : pour changer le menu, modifier ce script puis le relancer (jamais à la main dans les pages). Styles : css/cadre.css ; comportement : js/cadre.js.
- Bloc « Référence scientifique » (statut, sources, validation, mise à jour, citer cette page) : referenceScientifique() de js/cadre.js, sur langue, programme, lexique, histoire, carte, librairie.
- Fiche d'identité de la langue (langue.html) : codes vérifiés le 2026-12-02 : dan = ISO 639-3 dnj, Glottolog dann1241 (variété de l'Est east2794) ; toura = neb, tour1242 ; classification Glottolog Mandé > Mandé oriental > Mandé du Sud-Est > Mano-Dan > Guro-Dan > Dan-Toura.
- Page comite-scientifique.html : comité « en constitution » ; ne jamais y inscrire un membre sans son accord.

## Service IA (Cloudflare Worker `ia/`)

- **IA encadrée (charte publique `charte-ia.html`)** : filtre d'entrée (sujets réservés : masques, rites, initiation, sacré, croyances, esprits, médecine traditionnelle ; personnes réelles ; contenus choquants), modération Llama Guard 3 de la demande ET de la réponse (service fermé si le contrôle échoue), consignes système, filtre déterministe qui retire toute ligne contenant des lettres ou tons des langues locales, mention « Proposition de l'IA » + badge « IA » sur les images + mention dans les clips et génériques. Tester en local avec `npx --yes wrangler@4.168.0 dev --port 8799` (appelle les vrais modèles, ne déploie rien). Toute règle ajoutée au Worker doit être reportée dans la charte.

- `ia/worker.js` + `ia/wrangler.toml`, en ligne sur https://mindewoo-ia.classos-api.workers.dev (compte Cloudflare du fondateur, plan Workers Free, 10 000 neurones/jour, aucune carte). Mise à jour : dans `ia/`, `npx --yes wrangler@4.168.0 deploy` (si « Not logged in » : `wrangler login` en arrière-plan puis le fondateur clique « Authorize » dans les 2 minutes).
- `POST /ecrire` (genre chanson ou scenario, Mistral Small 3.1, ~55 neurones) : texte en FRANÇAIS uniquement, la règle système interdit d'écrire en dan, toura ou gouro. `POST /image` (Flux 1 schnell, 1024×1024, ~60 neurones, consignes de style en anglais : aucun texte dans l'image).
- Accès limité aux origines `https://vehizohjunior.github.io` et `http://localhost:5220` (en-tête imitable) + limiteur gratuit `[[ratelimits]]` LIMITEUR : 8 demandes/min par connexion (`CF-Connecting-IP`). Quota du jour épuisé : message clair, jamais de passage au payant.
- Côté site : `app/ia.js` (aideEcriture, creerImage, texteLisible), utilisé par l'atelier musique (paroles en français → « Traduction », images du clip) et l'atelier cinéma (scénario, image par scène).

- Formats de sortie : **MP4 / M4A d'abord** (WhatsApp, téléphones, durée correcte), WebM seulement en secours.
10. **Carte linguistique** (`app/carte.html`) — Leaflet 1.9.4 (cdnjs) + tuiles OpenStreetMap ; contour du Tonkpi et chefs-lieux dans `content/geo/tonkpi.geojson` (OSM, ODbL, attribution obligatoire) ; lieux validés (`lieux.json`).
7. **Lexique validé** (`app/lexique.html`) — mots publiés avec voix, source, auteur et visa du second lecteur.
6. **Programme** (`app/programme.html`) — carte des 6 bandes et 54 unités, lue depuis `content/curriculum/programme.json`.

## Application installable (PWA)

- `app/manifest.webmanifest` (nom MinDéWoo, icônes `app/icones/` générées par `outils/generer_icones.py` à partir du motif du pagne) ; `app/pwa.js` (enregistrement + carte « Installer », iOS : consigne Partager > Sur l'écran d'accueil) ; `app/sw.js` (service hors connexion).
- **À chaque mise en ligne qui modifie `app/` ou `css/`, augmenter `VERSION` dans `app/sw.js`** (sinon les téléphones gardent l'ancienne coquille plus longtemps).
- Stratégies : écrans et contenus = réseau d'abord, copie si hors connexion ; voix = gardées à la première écoute (réponses partielles 206 pour Safari) ; bouton « Garder les voix sur ce téléphone » dans le parcours.

## Contenus publiés

`app/donnees.js` lit `content/<yacouba|toura>/lexique.json` (produit par `outils/integrer-publication.js`, jamais écrit à la main). Langue choisie via `?langue=dan|toura` (mémorisée sur l'appareil). Pour tester sans vraies données : créer un faux `lexique.json` « ESSAI » temporaire puis le SUPPRIMER avant tout commit.

## Structure pédagogique et linguistique

Référence complète : `docs/STRUCTURE-PEDAGOGIQUE.md`. À lire avant de créer une unité, un exercice ou une donnée de langue.

- **Programme** : 6 bandes alignées sur le CECR (Pré-A1 à C1), 54 unités, 8 pistes (Sons et tons, Écriture, Mots, Grammaire, Sens, Usage, Parole et récit, Culture et milieu), unité en 7 étapes équilibrant les 4 volets de Nation. Source unique : `content/curriculum/programme.json`.
- **Données de langue** : format défini dans `content/schema/modele-de-donnees.schema.json`. Jamais de mot, phrase ou proverbe inventé : tout vient du comité, avec source, consentement du locuteur et validation par un second membre.
- **Faits linguistiques** cités dans l'interface : uniquement s'ils sont sourcés (Vydrin 2021 pour le dan ; Bearth, Idiatov pour le toura).

## Nom officiel

L'application s'appelle **MinDéWoo** (avec l'accent). Le dépôt et le dossier s'appellent encore « MinWoo » : ne les renommer que sur demande du fondateur. Tout nouveau texte visible utilise « MinDéWoo ».

- `fondements.html` : fondements scientifiques (aménagement linguistique, multilinguisme, alphabétisation, immanence / sujet parlant, niveaux d'analyse, anthropologie, territoire, écolinguistique et vitalité, normes FAIR/CARE, IA, ce qui reste à établir). **N'y écrire que ce qui existe réellement dans la plateforme**, et uniquement des références vérifiées en ligne.

## Console du comité scientifique (`comite/`)

- Adresse en ligne : `https://vehizohjunior.github.io/MinWoo/comite/` (non indexée).
- Firebase, forfait gratuit Spark uniquement : projet `mindewoo` (Authentication e-mail/mot de passe, inscription libre désactivée ; Firestore `eur3`). Jamais de forfait Blaze, donc pas de Cloud Storage : les voix sont compressées (Opus 32 kb/s, 2 min max) et stockées dans Firestore (sous-collection `fiches/{id}/audios`).
- `comite/firebase-config.js` : configuration publique (pas un secret).
- `comite/firestore.rules` : **la vraie sécurité**. À recoller dans la console Firebase (Firestore > Règles > Publier) après chaque modification.
- Flux : brouillon → proposée → validée / à revoir / rejetée. Le visa (validation) ne peut venir que d'un membre différent de l'auteur et travaillant sur la langue de la fiche. Une voix exige le consentement du locuteur et un pseudonyme.
- Premier compte connecté = administrateur (une seule fois, document `config/amorce`). Ajouter un membre : 1) Firebase > Authentication > Ajouter un utilisateur ; 2) console > Membres, même e-mail.
- Dictée (`comite/js/dictee.js`) : reconnaissance vocale du navigateur (Chrome, Edge, Safari), gratuite, en ligne, **français uniquement** (champs listés dans `CHAMPS_FR` ; jamais sur `.champ-langue`) ; ponctuation à la voix (virgule, point, à la ligne, guillemets…).
- Remplissage intelligent (`comite/js/import.js`, route `#/importer`) : tableur (SheetJS 0.20.3, cdn.sheetjs.com), Word .docx (mammoth), PDF (pdf.js 3.11.174, colonnes reconstruites par les écarts ; pages scannées lues par OCR), photos (Tesseract.js 5, français), dictée, texte collé. Bibliothèques chargées à la demande. **Aucune IA générative, rien n'est complété** : chaque ligne devient un BROUILLON (mêmes règles Firestore, aucune modification des règles), avec `contenu.importation` {methode, fichier, position, le, lectureAuto} (trace jamais publiée, conservée à la modification) ; page du PDF ajoutée à la référence de la source ; doublons repérés (type + langue + forme NFC) ; avertissement « lecture automatique » sur les fiches issues de photo/PDF scanné (l'OCR ne connaît pas les tons). Un long texte → une fiche pré-remplie (sessionStorage `mindewoo-preremplissage`).
- Aperçu local sans Firebase : `http://localhost:5220/comite/?apercu` (données fictives « ESSAI-n », jamais de faux mots de langue).
- Publication vers le site : console > Publication (télécharge un JSON), puis `node outils/integrer-publication.js <fichier>` qui écrit `content/<langue>/lexique.json` et `content/<langue>/audio/` (refuse toute fiche auto-validée, sans consentement ou contenant un e-mail), puis commit + push.
- 7 types de fiches (`comite/js/types.js`) : entrée lexicale, point de grammaire, situation de communication, texte oral, fiche phonologique, **lieu** (point placé sur une carte Leaflet), **récit historique** (sources obligatoires). Ajouter un type = un objet dans `types.js` + une branche dans `champPrincipal()` des règles + une entrée dans `FICHIERS` de l'outil de publication.
- Voix : 2 min à 32 kb/s (mot, phrase) ; 6 min à 16 kb/s pour un texte oral. Un texte oral marqué « Ne pas diffuser publiquement » n'est jamais exporté.
- Fichiers publiés par langue : `lexique.json`, `grammaire.json`, `pragmatique.json`, `textes-oraux.json`, `phonologie.json`, `lieux.json`, `histoire.json` + `audio/`. `lexique.json`, `lieux.json` et `histoire.json` existent toujours (éventuellement vides).
- Modules IA (conversation, musique, cinéma) : aucun modèle ne parle fiablement le dan ni le toura → ne JAMAIS faire générer de la langue par une IA ; s'appuyer sur le corpus validé et les voix humaines ; vérifier toute promesse de gratuité dans la documentation officielle.
