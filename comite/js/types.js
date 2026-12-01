// MinDéWoo — Les 5 types de fiches du comité, conformes à content/schema/modele-de-donnees.schema.json.
// Chaque type fournit : son formulaire, la lecture du formulaire, l'affichage, les champs à remplir
// avant de proposer, les points de contrôle du second lecteur et la forme exportée vers le site.

import {
  esc, options, champ, $$, blocExemple, lireExemples, exemplesIncomplets, afficherExemples, listeExemples,
} from './outils.js';

const CATEGORIES = {
  nom: 'Nom', 'nom-relationnel': 'Nom relationnel (inaliénable)', 'nom-locatif': 'Nom locatif', verbe: 'Verbe',
  adjectif: 'Adjectif', adverbe: 'Adverbe', numeral: 'Numéral', pronom: 'Pronom', postposition: 'Postposition',
  determinant: 'Déterminant', conjonction: 'Conjonction', particule: 'Particule', ideophone: 'Idéophone',
  interjection: 'Interjection',
};
const REGISTRES = {
  courant: 'Courant', respectueux: 'Respectueux', familier: 'Familier', ceremoniel: 'Cérémoniel',
  enfantin: 'Enfantin', vieilli: 'Vieilli',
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
    ${paragraphe('Note culturelle', c.noteCulturelle)}`,
  controles: [
    "L'orthographe et les tons de la forme sont exacts ; la transcription API est juste.",
    'Chaque sens est juste et bien traduit ; les exemples sont correctement glosés.',
  ],
  exporter: (c) => ({
    forme: c.forme, api: c.api, tons: c.tons, categorie: c.categorie, pluriel: c.pluriel,
    sens: c.sens, noteCulturelle: c.noteCulturelle,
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
    </fieldset>
    <fieldset>
      <legend>Ce qui se dit <span class="requis">au moins 1 énoncé pour proposer</span></legend>
      ${listeExemples(c.enonces && c.enonces.length ? c.enonces : [{}], '+ Énoncé')}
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
    enonces: lireExemples(f),
    aEviter: champ(f, 'aEviter'),
  }),
  incomplet: (c) => (!c.situation ? 'La situation est obligatoire.'
    : exemplesIncomplets(c.enonces) ? 'Chaque énoncé doit avoir sa phrase en langue et sa traduction.' : ''),
  manques: (c) => [!(c.enonces || []).length && 'au moins un énoncé'].filter(Boolean),
  affichage: (c, lang) => `
    <h1 class="fiche-forme fiche-titre">${esc(c.situation)}</h1>
    ${(c.roles || []).length ? `<h2 class="titre-section">Personnes en présence</h2>
      <ul class="liste-roles">${c.roles.map((r) => `<li><b>${esc(r.role || '—')}</b>${r.age ? ` · ${esc(r.age)}` : ''}${r.relation ? ` · ${esc(r.relation)}` : ''}</li>`).join('')}</ul>` : ''}
    <h2 class="titre-section">Ce qui se dit</h2>
    ${afficherExemples(c.enonces, lang) || '<p class="vide">Aucun énoncé.</p>'}
    ${paragraphe('À éviter', c.aEviter)}`,
  controles: [
    'Les énoncés sont exacts (orthographe, tons) et réellement employés dans cette situation.',
    'Les rôles, les traductions et la mise en garde « à éviter » sont justes et respectueux.',
  ],
  exporter: (c) => ({ situation: c.situation, roles: c.roles, enonces: c.enonces, aEviter: c.aEviter }),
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

export const TYPES = { entreeLexicale, pointDeGrammaire, situationPragmatique, texteOral, fichePhonologique };
export const MODELES = { sens: () => blocSens(), exemple: () => blocExemple(), role: () => blocRole(), paire: () => blocPaire() };
