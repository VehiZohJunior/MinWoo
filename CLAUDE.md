# MinWoo — Règles de design

Ce fichier documente le système visuel de MinWoo pour que tout futur travail (code ou design) reste cohérent. À lire avant de créer un nouvel écran.

## Principe directeur — charte « Ciel, crème et marine » (refonte du 2 décembre 2026)

Le fondateur a choisi une direction de marque très simple et professionnelle (référence visuelle fournie le 2 décembre 2026) : **quatre couleurs posées en grands aplats, beaucoup d'espace, peu de texte**. Cette charte remplace l'ancienne (indigo + braise + rayures tissées).

- **Ciel** `--ciel` #CFE7EF — héros, tuile yacouba, pastilles.
- **Crème** `--creme` #F8EBD0 — bandes de section, tuile toura, encadrés.
- **Marine** `--marine` #1F3868 — couleur d'action (boutons, liens forts), grands aplats sombres (contribuer, pied de page).
- **Blanc** — fond principal.
- Texte : `--encre` #17284A ; texte secondaire `--texte-att` (contraste AA sur blanc, ciel et crème).

**Signe de marque : les trois tons** (`.tons`, trois barres en escalier haut-moyen-bas). Métaphore réelle : en dan et en toura, la hauteur de la voix (le ton) change le sens d'un mot. Le logo = symbole marine carré avec les trois tons en ciel + « N’DéWoo » (nom officiel, casse conservée). Le symbole est écrit par `outils/cadre.py` (constante `SYMBOLE`).

