// MinDéWoo — Lecture des contenus VALIDÉS par le comité scientifique (site public).
// Ces fichiers sont produits par outils/integrer-publication.js à partir de la console du comité :
// aucune donnée de langue n'est jamais écrite à la main ni inventée ici.

export const LANGUES = {
  dan: { nom: 'Yacouba', complet: 'Yacouba (dan)', dossier: 'yacouba', iso: 'dnj' },
  toura: { nom: 'Toura', complet: 'Toura', dossier: 'toura', iso: 'neb' },
};

// Identité des langues : codes vérifiés le 2 décembre 2026 dans le registre ISO 639-3 (SIL International) et dans Glottolog.
export const IDENTITE = {
  dan: { noms: "Yacouba (nom courant en Côte d'Ivoire) ; dan (nom scientifique) ; gio (au Liberia)", iso: 'dnj', isoNom: 'Dan',
    glotto: 'dann1241', glottoNom: 'Dan', variete: "Variété décrite par les sources de référence : dan de l'Est (Glottolog <span class=\"code\">east2794</span>)." },
  toura: { noms: 'Toura', iso: 'neb', isoNom: "Toura (Côte d'Ivoire)", glotto: 'tour1242', glottoNom: "Toura (Côte d'Ivoire)", variete: '' },
};

export function langueChoisie() {
  const p = new URLSearchParams(location.search).get('langue');
  if (LANGUES[p]) { try { localStorage.setItem('mindewoo-langue', p); } catch { /* navigation privée */ } return p; }
  try { const l = localStorage.getItem('mindewoo-langue'); if (LANGUES[l]) return l; } catch { /* idem */ }
  return 'dan';
}

const cache = {};
async function charger(langue, fichier) {
  const cle = `${langue}/${fichier}`;
  if (!cache[cle]) {
    cache[cle] = fetch(`../content/${LANGUES[langue].dossier}/${fichier}`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j && Array.isArray(j.entrees) ? j : { entrees: [] }))
      .catch(() => ({ entrees: [] }));
  }
  return cache[cle];
}

export const lexique = (langue) => charger(langue, 'lexique.json');

// Un mot est « jouable » en exercice s'il a au moins une voix et un sens en français.
export const jouable = (e) => (e.enregistrements || []).length > 0 && (e.sens || []).some((s) => s.glossFr);
export const sensPrincipal = (e) => ((e.sens || []).find((s) => s.glossFr) || {}).glossFr || '';
export const urlVoix = (langue, enreg) => `../content/${LANGUES[langue].dossier}/${enreg.fichier}`;

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function melanger(liste) {
  const t = [...liste];
  for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  return t;
}

// Progression locale (sur cet appareil uniquement) : unités terminées et cauris gagnés.
const CLE_PROGRES = 'mindewoo-progres';
export function lireProgres() {
  try { return JSON.parse(localStorage.getItem(CLE_PROGRES)) || {}; } catch { return {}; }
}
export function noterUniteTerminee(langue, unite, cauris) {
  const p = lireProgres();
  p[langue] = p[langue] || { unites: {}, cauris: 0 };
  if (!p[langue].unites[unite]) p[langue].cauris += cauris;
  p[langue].unites[unite] = true;
  try { localStorage.setItem(CLE_PROGRES, JSON.stringify(p)); } catch { /* navigation privée */ }
}

export async function programme() {
  try { return await (await fetch('../content/curriculum/programme.json')).json(); } catch { return { bandes: [] }; }
}

// Série de jours d'apprentissage (sur cet appareil) : un jour compte dès qu'un exercice est terminé.
const CLE_JOURS = 'mindewoo-jours';
const jourLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function noterActivite() {
  try {
    const jours = new Set(JSON.parse(localStorage.getItem(CLE_JOURS)) || []);
    jours.add(jourLocal());
    localStorage.setItem(CLE_JOURS, JSON.stringify([...jours].sort().slice(-400)));
  } catch { /* navigation privée */ }
}
export function serieJours() {
  let jours;
  try { jours = new Set(JSON.parse(localStorage.getItem(CLE_JOURS)) || []); } catch { return 0; }
  const d = new Date();
  if (!jours.has(jourLocal(d))) d.setDate(d.getDate() - 1); // la série tient encore si on a pratiqué hier
  let n = 0;
  while (jours.has(jourLocal(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// Autres contenus validés publiés par langue : histoire.json (récits historiques), lieux.json (carte).
export const contenu = (langue, fichier) => charger(langue, fichier);

// Cauris gagnés en dehors des unités (par exemple dans la conversation guidée).
export function ajouterCauris(langue, n) {
  if (!n) return;
  const p = lireProgres();
  p[langue] = p[langue] || { unites: {}, cauris: 0 };
  p[langue].cauris += n;
  try { localStorage.setItem(CLE_PROGRES, JSON.stringify(p)); } catch { /* navigation privée */ }
}
