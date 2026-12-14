// N’DéWoo — Les 8 types de fiches du comité, conformes à content/schema/modele-de-donnees.schema.json.
// Chaque type fournit : son formulaire, la lecture du formulaire, l'affichage, les champs à remplir
// avant de proposer, les points de contrôle du second lecteur et la forme exportée vers le site.

import {
  esc, options, champ, $$, blocExemple, lireExemples, exemplesIncomplets, afficherExemples, listeExemples,
} from './outils.js';

export const CATEGORIES = {
  nom: 'Nom', 'nom-relationnel': 'Nom relationnel (inaliénable)', 'nom-locatif': 'Nom locatif', verbe: 'Verbe',
  adjectif: 'Adjectif', adverbe: 'Adverbe', numeral: 'Numéral', pronom: 'Pronom', postposition: 'Postposition',
  determinant: 'Déterminant', conjonction: 'Conjonction', particule: 'Particule', ideophone: 'Idéophone',
  interjection: 'Interjection',
};
export const REGISTRES = {
  courant: 'Courant', respectueux: 'Respectueux', familier: 'Familier', ceremoniel: 'Cérémoniel',
  enfantin: 'Enfantin', vieilli: 'Vieilli',
};
// Morphologie lexicale : comment le mot est formé, et s'il vient d'une autre langue (contact de langues).
export const PROCEDES = {
  simple: 'Mot simple', derive: 'Dérivé (base + affixe ou ton)', compose: 'Composé', redouble: 'Redoublé',
  emprunt: 'Emprunt', ideophone: 'Idéophone',
};
export const LANGUES_EMPRUNT = {
  francais: 'Français', dioula: 'Dioula (malinké)', anglais: 'Anglais', 'langue-voisine': 'Autre langue de la région', autre: 'Autre',
};
const PISTES = { sons: 'Sons et tons', ecriture: 'Écriture', grammaire: 'Grammaire', sens: 'Sens' };
const GENRES = {
  conte: 'Conte', proverbe: 'Proverbe', devinette: 'Devinette', chant: 'Chant', recit: 'Récit',
  dialogue: 'Dialogue', 'parole-ceremonielle': 'Parole cérémonielle',
};
const req = (t) => `<span class="requis">${t}</span>`;
const OBL = req('obligatoire');
const PROP = req('pour proposer');
const ligne = (titre, valeur, classe = '') => (valeur
  ? `<div><dt>${titre}</dt><dd class="${classe}">${esc(valeur)}</dd></div>` : '');
const paragraphe = (titre, valeur, classe = '') => (valeur
  ? `<h2 class="titre-section">${titre}</h2><p class="texte-long ${classe}">${esc(valeur)}</p>` : '');

// ---------------------------------------------------------------- 1. Entrée lexicale
function blocSens(s = {}) {
  return `
  <fieldset class="sens-edition" data-item="sens">
    <legend>Sens</legend>
    <div class="grille-2">
      <div><label>Équivalent français ${PROP}<input data-c="glossFr" value="${esc(s.glossFr)}" maxlength="200"></label></div>
      <div><label>Équivalent anglais<input data-c="glossEn" lang="en" value="${esc(s.glossEn)}" maxlength="200"></label></div>
      <div><label>Champ sémantique<input data-c="champSemantique" value="${esc(s.champSemantique)}" placeholder="ex. : parenté, cuisine, agriculture" maxlength="80"></label></div>
      <div><label>Registre<select data-c="registre">${options(REGISTRES, s.registre || 'courant')}</select></label></div>
    </div>
    <label>Définition (facultatif)<textarea data-c="definition" rows="2" maxlength="1000">${esc(s.definition)}</textarea></label>
    ${listeExemples(s.exemples)}
    <button class="lien-discret danger" type="button" data-retirer>Retirer ce sens</button>
  </fieldset>`;
}

