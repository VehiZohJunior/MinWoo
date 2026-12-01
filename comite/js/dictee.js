// MinDéWoo — Dictée en français pour la console du comité.
// Utilise la reconnaissance vocale intégrée au navigateur (Chrome, Edge, Safari) : gratuite, mais elle a
// besoin d'Internet et la voix est transcrite par le service du navigateur (Google pour Chrome).
// Uniquement pour les champs en FRANÇAIS : aucune dictée ne reconnaît encore le dan ni le toura.

const Reconnaissance = window.SpeechRecognition || window.webkitSpeechRecognition;
export const dicteePossible = () => !!Reconnaissance;

// Champs où la dictée est proposée (tout le reste, notamment les champs en langue, en est exclu).
const CHAMPS_FR = [
  'glossFr', 'definition', 'champSemantique', 'traductionFr', 'explication', 'regle', 'prerequis', 'situation',
  'aEviter', 'contexteDEmploi', 'restrictions', 'description', 'noteCulturelle', 'titre', 'texte', 'sources',
  'remarque', 'sensA', 'sensB', 'role', 'relation', 'ville', 'cadre', 'finalite', 'motOrigine',
].map((c) => `[data-c="${c}"]`).join(',');
const IDS_FR = '#v-motif, #r-motif, #e-reference, #e-variete, #a-nom, #m-nom, #imp-texte, #imp-reference, #imp-variete';
const estChampFr = (el) => el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && (el.type === 'text' || el.type === 'search' || !el.type)))
  && !el.classList.contains('champ-langue') && (el.matches(CHAMPS_FR) || el.matches(IDS_FR));

// Ponctuation dite à voix haute.
const PONCTUATION = [
  [/\s*point d'interrogation\b/gi, ' ?'], [/\s*point d'exclamation\b/gi, ' !'], [/\s*points de suspension\b/gi, '…'],
  [/\s*point[- ]virgule\b/gi, ' ;'], [/\s*deux[- ]points\b/gi, ' :'], [/\s*virgule\b/gi, ','],
  [/\s*(?:à la ligne|nouvelle ligne|retour à la ligne)\b\s*/gi, '\n'], [/\s*nouveau paragraphe\b\s*/gi, '\n\n'],
  [/\s*ouvrez? les guillemets\b\s*/gi, ' « '], [/\s*fermez? les guillemets\b/gi, ' »'],
  [/\s*ouvrez? la parenthèse\b\s*/gi, ' ('], [/\s*fermez? la parenthèse\b/gi, ')'],
  [/\s*point\b/gi, '.'],
];
function ponctuer(texte) {
  let t = ` ${texte.trim()}`;
  for (const [motif, signe] of PONCTUATION) t = t.replace(motif, signe);
  return t.replace(/^\s+/, '').replace(/([.?!…]\s+)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
}
// Insère au curseur, avec une espace et une majuscule quand il le faut.
function inserer(champ, texte) {
  const debut = champ.selectionStart ?? champ.value.length;
  const fin = champ.selectionEnd ?? champ.value.length;
  const avant = champ.value.slice(0, debut);
  const apres = champ.value.slice(fin);
  let ajout = texte;
  const finPhrase = !avant.trim() || /[.?!…\n]\s*$/.test(avant);
  if (finPhrase) ajout = ajout.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  if (avant && !/[\s(«\n]$/.test(avant) && !/^[,.;:?!…)»\n]/.test(ajout)) ajout = ` ${ajout}`;
  champ.value = avant + ajout + apres;
  const pos = (avant + ajout).length;
  champ.setSelectionRange(pos, pos);
  champ.dispatchEvent(new Event('input', { bubbles: true }));
}

let barre = null;
let champActif = null;
let reco = null;
let enCours = false;
const libelle = (t) => { if (barre) barre.querySelector('.libelle-dictee').textContent = t; };

function arreter() {
  enCours = false;
  if (reco) { try { reco.stop(); } catch { /* déjà arrêtée */ } }
  if (barre) {
    barre.classList.remove('en-cours');
    libelle('Dicter en français');
    barre.querySelector('.dictee-etat').textContent = '';
  }
}

function demarrer() {
  if (!champActif) return;
  reco = new Reconnaissance();
  reco.lang = 'fr-FR';
  reco.continuous = true;
  reco.interimResults = true;
  const etat = barre.querySelector('.dictee-etat');
  reco.onresult = (ev) => {
    let provisoire = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const r = ev.results[i];
      if (r.isFinal) inserer(champActif, ponctuer(r[0].transcript));
      else provisoire += r[0].transcript;
    }
    etat.textContent = provisoire ? `… ${provisoire}` : 'Je vous écoute. Dites « virgule », « point », « à la ligne »…';
  };
  reco.onerror = (ev) => {
    const messages = {
      'not-allowed': 'Le micro est bloqué : autorisez-le dans le navigateur (icône à gauche de l\'adresse).',
      'service-not-allowed': 'Le micro est bloqué : autorisez-le dans le navigateur.',
      network: 'La dictée a besoin d\'une connexion Internet.',
      'no-speech': 'Je n\'entends rien. Rapprochez-vous du micro et réessayez.',
      'audio-capture': 'Aucun micro trouvé sur cet appareil.',
    };
    etat.textContent = messages[ev.error] || 'La dictée s\'est interrompue. Touchez de nouveau le bouton.';
    enCours = false;
    barre.classList.remove('en-cours');
    libelle('Dicter en français');
  };
  reco.onend = () => { if (enCours) { try { reco.start(); } catch { arreter(); } } }; // Chrome coupe après un silence : on relance.
  enCours = true;
  reco.start();
  barre.classList.add('en-cours');
  libelle('Arrêter la dictée');
  etat.textContent = 'Je vous écoute. Dites « virgule », « point », « à la ligne »…';
}

function creerBarre() {
  barre = document.createElement('div');
  barre.className = 'barre-dictee';
  barre.innerHTML = `
    <button type="button" class="bouton-dictee"><span class="micro-dictee" aria-hidden="true"></span><span class="libelle-dictee">Dicter en français</span></button>
    <span class="dictee-etat" aria-live="polite"></span>`;
  barre.addEventListener('mousedown', (e) => e.preventDefault()); // garder le curseur dans le champ
  barre.querySelector('button').addEventListener('click', () => {
    if (enCours) arreter(); else { champActif.focus(); demarrer(); }
  });
}

// À appeler une fois au démarrage de la console.
export function activerDictee() {
  if (!dicteePossible()) return;
  creerBarre();
  document.addEventListener('focusin', (ev) => {
    const el = ev.target;
    if (barre.contains(el)) return;
    if (estChampFr(el)) {
      if (el !== champActif) { arreter(); champActif = el; }
      el.insertAdjacentElement('afterend', barre);
    } else if (!el.closest || !el.closest('.palette')) {
      if (champActif && !barre.contains(el)) { arreter(); barre.remove(); champActif = null; }
    }
  });
  window.addEventListener('hashchange', () => { arreter(); barre.remove(); champActif = null; });
}
