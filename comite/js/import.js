// MinDéWoo — Remplissage intelligent (console du comité).
// Transforme un document (tableur, Word, PDF, photo, dictée, texte collé) en BROUILLONS de fiches.
// Principes, pour rester scientifiquement irréprochable :
//  1. Rien n'est inventé : l'outil relit le document, sans IA générative. Il ne complète aucun champ.
//  2. Tout reste brouillon : chaque fiche doit être relue, complétée (tons, voix), puis validée par un second membre.
//  3. Traçabilité : chaque fiche garde la trace du document, de la page ou de la ligne d'où elle vient.
//  4. Unicode NFC partout, pour que les tons (diacritiques) restent identiques d'un outil à l'autre.
// Les bibliothèques de lecture sont gratuites et ne sont chargées qu'au moment où l'on s'en sert.

import { LANGUES, VARIETES, SOURCES, esc, nfc, $, $$, options } from './outils.js';
import { CATEGORIES, REGISTRES, NATURES } from './types.js';
import { dicteePossible } from './dictee.js';

const LIBS = {
  xlsx: 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
  mammoth: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js',
  pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  pdfWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  ocr: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
};
const chargements = {};
function charger(url) {
  if (!chargements[url]) {
    chargements[url] = new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = url; s.async = true; s.onload = ok;
      s.onerror = () => { delete chargements[url]; s.remove(); ko(new Error("L'outil de lecture n'a pas pu se charger : vérifiez la connexion Internet, puis réessayez.")); };
      document.head.append(s);
    });
  }
  return chargements[url];
}

const MAX_LIGNES = 2000;
const MAX_PAGES_OCR = 30;
export const CLE_PREREMPLISSAGE = 'mindewoo-preremplissage';
const METHODES = {
  tableur: 'tableur', word: 'document Word', pdf: 'PDF', 'pdf-scanne': 'PDF scanné (lecture automatique)',
  photo: 'photo (lecture automatique)', voix: 'dictée', texte: 'texte collé',
};
const LECTURE_AUTO = ['photo', 'pdf-scanne'];

// ---------------------------------------------------------------- Ce que chaque colonne peut contenir
const CHAMPS = {
  lexique: [
    { cle: 'forme', nom: 'Forme en langue', requis: true, max: 120, mots: ['forme', 'mot', 'mot en langue', 'mots', 'lexeme', 'entree', 'vedette', 'lemme', 'headword', 'dan', 'toura', 'yacouba', 'langue'] },
    { cle: 'api', nom: 'Transcription API', max: 160, mots: ['api', 'ipa', 'phonetique', 'transcription', 'prononciation', 'transcription phonetique'] },
    { cle: 'tons', nom: 'Schéma tonal', max: 40, mots: ['ton', 'tons', 'schema tonal', 'tone', 'tonalite', 'melodie tonale'] },
    { cle: 'categorie', nom: 'Catégorie grammaticale', mots: ['categorie', 'categorie grammaticale', 'classe', 'cat', 'pos', 'partie du discours', 'nature', 'classe grammaticale'] },
    { cle: 'pluriel', nom: 'Pluriel', max: 120, mots: ['pluriel', 'pl', 'plural', 'forme plurielle'] },
    { cle: 'glossFr', nom: 'Sens en français', max: 200, mots: ['francais', 'sens', 'traduction', 'glose', 'gloss', 'fr', 'equivalent', 'equivalent francais', 'signification', 'sens francais'] },
    { cle: 'glossEn', nom: 'Sens en anglais', max: 200, mots: ['anglais', 'english', 'en', 'sens anglais'] },
    { cle: 'champSemantique', nom: 'Champ sémantique', max: 80, mots: ['champ', 'champ semantique', 'domaine', 'domaine semantique', 'theme', 'semantic domain'] },
    { cle: 'registre', nom: 'Registre', mots: ['registre', 'niveau de langue'] },
    { cle: 'definition', nom: 'Définition', max: 1000, mots: ['definition', 'definition francaise'] },
    { cle: 'exempleTexte', nom: 'Exemple (phrase en langue)', mots: ['exemple', 'phrase', 'exemple en langue', 'illustration', 'phrase exemple'] },
    { cle: 'exempleTrad', nom: "Traduction de l'exemple", mots: ['traduction exemple', "traduction de l exemple", 'exemple traduit', 'exemple fr', 'trad exemple', 'traduction de la phrase'] },
    { cle: 'noteCulturelle', nom: 'Note culturelle', max: 2000, mots: ['note', 'note culturelle', 'culture', 'remarque', 'commentaire', 'notes'] },
    { cle: 'variete', nom: 'Variété (dialecte)', max: 80, mots: ['variete', 'dialecte', 'parler', 'village'] },
  ],
  lieux: [
    { cle: 'nom', nom: 'Nom du lieu', requis: true, max: 120, mots: ['nom', 'lieu', 'localite', 'village', 'ville', 'nom du lieu', 'toponyme'] },
    { cle: 'nature', nom: 'Nature du lieu', mots: ['nature', 'type', 'statut', 'type de lieu'] },
    { cle: 'lat', nom: 'Latitude', requis: true, mots: ['latitude', 'lat', 'y'] },
    { cle: 'lon', nom: 'Longitude', requis: true, mots: ['longitude', 'lon', 'long', 'lng', 'x'] },
    { cle: 'remarque', nom: 'Remarque', max: 600, mots: ['remarque', 'note', 'commentaire', 'observation'] },
    { cle: 'variete', nom: 'Variété (dialecte)', max: 80, mots: ['variete', 'dialecte', 'parler'] },
  ],
};
const PAR_DEFAUT = { lexique: ['forme', 'glossFr'], lieux: ['nom', 'lat', 'lon'] };

// Un long texte devient UNE fiche, ouverte pré-remplie dans l'éditeur.
const CIBLES = {
  'histoire.texte': { type: 'histoire', champ: 'texte', max: 15000, nom: 'Récit historique : le texte (en français)' },
  'pointDeGrammaire.explication': { type: 'pointDeGrammaire', champ: 'explication', max: 5000, nom: "Point de grammaire : l'explication" },
  'texteOral.transcription': { type: 'texteOral', champ: 'transcription', max: 20000, nom: 'Texte oral : la transcription (en langue)' },
  'texteOral.traductionFr': { type: 'texteOral', champ: 'traductionFr', max: 20000, nom: 'Texte oral : la traduction française' },
};