**Pliage : seuls les grands titres sont visibles.** Accueil : héros photo, puis contribuer ; PAS de bloc de modules ni de cartes « Choisir une langue », et pas de bouton « Commencer à apprendre » dans l'en-tête de l'accueil (le héros l'a déjà) : retirés le 2026-12-02 à la demande du fondateur (doublons). Pages de contenu (`main.prose`) : `js/cadre.js` transforme chaque `h2` en pli (`details.pli`), avec « Tout déplier », ouverture automatique sur un lien `#ancre`, tout ouvert à l'impression. Bloc « Référence scientifique » : plié aussi. Page d'une langue : tuiles réduites au titre + état (la description reste dans `title`).

## Ne jamais faire (leçon apprise, voir historique du projet)

- Pas de gabarit SaaS par défaut (bleu primaire + CTA orange + vert = bonne réponse). Ici le marine est employé en aplats francs avec le ciel et la crème, sans orange ni vert.
- **Jamais de vert pour "bonne réponse"** (cliché Duolingo). Le feedback positif passe par le cauris qui se remplit d'or.
- Pas de rayures, de dégradés décoratifs ni d'ombres marquées : la marque vit d'aplats nets.
- `--corail-alerte` (erreur) reste distinct de la couleur d'action.

## Design tokens

Fichiers sources : `css/tokens.css`, `css/patterns.css` (bandeau ciel/crème, damier de célébration, signe des tons), `css/components.css`, `css/cadre.css` (en-tête, pied, plis, référence).

**Les anciens noms de variables sont conservés** pour ne casser aucune page : `--braise` = couleur d'action (marine en clair, ciel en sombre), `--braise-texte`, `--coton` (blanc), `--ivoire-cauris` (crème), `--raphia` (filets). Texte posé sur la couleur d'action : **toujours `var(--sur-primaire)`** (blanc en clair, marine en sombre), jamais `white` ni `var(--coton)`. Aplats de section : `--bande-ciel`, `--bande-creme`, `--bande-marine` (ils s'assombrissent en mode sombre). Symbole : `--symbole-fond`, `--symbole-trait`.

**Ne jamais coder une couleur en dur** — toujours passer par les variables CSS, y compris dans un nouveau composant.

## Typographie

- **Titres et marque** : Outfit (Google Fonts, licence OFL), graisse 600, interlettrage serré (-0.02 à -0.045em sur les grands titres).
- **Texte courant, UI, contenu linguistique** : Noto Sans — choisie pour sa couverture Unicode quasi totale (tons, ɛ/ɔ, ŋ, diacritiques combinés). Outfit ne couvre pas l'API : tout mot en langue s'affiche en Noto Sans (la pile `--police-titres` se replie sur Noto Sans caractère par caractère).

## Motifs et photos de fond (paysages réels du Tonkpi seulement)

- Exception voulue par le fondateur (2026-12-02) : la dent de Man en fond du héros de l'accueil (images/dent-de-man-*, photo Milequem Diarassouba, CC BY-SA 4.0, Wikimedia Commons : crédit obligatoire dans la légende et les mentions légales). Le héros (et l'en-tête tant qu'il est au-dessus) porte la classe .theme-nuit (css/tokens.css) : affichage « nuit » pour tous, choisi par le fondateur. Dent de Man = 881 m, emblème de Man ; ce n'est PAS le plus haut sommet du Tonkpi (mont Tonkpi ≈ 1 189 m). En-tête transparent au-dessus, voiles --photo-ciel ; sur téléphone la photo passe sous le texte.
- Fonds photo animés sur TOUTES les pages (demande du fondateur, 2026-12-02, contre la monotonie) : `outils/cadre.py` (FONDS par rubrique, FONDS_PAGES par page) écrit `<div class="fond-page fond-X">` en tête de chaque page sauf l'accueil ; css/cadre.css : photo fixe floutée, dérive lente 60 s (coupée si « réduire les animations »), voiles --fond-voile-haut/milieu/bas + --fond-voile-centre (colonne de lecture) dans css/tokens.css, en-tête --entete-verre. Photos : images/fond-{cascade,foret,passerelle,nimba,biankouma,dent}-{1400,800}.webp (versions 800 gardées hors connexion par app/sw.js). Crédits dans mentions-legales.html#photos (CC BY-SA : obligatoire). Contraste vérifié page par page (clair + sombre) : tout texte ≥ 4,5. Nouvelle photo = licence libre vérifiée + crédit + jamais de masque ni de lieu sacré.

- `.motif-tisse` — conservé comme nom, c'est désormais le **bandeau de marque** : aplat ciel puis crème (haut du pied de page, haut de carte).
- `.motif-kita` — damier marine/ciel, réservé aux célébrations.
- `.tons` — le signe des trois tons (taille = `font-size`, couleur = `color`).
- Tuiles de langue : aplat ciel (yacouba), aplat crème (toura), pointillés (gouro, à venir).

## Composants signature

- **Cauris** (`.cauris`) — monnaie de progression. Contour = à gagner, plein or = obtenu. Un cauris se remplit par leçon terminée.
- **Collier de perles** (`.collier`/`.perle`) — barre de progression d'un exercice, perles dorées qui s'enfilent au fil des réponses.
- **Damier kita** — animation de célébration fin de leçon/badge/niveau (< 2s, transform/opacity uniquement).

## Contraintes techniques

- Mobile-first, cible Android milieu de gamme + 3G/4G — pas de framework, CSS/SVG uniquement pour les motifs (aucune image de fond).
- Mode clair (blanc) par défaut, mode sombre (« marine de nuit ») via `prefers-color-scheme` + override manuel `data-theme`.
- Animations en `transform`/`opacity` uniquement ; `prefers-reduced-motion` respecté globalement (voir `tokens.css`).
- Contraste WCAG AA vérifié par l'audit (30 pages × clair, sombre, téléphone). `--ciel-fort`, `--bleu-delave` et `--jaune-kita` ne servent jamais de texte.

## À éviter

Photos génériques ou hors Tonkpi en fond, mélange de toutes les couleurs kita en même temps hors célébration, clichés "Afrique générique" (silhouettes savane, masques décoratifs, motifs tribaux inventés), dégradés violets, polices par défaut (Inter/Roboto) pour les titres.

## Écrans construits

1. **Accueil / choix de langue** (`app/index.html`) — tuiles en aplat par langue (ciel, crème), lien vers le programme.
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
- **Forme « pilule » (demande du fondateur, 2026-12-02, d'après une capture « Ask AI »)** : classe `.pilule` (css/cadre.css, tokens --pilule-* dans tokens.css) = fond nuit, fin contour blanc translucide (--pilule-contour, plus clair au survol), bords ronds. Le contour dégradé bleu → violet → rose a été retiré le 2026-12-06 : le fondateur le trouvait « amateur / IA ». Ne pas le remettre. Appliquée aux groupes du menu (ordinateur ; liste en accordéon sur téléphone), au bouton d'en-tête, aux boutons de l'accueil (`btn pilule pilule-grande`) et aux liens légaux du pied. Les boutons à l'intérieur de l'application gardent .btn-primaire / .btn-secondaire.
- **Menu (v25)** : MENU accepte des liens directs `(libellé, chemin, dépend_langue)` à côté des groupes. Ordre : Apprendre, Découvrir (Histoire, Carte), Pratiquer, **Librairie**, **Parler à l'IA N’DéWoo**, Recherche, Le projet. Sur ordinateur (≥ 1000 px) l'en-tête a deux lignes : logo + bouton en haut, pilules dessous (grille, `.site-nav{display:contents}`).
- **Parler à l'IA N’DéWoo** (app/parler-ia.html, route `/discuter` du worker) : discussion en français seulement, 8 derniers messages envoyés, rien n'est enregistré, 30 messages par jour et par appareil. La consigne REGLE_DISCUSSION décrit exactement les pages du site : la mettre à jour si une page est ajoutée ou retirée, sinon l'IA invente.
- **Messagerie Lian'n** (app/messagerie.html + app/lianne-service.js ; aperçu sans Firebase : `app/messagerie.html?apercu`, `?apercu=membre`, `?apercu=admin`) : salons publics par langue (`salons/dan|toura/messages`), comptes e-mail VÉRIFIÉS + pseudo (`profils/{uid}`, jamais l'e-mail), un message toutes les 4 s (règles), signalements lus par le comité, comité masque, administrateur exclut (`bannis/{uid}`). Texte seulement (vocal plus tard). Ordre du menu voulu par le fondateur : Librairie, Messagerie Lian'n, Parler à l'IA N’DéWoo.
- **Règle e-mail vérifié** : depuis Lian'n (inscription publique), `estMembre()` exige `email_verified` ; la console du comité affiche un écran « Vérifiez votre adresse e-mail » au besoin.
- **Zéro répétition (demande du fondateur, 2026-12-02)** : chaque information vit à UN seul endroit, les autres pages mettent une phrase + un lien. Endroits uniques :
  fiche de la langue (identité + description) = app/histoire.html (données d'identité : IDENTITE dans app/donnees.js) ; villes = app/carte.html ;
  double validation détaillée = comite-scientifique.html#validation ; bibliographie = fondements.html#references ;
  règles de réutilisation = conditions-generales.html#contenus ; contact et signalement (dont retrait d'une voix) = mentions-legales.html#contact
  (adresses propres gardées pour : rejoindre le comité, collaborer, droits RGPD, « Je veux contribuer »).
  Pied de page (v23) : rangée 1 = marque + phrase à gauche, liens légaux à droite sur la même ligne de base ; rangée 2 = filet puis © / version, mêmes bords (1180 px). Accueil : bande « Contribuer » crème (titre à gauche, texte + bouton à droite derrière un filet), bandeau ciel/crème du pied masqué sur l'accueil. Menu : pas de liens directs vers une langue ni vers des ancres de l'espace chercheurs.
  Avant d'enlever une répétition, la montrer au fondateur.
- Fiche d'identité de la langue (app/histoire.html, données dans app/donnees.js) : codes vérifiés le 2026-12-02 : dan = ISO 639-3 dnj, Glottolog dann1241 (variété de l'Est east2794) ; toura = neb, tour1242 ; classification Glottolog Mandé > Mandé oriental > Mandé du Sud-Est > Mano-Dan > Guro-Dan > Dan-Toura.
- Page comite-scientifique.html : comité « en constitution » ; ne jamais y inscrire un membre sans son accord.
- **Adresse e-mail jamais en clair** (anti-spam) : liens `<a href="mentions-legales.html#editeur" data-courriel="nom|domaine" data-sujet="...">`, texte visible `<span data-courriel-texte="nom|domaine">` ; activerCourriels() de js/cadre.js assemble l'adresse.
- **Mesure d'audience** : Cloudflare Web Analytics (gratuit, sans cookie), chargé seulement après « Accepter » dans le bandeau ; jeton public dans `JETON_AUDIENCE` (js/cadre.js) ; vide = ni bandeau ni mesure. Politique : confidentialite.html#mesure.
- **Un seul appel à l'action principal** par page vitrine : « Commencer à apprendre » (bouton plein) ; les autres actions en bouton secondaire ou lien.
- Pages légales : confidentialite.html, conditions-generales.html, mentions-legales.html ; robots.txt (ignoré par les moteurs tant que le site n'est pas à la racine d'un domaine) et sitemap.xml à tenir à jour.

## Service IA (Cloudflare Worker `ia/`)

- **IA encadrée (charte publique `charte-ia.html`)** : filtre d'entrée (sujets réservés : masques, rites, initiation, sacré, croyances, esprits, médecine traditionnelle ; personnes réelles ; contenus choquants), modération Llama Guard 3 de la demande ET de la réponse (service fermé si le contrôle échoue), consignes système, filtre déterministe qui retire toute ligne contenant des lettres ou tons des langues locales, mention « Proposition de l'IA » + badge « IA » sur les images + mention dans les clips et génériques. Tester en local avec `npx --yes wrangler@4.168.0 dev --port 8799` (appelle les vrais modèles, ne déploie rien). Toute règle ajoutée au Worker doit être reportée dans la charte.

- `ia/worker.js` + `ia/wrangler.toml`, en ligne sur https://mindewoo-ia.classos-api.workers.dev (compte Cloudflare du fondateur, plan Workers Free, 10 000 neurones/jour, aucune carte). Mise à jour : dans `ia/`, `npx --yes wrangler@4.168.0 deploy` (si « Not logged in » : `wrangler login` en arrière-plan puis le fondateur clique « Authorize » dans les 2 minutes).
- `POST /ecrire` (genre chanson ou scenario, Mistral Small 3.1, ~55 neurones) : texte en FRANÇAIS uniquement, la règle système interdit d'écrire en dan, toura ou gouro. `POST /image` (Flux 1 schnell, 1024×1024, ~60 neurones, consignes de style en anglais : aucun texte dans l'image).
- Accès limité aux origines `https://vehizohjunior.github.io` et `http://localhost:5220` (en-tête imitable) + limiteur gratuit `[[ratelimits]]` LIMITEUR : 8 demandes/min par connexion (`CF-Connecting-IP`). Quota du jour épuisé : message clair, jamais de passage au payant.
- Côté site : `app/ia.js` (aideEcriture, creerImage, texteLisible), utilisé par l'atelier musique (paroles en français → « Traduction », images du clip) et l'atelier cinéma (scénario, image par scène).

- Formats de sortie : **MP4 / M4A d'abord** (WhatsApp, téléphones, durée correcte), WebM seulement en secours.
10. **Géolinguistique** (ex « Carte linguistique », renommée par le fondateur le 2026-12-06) (`app/carte.html`) — Leaflet 1.9.4 (cdnjs) + tuiles OpenStreetMap ; contour du Tonkpi et chefs-lieux dans `content/geo/tonkpi.geojson` (OSM, ODbL, attribution obligatoire) ; lieux validés (`lieux.json`).
7. **Lexique validé** (`app/lexique.html`) — mots publiés avec voix, source, auteur et visa du second lecteur.
15. **Alphabet** (`app/alphabet.html?langue=dan|toura`, préparée le 2026-12-05 sur la branche `alphabet`, reportée sur main le 2026-12-14 pour la v33) — six parties : Alphabet (rien que les lettres), Consonnes, Voyelles (lettre + valeur API), Syllabes, Sons (voyelles / consonnes), Phonétique (tableau de transcription). Lettres et valeurs dans `app/alphabets.js` (source LLACAN-CNRS, C. Chanard 2006 ; dan = parler blowo, 35 lettres ; toura = 30 lettres, m et n ajoutés par décision du fondateur, API « à établir »). Un clic sur une lettre joue la voix d'une fiche **« Lettre, son ou syllabe »** (`sonAlphabet`, 8e type de la console) validée, publiée dans `content/<langue>/alphabet.json` ; sinon message « son à venir ». Syllabes et sons = uniquement des fiches validées. **Nouvelles lettres inventées par le fondateur** : dessins vectorisés dans `images/alphabet/`, déclarés dans `ALPHABETS[l].nouvelles`, affichés avec la mention « Proposition de l'auteur, en attente du comité » (décision du fondateur) ; leur voix = fiche dont l'écrit est le code (nl-1). Mise en ligne : publier les règles Firestore modifiées (branche `sonAlphabet`) + déployer le Worker (description de la page pour l'IA).
6. **Programme** (`app/programme.html`) — carte des 6 bandes et 54 unités, lue depuis `content/curriculum/programme.json`.