const entreeLexicale = {
  nom: 'Entrée lexicale',
  aide: 'Un mot : sa forme, ses tons, sa prononciation, ses sens et des exemples.',
  titre: (c) => c.forme,
  resume: (c) => (c.sens || []).map((s) => s.glossFr).filter(Boolean).join(' ; '),
  enLangue: true,
  formulaire: (c) => `
    <fieldset>
      <legend>Le mot</legend>
      <label for="e-forme">Forme écrite, tons notés ${OBL}</label>
      <input id="e-forme" data-c="forme" data-principal class="champ-langue champ-forme" maxlength="120" value="${esc(c.forme)}" autocomplete="off" spellcheck="false">
      <div class="grille-3">
        <div><label>Transcription API<input data-c="api" class="champ-langue" maxlength="160" value="${esc(c.api)}" spellcheck="false" placeholder="sans crochets"></label></div>
        <div><label>Schéma tonal ${PROP}<input data-c="tons" maxlength="40" value="${esc(c.tons)}" placeholder="ex. : H-B" spellcheck="false"></label></div>
        <div><label>Pluriel<input data-c="pluriel" class="champ-langue" maxlength="120" value="${esc(c.pluriel)}" spellcheck="false"></label></div>
      </div>
      <label>Catégorie grammaticale ${PROP}<select data-c="categorie">${options(CATEGORIES, c.categorie, 'Choisir…')}</select></label>
    </fieldset>
    <div data-liste="sens">${(c.sens && c.sens.length ? c.sens : [{}]).map(blocSens).join('')}</div>
    <button class="btn btn-petit btn-secondaire" type="button" data-ajouter="sens">+ Autre sens</button>
    <fieldset>
      <legend>Formation du mot (morphologie)</legend>
      <div class="grille-2">
        <div><label>Procédé<select data-c="procede">${options(PROCEDES, c.procede, 'Non précisé')}</select></label></div>
        <div><label>Base ou racine<input data-c="base" class="champ-langue" maxlength="120" value="${esc(c.base)}" spellcheck="false" placeholder="facultatif"></label></div>
      </div>
      <label>Découpage en morphèmes<input data-c="morphemes" class="champ-langue" maxlength="200" value="${esc(c.morphemes)}" spellcheck="false" placeholder="facultatif, ex. : base-suffixe"></label>
      <label>Glose des morphèmes (règles de Leipzig)<input data-c="gloseMorphemes" maxlength="200" value="${esc(c.gloseMorphemes)}" spellcheck="false" placeholder="facultatif, ex. : enfant-DIM"></label>
      <div class="grille-2">
        <div><label>Si emprunt : langue d'origine<select data-c="langueEmprunt">${options(LANGUES_EMPRUNT, c.langueEmprunt, '—')}</select></label></div>
        <div><label>Si emprunt : mot d'origine<input data-c="motOrigine" maxlength="120" value="${esc(c.motOrigine)}" placeholder="ex. : le mot français repris"></label></div>
      </div>
    </fieldset>
    <fieldset>
      <legend>Culture</legend>
      <label>Note culturelle (facultatif)<textarea data-c="noteCulturelle" rows="3" maxlength="2000">${esc(c.noteCulturelle)}</textarea></label>
    </fieldset>`,
  lire: (f) => ({
    forme: champ(f, 'forme'), api: champ(f, 'api'), tons: champ(f, 'tons'), categorie: champ(f, 'categorie'), pluriel: champ(f, 'pluriel'),
    sens: $$('[data-liste="sens"] > [data-item="sens"]', f).map((el) => ({
      glossFr: champ(el, 'glossFr'), glossEn: champ(el, 'glossEn'), definition: champ(el, 'definition'),
      champSemantique: champ(el, 'champSemantique'), registre: champ(el, 'registre'), exemples: lireExemples(el),
    })).filter((s) => s.glossFr || s.glossEn || s.definition || s.exemples.length),
    noteCulturelle: champ(f, 'noteCulturelle'),
    procede: champ(f, 'procede'), base: champ(f, 'base'), morphemes: champ(f, 'morphemes'),
    gloseMorphemes: champ(f, 'gloseMorphemes'), langueEmprunt: champ(f, 'langueEmprunt'), motOrigine: champ(f, 'motOrigine'),
  }),
  incomplet: (c) => (!c.forme ? 'La forme écrite est obligatoire.'
    : (c.sens || []).some((s) => exemplesIncomplets(s.exemples)) ? 'Chaque exemple doit avoir sa phrase en langue et sa traduction.' : ''),
  manques: (c) => [
    !c.tons && 'le schéma tonal', !c.categorie && 'la catégorie',
    !(c.sens || []).some((s) => s.glossFr) && 'au moins un sens',
  ].filter(Boolean),
  affichage: (c, lang) => `
    <h1 class="forme-langue fiche-forme" lang="${lang}">${esc(c.forme)}</h1>
    <dl class="fiche-phon">
      <div><dt>API</dt><dd class="forme-langue">${c.api ? `[${esc(c.api)}]` : '—'}</dd></div>
      <div><dt>Schéma tonal</dt><dd>${esc(c.tons || '—')}</dd></div>
      <div><dt>Catégorie</dt><dd>${esc(CATEGORIES[c.categorie] || '—')}</dd></div>
      <div><dt>Pluriel</dt><dd class="forme-langue" lang="${lang}">${esc(c.pluriel || '—')}</dd></div>
    </dl>
    <h2 class="titre-section">Sens</h2>
    <ol class="liste-sens">${(c.sens || []).map((s, i) => `
      <li class="sens">
        <p class="sens-gloss"><span class="sens-num">${i + 1}</span> ${esc(s.glossFr || '—')}${s.glossEn ? ` <span class="gloss-en" lang="en">— ${esc(s.glossEn)}</span>` : ''}</p>
        ${s.definition ? `<p>${esc(s.definition)}</p>` : ''}
        <p class="meta-ligne">${s.champSemantique ? `Champ : ${esc(s.champSemantique)} · ` : ''}Registre : ${esc(REGISTRES[s.registre] || '—')}</p>
        ${afficherExemples(s.exemples, lang)}
      </li>`).join('')}</ol>
    ${c.procede || c.base || c.morphemes || c.langueEmprunt ? `<h2 class="titre-section">Formation du mot</h2>
    <dl class="fiche-phon">${ligne('Procédé', PROCEDES[c.procede])}${c.base ? `<div><dt>Base</dt><dd class="forme-langue" lang="${lang}">${esc(c.base)}</dd></div>` : ''}${c.morphemes ? `<div><dt>Morphèmes</dt><dd class="forme-langue" lang="${lang}">${esc(c.morphemes)}</dd></div>` : ''}${ligne('Glose', c.gloseMorphemes)}${ligne('Emprunté au', LANGUES_EMPRUNT[c.langueEmprunt])}${ligne("Mot d'origine", c.motOrigine)}</dl>` : ''}
    ${paragraphe('Note culturelle', c.noteCulturelle)}`,
  controles: [
    "L'orthographe et les tons de la forme sont exacts ; la transcription API est juste.",
    'Chaque sens est juste et bien traduit ; les exemples sont correctement glosés.',
  ],
  exporter: (c) => ({
    forme: c.forme, api: c.api, tons: c.tons, categorie: c.categorie, pluriel: c.pluriel,
    sens: c.sens, noteCulturelle: c.noteCulturelle,
    procede: c.procede, base: c.base, morphemes: c.morphemes, gloseMorphemes: c.gloseMorphemes,
    langueEmprunt: c.langueEmprunt, motOrigine: c.motOrigine,
  }),
  fichier: 'lexique.json',
};

