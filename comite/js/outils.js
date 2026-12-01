// MinDéWoo — Console du comité : libellés et petits outils partagés.

export const LANGUES = { dan: 'Yacouba (dan)', toura: 'Toura', gouro: 'Gouro' };
export const CODES_ISO = { dan: 'dnj', toura: 'neb', gouro: 'goa' };
// Variétés citées dans les sources (Vydrin 2021 pour le dan ; Bearth pour le toura).
export const VARIETES = {
  dan: ['Gouèta (Santa)', 'Blo'],
  toura: ['Naò', 'Boo', 'Yiligele', 'Gwéò', 'Wáádú', 'Guse'],
};
export const SOURCES = {
  locuteur: 'Locuteur natif (recueilli directement)', enquete: 'Enquête de terrain',
  ouvrage: 'Ouvrage publié', corpus: 'Corpus',
};
export const STATUTS = {
  brouillon: 'Brouillon', propose: 'Proposée', valide: 'Validée', 'a-revoir': 'À revoir', rejete: 'Rejetée',
};
export const TRANCHES = { 'moins-de-25': 'Moins de 25 ans', '25-50': '25 à 50 ans', 'plus-de-50': 'Plus de 50 ans' };

// Palette de saisie : lettres et diacritiques de l'alphabet phonétique international (API),
// pas des mots. Les signes de ton sont des diacritiques « combinants » à taper APRÈS la voyelle.
export const PALETTE_LETTRES = ['ɛ', 'ɔ', 'ə', 'ɩ', 'ʋ', 'ŋ', 'ɲ', 'ɓ', 'ɗ', 'ʔ', 'ː'];
export const PALETTE_TONS = [
  ['̋', 'extra-haut'], ['́', 'haut'], ['̄', 'moyen'], ['̀', 'bas'], ['̏', 'extra-bas'],
  ['̂', 'descendant'], ['̌', 'montant'], ['̃', 'nasalité'],
];

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const nfc = (s) => String(s ?? '').normalize('NFC').trim();
export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
export const options = (table, choisi, vide) =>
  (vide ? `<option value="">${esc(vide)}</option>` : '') +
  Object.entries(table).map(([v, l]) => `<option value="${esc(v)}"${v === choisi ? ' selected' : ''}>${esc(l)}</option>`).join('');
export const dateFr = (d) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const duree = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const sansVides = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) =>
  v !== '' && v !== undefined && v !== null && v !== false && !(Array.isArray(v) && !v.length)));

// Lit un champ du formulaire par son attribut data-c="nom" (dans un élément donné).
export const champ = (el, nom) => {
  const c = el.querySelector(`[data-c="${nom}"]`);
  if (!c) return '';
  return c.type === 'checkbox' ? c.checked : (c.tagName === 'SELECT' ? c.value : nfc(c.value));
};

// ---------------------------------------------------------------- Exemple glosé (règles de Leipzig)
export function blocExemple(x = {}) {
  return `
  <div class="exemple-edition" data-item="exemple">
    <label>Phrase en langue <input class="champ-langue" data-c="texte" value="${esc(x.texte)}" spellcheck="false"></label>
    <label>Découpage en morphèmes <input class="champ-langue" data-c="decoupage" value="${esc(x.decoupage)}" placeholder="facultatif" spellcheck="false"></label>
    <label>Glose (règles de Leipzig) <input data-c="glose" value="${esc(x.glose)}" placeholder="facultatif, ex. : 1SG-PRF voir" spellcheck="false"></label>
    <label>Traduction française <input data-c="traductionFr" value="${esc(x.traductionFr)}"></label>
    <button class="lien-discret danger" type="button" data-retirer>Retirer cet exemple</button>
  </div>`;
}
export const lireExemples = (el) => $$('[data-liste="exemple"] > [data-item="exemple"]', el)
  .map((x) => ({ texte: champ(x, 'texte'), decoupage: champ(x, 'decoupage'), glose: champ(x, 'glose'), traductionFr: champ(x, 'traductionFr') }))
  .filter((x) => x.texte || x.traductionFr);
export const exemplesIncomplets = (liste) => liste.some((x) => !x.texte || !x.traductionFr);
export function afficherExemples(liste = [], lang = '') {
  return liste.map((x) => `
    <div class="exemple-glose">
      <p class="forme-langue" lang="${lang}">${esc(x.texte)}</p>
      ${x.decoupage ? `<p class="glose-ligne forme-langue" lang="${lang}">${esc(x.decoupage)}</p>` : ''}
      ${x.glose ? `<p class="glose-ligne">${esc(x.glose)}</p>` : ''}
      <p class="traduction">« ${esc(x.traductionFr)} »</p>
    </div>`).join('');
}
export const listeExemples = (liste = [], libelle = '+ Exemple glosé') => `
  <div class="exemples" data-liste="exemple">${liste.map(blocExemple).join('')}</div>
  <button class="btn btn-petit btn-secondaire" type="button" data-ajouter="exemple">${esc(libelle)}</button>`;
