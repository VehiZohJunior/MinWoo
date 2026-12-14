// N’DéWoo — Alphabets du yacouba (dan) et du toura, pour la page Alphabet.
//
// Source des lettres et de leur valeur : C. Chanard, LLACAN (UMR 8135, CNRS / INALCO), 2006,
// « Système alphabétique de la langue … », https://llacan.cnrs.fr/phono/ (consulté le 5 décembre 2026).
// Lettres spéciales concordantes avec R. L. Hartell (dir.), 1993, Alphabets de langues africaines, UNESCO / SIL.
// Voyelle ou consonne : d'après les tableaux « Voyelles » et « Consonnes » de la même source.
// Toura : m et n ajoutés par décision du fondateur (5 décembre 2026) ; leur valeur API reste à établir par le comité.
//
// « api » = valeur phonologique donnée par la source ; '' = à établir par le comité.
// Aucune voix ici : le son de chaque lettre vient des fiches « Lettre, son ou syllabe » validées
// par le comité (content/<langue>/alphabet.json).
//
// NOUVELLES LETTRES (proposées par l'auteur, en attente du comité) : à ajouter dans « nouvelles »,
// sous la forme { id: 'nl-1', image: 'nl-1.svg' (dans images/alphabet/), nom: 'nouvelle lettre 1', api: '', nature: 'voyelle' | 'consonne' }.
// Dans la console, la fiche « Lettre, son ou syllabe » d'une nouvelle lettre porte son code (nl-1) comme forme écrite.
// Elles s'affichent avec la mention « Proposition de l'auteur, en attente du comité ».

const V = 'voyelle';
const C = 'consonne';

export const ALPHABETS = {
  dan: {
    variete: 'parler blowo',
    source: 'C. Chanard, LLACAN (UMR 8135, CNRS / INALCO), 2006, « Système alphabétique de la langue dan (yacouba) dialecte blowo »',
    lien: 'https://llacan.cnrs.fr/phono/AfficheTableauOrtho2N.php?choixLangue=dan+%28yacouba%29+dialecte+blowo',
    lettres: [
      ['a', 'a', V], ['aɔ', 'ɒ', V], ['b', 'b', C], ['bh', 'ɓ', C], ['d', 'd', C], ['dh', 'ɗ', C],
      ['e', 'e', V], ['ɛ', 'ɛ', V], ['ë', 'ʌ', V], ['ɛa', 'æ', V], ['f', 'f', C], ['g', 'g', C],
      ['gb', 'gb', C], ['gw', 'gw', C], ['i', 'i', V], ['k', 'k', C], ['kp', 'kp', C], ['kw', 'kw', C],
      ['l', 'l', C], ['m', 'ɓ', C], ['n', 'ɗ', C], ['ng', 'ŋ', C], ['o', 'o', V], ['ɔ', 'ɔ', V],
      ['ö', 'ɤ', V], ['p', 'p', C], ['r', 'l', C], ['s', 's', C], ['t', 't', C], ['u', 'u', V],
      ['ü', 'ɯ', V], ['v', 'v', C], ['w', 'w', C], ['y', 'j', C], ['z', 'z', C],
    ].map(([lettre, api, nature]) => ({ lettre, api, nature })),
    nouvelles: [],
  },
  toura: {
    variete: '',
    source: 'C. Chanard, LLACAN (UMR 8135, CNRS / INALCO), 2006, « Système alphabétique de la langue toura »',
    lien: 'https://llacan.cnrs.fr/phono/AfficheTableauOrtho2N.php?choixLangue=toura',
    lettres: [
      ['a', 'a', V], ['b', 'b', C], ['bh', 'ɓ', C], ['d', 'd', C], ['e', 'e', V], ['ɛ', 'ɛ', V],
      ['f', 'f', C], ['g', 'g', C], ['gb', 'gb', C], ['gw', 'gw', C], ['i', 'i', V], ['ɩ', 'ɪ', V],
      ['k', 'k', C], ['kp', 'kp', C], ['kw', 'kw', C], ['l', 'l', C], ['m', '', C], ['n', '', C],
      ['ng', 'ŋ', C], ['o', 'o', V], ['ɔ', 'ɔ', V], ['p', 'p', C], ['s', 's', C], ['t', 't', C],
      ['u', 'u', V], ['ʋ', 'ʊ', V], ['v', 'v', C], ['w', 'w', C], ['y', 'j', C], ['z', 'z', C],
    ].map(([lettre, api, nature]) => ({ lettre, api, nature })),
    nouvelles: [],
  },
};

// Comparaison sûre d'une lettre écrite dans la console avec celle de l'alphabet (Unicode NFC, minuscules).
export const cleLettre = (s) => String(s ?? '').normalize('NFC').trim().toLowerCase();