// ---------------------------------------------------------------- 2. Point de grammaire
const pointDeGrammaire = {
  nom: 'Point de grammaire',
  aide: 'Une règle expliquée en français simple, avec au moins deux exemples glosés.',
  titre: (c) => c.titre,
  resume: (c) => PISTES[c.piste] || '',
  formulaire: (c) => `
    <fieldset>
      <legend>La règle</legend>
      <label for="e-titre">Titre ${OBL}</label>
      <input id="e-titre" data-c="titre" data-principal maxlength="160" value="${esc(c.titre)}" placeholder="ex. : Le pluriel des noms">
      <label>Piste du programme<select data-c="piste">${options(PISTES, c.piste || 'grammaire')}</select></label>
      <label>Explication en français simple ${PROP}<textarea data-c="explication" rows="5" maxlength="5000" placeholder="Sans jargon non expliqué : un apprenant doit pouvoir comprendre.">${esc(c.explication)}</textarea></label>
      <label>Règle résumée (facultatif)<textarea data-c="regle" rows="2" maxlength="1000">${esc(c.regle)}</textarea></label>
      <label>Prérequis (facultatif)<input data-c="prerequis" maxlength="300" value="${esc((c.prerequis || []).join(', '))}" placeholder="points à connaître avant, séparés par des virgules"></label>
    </fieldset>
    <fieldset>
      <legend>Exemples glosés <span class="requis">au moins 2 pour proposer</span></legend>
      ${listeExemples(c.exemples && c.exemples.length ? c.exemples : [{}, {}])}
    </fieldset>`,
  lire: (f) => ({
    titre: champ(f, 'titre'), piste: champ(f, 'piste'), explication: champ(f, 'explication'), regle: champ(f, 'regle'),
    prerequis: champ(f, 'prerequis').split(',').map((s) => s.trim()).filter(Boolean),
    exemples: lireExemples(f),
  }),
  incomplet: (c) => (!c.titre ? 'Le titre est obligatoire.'
    : exemplesIncomplets(c.exemples) ? 'Chaque exemple doit avoir sa phrase en langue et sa traduction.' : ''),
  manques: (c) => [!c.explication && "l'explication", (c.exemples || []).length < 2 && 'au moins deux exemples'].filter(Boolean),
  affichage: (c, lang) => `
    <h1 class="fiche-forme fiche-titre">${esc(c.titre)}</h1>
    <dl class="fiche-phon">${ligne('Piste', PISTES[c.piste])}${ligne('Prérequis', (c.prerequis || []).join(', '))}</dl>
    ${paragraphe('Explication', c.explication)}
    ${c.regle ? `<p class="regle-encadree">${esc(c.regle)}</p>` : ''}
    <h2 class="titre-section">Exemples</h2>
    ${afficherExemples(c.exemples, lang) || '<p class="vide">Aucun exemple.</p>'}`,
  controles: [
    "L'explication est exacte, claire et compréhensible par un apprenant.",
    'Les exemples illustrent bien la règle ; leur orthographe, leurs tons et leurs gloses sont justes.',
  ],
  exporter: (c) => ({ titre: c.titre, piste: c.piste, explication: c.explication, regle: c.regle, exemples: c.exemples, prerequis: c.prerequis }),
  fichier: 'grammaire.json',
};

// ---------------------------------------------------------------- 3. Situation de communication (pragmatique)
const blocRole = (r = {}) => `
  <div class="ligne-edition grille-3" data-item="role">
    <label>Rôle<input data-c="role" value="${esc(r.role)}" maxlength="80" placeholder="ex. : cadet, visiteur"></label>
    <label>Âge<input data-c="age" value="${esc(r.age)}" maxlength="40" placeholder="ex. : jeune adulte"></label>
    <label>Relation<input data-c="relation" value="${esc(r.relation)}" maxlength="80" placeholder="ex. : neveu de l'aîné"></label>
    <button class="lien-discret danger" type="button" data-retirer>Retirer</button>
  </div>`;


// Énoncé d'une situation : un exemple glosé + la personne qui le dit (pour la conversation guidée).
const PERSONNES = { 0: 'Personne 1', 1: 'Personne 2', 2: 'Personne 3', 3: 'Personne 4' };
const blocEnonce = (x = {}, i = 0) => blocExemple(x)
  .replace('data-item="exemple"', 'data-item="enonce"')
  .replace('<button class="lien-discret danger" type="button" data-retirer>Retirer cet exemple</button>',
    `<label>Qui le dit ?<select data-c="parle">${options(PERSONNES, String(Number.isInteger(x.parle) ? x.parle : i % 2))}</select></label>
    <button class="lien-discret danger" type="button" data-retirer>Retirer cet énoncé</button>`);