const SEPARATEURS = {
  auto: 'Détection automatique', '\t': 'Tabulation ou grand espace', ';': 'Point-virgule ( ; )', '|': 'Barre ( | )',
  ' — ': 'Tiret long ( — )', ' – ': 'Tiret moyen ( – )', ' - ': 'Tiret ( - )', '=': 'Signe égal ( = )',
  ':': 'Deux-points ( : )', ',': 'Virgule ( , )', aucun: 'Aucun : une seule colonne',
};
const ORDRE_DETECTION = ['\t', ';', '|', ' — ', ' – ', '=', ' - ', ':', ','];

// ---------------------------------------------------------------- Petits outils
const sansAccents = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const normal = (s) => sansAccents(s).replace(/[^a-z0-9]+/g, ' ').trim();
const cleDoublon = (type, langue, principal) => `${type}|${langue}|${nfc(principal).toLowerCase()}`;
const lettreColonne = (i) => (i < 26 ? String.fromCharCode(65 + i) : `C${i + 1}`);
const MARQUE = /^—\s*(page|photo)\s+(\d+)\s*—$/i;

const ABREV_CATEGORIES = {
  n: 'nom', nom: 'nom', 'nom commun': 'nom', substantif: 'nom', s: 'nom',
  'n rel': 'nom-relationnel', 'nom relationnel': 'nom-relationnel', 'nom inalienable': 'nom-relationnel', inalienable: 'nom-relationnel',
  'n loc': 'nom-locatif', 'nom locatif': 'nom-locatif', locatif: 'nom-locatif',
  v: 'verbe', verbe: 'verbe', vt: 'verbe', vi: 'verbe', 'v t': 'verbe', 'v i': 'verbe',
  adj: 'adjectif', adjectif: 'adjectif', qual: 'adjectif', adv: 'adverbe', adverbe: 'adverbe',
  num: 'numeral', numeral: 'numeral', nombre: 'numeral', pron: 'pronom', pronom: 'pronom',
  postp: 'postposition', post: 'postposition', postposition: 'postposition',
  det: 'determinant', determinant: 'determinant', conj: 'conjonction', conjonction: 'conjonction',
  part: 'particule', particule: 'particule', ideo: 'ideophone', ideophone: 'ideophone',
  interj: 'interjection', interjection: 'interjection',
};
Object.entries(CATEGORIES).forEach(([cle, lib]) => { ABREV_CATEGORIES[normal(lib)] = cle; ABREV_CATEGORIES[normal(cle)] = cle; });
const trouver = (table, brut) => {
  const n = normal(brut);
  if (!n) return '';
  if (table[n]) return table[n];
  return Object.entries(table).find(([k]) => n === normal(k))?.[1] || '';
};
const tableRegistres = Object.fromEntries(Object.entries(REGISTRES).flatMap(([k, l]) => [[normal(k), k], [normal(l), k]]));
const tableNatures = Object.fromEntries(Object.entries(NATURES).flatMap(([k, l]) => [[normal(k), k], [normal(l), k]]));
const nombre = (v) => {
  const t = String(v ?? '').trim().replace(/\s/g, '').replace(',', '.');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n * 1e6) / 1e6 : null;
};

function devinerColonnes(entetes, champs) {
  const paires = [];
  entetes.forEach((h, col) => {
    const n = normal(h);
    if (!n) return;
    champs.forEach((c) => c.mots.forEach((m) => {
      const mm = normal(m);
      let score = 0;
      if (n === mm) score = 1000 + mm.length;
      else if (mm.length >= 3 && ` ${n} `.includes(` ${mm} `)) score = 100 + mm.length;
      if (score) paires.push({ col, cle: c.cle, score });
    }));
  });
  paires.sort((a, b) => b.score - a.score);
  const choix = entetes.map(() => '');
  const pris = new Set();
  for (const p of paires) if (!choix[p.col] && !pris.has(p.cle)) { choix[p.col] = p.cle; pris.add(p.cle); }
  return choix;
}

function nettoyerTableau(lignes) {
  const propres = lignes.map((l) => l.map((v) => nfc(v))).filter((l) => l.some(Boolean));
  const largeur = propres.reduce((m, l) => Math.max(m, l.reduce((d, v, i) => (v ? i + 1 : d), 0)), 0);
  return propres.map((l) => Array.from({ length: largeur }, (_, i) => l[i] || ''));
}

function detecterSeparateur(lignes) {
  const utiles = lignes.filter((l) => l.trim() && !MARQUE.test(l.trim()));
  if (!utiles.length) return 'aucun';
  for (const s of ORDRE_DETECTION) {
    const part = utiles.filter((l) => l.includes(s)).length / utiles.length;
    if (part >= 0.6) return s;
  }
  return 'aucun';
}

// Texte → lignes de tableau, en gardant la page ou la photo d'origine de chaque ligne.
function texteEnTableau(texte, separateur) {
  const brutes = texte.split(/\r?\n/);
  const sep = separateur === 'auto' ? detecterSeparateur(brutes) : separateur;
  const lignes = [];
  const origines = [];
  let lieu = null;
  let numero = 0;
  for (const brute of brutes) {
    const l = brute.trim();
    const m = l.match(MARQUE);
    if (m) { lieu = `${m[1].toLowerCase()} ${m[2]}`; numero = 0; continue; }
    if (!l) continue;
    numero += 1;
    let cellules;
    if (sep === 'aucun') cellules = [l];
    else if (sep === '\t') cellules = brute.split(/\t+| {3,}/);
    else cellules = l.split(sep);
    lignes.push(cellules.map((c) => c.trim()));
    origines.push(lieu ? `${lieu}, ligne ${numero}` : `ligne ${numero}`);
  }
  return { lignes: nettoyerTableau(lignes), origines, sep };
}

// ---------------------------------------------------------------- Lecteurs de documents
async function lireTableur(fichier) {
  await charger(LIBS.xlsx);
  const nom = fichier.name.toLowerCase();
  let classeur;
  if (/\.(csv|txt|tsv)$/.test(nom)) {
    const octets = new Uint8Array(await fichier.arrayBuffer());
    let texte = new TextDecoder('utf-8').decode(octets);
    if (texte.includes('�')) texte = new TextDecoder('windows-1252').decode(octets);
    classeur = window.XLSX.read(texte.replace(/^﻿/, ''), { type: 'string', raw: true });
  } else {
    classeur = window.XLSX.read(new Uint8Array(await fichier.arrayBuffer()), { type: 'array', cellDates: true });
  }
  const feuilles = classeur.SheetNames.map((n) => ({
    nom: n,
    lignes: nettoyerTableau(window.XLSX.utils.sheet_to_json(classeur.Sheets[n], { header: 1, defval: '', raw: false, blankrows: false })),
  })).filter((f) => f.lignes.length);
  if (!feuilles.length) throw new Error('Ce fichier ne contient aucune donnée lisible.');
  return feuilles;
}