## Application installable (PWA)

- `app/manifest.webmanifest` (nom N’DéWoo, icônes `app/icones/` générées par `outils/generer_icones.py` à partir du motif du pagne) ; `app/pwa.js` (enregistrement + carte « Installer », iOS : consigne Partager > Sur l'écran d'accueil) ; `app/sw.js` (service hors connexion).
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

L'application s'appelle **N’DéWoo** (décision du fondateur, 14 décembre 2026 ; anciens noms : MinWoo, puis N’DéWoo). Toujours écrire N’DéWoo avec l'apostrophe typographique ’ (jamais ' droite : elle casse les chaînes JavaScript) et l'accent sur le é. Le dépôt, le dossier, l'adresse du site (/MinWoo/), le projet Firebase (mindewoo) et le worker (mindewoo-ia) gardent leurs noms techniques : ne les renommer que sur demande du fondateur.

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
- 8 types de fiches (`comite/js/types.js`) : entrée lexicale, point de grammaire, situation de communication, texte oral, fiche phonologique, **lieu** (point placé sur une carte Leaflet), **récit historique** (sources obligatoires), **lettre, son ou syllabe** (page Alphabet). Ajouter un type = un objet dans `types.js` + une branche dans `champPrincipal()` des règles + une entrée dans `FICHIERS` de l'outil de publication.
- Voix : 2 min à 32 kb/s (mot, phrase) ; 6 min à 16 kb/s pour un texte oral. Un texte oral marqué « Ne pas diffuser publiquement » n'est jamais exporté.
- Fichiers publiés par langue : `lexique.json`, `grammaire.json`, `pragmatique.json`, `textes-oraux.json`, `phonologie.json`, `lieux.json`, `histoire.json`, `alphabet.json` + `audio/`. `lexique.json`, `lieux.json` et `histoire.json` existent toujours (éventuellement vides).
- Modules IA (conversation, musique, cinéma) : aucun modèle ne parle fiablement le dan ni le toura → ne JAMAIS faire générer de la langue par une IA ; s'appuyer sur le corpus validé et les voix humaines ; vérifier toute promesse de gratuité dans la documentation officielle.
