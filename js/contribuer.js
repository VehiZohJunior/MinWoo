// MinDéWoo — Contribution directe, sans compte ni e-mail.
// La contribution (voix et/ou texte) va dans la collection Firestore « contributions » :
// seuls les membres du comité peuvent la lire (voir comite/firestore.rules). Le comité la
// transforme en fiche, puis la double validation habituelle décide de la publication.
//
// Sur l'ordinateur de développement (localhost + « ?apercu »), RIEN n'est envoyé à Firebase.

import { creerEnregistreur, enregistrementPossible, REGLAGES } from '../comite/js/enregistreur.js?v=32';

const APERCU = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('apercu');
const TAILLE_MAX = 890000; // octets : sous la limite des règles (900 000)
const GENRES_LONGS = ['conte', 'chant'];

const $ = (s) => document.querySelector(s);
const form = $('#form-contribution');
const micro = $('#micro');
const consigne = $('#consigne');
const chrono = $('#chrono');
const onde = $('#onde');
const zoneErreur = $('#erreur');

let voix = null;          // { blob, mime, duree }
let enregistreur = null;
let enCours = false;

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const valeur = (nom) => (form.querySelector(`input[name="${nom}"]:checked`) || {}).value || '';
const propre = (s) => (s || '').normalize('NFC').trim();
const CONSIGNE_DEPART = 'Appuyez sur le micro et parlez. Appuyez encore pour arrêter.';

function montrerErreur(message) {
  zoneErreur.textContent = message;
  zoneErreur.hidden = !message;
  if (message) zoneErreur.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ---------------------------------------------------------------- Micro
function reglage() {
  return GENRES_LONGS.includes(valeur('genre')) ? REGLAGES.long : REGLAGES.court;
}

if (!enregistrementPossible()) {
  micro.disabled = true;
  consigne.textContent = "Ce téléphone ne permet pas d'enregistrer ici. Vous pouvez écrire votre contribution plus bas.";
}

micro.addEventListener('click', async () => {
  montrerErreur('');
  if (enCours) { enregistreur.arreter(); return; }
  const r = reglage();
  onde.hidden = false;
  enregistreur = creerEnregistreur(onde, {
    ...r,
    surTemps: (s) => { chrono.textContent = `${mmss(s)} / ${mmss(r.maxSecondes)}`; },
    surFin: (resultat) => {
      enCours = false;
      micro.classList.remove('en-cours');
      micro.setAttribute('aria-label', 'Appuyer pour parler');
      onde.hidden = true;
      if (resultat.blob.size >= TAILLE_MAX) {
        voix = null;
        consigne.textContent = "C'est trop long pour un seul envoi. Recommencez en plus court, ou envoyez en plusieurs fois.";
        return;
      }
      voix = resultat;
      $('#lecteur').src = URL.createObjectURL(resultat.blob);
      $('#ecoute').hidden = false;
      micro.hidden = true;
      consigne.textContent = `C'est enregistré (${mmss(resultat.duree)}). Écoutez, puis envoyez plus bas.`;
    },
  });
  try {
    await enregistreur.demarrer();
    enCours = true;
    micro.classList.add('en-cours');
    micro.setAttribute('aria-label', "Arrêter l'enregistrement");
    consigne.textContent = 'Parlez maintenant… Appuyez encore sur le bouton pour arrêter.';
  } catch (e) {
    onde.hidden = true;
    consigne.textContent = e && e.name === 'NotAllowedError'
      ? "Le micro est bloqué. Touchez le cadenas à côté de l'adresse du site, autorisez le micro, puis réessayez."
      : "Impossible d'utiliser le micro. Vous pouvez écrire votre contribution plus bas.";
  }
});

$('#recommencer').addEventListener('click', () => {
  voix = null;
  $('#ecoute').hidden = true;
  $('#lecteur').removeAttribute('src');
  micro.hidden = false;
  chrono.textContent = '';
  consigne.textContent = CONSIGNE_DEPART;
  micro.focus();
});

// ---------------------------------------------------------------- Envoi
async function envoyerVersFirebase(donnees) {
  const [{ initializeApp }, fs, { firebaseConfig }] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore-lite.js'),
    import('../comite/firebase-config.js'),
  ]);
  const db = fs.getFirestore(initializeApp(firebaseConfig, 'contribution'));
  const doc = { ...donnees, le: fs.serverTimestamp() };
  if (voix) {
    doc.audio = fs.Bytes.fromUint8Array(new Uint8Array(await voix.blob.arrayBuffer()));
    doc.mime = voix.mime;
    doc.duree = Math.max(0.1, Math.min(voix.duree, 370));
  }
  await fs.addDoc(fs.collection(db, 'contributions'), doc);
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  montrerErreur('');
  if (enCours) { montrerErreur("Arrêtez d'abord l'enregistrement (appuyez sur le micro)."); return; }
  const langue = valeur('langue');
  // Texte en langue puis traduction : un seul champ « texte » (format des règles Firestore inchangé).
  const enLangue = propre($('#texte').value).slice(0, 2400);
  const traduction = propre($('#traduction').value).slice(0, 2400);
  const texte = [enLangue, traduction && `En français : ${traduction}`].filter(Boolean).join('\n\n');
  if (!langue) { montrerErreur('Choisissez votre langue : yacouba ou toura (étape 1).'); return; }
  if (!voix && !texte) { montrerErreur('Écrivez le mot (étape 3) ou enregistrez votre voix (étape 4).'); return; }
  if (!$('#accord').checked) { montrerErreur("Cochez la case d'accord, juste au-dessus du bouton Envoyer."); return; }
  if ($('#site-web').value) return; // robot : on ne fait rien

  const donnees = {
    langue,
    genre: valeur('genre') || 'autre',
    texte,
    nom: propre($('#nom').value).slice(0, 60),
    village: propre($('#village').value).slice(0, 80),
    telephone: propre($('#telephone').value).slice(0, 30),
    consentement: true,
    statut: 'nouvelle',
  };
  const bouton = $('#envoyer');
  bouton.disabled = true;
  bouton.textContent = 'Envoi en cours…';
  try {
    if (APERCU) {
      console.info('[aperçu] contribution NON envoyée :', donnees, voix);
      await new Promise((r) => setTimeout(r, 600));
    } else {
      await envoyerVersFirebase(donnees);
    }
    form.hidden = true;
    $('#merci').hidden = false;
    $('#merci').focus();
    $('#merci').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) {
    console.error(e);
    const code = (e && e.code) || '';
    montrerErreur(code === 'unavailable' || !navigator.onLine
      ? "Pas de connexion Internet. Vérifiez le réseau, puis appuyez de nouveau sur « Envoyer »."
      : code === 'resource-exhausted'
        ? 'Trop de contributions aujourd\'hui. Réessayez demain, merci !'
        : "L'envoi n'a pas marché. Réessayez dans un instant ; votre enregistrement est gardé.");
  } finally {
    bouton.disabled = false;
    bouton.textContent = 'Envoyer au comité';
  }
});