const lireEnonces = (f) => $$('[data-liste="enonce"] > [data-item="enonce"]', f)
  .map((x) => ({ texte: champ(x, 'texte'), decoupage: champ(x, 'decoupage'), glose: champ(x, 'glose'), traductionFr: champ(x, 'traductionFr'), parle: Number(champ(x, 'parle')) || 0 }))
  .filter((x) => x.texte || x.traductionFr);

const situationPragmatique = {
  nom: 'Situation de communication',
  aide: 'Qui parle à qui, comment : saluer, remercier, demander… et ce qu’il faut éviter.',
  titre: (c) => c.situation,
  resume: (c) => `${(c.enonces || []).length} énoncé(s)`,
  formulaire: (c) => `
    <fieldset>
      <legend>La situation</legend>
      <label for="e-situation">Situation ${OBL}</label>
      <input id="e-situation" data-c="situation" data-principal maxlength="200" value="${esc(c.situation)}" placeholder="ex. : saluer un aîné le matin">
      <p class="etiquette">Personnes en présence</p>
      <div data-liste="role">${(c.roles && c.roles.length ? c.roles : [{}, {}]).map(blocRole).join('')}</div>
      <button class="btn btn-petit btn-secondaire" type="button" data-ajouter="role">+ Personne</button>
      <div class="grille-2">
        <div><label>Cadre : lieu et moment (facultatif)<input data-c="cadre" maxlength="200" value="${esc(c.cadre)}" placeholder="ex. : dans la cour familiale, le matin"></label></div>
        <div><label>But de l'échange (facultatif)<input data-c="finalite" maxlength="200" value="${esc(c.finalite)}" placeholder="ex. : montrer son respect, demander une permission"></label></div>
      </div>
    </fieldset>
    <fieldset>
      <legend>Ce qui se dit <span class="requis">au moins 1 énoncé pour proposer</span></legend>
      <p class="aide-champ">Dans l'ordre de la conversation. « Personne 1 » = la première des personnes en présence ci-dessus.</p>
      <div class="exemples" data-liste="enonce">${(c.enonces && c.enonces.length ? c.enonces : [{}, {}]).map((x, i) => blocEnonce(x, i)).join('')}</div>
      <button class="btn btn-petit btn-secondaire" type="button" data-ajouter="enonce">+ Énoncé</button>
    </fieldset>
    <fieldset>
      <legend>À éviter</legend>
      <label>Ce qui serait impoli ou maladroit, et pourquoi (facultatif)<textarea data-c="aEviter" rows="3" maxlength="2000">${esc(c.aEviter)}</textarea></label>
    </fieldset>`,
  lire: (f) => ({
    situation: champ(f, 'situation'),
    roles: $$('[data-liste="role"] > [data-item="role"]', f)
      .map((el) => ({ role: champ(el, 'role'), age: champ(el, 'age'), relation: champ(el, 'relation') }))
      .filter((r) => r.role || r.age || r.relation),
    enonces: lireEnonces(f),
    aEviter: champ(f, 'aEviter'),
    cadre: champ(f, 'cadre'), finalite: champ(f, 'finalite'),
  }),
  incomplet: (c) => (!c.situation ? 'La situation est obligatoire.'
    : exemplesIncomplets(c.enonces) ? 'Chaque énoncé doit avoir sa phrase en langue et sa traduction.' : ''),
  manques: (c) => [!(c.enonces || []).length && 'au moins un énoncé'].filter(Boolean),
  affichage: (c, lang) => `
    <h1 class="fiche-forme fiche-titre">${esc(c.situation)}</h1>
    ${(c.roles || []).length ? `<h2 class="titre-section">Personnes en présence</h2>
      <ul class="liste-roles">${c.roles.map((r) => `<li><b>${esc(r.role || '—')}</b>${r.age ? ` · ${esc(r.age)}` : ''}${r.relation ? ` · ${esc(r.relation)}` : ''}</li>`).join('')}</ul>` : ''}
    ${c.cadre || c.finalite ? `<dl class="fiche-phon">${ligne('Cadre', c.cadre)}${ligne('But', c.finalite)}</dl>` : ''}
    <h2 class="titre-section">Ce qui se dit</h2>
    ${(c.enonces || []).map((x, i) => {
      const p = Number.isInteger(x.parle) ? x.parle : i % 2;
      const qui = ((c.roles || [])[p] || {}).role || PERSONNES[p];
      return `<p class="qui-parle">${i + 1}. ${esc(qui)} :</p>${afficherExemples([x], lang)}`;
    }).join('') || '<p class="vide">Aucun énoncé.</p>'}
    ${paragraphe('À éviter', c.aEviter)}`,
  controles: [
    'Les énoncés sont exacts (orthographe, tons) et réellement employés dans cette situation.',
    'Les rôles, les traductions et la mise en garde « à éviter » sont justes et respectueux.',
  ],
  exporter: (c) => ({ situation: c.situation, roles: c.roles, enonces: c.enonces, aEviter: c.aEviter, cadre: c.cadre, finalite: c.finalite }),
  fichier: 'pragmatique.json',
};