async function lireWord(fichier) {
  if (!/\.docx$/i.test(fichier.name)) throw new Error('Enregistrez d\'abord le document au format Word récent (.docx), puis réessayez.');
  await charger(LIBS.mammoth);
  const arrayBuffer = await fichier.arrayBuffer();
  const { value: html } = await window.mammoth.convertToHtml({ arrayBuffer });
  const page = new DOMParser().parseFromString(html, 'text/html');
  const tableaux = [...page.querySelectorAll('table')].map((t) => nettoyerTableau(
    [...t.querySelectorAll('tr')].map((tr) => [...tr.querySelectorAll('td, th')].map((c) => c.textContent)),
  )).filter((t) => t.length);
  const { value: texte } = await window.mammoth.extractRawText({ arrayBuffer });
  let tableau = null;
  if (tableaux.length) {
    const largeur = Math.max(...tableaux.map((t) => t[0].length));
    const memes = tableaux.filter((t) => t[0].length === largeur);
    tableau = nettoyerTableau(memes.flat());
  }
  return { tableau, texte: nfc(texte).replace(/\n{3,}/g, '\n\n') };
}

async function ocrImages(images, suivi) {
  await charger(LIBS.ocr);
  let courant = 0;
  const worker = await window.Tesseract.createWorker('fra', 1, {
    logger: (m) => { if (m.status === 'recognizing text') suivi(courant, Math.round((m.progress || 0) * 100)); },
  });
  try {
    await worker.setParameters({ preserve_interword_spaces: '1' });
    const textes = [];
    for (courant = 0; courant < images.length; courant++) {
      suivi(courant, 0);
      const { data } = await worker.recognize(images[courant]);
      textes.push(nfc(data.text).replace(/ {3,}/g, '\t'));
    }
    return textes;
  } finally { await worker.terminate(); }
}

async function lirePdf(fichier, suivi) {
  await charger(LIBS.pdf);
  const pdfjs = window.pdfjsLib;
  pdfjs.GlobalWorkerOptions.workerSrc = LIBS.pdfWorker;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await fichier.arrayBuffer()) }).promise;
  const pages = [];
  const aScanner = [];
  for (let p = 1; p <= doc.numPages; p++) {
    suivi(`Lecture de la page ${p} sur ${doc.numPages}…`);
    const page = await doc.getPage(p);
    const { items } = await page.getTextContent();
    const rangs = new Map();
    for (const it of items) {
      if (!it.str) continue;
      const y = Math.round(it.transform[5] / 3);
      if (!rangs.has(y)) rangs.set(y, []);
      rangs.get(y).push(it);
    }
    const lignes = [...rangs.entries()].sort((a, b) => b[0] - a[0]).map(([, morceaux]) => {
      morceaux.sort((a, b) => a.transform[4] - b.transform[4]);
      let texte = '';
      let fin = null;
      // Un écart plus large qu'environ une lettre et demie sépare deux colonnes (tabulation).
      for (const m of morceaux) {
        const taille = Math.hypot(m.transform[0], m.transform[1]) || 10;
        if (!m.str.trim()) { // pdf.js matérialise parfois l'espace entre deux colonnes par un « blanc » très large
          texte += m.width > taille * 1.5 ? '\t' : ' ';
          fin = m.transform[4] + m.width;
          continue;
        }
        if (fin !== null) {
          const ecart = m.transform[4] - fin;
          if (ecart > taille * 1.2) texte += '\t';
          else if (ecart > taille * 0.15 && !/\s$/.test(texte)) texte += ' ';
        }
        texte += m.str.replace(/ {3,}/g, '\t');
        fin = m.transform[4] + m.width;
      }
      return texte.replace(/[ \t]*\t[ \t]*/g, '\t').trim();
    }).filter(Boolean);
    pages.push(lignes);
    if (lignes.join('').length < 10) aScanner.push(p);
  }
  let lectureAuto = false;
  if (aScanner.length) {
    lectureAuto = true;
    const choisies = aScanner.slice(0, MAX_PAGES_OCR);
    const images = [];
    for (const p of choisies) {
      suivi(`Page ${p} : c'est une image (document scanné). Préparation de la lecture automatique…`);
      const page = await doc.getPage(p);
      const vp = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = vp.width; canvas.height = vp.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
      images.push(canvas);
    }
    const textes = await ocrImages(images, (i, pc) => suivi(`Lecture automatique de la page ${choisies[i]} (${i + 1} sur ${choisies.length}) : ${pc} %`));
    choisies.forEach((p, i) => { pages[p - 1] = textes[i].split('\n').map((l) => l.trim()).filter(Boolean); });
  }
  const texte = pages.map((l, i) => `— page ${i + 1} —\n${l.join('\n')}`).join('\n\n');
  return { texte: nfc(texte), lectureAuto, pagesScannees: aScanner.length, pagesIgnorees: Math.max(0, aScanner.length - MAX_PAGES_OCR) };
}

// ---------------------------------------------------------------- Préremplissage de l'éditeur (un long texte → une fiche)
export function lirePreremplissage(type) {
  try {
    const brut = sessionStorage.getItem(CLE_PREREMPLISSAGE);
    if (!brut) return null;
    const d = JSON.parse(brut);
    if (d.type !== type) return null;
    sessionStorage.removeItem(CLE_PREREMPLISSAGE);
    return d;
  } catch { return null; }
}

export const descriptionImportation = (imp) => (imp
  ? `${METHODES[imp.methode] || imp.methode}${imp.fichier ? ` « ${imp.fichier} »` : ''}${imp.position ? `, ${imp.position}` : ''}${imp.le ? ` (${imp.le})` : ''}`
  : '');
export const lectureAutomatique = (imp) => !!imp && (LECTURE_AUTO.includes(imp.methode) || imp.lectureAuto === true);