$('#encore').addEventListener('click', () => {
  voix = null;
  form.reset();
  $('#ecoute').hidden = true;
  micro.hidden = false;
  chrono.textContent = '';
  consigne.textContent = CONSIGNE_DEPART;
  $('#merci').hidden = true;
  form.hidden = false;
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

// ---------------------------------------------------------------- Explications lues à voix haute (français)
const LECTURE = [
  'Bienvenue. Vous pouvez donner un mot, une phrase, un proverbe, un conte ou un chant, en yacouba ou en toura.',
  "Un : touchez votre langue. Deux : si vous voulez, dites ce que vous partagez. Trois : si vous savez écrire, écrivez le mot ou la phrase. Quatre : appuyez sur le gros micro, prononcez-le, puis appuyez encore pour arrêter. Cinq : si vous pouvez, écrivez ce qu'il veut dire en français.",
  "Ensuite, si vous voulez, écrivez votre prénom, votre village et votre numéro de téléphone, pour que le comité vous rappelle.",
  "Enfin, cochez la case d'accord, et appuyez sur le bouton : Envoyer au comité. Merci !",
].join(' ');
const ecouter = $('#ecouter');
if ('speechSynthesis' in window) {
  ecouter.hidden = false;
  ecouter.addEventListener('click', () => {
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); return; }
    const u = new SpeechSynthesisUtterance(LECTURE);
    u.lang = 'fr-FR';
    u.rate = 0.9;
    speechSynthesis.speak(u);
  });
}