// ---------------------------------------------------------------- 4. Texte oral
const texteOral = {
  nom: 'Texte oral',
  aide: 'Conte, proverbe, devinette, chant, récit… transcrit et traduit, avec ses conditions de diffusion.',
  titre: (c) => c.titre || GENRES[c.genre] || 'Texte oral',
  resume: (c) => GENRES[c.genre] || '',
  voixLongue: true,
  formulaire: (c) => `
    <fieldset>
      <legend>Le texte</legend>
      <div class="grille-2">
        <div><label>Genre ${OBL}<select data-c="genre">${options(GENRES, c.genre, 'Choisir…')}</select></label></div>
        <div><label>Titre (facultatif)<input data-c="titre" maxlength="160" value="${esc(c.titre)}"></label></div>
      </div>
      <label for="e-transcription">Transcription en langue ${OBL}</label>
      <textarea id="e-transcription" data-c="transcription" data-principal class="champ-langue" rows="8" maxlength="20000" spellcheck="false">${esc(c.transcription)}</textarea>
      <label>Glose (facultatif)<textarea data-c="glose" rows="4" maxlength="20000" spellcheck="false">${esc(c.glose)}</textarea></label>
      <label>Traduction française ${PROP}<textarea data-c="traductionFr" rows="6" maxlength="20000">${esc(c.traductionFr)}</textarea></label>
    </fieldset>
    <fieldset>
      <legend>Contexte et diffusion</legend>
      <label>Contexte d'emploi : qui dit ce texte, à qui, quand (facultatif)<textarea data-c="contexteDEmploi" rows="3" maxlength="2000">${esc(c.contexteDEmploi)}</textarea></label>
      <label>Restrictions éventuelles (facultatif)<textarea data-c="restrictions" rows="2" maxlength="2000" placeholder="ex. : se dit seulement lors de…">${esc(c.restrictions)}</textarea></label>
      <label class="case-consentement"><input type="checkbox" data-c="restreint"${c.restreint ? ' checked' : ''}>
        <span><b>Ne pas diffuser publiquement.</b> Le texte reste dans les archives du comité et n'est jamais publié sur le site.</span></label>
    </fieldset>`,
  lire: (f) => ({
    genre: champ(f, 'genre'), titre: champ(f, 'titre'), transcription: champ(f, 'transcription'), glose: champ(f, 'glose'),
    traductionFr: champ(f, 'traductionFr'), contexteDEmploi: champ(f, 'contexteDEmploi'),
    restrictions: champ(f, 'restrictions'), restreint: champ(f, 'restreint'),
  }),
  incomplet: (c) => (!c.genre ? 'Choisissez le genre du texte.' : !c.transcription ? 'La transcription est obligatoire.' : ''),
  manques: (c) => [!c.traductionFr && 'la traduction française'].filter(Boolean),
  affichage: (c, lang) => `
    <h1 class="fiche-forme fiche-titre">${esc(c.titre || GENRES[c.genre])}</h1>
    <dl class="fiche-phon">${ligne('Genre', GENRES[c.genre])}${c.restreint ? '<div><dt>Diffusion</dt><dd><b>Archives seulement</b></dd></div>' : ''}</dl>
    <div class="texte-parallele">
      <div><h2 class="titre-section">Transcription</h2><p class="texte-long forme-langue" lang="${lang}">${esc(c.transcription)}</p></div>
      <div><h2 class="titre-section">Traduction</h2><p class="texte-long">${esc(c.traductionFr || '—')}</p></div>
    </div>
    ${paragraphe('Glose', c.glose, 'glose-ligne')}
    ${paragraphe("Contexte d'emploi", c.contexteDEmploi)}
    ${paragraphe('Restrictions', c.restrictions)}`,
  controles: [
    'La transcription correspond à la voix enregistrée ; orthographe et tons sont justes.',
    'La traduction est fidèle, et les conditions de diffusion (restrictions) sont respectées.',
  ],
  exporter: (c) => ({
    genre: c.genre, titre: c.titre, transcription: c.transcription, glose: c.glose, traductionFr: c.traductionFr,
    contexteDEmploi: c.contexteDEmploi, restrictions: c.restrictions,
  }),
  fichier: 'textes-oraux.json',
};

// ---------------------------------------------------------------- 5. Fiche phonologique
const blocPaire = (p = {}) => `
  <div class="ligne-edition grille-4" data-item="paire">
    <label>Mot A<input class="champ-langue" data-c="a" value="${esc(p.a)}" spellcheck="false"></label>
    <label>Sens de A<input data-c="sensA" value="${esc(p.sensA)}"></label>
    <label>Mot B<input class="champ-langue" data-c="b" value="${esc(p.b)}" spellcheck="false"></label>
    <label>Sens de B<input data-c="sensB" value="${esc(p.sensB)}"></label>
    <button class="lien-discret danger" type="button" data-retirer>Retirer cette paire</button>
  </div>`;