// ---------------------------------------------------------------- L'écran
export async function vueImport(ctx) {
  const { vue, S, etat, notifier, occupe, aller } = ctx;
  const estAdmin = etat.membre.role === 'admin';
  const langues = estAdmin ? ['dan', 'toura'] : (etat.membre.langues || []).filter((l) => l !== 'gouro');
  if (!langues.length) { vue.innerHTML = '<section class="page"><p class="vide">Aucune langue ne vous est attribuée : demandez à l\'administrateur.</p></section>'; return; }

  const st = {
    mode: 'lexique', cible: 'histoire.texte', methode: '', fichier: '', lectureAuto: false,
    brut: [], origines: [], titres: false, colonnes: [], coches: [], feuilles: null, feuille: 0,
    existants: new Set(),
  };

  vue.innerHTML = `
  <section class="page page-import">
    <a class="retour" href="#/carnet">← Mon carnet</a>
    <p class="surtitre">Remplissage intelligent</p>
    <h1>Remplir des fiches à partir de vos documents</h1>
    <p class="aide">Un tableau Excel, un document Word, un PDF, une photo de vos notes ou votre voix : MinDéWoo lit le document
    et prépare des <b>brouillons</b> de fiches. Rien n'est inventé ni publié : chaque fiche reste un brouillon que vous relisez,
    complétez (tons, voix), puis faites valider par un second membre.</p>

    <fieldset>
      <legend>1. Ce que vous importez</legend>
      <div class="choix-resultat" role="radiogroup" aria-label="Ce que contient le document">
        <label class="option-carte"><input type="radio" name="imp-mode" value="lexique" checked>
          <span><b>Des mots (lexique)</b><small>Une liste ou un tableau de mots : chaque ligne devient une entrée lexicale.</small></span></label>
        <label class="option-carte"><input type="radio" name="imp-mode" value="lieux">
          <span><b>Des lieux (carte)</b><small>Villages et villes avec leurs coordonnées : chaque ligne devient un lieu.</small></span></label>
        <label class="option-carte"><input type="radio" name="imp-mode" value="texte">
          <span><b>Un long texte</b><small>Un récit, une explication, un conte transcrit : il devient une seule fiche.</small></span></label>
      </div>
      <div id="imp-cible-zone" hidden>
        <label for="imp-cible">Où mettre ce texte ?</label>
        <select id="imp-cible">${Object.entries(CIBLES).map(([k, c]) => `<option value="${k}">${esc(c.nom)}</option>`).join('')}</select>
      </div>
      <div class="grille-2">
        <div><label for="imp-langue">Langue</label>
          <select id="imp-langue">${langues.map((l) => `<option value="${l}">${esc(LANGUES[l])}</option>`).join('')}</select></div>
        <div><label for="imp-variete">Variété (norme ou dialecte), pour toutes les fiches</label>
          <input id="imp-variete" list="imp-varietes" maxlength="80"><datalist id="imp-varietes"></datalist></div>
      </div>
      <div class="grille-2">
        <div><label for="imp-source">Type de source <span class="requis">obligatoire</span></label>
          <select id="imp-source">${options(SOURCES, '', 'Choisir…')}</select></div>
        <div><label for="imp-reference">Référence <span class="requis">obligatoire</span></label>
          <input id="imp-reference" maxlength="240" placeholder="ex. : Vydrin &amp; Mongnan 2008 ; enquête à Santa, mars 2026"></div>
      </div>
      <div class="avis avis-info" id="imp-avis-ouvrage" hidden><p>Reprendre un dictionnaire ou un ouvrage publié demande l'accord de son
        auteur ou de son éditeur avant toute publication sur le site. Citez toujours l'ouvrage ; la page est ajoutée automatiquement pour un PDF.</p></div>
    </fieldset>

    <fieldset>
      <legend>2. Votre document</legend>
      <div class="sources-import">
        <label class="tuile-import"><input class="cache-visuel" type="file" data-lire="tableur" accept=".xlsx,.xls,.ods,.csv,.tsv,.txt">
          <span class="tuile-import-nom">Tableur</span><span class="tuile-import-aide">Excel, LibreOffice, CSV</span></label>
        <label class="tuile-import"><input class="cache-visuel" type="file" data-lire="word" accept=".docx">
          <span class="tuile-import-nom">Word</span><span class="tuile-import-aide">Document .docx, tableaux compris</span></label>
        <label class="tuile-import"><input class="cache-visuel" type="file" data-lire="pdf" accept="application/pdf,.pdf">
          <span class="tuile-import-nom">PDF</span><span class="tuile-import-aide">Texte ou document scanné</span></label>
        <label class="tuile-import"><input class="cache-visuel" type="file" data-lire="photo" accept="image/*" capture="environment" multiple>
          <span class="tuile-import-nom">Photo</span><span class="tuile-import-aide">Notes, fiches, pages : une ou plusieurs photos</span></label>
        <button class="tuile-import" type="button" data-lire="voix">
          <span class="tuile-import-nom">Dicter</span><span class="tuile-import-aide">À la voix, en français</span></button>
        <button class="tuile-import" type="button" data-lire="texte">
          <span class="tuile-import-nom">Coller</span><span class="tuile-import-aide">Un texte copié ailleurs</span></button>
      </div>
      <p class="etat-import" id="imp-etat" aria-live="polite"></p>
      <div class="barre-progression" id="imp-progression" hidden><span></span></div>
    </fieldset>

    <fieldset id="imp-etape-texte" hidden>
      <legend>3. Le texte lu : vérifiez-le</legend>
      <div class="avis avis-a-revoir" id="imp-avis-auto" hidden><p><b>Lecture automatique.</b> Comparez chaque lettre au document,
        et surtout les tons : la lecture automatique ne connaît ni l'alphabet ni les tons du dan et du toura.</p></div>
      <p class="aide-champ" id="imp-aide-voix" hidden>Touchez le texte puis « Dicter en français ». Dites « à la ligne » entre deux entrées
        et « point-virgule » entre deux colonnes. La dictée ne comprend que le français : tapez ensuite les mots en langue.</p>
      <div class="vignettes" id="imp-vignettes"></div>
      <label for="imp-texte">Texte <span class="discret">(vous pouvez le corriger ici)</span></label>
      <textarea id="imp-texte" class="zone-texte-import" rows="14" spellcheck="false"></textarea>
      <div id="imp-decoupe" class="grille-2">
        <div><label for="imp-sep">Ce qui sépare les colonnes</label><select id="imp-sep">${options(SEPARATEURS, 'auto')}</select></div>
        <div class="rangee-boutons"><button class="btn btn-primaire" type="button" id="imp-mettre-tableau">Mettre en tableau</button></div>
      </div>
      <div id="imp-ouvrir" class="rangee-boutons" hidden><button class="btn btn-primaire" type="button" id="imp-ouvrir-fiche">Ouvrir la fiche pré-remplie</button></div>
    </fieldset>

    <fieldset id="imp-etape-tableau" hidden>
      <legend>4. Vérifiez le tableau</legend>
      <p class="aide">Au-dessus de chaque colonne, choisissez ce qu'elle contient. Touchez une case pour la corriger.
      Les lignes déjà présentes dans la base sont décochées.</p>
      <div id="imp-feuilles"></div>
      <label class="case-inline"><input type="checkbox" id="imp-titres"> <span>La première ligne contient les titres des colonnes</span></label>
      <div class="resume-import" id="imp-resume"></div>
      <div class="table-defilante"><table class="table-import" id="imp-table"></table></div>
      <div class="rangee-boutons">
        <button class="btn btn-primaire" type="button" id="imp-creer">Créer les brouillons</button>
        <span class="discret">Chaque fiche créée reste un brouillon dans « Mon carnet ».</span>
      </div>
      <div class="avis avis-info" id="imp-fin" hidden></div>
    </fieldset>
  </section>`;

  // Fiches déjà dans la base, pour repérer les doublons.
  try {
    const toutes = await S.listerFiches({});
    toutes.forEach((f) => {
      const p = f.type === 'lieu' ? f.contenu?.nom : f.type === 'entreeLexicale' ? f.contenu?.forme : '';
      if (p) st.existants.add(cleDoublon(f.type, f.langue, p));
    });
  } catch { /* sans la liste, on ne signale simplement pas les doublons */ }

  const etatTexte = $('#imp-etat');
  const barre = $('#imp-progression');
  const dire = (t) => { etatTexte.textContent = t; };
  const progression = (pc) => { barre.hidden = pc === null; if (pc !== null) barre.firstElementChild.style.width = `${pc}%`; };
  const majVarietes = () => { $('#imp-varietes').innerHTML = (VARIETES[$('#imp-langue').value] || []).map((v) => `<option value="${esc(v)}">`).join(''); };
  $('#imp-langue').onchange = () => { majVarietes(); if (!$('#imp-etape-tableau').hidden) dessinerTableau(); };
  majVarietes();
  $('#imp-source').onchange = () => { $('#imp-avis-ouvrage').hidden = $('#imp-source').value !== 'ouvrage'; };

  const champs = () => CHAMPS[st.mode] || [];
  const typeFiche = () => (st.mode === 'lieux' ? 'lieu' : 'entreeLexicale');

  function reinitialiser() {
    $('#imp-etape-texte').hidden = true;
    $('#imp-etape-tableau').hidden = true;
    $('#imp-fin').hidden = true;
    $('#imp-vignettes').innerHTML = '';
    $('#imp-sep').value = 'auto';
    st.brut = []; st.feuilles = null;
    dire(''); progression(null);
  }
  $$('input[name="imp-mode"]').forEach((r) => r.addEventListener('change', () => {
    st.mode = r.value;
    $('#imp-cible-zone').hidden = st.mode !== 'texte';
    reinitialiser();
  }));

  // ---- Étape 3 : texte à vérifier
  function montrerTexte(texte, { lectureAuto = false, voix = false } = {}) {
    $('#imp-etape-tableau').hidden = true;
    $('#imp-etape-texte').hidden = false;
    $('#imp-avis-auto').hidden = !lectureAuto;
    $('#imp-aide-voix').hidden = !voix;
    $('#imp-decoupe').hidden = st.mode === 'texte';
    $('#imp-ouvrir').hidden = st.mode !== 'texte';
    $('#imp-texte').value = texte;
    $('#imp-etape-texte').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (voix) setTimeout(() => $('#imp-texte').focus(), 300);
  }

  $('#imp-mettre-tableau').onclick = () => {
    const { lignes, origines, sep } = texteEnTableau($('#imp-texte').value, $('#imp-sep').value);
    if (!lignes.length) { notifier('Le texte est vide.', 'erreur'); return; }
    if ($('#imp-sep').value === 'auto') $('#imp-sep').value = sep;
    montrerTableau(lignes, origines);
  };

  $('#imp-ouvrir-fiche').onclick = () => {
    const source = lireSource();
    if (!source) return;
    const cible = CIBLES[$('#imp-cible').value];
    let texte = nfc($('#imp-texte').value.split(/\r?\n/).map((l) => (MARQUE.test(l.trim()) ? '' : l)).join('\n').replace(/\n{3,}/g, '\n\n'));
    if (!texte) { notifier('Le texte est vide.', 'erreur'); return; }
    if (texte.length > cible.max) {
      notifier(`Le texte dépasse ${cible.max.toLocaleString('fr-FR')} signes : seul le début est repris. Découpez-le en plusieurs fiches.`, 'erreur');
      texte = texte.slice(0, cible.max);
    }
    const contenu = { [cible.champ]: texte, variete: nfc($('#imp-variete').value), importation: importation('') };
    if (cible.type === 'histoire') contenu.sources = source.reference;
    try {
      sessionStorage.setItem(CLE_PREREMPLISSAGE, JSON.stringify({ type: cible.type, langue: $('#imp-langue').value, contenu, source }));
    } catch { notifier('Le navigateur refuse de garder le texte : copiez-le, puis collez-le dans une nouvelle fiche.', 'erreur'); return; }
    aller(`#/fiche/nouvelle/${cible.type}`);
  };

  // ---- Étape 4 : tableau à vérifier
  function montrerTableau(lignes, origines) {
    if (st.mode === 'texte') {
      montrerTexte(lignes.map((l) => l.filter(Boolean).join(' ')).join('\n'));
      return;
    }
    if (lignes.length > MAX_LIGNES + 1) {
      notifier(`Le document contient ${lignes.length} lignes : seules les ${MAX_LIGNES} premières sont reprises. Importez la suite en un second envoi.`, 'erreur');
    }
    st.brut = lignes.slice(0, MAX_LIGNES + 1);
    st.origines = (origines || st.brut.map((_, i) => `ligne ${i + 1}`)).slice(0, MAX_LIGNES + 1);
    const devine = devinerColonnes(st.brut[0], champs());
    st.titres = devine.some(Boolean);
    $('#imp-titres').checked = st.titres;
    st.colonnes = st.titres ? devine : st.brut[0].map((_, i) => PAR_DEFAUT[st.mode][i] || '');
    st.coches = null;
    $('#imp-fin').hidden = true;
    $('#imp-etape-tableau').hidden = false;
    dessinerTableau();
    $('#imp-etape-tableau').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  $('#imp-titres').onchange = () => {
    st.titres = $('#imp-titres').checked;
    st.colonnes = st.titres ? devinerColonnes(st.brut[0], champs()) : st.colonnes;
    st.coches = null;
    dessinerTableau();
  };

  const donnees = () => (st.titres ? st.brut.slice(1) : st.brut);
  const originesDonnees = () => (st.titres ? st.origines.slice(1) : st.origines);
  const valeur = (ligne, cle) => { const i = st.colonnes.indexOf(cle); return i < 0 ? '' : nfc(ligne[i]); };

  // Une ligne → contenu de fiche + problèmes éventuels. Rien n'est complété : on ne reprend que ce qui est écrit.
  function analyser(ligne) {
    const erreurs = [];
    const notes = [];
    const borne = (cle) => {
      const c = champs().find((x) => x.cle === cle);
      const v = valeur(ligne, cle);
      if (c && c.max && v.length > c.max) { notes.push(`« ${c.nom} » raccourci à ${c.max} signes`); return v.slice(0, c.max); }
      return v;
    };
    const variete = borne('variete') || nfc($('#imp-variete').value).slice(0, 80);
    if (st.mode === 'lieux') {
      const nom = borne('nom');
      const natureBrute = valeur(ligne, 'nature');
      const nature = natureBrute ? trouver(tableNatures, natureBrute) : 'village';
      const lat = nombre(valeur(ligne, 'lat'));
      const lon = nombre(valeur(ligne, 'lon'));
      if (!nom) erreurs.push('nom du lieu manquant');
      if (lat === null || lon === null) erreurs.push('latitude ou longitude manquante ou illisible');
      else if (Math.abs(lat) > 90 || Math.abs(lon) > 180) erreurs.push('coordonnées impossibles');
      if (natureBrute && !nature) notes.push(`nature « ${natureBrute} » non reconnue (village par défaut)`);
      return {
        principal: nom, erreurs, notes,
        contenu: { nom, nature: nature || 'village', remarque: borne('remarque'), lat, lon, variete, unites: [] },
      };
    }
    const forme = borne('forme');
    const catBrute = valeur(ligne, 'categorie');
    const categorie = catBrute ? trouver(ABREV_CATEGORIES, catBrute) : '';
    const regBrut = valeur(ligne, 'registre');
    const registre = regBrut ? trouver(tableRegistres, regBrut) : '';
    const exTexte = valeur(ligne, 'exempleTexte');
    const exTrad = valeur(ligne, 'exempleTrad');
    const sens = {
      glossFr: borne('glossFr'), glossEn: borne('glossEn'), definition: borne('definition'),
      champSemantique: borne('champSemantique'), registre: registre || 'courant',
      exemples: exTexte || exTrad ? [{ texte: exTexte, decoupage: '', glose: '', traductionFr: exTrad }] : [],
    };
    if (!forme) erreurs.push('forme en langue manquante');
    if (catBrute && !categorie) notes.push(`catégorie « ${catBrute} » non reconnue`);
    if (regBrut && !registre) notes.push(`registre « ${regBrut} » non reconnu`);
    if (!sens.glossFr) notes.push('sans sens en français');
    if ((exTexte && !exTrad) || (!exTexte && exTrad)) notes.push('exemple incomplet');
    const aSens = sens.glossFr || sens.glossEn || sens.definition || sens.exemples.length;
    return {
      principal: forme, erreurs, notes,
      contenu: {
        forme, api: borne('api').replace(/^\[|\]$/g, ''), tons: borne('tons'), categorie, pluriel: borne('pluriel'),
        sens: aSens ? [sens] : [], noteCulturelle: borne('noteCulturelle'), variete, unites: [],
      },
    };
  }

  function etatLignes() {
    const langue = $('#imp-langue').value;
    const vus = new Set();
    return donnees().map((ligne) => {
      const a = analyser(ligne);
      const cle = a.principal ? cleDoublon(typeFiche(), langue, a.principal) : '';
      a.dejaBase = !!cle && st.existants.has(cle);
      a.dejaFichier = !!cle && vus.has(cle);
      if (cle) vus.add(cle);
      a.ok = !a.erreurs.length;
      return a;
    });
  }

  const texteStatut = (a) => {
    if (a.cree) return '<span class="statut-ok">✓ brouillon créé</span>';
    const parts = [...a.erreurs.map((e) => `<b>${esc(e)}</b>`)];
    if (a.dejaBase) parts.push('déjà dans la base');
    if (a.dejaFichier) parts.push('en double dans le document');
    parts.push(...a.notes.map(esc));
    return parts.join(' · ') || 'prête';
  };

  function dessinerTableau() {
    const lignes = donnees();
    const analyses = etatLignes();
    if (!st.coches || st.coches.length !== lignes.length) st.coches = analyses.map((a) => a.ok && !a.dejaBase && !a.dejaFichier);
    const entetes = st.brut[0] || [];
    const listeChamps = champs();
    const choix = (i) => `<select data-col="${i}" aria-label="Contenu de la colonne ${lettreColonne(i)}">
      <option value="">Ne pas importer</option>${listeChamps.map((c) => `<option value="${c.cle}"${st.colonnes[i] === c.cle ? ' selected' : ''}>${esc(c.nom)}${c.requis ? ' *' : ''}</option>`).join('')}</select>`;
    $('#imp-feuilles').innerHTML = st.feuilles && st.feuilles.length > 1
      ? `<label for="imp-feuille">Feuille du classeur</label><select id="imp-feuille">${st.feuilles.map((f, i) => `<option value="${i}"${i === st.feuille ? ' selected' : ''}>${esc(f.nom)} (${f.lignes.length} lignes)</option>`).join('')}</select>` : '';
    const largeur = entetes.length;
    $('#imp-table').innerHTML = `
      <thead><tr>
        <th class="col-etroite"><input type="checkbox" id="imp-tout" aria-label="Tout cocher"></th>
        <th class="col-etroite">Origine</th>
        ${Array.from({ length: largeur }, (_, i) => `<th><span class="titre-col">${esc(st.titres ? entetes[i] || `Colonne ${lettreColonne(i)}` : `Colonne ${lettreColonne(i)}`)}</span>${choix(i)}</th>`).join('')}
        <th>État</th>
      </tr></thead>
      <tbody>${lignes.map((l, r) => {
        const a = analyses[r];
        return `<tr data-r="${r}" class="${a.ok ? '' : 'ligne-erreur'}${a.dejaBase || a.dejaFichier ? ' ligne-doublon' : ''}">
          <td class="col-etroite"><input type="checkbox" data-coche="${r}"${st.coches[r] ? ' checked' : ''}${a.ok ? '' : ' disabled'} aria-label="Importer la ligne ${r + 1}"></td>
          <td class="col-etroite discret">${esc(originesDonnees()[r] || '')}</td>
          ${Array.from({ length: largeur }, (_, c) => `<td contenteditable="plaintext-only" data-c="${c}" class="${st.colonnes[c] ? '' : 'col-ignoree'}${['forme', 'pluriel', 'api', 'exempleTexte'].includes(st.colonnes[c]) ? ' forme-langue' : ''}">${esc(l[c])}</td>`).join('')}
          <td class="statut-ligne${a.ok ? '' : ' erreur'}">${texteStatut(a)}</td>
        </tr>`;
      }).join('')}</tbody>`;
    majResume(analyses);
    const feuille = $('#imp-feuille');
    if (feuille) feuille.onchange = () => { st.feuille = Number(feuille.value); montrerTableau(st.feuilles[st.feuille].lignes); };
  }

  function majResume(analyses = etatLignes()) {
    const prets = analyses.filter((a, r) => a.ok && st.coches[r] && !a.cree).length;
    const aCorriger = analyses.filter((a) => !a.ok).length;
    const doublons = analyses.filter((a) => a.dejaBase || a.dejaFichier).length;
    const manque = champs().filter((c) => c.requis && !st.colonnes.includes(c.cle)).map((c) => c.nom);
    $('#imp-resume').innerHTML = `
      <span><b>${analyses.length}</b> ligne${analyses.length > 1 ? 's' : ''}</span>
      <span><b>${prets}</b> à créer</span>
      ${aCorriger ? `<span class="statut-ligne erreur"><b>${aCorriger}</b> à corriger</span>` : ''}
      ${doublons ? `<span><b>${doublons}</b> déjà présente${doublons > 1 ? 's' : ''}</span>` : ''}
      ${manque.length ? `<span class="statut-ligne erreur">Choisissez la colonne : ${esc(manque.join(', '))}</span>` : ''}`;
    $('#imp-creer').textContent = prets ? `Créer ${prets} brouillon${prets > 1 ? 's' : ''}` : 'Créer les brouillons';
    $('#imp-creer').disabled = !prets;
    const tout = $('#imp-tout');
    if (tout) {
      const possibles = analyses.map((a, r) => (a.ok && !a.cree ? r : -1)).filter((r) => r >= 0);
      tout.checked = possibles.length > 0 && possibles.every((r) => st.coches[r]);
    }
    return analyses;
  }

  const table = $('#imp-table');
  table.addEventListener('change', (ev) => {
    const col = ev.target.closest('select[data-col]');
    if (col) {
      const i = Number(col.dataset.col);
      const cle = col.value;
      if (cle) st.colonnes = st.colonnes.map((v, j) => (j !== i && v === cle ? '' : v));
      st.colonnes[i] = cle;
      st.coches = null;
      dessinerTableau();
      return;
    }
    if (ev.target.id === 'imp-tout') {
      const analyses = etatLignes();
      st.coches = analyses.map((a) => (a.ok && !a.cree ? ev.target.checked : false));
      $$('[data-coche]').forEach((cb) => { cb.checked = st.coches[Number(cb.dataset.coche)]; });
      majResume(analyses);
      return;
    }
    const coche = ev.target.closest('[data-coche]');
    if (coche) { st.coches[Number(coche.dataset.coche)] = coche.checked; majResume(); }
  });
  // Correction d'une case : on met à jour la donnée et l'état de la ligne, sans redessiner (le curseur reste en place).
  table.addEventListener('input', (ev) => {
    const td = ev.target.closest('td[data-c]');
    if (!td) return;
    const r = Number(td.parentElement.dataset.r);
    const ligne = donnees()[r];
    ligne[Number(td.dataset.c)] = nfc(td.textContent);
    const analyses = etatLignes();
    const a = analyses[r];
    const tr = td.parentElement;
    tr.classList.toggle('ligne-erreur', !a.ok);
    tr.classList.toggle('ligne-doublon', a.dejaBase || a.dejaFichier);
    const cb = tr.querySelector('[data-coche]');
    cb.disabled = !a.ok;
    if (!a.ok) { cb.checked = false; st.coches[r] = false; } else if (!cb.checked && !a.dejaBase && !a.dejaFichier) { cb.checked = true; st.coches[r] = true; }
    const statut = tr.querySelector('.statut-ligne');
    statut.className = `statut-ligne${a.ok ? '' : ' erreur'}`;
    statut.innerHTML = texteStatut(a);
    majResume(analyses);
  });
  table.addEventListener('paste', (ev) => {
    if (!ev.target.closest('td[data-c]')) return;
    ev.preventDefault();
    document.execCommand('insertText', false, (ev.clipboardData.getData('text/plain') || '').replace(/\s*\n\s*/g, ' '));
  });

  function lireSource() {
    const type = $('#imp-source').value;
    const reference = nfc($('#imp-reference').value);
    if (!type || !reference) {
      notifier('Indiquez le type de source et la référence (étape 1) : une donnée sans source ne peut pas être validée.', 'erreur');
      (!type ? $('#imp-source') : $('#imp-reference')).focus();
      return null;
    }
    return { type, reference };
  }
  function importation(position) {
    return {
      methode: st.methode || 'texte', fichier: (st.fichier || '').slice(0, 120), position: position || '',
      le: new Date().toISOString().slice(0, 10), lectureAuto: !!st.lectureAuto,
    };
  }

  $('#imp-creer').onclick = (ev) => {
    const source = lireSource();
    if (!source) return;
    const manque = champs().filter((c) => c.requis && !st.colonnes.includes(c.cle));
    if (manque.length) { notifier(`Indiquez quelle colonne contient : ${manque.map((c) => c.nom).join(', ')}.`, 'erreur'); return; }
    const langue = $('#imp-langue').value;
    const analyses = etatLignes();
    const origines = originesDonnees();
    const choisies = analyses.map((a, r) => ({ a, r })).filter(({ a, r }) => a.ok && st.coches[r] && !a.cree);
    if (!choisies.length) return;
    if (!confirm(`Créer ${choisies.length} brouillon${choisies.length > 1 ? 's' : ''} en ${LANGUES[langue]} ?\nIls resteront des brouillons à relire et à compléter.`)) return;
    const fiches = choisies.map(({ a, r }) => {
      const page = (origines[r] || '').match(/^page (\d+)/);
      return {
        type: typeFiche(), langue, statut: 'brouillon',
        contenu: { ...a.contenu, importation: importation(origines[r]) },
        source: { type: source.type, reference: (page ? `${source.reference}, p. ${page[1]}` : source.reference).slice(0, 300) },
      };
    });
    occupe(ev.currentTarget, async () => {
      progression(0);
      let faites = 0;
      try {
        faites = await S.creerFichesEnLot(fiches, { email: etat.utilisateur.email, nom: etat.membre.nom },
          (n) => { faites = n; progression(Math.round((n / fiches.length) * 100)); dire(`Création des brouillons : ${n} sur ${fiches.length}…`); });
      } finally {
        choisies.slice(0, faites).forEach(({ a, r }) => {
          st.existants.add(cleDoublon(typeFiche(), langue, a.principal));
          st.coches[r] = false;
        });
        dessinerTableau();
        // Les lignes créées sont marquées pour éviter un second envoi par erreur.
        choisies.slice(0, faites).forEach(({ r }) => {
          const tr = $(`#imp-table tr[data-r="${r}"]`);
          if (tr) { tr.querySelector('.statut-ligne').innerHTML = '<span class="statut-ok">✓ brouillon créé</span>'; tr.querySelector('[data-coche]').disabled = true; }
        });
        progression(null);
        dire(faites ? `${faites} brouillon${faites > 1 ? 's' : ''} créé${faites > 1 ? 's' : ''}.` : '');
      }
      const fin = $('#imp-fin');
      fin.hidden = false;
      fin.innerHTML = `<p class="avis-titre">${faites} brouillon${faites > 1 ? 's' : ''} créé${faites > 1 ? 's' : ''}.</p>
        <p>Ils sont dans « Mon carnet ». Pour chacun : relisez-le contre le document d'origine, complétez les tons et la catégorie,
        enregistrez les voix, puis proposez-le. Un second membre du comité le validera.</p>
        <p><a class="btn btn-secondaire btn-petit" href="#/carnet">Ouvrir mon carnet</a></p>`;
      notifier(`${faites} brouillon${faites > 1 ? 's' : ''} créé${faites > 1 ? 's' : ''}.`, 'succes');
    });
  };

  // ---- Étape 2 : lecture du document
  async function lireDocument(methode, fichiers) {
    reinitialiser();
    st.methode = methode;
    st.lectureAuto = methode === 'photo';
    st.fichier = fichiers && fichiers[0] ? (fichiers.length > 1 ? `${fichiers.length} photos` : fichiers[0].name) : '';
    try {
      if (methode === 'voix' || methode === 'texte') {
        montrerTexte('', { voix: methode === 'voix' });
        if (methode === 'voix' && !dicteePossible()) {
          dire('Ce navigateur ne sait pas dicter : ouvrez la console dans Chrome ou Edge (ordinateur ou téléphone Android).');
          return;
        }
        dire(methode === 'voix' ? 'Touchez le texte, puis « Dicter en français ». Vérifiez ensuite ce qui a été écrit.' : 'Collez votre texte, puis vérifiez-le.');
        return;
      }
      const f = fichiers[0];
      if (methode === 'tableur') {
        dire('Lecture du tableur…');
        st.feuilles = await lireTableur(f);
        st.feuille = 0;
        dire(`Tableur lu : ${st.feuilles.length} feuille${st.feuilles.length > 1 ? 's' : ''}.`);
        montrerTableau(st.feuilles[0].lignes);
      } else if (methode === 'word') {
        dire('Lecture du document Word…');
        const { tableau, texte } = await lireWord(f);
        if (tableau && st.mode !== 'texte') { dire('Document lu : tableau trouvé.'); montrerTableau(tableau); } else {
          dire('Document lu.');
          montrerTexte(texte);
        }
      } else if (methode === 'pdf') {
        dire('Lecture du PDF…');
        const r = await lirePdf(f, dire);
        st.lectureAuto = r.lectureAuto;
        if (r.lectureAuto) st.methode = 'pdf-scanne';
        dire(`PDF lu${r.pagesScannees ? ` (${r.pagesScannees} page${r.pagesScannees > 1 ? 's' : ''} scannée${r.pagesScannees > 1 ? 's' : ''} lue${r.pagesScannees > 1 ? 's' : ''} automatiquement)` : ''}.${r.pagesIgnorees ? ` ${r.pagesIgnorees} page(s) scannée(s) au-delà de ${MAX_PAGES_OCR} non lues : importez-les à part.` : ''}`);
        montrerTexte(r.texte, { lectureAuto: r.lectureAuto });
      } else if (methode === 'photo') {
        const liste = [...fichiers].slice(0, 20);
        $('#imp-vignettes').innerHTML = liste.map((p) => `<img alt="" src="${URL.createObjectURL(p)}">`).join('');
        dire('Préparation de la lecture automatique (le premier usage télécharge l\'outil, patientez)…');
        progression(0);
        const textes = await ocrImages(liste, (i, pc) => {
          dire(`Lecture de la photo ${i + 1} sur ${liste.length} : ${pc} %`);
          progression(Math.round(((i + pc / 100) / liste.length) * 100));
        });
        progression(null);
        dire('Photos lues. Vérifiez attentivement le texte.');
        montrerTexte(textes.map((t, i) => (liste.length > 1 ? `— photo ${i + 1} —\n${t.trim()}` : t.trim())).join('\n\n'), { lectureAuto: true });
      }
    } catch (e) {
      console.error(e);
      progression(null);
      dire('');
      notifier(e && e.message && !e.code ? e.message : 'Ce document n\'a pas pu être lu. Vérifiez son format, puis réessayez.', 'erreur');
    }
  }

  $$('[data-lire]').forEach((el) => {
    if (el.tagName === 'INPUT') {
      el.addEventListener('change', () => {
        if (!el.files || !el.files.length) return;
        const fichiers = [...el.files];
        el.value = '';
        lireDocument(el.dataset.lire, fichiers);
      });
    } else el.addEventListener('click', () => lireDocument(el.dataset.lire));
  });
}