const fichePhonologique = {
  nom: 'Fiche phonologique',
  aide: 'Un son, un ton ou une opposition, avec des paires minimales enregistrées.',
  titre: (c) => c.unite,
  resume: (c) => `${(c.pairesMinimales || []).length} paire(s) minimale(s)`,
  formulaire: (c) => `
    <fieldset>
      <legend>Le son ou le ton</legend>
      <label for="e-unite">Unité étudiée ${OBL}</label>
      <input id="e-unite" data-c="unite" data-principal class="champ-langue" maxlength="120" value="${esc(c.unite)}" placeholder="ex. : ton haut / ton bas ; la voyelle ɛ" spellcheck="false">
      <label>Description (facultatif)<textarea data-c="description" rows="4" maxlength="3000">${esc(c.description)}</textarea></label>
      <label>Réalisations selon le contexte (facultatif)<textarea data-c="realisations" class="champ-langue" rows="2" maxlength="2000" spellcheck="false">${esc(c.realisations)}</textarea></label>
    </fieldset>
    <fieldset>
      <legend>Paires minimales <span class="requis">au moins 1 pour proposer</span></legend>
      <p class="aide-champ">Deux mots qui ne diffèrent que par ce son ou ce ton.</p>
      <div data-liste="paire">${(c.pairesMinimales && c.pairesMinimales.length ? c.pairesMinimales : [{}]).map(blocPaire).join('')}</div>
      <button class="btn btn-petit btn-secondaire" type="button" data-ajouter="paire">+ Paire minimale</button>
    </fieldset>`,
  lire: (f) => ({
    unite: champ(f, 'unite'), description: champ(f, 'description'), realisations: champ(f, 'realisations'),
    pairesMinimales: $$('[data-liste="paire"] > [data-item="paire"]', f)
      .map((el) => ({ a: champ(el, 'a'), sensA: champ(el, 'sensA'), b: champ(el, 'b'), sensB: champ(el, 'sensB') }))
      .filter((p) => p.a || p.b),
  }),
  incomplet: (c) => (!c.unite ? "L'unité étudiée est obligatoire."
    : c.pairesMinimales.some((p) => !p.a || !p.b) ? 'Chaque paire minimale doit avoir ses deux mots.' : ''),
  manques: (c) => [!(c.pairesMinimales || []).length && 'au moins une paire minimale'].filter(Boolean),
  affichage: (c, lang) => `
    <h1 class="fiche-forme fiche-titre forme-langue">${esc(c.unite)}</h1>
    ${paragraphe('Description', c.description)}
    ${paragraphe('Réalisations', c.realisations, 'forme-langue')}
    <h2 class="titre-section">Paires minimales</h2>
    <table class="table-paires"><thead><tr><th>Mot A</th><th>Sens</th><th>Mot B</th><th>Sens</th></tr></thead>
    <tbody>${(c.pairesMinimales || []).map((p) => `<tr><td class="forme-langue" lang="${lang}">${esc(p.a)}</td><td>${esc(p.sensA)}</td><td class="forme-langue" lang="${lang}">${esc(p.b)}</td><td>${esc(p.sensB)}</td></tr>`).join('')}</tbody></table>`,
  controles: [
    "L'unité est bien décrite ; chaque paire ne diffère que par ce son ou ce ton.",
    'Les mots des paires, leurs tons et leurs sens sont exacts ; les voix les font bien entendre.',
  ],
  exporter: (c) => ({ unite: c.unite, description: c.description, realisations: c.realisations, pairesMinimales: c.pairesMinimales }),
  fichier: 'phonologie.json',
};


// ---------------------------------------------------------------- 6. Lieu (carte linguistique)
export const NATURES = {
  village: 'Village', ville: 'Ville', 'chef-lieu': 'Chef-lieu', 'sous-prefecture': 'Sous-préfecture',
  departement: 'Département', region: 'Région', quartier: 'Quartier (diaspora)',
};
const nombre = (v) => { const n = Number(String(v).replace(',', '.')); return String(v).trim() === '' || !Number.isFinite(n) ? null : Math.round(n * 1e6) / 1e6; };

const lieu = {
  nom: 'Lieu (carte)',
  aide: 'Un village, une ville ou une zone où l\'on parle la langue, placé sur la carte, avec sa source.',
  titre: (c) => c.nom,
  resume: (c) => [NATURES[c.nature], c.variete].filter(Boolean).join(' · '),
  formulaire: (c) => `
    <fieldset>
      <legend>Le lieu</legend>
      <div class="grille-2">
        <div><label for="e-nom">Nom du lieu ${OBL}</label>
          <input id="e-nom" data-c="nom" data-principal maxlength="120" value="${esc(c.nom)}" placeholder="ex. : nom du village"></div>
        <div><label>Nature<select data-c="nature">${options(NATURES, c.nature || 'village')}</select></label></div>
      </div>
      <label>Remarque (facultatif)<textarea data-c="remarque" rows="2" maxlength="600" placeholder="ex. : variété parlée, langue majoritaire ou minoritaire, quartier de la diaspora…">${esc(c.remarque)}</textarea></label>
    </fieldset>
    <fieldset>
      <legend>Position sur la carte ${OBL}</legend>
      <p class="aide-champ">Touchez la carte à l'endroit exact du lieu : le point se place tout seul. Vous pouvez aussi taper les coordonnées.</p>
      <div class="choix-carte" data-carte aria-label="Carte pour placer le lieu"></div>
      <div class="grille-2">
        <div><label>Latitude<input data-c="lat" inputmode="decimal" value="${c.lat ?? ''}" placeholder="ex. : 7.4102"></label></div>
        <div><label>Longitude<input data-c="lon" inputmode="decimal" value="${c.lon ?? ''}" placeholder="ex. : -7.5504"></label></div>
      </div>
    </fieldset>`,
  // Petite carte pour choisir le point (Leaflet + OpenStreetMap, gratuits).
  monter: (el) => {
    const zone = el.querySelector('[data-carte]');
    if (!zone || !window.L) { if (zone) zone.innerHTML = '<p class="aide-champ">Carte indisponible sans connexion : tapez les coordonnées.</p>'; return; }
    const champLat = el.querySelector('[data-c="lat"]');
    const champLon = el.querySelector('[data-c="lon"]');
    const depart = [nombre(champLat.value) ?? 7.6, nombre(champLon.value) ?? -7.7];
    const carte = window.L.map(zone, { scrollWheelZoom: false }).setView(depart, nombre(champLat.value) !== null ? 12 : 8);
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© contributeurs OpenStreetMap' }).addTo(carte);
    let point = nombre(champLat.value) !== null ? window.L.marker(depart).addTo(carte) : null;
    const placer = (lat, lon) => {
      champLat.value = Math.round(lat * 1e6) / 1e6; champLon.value = Math.round(lon * 1e6) / 1e6;
      if (point) point.setLatLng([lat, lon]); else point = window.L.marker([lat, lon]).addTo(carte);
    };
    carte.on('click', (e) => placer(e.latlng.lat, e.latlng.lng));
    const suivre = () => { const la = nombre(champLat.value); const lo = nombre(champLon.value); if (la !== null && lo !== null) { placer(la, lo); carte.setView([la, lo], Math.max(carte.getZoom(), 11)); } };
    champLat.addEventListener('change', suivre); champLon.addEventListener('change', suivre);
    setTimeout(() => carte.invalidateSize(), 200);
  },
  lire: (f) => ({ nom: champ(f, 'nom'), nature: champ(f, 'nature'), remarque: champ(f, 'remarque'), lat: nombre(champ(f, 'lat')), lon: nombre(champ(f, 'lon')) }),
  incomplet: (c) => (!c.nom ? 'Le nom du lieu est obligatoire.'
    : (c.lat === null || c.lon === null) ? 'Placez le lieu sur la carte (ou tapez sa latitude et sa longitude).'
      : (Math.abs(c.lat) > 90 || Math.abs(c.lon) > 180) ? 'Les coordonnées ne sont pas valides.' : ''),
  manques: () => [],
  affichage: (c) => `
    <h1 class="fiche-forme fiche-titre">${esc(c.nom)}</h1>
    <dl class="fiche-phon">${ligne('Nature', NATURES[c.nature])}${ligne('Latitude', String(c.lat ?? ''))}${ligne('Longitude', String(c.lon ?? ''))}</dl>
    ${paragraphe('Remarque', c.remarque)}
    <p><a href="https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lon}#map=14/${c.lat}/${c.lon}" target="_blank" rel="noopener">Voir sur OpenStreetMap</a></p>`,
  controles: [
    'Le lieu existe, son nom est bien écrit, et la langue (ou la variété indiquée) y est réellement parlée.',
    'Le point est placé au bon endroit sur la carte.',
  ],
  exporter: (c) => ({ nom: c.nom, nature: c.nature, remarque: c.remarque, lat: c.lat, lon: c.lon }),
  fichier: 'lieux.json',
};

// ---------------------------------------------------------------- 7. Récit historique
const THEMES = { langue: 'La langue', peuple: 'Le peuple', ville: 'Une ville', tradition: 'Traditions', personnage: 'Un personnage' };

const histoire = {
  nom: 'Récit historique',
  aide: 'L\'histoire de la langue, du peuple, d\'une ville ou d\'une tradition, en français, avec ses sources.',
  titre: (c) => c.titre,
  resume: (c) => [THEMES[c.theme], c.ville].filter(Boolean).join(' · '),
  formulaire: (c) => `
    <fieldset>
      <legend>Le récit</legend>
      <label for="e-titre">Titre ${OBL}</label>
      <input id="e-titre" data-c="titre" data-principal maxlength="160" value="${esc(c.titre)}">
      <div class="grille-2">
        <div><label>Thème<select data-c="theme">${options(THEMES, c.theme || 'langue')}</select></label></div>
        <div><label>Ville concernée (facultatif)<input data-c="ville" maxlength="80" value="${esc(c.ville)}"></label></div>
      </div>
      <label>Texte, en français ${OBL}<textarea data-c="texte" rows="10" maxlength="15000">${esc(c.texte)}</textarea></label>
      <label>Sources ${OBL}<textarea data-c="sources" rows="3" maxlength="3000" placeholder="Ouvrages (auteur, année, titre, pages), témoignages recueillis (personne, lieu, date)…">${esc(c.sources)}</textarea></label>
      <p class="aide-champ">Un fait sans source ne peut pas être validé. Distinguez ce qui est établi par les travaux de ce qui relève de la tradition orale.</p>
    </fieldset>`,
  lire: (f) => ({ titre: champ(f, 'titre'), theme: champ(f, 'theme'), ville: champ(f, 'ville'), texte: champ(f, 'texte'), sources: champ(f, 'sources') }),
  incomplet: (c) => (!c.titre ? 'Le titre est obligatoire.' : !c.texte ? 'Le texte est obligatoire.' : !c.sources ? 'Indiquez les sources du récit.' : ''),
  manques: () => [],
  affichage: (c) => `
    <h1 class="fiche-forme fiche-titre">${esc(c.titre)}</h1>
    <dl class="fiche-phon">${ligne('Thème', THEMES[c.theme])}${ligne('Ville', c.ville)}</dl>
    ${paragraphe('Texte', c.texte)}
    ${paragraphe('Sources', c.sources)}`,
  controles: [
    'Chaque fait est exact et appuyé sur une source précise ; la tradition orale est présentée comme telle.',
    'Le texte est respectueux des communautés et ne contient rien de réservé ou de confidentiel.',
  ],
  exporter: (c) => ({ titre: c.titre, theme: c.theme, ville: c.ville, texte: c.texte, sources: c.sources }),
  fichier: 'histoire.json',
};

// ---------------------------------------------------------------- 8. Lettre, son ou syllabe (page Alphabet du site)
export const NATURES_SON = { lettre: "Lettre de l'alphabet", son: 'Son', syllabe: 'Syllabe' };
export const CLASSES_SON = { voyelle: 'Voyelle', consonne: 'Consonne' };

const sonAlphabet = {
  nom: 'Lettre, son ou syllabe',
  aide: 'Pour la page Alphabet : une lettre, un son ou une syllabe, sa transcription API et la voix qui le prononce.',
  titre: (c) => c.forme,
  resume: (c) => [NATURES_SON[c.nature], CLASSES_SON[c.classe], c.api && `/${c.api}/`].filter(Boolean).join(' · '),
  formulaire: (c) => `
    <fieldset>
      <legend>Ce qui est prononcé</legend>
      <div class="grille-2">
        <div><label>Nature<select data-c="nature">${options(NATURES_SON, c.nature || 'lettre')}</select></label></div>
        <div><label>Voyelle ou consonne<select data-c="classe">${options(CLASSES_SON, c.classe, '— (syllabe)')}</select></label></div>
      </div>
      <label for="e-forme">Écrit ${OBL}</label>
      <input id="e-forme" data-c="forme" data-principal class="champ-langue" maxlength="20" value="${esc(c.forme)}" placeholder="ex. : bh, gb, ɛ" spellcheck="false">
      <p class="aide-champ">Pour une lettre, écrivez-la exactement comme dans l'alphabet du site, en minuscules : la voix s'y rattache automatiquement.
      Pour une nouvelle lettre proposée (dessin), écrivez son code, par exemple nl-1.</p>
      <label>Transcription API ${PROP}<input data-c="api" class="champ-langue" maxlength="60" value="${esc(c.api)}" placeholder="sans barres obliques" spellcheck="false"></label>
      <div class="grille-2">
        <div><label>Mot d'exemple (facultatif)<input data-c="motExemple" class="champ-langue" maxlength="120" value="${esc(c.motExemple)}" spellcheck="false"></label></div>
        <div><label>Sens du mot d'exemple, en français<input data-c="sensExemple" maxlength="120" value="${esc(c.sensExemple)}"></label></div>
      </div>
      <label>Remarque (facultatif)<textarea data-c="description" rows="3" maxlength="2000">${esc(c.description)}</textarea></label>
      <p class="aide-champ">La voix prononce seulement ce son (puis, s'il est indiqué, le mot d'exemple). Enregistrez-la après avoir gardé la fiche.</p>
    </fieldset>`,
  lire: (f) => ({
    nature: champ(f, 'nature'), classe: champ(f, 'classe'), forme: champ(f, 'forme'), api: champ(f, 'api'),
    motExemple: champ(f, 'motExemple'), sensExemple: champ(f, 'sensExemple'), description: champ(f, 'description'),
  }),
  incomplet: (c) => (!c.forme ? "L'écrit (lettre, son ou syllabe) est obligatoire."
    : c.motExemple && !c.sensExemple ? "Indiquez le sens du mot d'exemple." : ''),
  manques: (c) => [!c.api && 'la transcription API', c.nature !== 'syllabe' && !c.classe && 'voyelle ou consonne'].filter(Boolean),
  affichage: (c, lang) => `
    <h1 class="forme-langue fiche-forme" lang="${lang}">${esc(c.forme)}</h1>
    <dl class="fiche-phon">
      ${ligne('Nature', NATURES_SON[c.nature])}${ligne('Voyelle ou consonne', CLASSES_SON[c.classe])}
      <div><dt>API</dt><dd class="forme-langue">${c.api ? `/${esc(c.api)}/` : '—'}</dd></div>
      ${c.motExemple ? `<div><dt>Mot d'exemple</dt><dd><span class="forme-langue" lang="${lang}">${esc(c.motExemple)}</span>${c.sensExemple ? ` « ${esc(c.sensExemple)} »` : ''}</dd></div>` : ''}
    </dl>
    ${paragraphe('Remarque', c.description)}`,
  controles: [
    "L'écrit correspond exactement à la lettre de l'alphabet (ou au son, à la syllabe) ; la transcription API est juste.",
    "La voix prononce clairement ce son ; le mot d'exemple et son sens sont exacts.",
  ],
  exporter: (c) => ({
    forme: c.forme, nature: c.nature, classe: c.classe, api: c.api,
    motExemple: c.motExemple, sensExemple: c.sensExemple, description: c.description,
  }),
  fichier: 'alphabet.json',
};

export const TYPES = { entreeLexicale, pointDeGrammaire, situationPragmatique, texteOral, fichePhonologique, lieu, histoire, sonAlphabet };
export const MODELES = { sens: () => blocSens(), exemple: () => blocExemple(), enonce: () => blocEnonce(), role: () => blocRole(), paire: () => blocPaire() };
