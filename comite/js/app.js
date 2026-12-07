// MinDéWoo — Console du comité scientifique.
// Écrans : connexion, carnet, à valider, toutes les fiches, fiche (lecture + voix + validation),
// choix du type puis éditeur (7 types, voir types.js), remplissage intelligent (import.js),
// membres (admin), publication (admin).

import { creerEnregistreur, enregistrementPossible, REGLAGES } from './enregistreur.js';
import { vueImport, lirePreremplissage, descriptionImportation, lectureAutomatique, CLE_PREREMPLISSAGE } from './import.js';
import {
  LANGUES, CODES_ISO, VARIETES, SOURCES, STATUTS, TRANCHES, PALETTE_LETTRES, PALETTE_TONS,
  esc, nfc, $, $$, options, dateFr, duree, sansVides,
} from './outils.js';
import { TYPES, MODELES } from './types.js';
import { activerDictee } from './dictee.js';

const params = new URLSearchParams(location.search);
const estLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
const MODE_APERCU = estLocal && params.has('apercu');
const S = MODE_APERCU ? await import('./apercu.js') : await import('./service.js');

// ---------------------------------------------------------------- État et outils
const etat = { utilisateur: null, membre: null, programme: null, nbAValider: 0, nbContributions: 0 };
const CLE_CONTRIBUTION = 'mindewoo-contribution'; // contribution du public en cours de transformation en fiche
const vue = document.getElementById('vue');
const estAdmin = () => etat.membre && etat.membre.role === 'admin';
const aMoiDeValider = (f) => f.saisiPar !== etat.utilisateur.email && (etat.membre.langues || []).includes(f.langue);
const aller = (h) => { location.hash = h; };
const typeDe = (f) => TYPES[f.type] || TYPES.entreeLexicale;
const titreDe = (f) => typeDe(f).titre(f.contenu || {}) || '(sans titre)';
let enregistreurActif = null;

function notifier(message, genre = 'info') {
  const zone = document.getElementById('notifications');
  const n = document.createElement('div');
  n.className = `notification notification-${genre}`;
  n.setAttribute('role', genre === 'erreur' ? 'alert' : 'status');
  n.textContent = message;
  zone.append(n);
  setTimeout(() => n.classList.add('sortie'), genre === 'erreur' ? 6000 : 3200);
  setTimeout(() => n.remove(), genre === 'erreur' ? 6500 : 3700);
}
const erreur = (e) => { console.error(e); notifier(S.messageErreur(e), 'erreur'); };

async function occupe(bouton, travail) {
  const texte = bouton.innerHTML;
  bouton.disabled = true;
  bouton.innerHTML = '<span class="roue" aria-hidden="true"></span> Patientez…';
  try { return await travail(); } catch (e) { erreur(e); return undefined; } finally {
    if (bouton.isConnected) { bouton.disabled = false; bouton.innerHTML = texte; }
  }
}

const tampon = (statut) => `<span class="tampon tampon-${esc(statut)}">${esc(STATUTS[statut] || statut)}</span>`;

async function chargerProgramme() {
  if (etat.programme) return etat.programme;
  try {
    const r = await fetch('../content/curriculum/programme.json');
    etat.programme = await r.json();
  } catch { etat.programme = { bandes: [] }; }
  return etat.programme;
}

// ---------------------------------------------------------------- En-tête
function dessinerEntete() {
  const nav = document.getElementById('navigation');
  const compte = document.getElementById('compte');
  if (!etat.membre) { nav.innerHTML = ''; compte.innerHTML = ''; nav.hidden = true; return; }
  nav.hidden = false;
  const route = location.hash.split('/')[1] || 'carnet';
  const lien = (cle, texte, extra = '') =>
    `<a href="#/${cle}" class="onglet${route === cle ? ' actif' : ''}"${route === cle ? ' aria-current="page"' : ''}>${texte}${extra}</a>`;
  nav.innerHTML =
    lien('carnet', 'Mon carnet') +
    lien('a-valider', 'À valider', etat.nbAValider ? ` <span class="pastille">${etat.nbAValider}</span>` : '') +
    lien('contributions', 'Contributions', etat.nbContributions ? ` <span class="pastille">${etat.nbContributions}</span>` : '') +
    lien('fiches', 'Toutes les fiches') +
    lien('importer', 'Remplissage intelligent') +
    (estAdmin() ? lien('membres', 'Membres') + lien('export', 'Publication') : '');
  compte.innerHTML = `
    <span class="compte-nom">${esc(etat.membre.nom)}${estAdmin() ? ' <small>administrateur</small>' : ''}</span>
    <button class="lien-discret" id="btn-deconnexion" type="button">Se déconnecter</button>`;
  $('#btn-deconnexion').onclick = () => S.deconnecter();
}

async function rafraichirCompteur() {
  try {
    const proposees = await S.listerFiches({ statut: 'propose' });
    etat.nbAValider = proposees.filter(aMoiDeValider).length;
  } catch { etat.nbAValider = 0; }
  try {
    const contributions = await S.listerContributions();
    etat.nbContributions = contributions.filter(contributionPourMoi).length;
  } catch { etat.nbContributions = 0; }
  dessinerEntete();
}

// ---------------------------------------------------------------- Routeur
async function router() {
  window.scrollTo(0, 0);
  if (enregistreurActif) { enregistreurActif.annuler(); enregistreurActif = null; }
  if (!etat.utilisateur) return vueConnexion();
  if (etat.utilisateur.verifie === false) return vueVerification();
  if (!etat.membre || !etat.membre.actif) return vueSansAcces();
  dessinerEntete();
  const [, route, id, action] = location.hash.split('/');
  try {
    if (route === 'a-valider') return await vueAValider();
    if (route === 'contributions') return await vueContributions();
    if (route === 'fiches') return await vueToutes();
    if (route === 'importer') return await vueImport({ vue, S, etat, notifier, erreur, occupe, aller });
    if (route === 'fiche' && id === 'nouvelle' && TYPES[action]) return await vueEditeur(null, action);
    if (route === 'fiche' && id === 'nouvelle') return vueChoixType();
    if (route === 'fiche' && id && action === 'modifier') return await vueEditeur(id);
    if (route === 'fiche' && id) return await vueFiche(id);
    if (route === 'membres' && estAdmin()) return await vueMembres();
    if (route === 'export' && estAdmin()) return await vueExport();
    return await vueCarnet();
  } catch (e) {
    erreur(e);
    vue.innerHTML = `<section class="page"><p class="vide">Impossible d'afficher cette page. ${esc(S.messageErreur(e))}</p></section>`;
  }
}

// ---------------------------------------------------------------- Connexion
function vueConnexion() {
  dessinerEntete();
  vue.innerHTML = `
  <section class="page page-connexion">
    <div class="carte-connexion">
      <div class="motif-tisse" aria-hidden="true"></div>
      <div class="carte-connexion-corps">
        <p class="surtitre">Comité scientifique</p>
        <h1>Entrer dans le carnet d'enquête</h1>
        <p class="aide">Accès réservé aux membres inscrits par l'administrateur de MinDéWoo.</p>
        <form id="form-connexion" novalidate>
          <label for="c-email">Adresse e-mail</label>
          <input id="c-email" type="email" autocomplete="username" required>
          <label for="c-mdp">Mot de passe</label>
          <input id="c-mdp" type="password" autocomplete="current-password" required>
          <p class="message-erreur" id="c-erreur" role="alert" hidden></p>
          <button class="btn btn-primaire btn-large" type="submit">Se connecter</button>
        </form>
        <button class="lien-discret" id="c-oubli" type="button">Mot de passe oublié ?</button>
        ${MODE_APERCU ? '<p class="note-apercu">Mode aperçu : tapez fondateur@apercu.local et n\'importe quel mot de passe.</p>' : ''}
      </div>
    </div>
  </section>`;
  const errEl = $('#c-erreur');
  const montrer = (m) => { errEl.textContent = m; errEl.hidden = !m; };
  $('#form-connexion').onsubmit = async (ev) => {
    ev.preventDefault();
    montrer('');
    const email = $('#c-email').value; const mdp = $('#c-mdp').value;
    if (!email || !mdp) return montrer('Indiquez votre e-mail et votre mot de passe.');
    const btn = ev.submitter || $('#form-connexion button');
    btn.disabled = true;
    try { await S.connecter(email, mdp); } catch (e) { montrer(S.messageErreur(e)); } finally { btn.disabled = false; }
  };
  $('#c-oubli').onclick = async () => {
    const email = $('#c-email').value;
    if (!email) return montrer("Écrivez d'abord votre adresse e-mail, puis cliquez de nouveau ici.");
    try {
      await S.reinitialiserMdp(email);
      montrer('');
      notifier('Si ce compte existe, un e-mail pour choisir un nouveau mot de passe vient d\'être envoyé.', 'succes');
    } catch (e) { montrer(S.messageErreur(e)); }
  };
}

function vueVerification() {
  dessinerEntete();
  vue.innerHTML = `
  <section class="page page-connexion">
    <div class="carte-connexion"><div class="motif-tisse" aria-hidden="true"></div>
    <div class="carte-connexion-corps">
      <p class="surtitre">Une seule fois</p>
      <h1>Vérifiez votre adresse e-mail</h1>
      <p class="aide">Pour protéger le comité, chaque membre confirme une fois son adresse
      (${esc(etat.utilisateur.email)}). Cliquez sur « Recevoir le lien », ouvrez l'e-mail reçu
      (regardez aussi dans les courriers indésirables), cliquez sur le lien, puis revenez ici.</p>
      <button class="btn btn-primaire btn-large" id="v-envoyer" type="button">Recevoir le lien</button>
      <button class="btn btn-secondaire" id="v-fait" type="button">J'ai cliqué sur le lien</button>
      <button class="lien-discret" id="v-sortir" type="button">Se déconnecter</button>
    </div></div>
  </section>`;
  $('#v-envoyer').onclick = (ev) => occupe(ev.currentTarget, async () => {
    await S.envoyerVerification();
    notifier('E-mail envoyé. Ouvrez-le et cliquez sur le lien.', 'succes');
  });
  $('#v-fait').onclick = (ev) => occupe(ev.currentTarget, async () => {
    if (await S.verificationFaite()) {
      etat.utilisateur = { ...etat.utilisateur, verifie: true };
      try { etat.membre = await S.lireMembre(etat.utilisateur.email); } catch { etat.membre = null; }
      notifier('Adresse vérifiée. Merci.', 'succes');
      router();
    } else {
      notifier("Pas encore vérifiée. Cliquez sur le lien reçu par e-mail, puis réessayez.", 'erreur');
    }
  });
  $('#v-sortir').onclick = () => S.deconnecter();
}

async function vueSansAcces() {
  dessinerEntete();
  let libre = false;
  try { libre = await S.amorceLibre(); } catch { libre = false; }
  if (libre) {
    vue.innerHTML = `
    <section class="page page-connexion">
      <div class="carte-connexion"><div class="motif-tisse" aria-hidden="true"></div>
      <div class="carte-connexion-corps">
        <p class="surtitre">Première connexion</p>
        <h1>Ouvrir le comité</h1>
        <p class="aide">Vous êtes la première personne à entrer. Vous allez devenir <b>administrateur</b> :
        c'est vous qui inscrirez ensuite les autres membres. Cette étape n'est possible qu'une seule fois.</p>
        <form id="form-amorce">
          <label for="a-nom">Votre nom, tel qu'il apparaîtra au comité</label>
          <input id="a-nom" required maxlength="80" autocomplete="name">
          <button class="btn btn-primaire btn-large" type="submit">Devenir administrateur</button>
        </form>
        <button class="lien-discret" id="a-sortir" type="button">Se déconnecter</button>
      </div></div>
    </section>`;
    $('#a-sortir').onclick = () => S.deconnecter();
    $('#form-amorce').onsubmit = (ev) => {
      ev.preventDefault();
      const nom = nfc($('#a-nom').value);
      if (!nom) return;
      occupe(ev.submitter, async () => {
        await S.devenirAdmin(etat.utilisateur.email, nom);
        etat.membre = await S.lireMembre(etat.utilisateur.email);
        notifier('Bienvenue. Vous êtes administrateur du comité.', 'succes');
        aller('#/membres');
        router();
      });
    };
    return;
  }
  vue.innerHTML = `
  <section class="page page-connexion">
    <div class="carte-connexion"><div class="motif-tisse" aria-hidden="true"></div>
    <div class="carte-connexion-corps">
      <p class="surtitre">Accès non ouvert</p>
      <h1>Compte pas encore inscrit</h1>
      <p class="aide">Vous êtes bien connecté (${esc(etat.utilisateur.email)}), mais ce compte n'est pas inscrit
      au comité ou a été suspendu. Demandez à l'administrateur de MinDéWoo de vous ajouter.</p>
      <button class="btn btn-secondaire" id="n-sortir" type="button">Se déconnecter</button>
    </div></div>
  </section>`;
  $('#n-sortir').onclick = () => S.deconnecter();
}

// ---------------------------------------------------------------- Listes de fiches
function carteFiche(f) {
  const c = f.contenu || {};
  const t = typeDe(f);
  const enLangue = t.enLangue || f.type === 'fichePhonologique';
  return `
  <a class="fiche-carte fiche-carte-${esc(f.type)}" href="#/fiche/${esc(f.id)}">
    <span class="fiche-carte-langue">${esc(t.nom)} · ${esc(LANGUES[f.langue] || f.langue)}${c.variete ? ` · ${esc(c.variete)}` : ''}</span>
    <span class="fiche-carte-forme${enLangue ? ' forme-langue' : ' fiche-carte-titre'}"${enLangue ? ` lang="${CODES_ISO[f.langue]}"` : ''}>${esc(titreDe(f))}</span>
    <span class="fiche-carte-sens">${esc(t.resume(c) || '—')}</span>
    <span class="fiche-carte-pied">${tampon(f.statut)}<span>${esc(f.saisiParNom || '')} · ${dateFr(f.modifieLe)}</span></span>
  </a>`;
}
const grille = (liste, vide) => (liste.length
  ? `<div class="grille-fiches">${liste.map(carteFiche).join('')}</div>`
  : `<p class="vide">${vide}</p>`);

async function vueCarnet() {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement du carnet…</p></section>';
  const miennes = await S.listerFiches({ saisiPar: etat.utilisateur.email });
  rafraichirCompteur();
  const par = (st) => miennes.filter((f) => f.statut === st);
  const aRevoir = par('a-revoir');
  vue.innerHTML = `
  <section class="page">
    <div class="tete-page">
      <div><p class="surtitre">Bonjour ${esc(etat.membre.nom)}</p><h1>Mon carnet</h1></div>
      <div class="rangee-boutons rangee-serree">
        <a class="btn btn-secondaire" href="#/importer">Remplissage intelligent</a>
        <a class="btn btn-primaire" href="#/fiche/nouvelle">+ Nouvelle fiche</a>
      </div>
    </div>
    ${aRevoir.length ? `<h2 class="titre-section alerte">À revoir (${aRevoir.length})</h2>${grille(aRevoir, '')}` : ''}
    <h2 class="titre-section">Brouillons (${par('brouillon').length})</h2>
    ${grille(par('brouillon'), 'Aucun brouillon. Commencez par « Nouvelle fiche ».')}
    <h2 class="titre-section">En attente de validation (${par('propose').length})</h2>
    ${grille(par('propose'), 'Aucune fiche en attente.')}
    <h2 class="titre-section">Validées (${par('valide').length})</h2>
    ${grille(par('valide'), 'Pas encore de fiche validée.')}
    ${par('rejete').length ? `<h2 class="titre-section">Rejetées (${par('rejete').length})</h2>${grille(par('rejete'), '')}` : ''}
  </section>`;
}

async function vueAValider() {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement…</p></section>';
  const toutes = await S.listerFiches({ statut: 'propose' });
  const autres = toutes.filter(aMoiDeValider);
  etat.nbAValider = autres.length;
  dessinerEntete();
  const mesLangues = (etat.membre.langues || []).map((l) => LANGUES[l] || l).join(' et ');
  vue.innerHTML = `
  <section class="page">
    <div class="tete-page"><div><p class="surtitre">Second regard</p><h1>À valider</h1></div></div>
    <p class="aide">Règle du comité : une fiche n'est publiée que si <b>un autre membre</b> que son auteur la valide.
    Vous voyez ici les fiches proposées en ${esc(mesLangues)}, sauf les vôtres.</p>
    ${grille(autres, 'Rien à valider pour le moment.')}
  </section>`;
}

async function vueToutes() {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement…</p></section>';
  const toutes = await S.listerFiches();
  const nomsTypes = Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, t.nom]));
  vue.innerHTML = `
  <section class="page">
    <div class="tete-page"><div><p class="surtitre">Tout le comité</p><h1>Toutes les fiches</h1></div></div>
    <div class="filtres">
      <label>Type <select id="f-type"><option value="">Tous</option>${options(nomsTypes)}</select></label>
      <label>Langue <select id="f-langue"><option value="">Toutes</option>${options({ dan: LANGUES.dan, toura: LANGUES.toura })}</select></label>
      <label>État <select id="f-statut"><option value="">Tous</option>${options(STATUTS)}</select></label>
      <label class="filtre-texte">Rechercher <input id="f-texte" type="search" placeholder="mot, titre ou traduction"></label>
    </div>
    <p class="compteur" id="f-compte"></p>
    <div id="f-liste"></div>
  </section>`;
  const filtrer = () => {
    const ty = $('#f-type').value; const l = $('#f-langue').value; const st = $('#f-statut').value;
    const t = nfc($('#f-texte').value).toLowerCase();
    const liste = toutes.filter((f) => (!ty || f.type === ty) && (!l || f.langue === l) && (!st || f.statut === st) &&
      (!t || JSON.stringify(f.contenu || {}).toLowerCase().includes(t)));
    $('#f-compte').textContent = `${liste.length} fiche${liste.length > 1 ? 's' : ''}`;
    $('#f-liste').innerHTML = grille(liste, 'Aucune fiche ne correspond.');
  };
  ['#f-type', '#f-langue', '#f-statut', '#f-texte'].forEach((s) => $(s).addEventListener('input', filtrer));
  filtrer();
}

// ---------------------------------------------------------------- Contributions du public (contribuer.html)
const GENRES_CONTRIB = { mot: 'Un mot', phrase: 'Une phrase', proverbe: 'Un proverbe', conte: 'Un conte', chant: 'Un chant', autre: 'Autre' };
const contributionPourMoi = (c) => c.statut === 'nouvelle' && (estAdmin() || (etat.membre.langues || []).includes(c.langue));
const typeConseille = (genre) => (['proverbe', 'conte', 'chant'].includes(genre) ? 'texteOral'
  : genre === 'phrase' ? 'situationPragmatique' : 'entreeLexicale');
const nettoyerTel = (t) => (t || '').replace(/[^\d+]/g, '');

function carteContribution(c) {
  const nouvelle = c.statut === 'nouvelle';
  const blob = S.blobContribution(c);
  const tel = nettoyerTel(c.telephone);
  const typesPossibles = Object.entries(TYPES).filter(([k]) => !['lieu', 'histoire'].includes(k));
  return `
  <article class="contribution${nouvelle ? '' : ' contribution-traitee'}" data-id="${esc(c.id)}">
    <p class="contribution-tete"><b>${esc(LANGUES[c.langue] || c.langue)}</b> · ${esc(GENRES_CONTRIB[c.genre] || c.genre)} · ${dateFr(c.le)}
      ${nouvelle ? '' : `<span class="tampon tampon-${c.statut === 'traitee' ? 'valide' : 'rejete'}">${c.statut === 'traitee' ? 'Transformée en fiche' : 'Écartée'}</span>`}</p>
    <p class="contribution-qui">${esc(c.nom || 'Anonyme')}${c.village ? ` · ${esc(c.village)}` : ''}${tel ? ` · <a href="tel:${esc(tel)}">${esc(c.telephone)}</a>` : ''}</p>
    ${blob ? `<audio controls preload="none" src="${URL.createObjectURL(blob)}"></audio><p class="aide-champ">Voix : ${duree(c.duree || 0)}</p>` : '<p class="aide-champ">Pas de voix.</p>'}
    ${c.texte ? `<p class="contribution-texte">${esc(c.texte)}</p>` : ''}
    ${c.ficheId ? `<p><a href="#/fiche/${esc(c.ficheId)}">Voir la fiche créée →</a></p>` : ''}
    ${nouvelle ? `
    <div class="rangee-boutons rangee-serree">
      <label class="contribution-choix">Créer une fiche de type
        <select data-type>${typesPossibles.map(([k, t]) => `<option value="${k}"${k === typeConseille(c.genre) ? ' selected' : ''}>${esc(t.nom)}</option>`).join('')}</select></label>
      <button class="btn btn-primaire" type="button" data-creer>Créer la fiche</button>
      <button class="btn btn-secondaire" type="button" data-ecarter>Écarter</button>
    </div>` : ''}
    ${estAdmin() ? '<button class="lien-discret" type="button" data-supprimer>Supprimer définitivement</button>' : ''}
  </article>`;
}

async function vueContributions() {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement des contributions…</p></section>';
  sessionStorage.removeItem(CLE_CONTRIBUTION);
  const toutes = await S.listerContributions();
  const miennes = toutes.filter((c) => estAdmin() || (etat.membre.langues || []).includes(c.langue));
  const nouvelles = miennes.filter((c) => c.statut === 'nouvelle');
  const traitees = miennes.filter((c) => c.statut !== 'nouvelle');
  etat.nbContributions = nouvelles.length;
  dessinerEntete();
  vue.innerHTML = `
  <section class="page">
    <div class="tete-page"><div><p class="surtitre">Venues du public, sans compte</p><h1>Contributions</h1></div></div>
    <p class="aide">Écoutez chaque contribution. Si elle est utile, <b>créez une fiche</b> : la voix y est copiée,
    puis la fiche suit la double validation habituelle avant toute publication. Sinon, écartez-la.
    Le numéro de téléphone sert seulement à rappeler la personne : il n'est jamais publié.</p>
    <h2 class="titre-section">À traiter (${nouvelles.length})</h2>
    ${nouvelles.length ? nouvelles.map(carteContribution).join('') : '<p class="vide">Aucune nouvelle contribution.</p>'}
    ${traitees.length ? `<details class="contributions-anciennes"><summary>Déjà traitées (${traitees.length})</summary>${traitees.map(carteContribution).join('')}</details>` : ''}
  </section>`;
  const parId = Object.fromEntries(miennes.map((c) => [c.id, c]));
  vue.querySelectorAll('.contribution').forEach((carte) => {
    const c = parId[carte.dataset.id];
    const creer = $('[data-creer]', carte);
    if (creer) creer.onclick = () => {
      const type = $('[data-type]', carte).value;
      const quand = c.le ? new Date(c.le).toLocaleDateString('fr-FR') : '';
      const reference = [`Contribution du public${quand ? ` du ${quand}` : ''}`, c.nom, c.village].filter(Boolean).join(', ').slice(0, 300);
      const contenu = { variete: '' };
      if (type === 'texteOral') {
        if (['proverbe', 'conte', 'chant'].includes(c.genre)) contenu.genre = c.genre;
      }
      sessionStorage.setItem(CLE_PREREMPLISSAGE, JSON.stringify({ type, langue: c.langue, contenu, source: { type: 'locuteur', reference } }));
      sessionStorage.setItem(CLE_CONTRIBUTION, JSON.stringify({ id: c.id, type }));
      aller(`#/fiche/nouvelle/${type}`);
    };
    const ecarter = $('[data-ecarter]', carte);
    if (ecarter) ecarter.onclick = (ev) => {
      if (!confirm('Écarter cette contribution ? Elle restera visible dans « Déjà traitées ».')) return;
      occupe(ev.currentTarget, async () => {
        await S.traiterContribution(c.id, 'ecartee', null, { email: etat.utilisateur.email });
        notifier('Contribution écartée.', 'succes');
        vueContributions();
      });
    };
    const suppr = $('[data-supprimer]', carte);
    if (suppr) suppr.onclick = (ev) => {
      if (!confirm('Supprimer définitivement cette contribution (voix, texte, téléphone) ? Cette action est irréversible.')) return;
      occupe(ev.currentTarget, async () => {
        await S.supprimerContribution(c.id);
        notifier('Contribution supprimée.', 'succes');
        vueContributions();
      });
    };
  });
}

// Bandeau de l'éditeur : la contribution d'origine, à écouter pendant la saisie.
async function contributionEnCours(type) {
  try {
    const d = JSON.parse(sessionStorage.getItem(CLE_CONTRIBUTION) || 'null');
    if (!d || d.type !== type) return null;
    return await S.lireContribution(d.id);
  } catch { return null; }
}

// ---------------------------------------------------------------- Lecture d'une fiche
async function vueFiche(id) {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement de la fiche…</p></section>';
  const [f, audios] = await Promise.all([S.lireFiche(id), S.listerAudios(id)]);
  if (!f) { vue.innerHTML = '<section class="page"><p class="vide">Cette fiche n\'existe plus.</p></section>'; return; }
  const c = f.contenu || {};
  const t = typeDe(f);
  const lang = CODES_ISO[f.langue] || '';
  const auteur = f.saisiPar === etat.utilisateur.email;
  const modifiable = auteur && ['brouillon', 'a-revoir', 'propose'].includes(f.statut);
  const maLangue = (etat.membre.langues || []).includes(f.langue);
  const peutValider = !auteur && f.statut === 'propose' && maLangue;

  vue.innerHTML = `
  <section class="page page-fiche">
    <a class="retour" href="#/carnet">← Retour</a>
    <article class="fiche">
      <div class="motif-tisse" aria-hidden="true"></div>
      <div class="fiche-corps">
        <div class="fiche-entete">
          <p class="surtitre">${esc(t.nom)} · ${esc(LANGUES[f.langue])}${c.variete ? ` · ${esc(c.variete)}` : ''}</p>
          ${tampon(f.statut)}
        </div>
        ${t.affichage(c, lang)}
        <dl class="fiche-trace">
          <div><dt>Source</dt><dd>${esc(SOURCES[f.source?.type] || '—')}${f.source?.reference ? ` — ${esc(f.source.reference)}` : ''}</dd></div>
          <div><dt>Unités du programme</dt><dd>${esc((c.unites || []).join(', ') || '—')}</dd></div>
          ${c.importation ? `<div><dt>Remplissage</dt><dd>${esc(descriptionImportation(c.importation))}</dd></div>` : ''}
          <div><dt>Saisie</dt><dd>${esc(f.saisiParNom)} · ${dateFr(f.creeLe)}</dd></div>
          ${f.statut === 'valide' ? `<div><dt>Validation</dt><dd>${esc(f.validateurNom)} · ${dateFr(f.valideLe)}</dd></div>` : ''}
        </dl>
        ${f.statut === 'valide' ? `<div class="sceau" aria-label="Fiche validée par ${esc(f.validateurNom)}"><span>Visa</span><b>${esc(f.validateurNom)}</b><span>${dateFr(f.valideLe)}</span></div>` : ''}
      </div>
    </article>

    ${lectureAutomatique(c.importation) && f.statut !== 'valide' ? `
      <div class="avis avis-a-revoir"><p class="avis-titre">Texte lu automatiquement</p>
      <p>Cette fiche vient d'une photo ou d'un PDF scanné. Avant de la proposer ou de la valider, comparez chaque lettre et chaque ton au document d'origine.</p></div>` : ''}

    ${f.dernierAvis && f.dernierAvis.motif && f.statut !== 'valide' ? `
      <div class="avis avis-${esc(f.dernierAvis.decision)}">
        <p class="avis-titre">${f.dernierAvis.decision === 'rejete' ? 'Fiche rejetée' : 'Demande de révision'} par ${esc(f.dernierAvis.nom)}</p>
        <p>${esc(f.dernierAvis.motif)}</p>
      </div>` : ''}

    <section class="bloc" id="bloc-voix">
      <h2 class="titre-section">Voix enregistrées <span class="discret">(${audios.length}${t.voixLongue ? '' : ' / 3 visées'})</span></h2>
      <ul class="liste-voix">${audios.map((a) => `
        <li class="voix">
          <audio controls preload="none" data-audio="${esc(a.id)}"></audio>
          <span class="voix-info"><b>${esc(a.locuteur?.id)}</b> · ${esc(a.locuteur?.variete || '')}
          ${a.locuteur?.sexe ? ` · ${a.locuteur.sexe === 'F' ? 'femme' : 'homme'}` : ''}
          ${a.locuteur?.trancheAge ? ` · ${esc(TRANCHES[a.locuteur.trancheAge])}` : ''} · ${a.duree ? duree(a.duree) : ''}
          ${Number.isInteger((c.voixEnonces || {})[a.id]) ? ` · <b>énoncé ${c.voixEnonces[a.id] + 1}</b>` : ''}
          <span class="consentement-ok">✓ consentement</span></span>
          ${modifiable ? `<button class="lien-discret danger" data-suppr-audio="${esc(a.id)}" type="button">Retirer</button>` : ''}
        </li>`).join('') || '<li class="vide">Aucune voix pour le moment.</li>'}</ul>
      ${modifiable ? '<div id="zone-enregistreur"></div>' : ''}
    </section>

    <section class="bloc actions-fiche" id="actions"></section>
  </section>`;

  $$('audio[data-audio]').forEach((el) => { el.src = S.urlAudio(audios.find((x) => x.id === el.dataset.audio)); });
  $$('[data-suppr-audio]').forEach((b) => {
    b.onclick = () => {
      if (!confirm('Retirer cet enregistrement de la fiche ?')) return;
      occupe(b, async () => { await S.supprimerAudio(id, b.dataset.supprAudio); notifier('Enregistrement retiré.'); vueFiche(id); });
    };
  });
  if (modifiable) monterEnregistreur($('#zone-enregistreur'), f, () => vueFiche(id));

  const zone = $('#actions');
  const boutons = [];
  if (modifiable) boutons.push(`<a class="btn btn-secondaire" href="#/fiche/${esc(id)}/modifier">Modifier la fiche</a>`);
  if (auteur && ['brouillon', 'a-revoir'].includes(f.statut)) boutons.push('<button class="btn btn-primaire" id="b-proposer" type="button">Proposer à la validation</button>');
  if (auteur && f.statut === 'propose') boutons.push('<button class="btn btn-secondaire" id="b-reprendre" type="button">Reprendre en brouillon</button>');
  if ((auteur && f.statut === 'brouillon') || estAdmin()) boutons.push('<button class="btn btn-danger" id="b-supprimer" type="button">Supprimer</button>');
  zone.innerHTML = boutons.length ? `<div class="rangee-boutons">${boutons.join('')}</div>` : '';
  if (auteur && f.statut === 'propose') {
    zone.insertAdjacentHTML('afterbegin', '<p class="aide">Cette fiche attend le regard d\'un autre membre. Vous pouvez encore la modifier.</p>');
  }
  const bp = $('#b-proposer');
  if (bp) bp.onclick = () => {
    const manque = [...t.manques(c), ...(f.source?.type ? [] : ['la source'])];
    if (manque.length) return notifier(`Avant de proposer, complétez : ${manque.join(', ')}.`, 'erreur');
    if (!audios.length && !confirm('Aucune voix n\'est enregistrée. Proposer quand même cette fiche ?')) return;
    occupe(bp, async () => { await S.changerStatutAuteur(id, 'propose'); notifier('Fiche proposée au comité.', 'succes'); vueFiche(id); });
  };
  const br = $('#b-reprendre');
  if (br) br.onclick = () => occupe(br, async () => { await S.changerStatutAuteur(id, 'brouillon'); vueFiche(id); });
  const bs = $('#b-supprimer');
  if (bs) bs.onclick = () => {
    if (!confirm('Supprimer définitivement cette fiche et ses enregistrements ? Cette action est irréversible.')) return;
    occupe(bs, async () => {
      for (const a of audios) await S.supprimerAudio(id, a.id);
      await S.supprimerFiche(id);
      notifier('Fiche supprimée.');
      aller('#/carnet');
    });
  };

  if (peutValider) monterValidation(zone, f, audios);
  else if (!auteur && f.statut === 'propose') {
    zone.insertAdjacentHTML('beforeend', `<p class="aide">Cette fiche attend un second lecteur qui travaille sur le ${esc(LANGUES[f.langue])}.</p>`);
  }
  if (estAdmin() && f.statut === 'valide') monterRetrait(zone, f);
}

function monterValidation(zone, f, audios) {
  const points = [
    ...typeDe(f).controles,
    audios.length ? 'Chaque voix correspond au texte écrit et s\'entend clairement.' : 'Je confirme que la fiche peut être publiée sans voix pour l\'instant.',
    'La source est indiquée et chaque voix a son consentement.',
  ];
  zone.insertAdjacentHTML('beforeend', `
  <div class="panneau-validation">
    <h2 class="titre-section">Votre avis de second lecteur</h2>
    <p class="aide">Vous n'êtes pas l'auteur de cette fiche : vous pouvez la valider. Cochez chaque point vérifié.</p>
    <ul class="liste-controle">${points.map((p, i) => `<li><label><input type="checkbox" class="controle" id="ctl-${i}"> ${esc(p)}</label></li>`).join('')}</ul>
    <label for="v-motif">Commentaire (obligatoire pour « À revoir » ou « Rejeter »)</label>
    <textarea id="v-motif" rows="3" maxlength="2000" placeholder="Exemple : vérifier le ton de la deuxième syllabe."></textarea>
    <div class="rangee-boutons">
      <button class="btn btn-primaire" id="v-valider" type="button" disabled>Apposer mon visa (valider)</button>
      <button class="btn btn-secondaire" id="v-revoir" type="button">Renvoyer à revoir</button>
      <button class="btn btn-danger" id="v-rejeter" type="button">Rejeter</button>
    </div>
  </div>`);
  const ctl = $$('.controle', zone);
  const bv = $('#v-valider');
  ctl.forEach((c) => { c.onchange = () => { bv.disabled = !ctl.every((x) => x.checked); }; });
  const motif = () => nfc($('#v-motif').value);
  const decider = (bouton, decision) => {
    if (decision !== 'valide' && !motif()) { notifier('Écrivez un commentaire pour expliquer votre décision.', 'erreur'); $('#v-motif').focus(); return; }
    occupe(bouton, async () => {
      await S.decider(f.id, decision, motif(), { email: etat.utilisateur.email, nom: etat.membre.nom });
      notifier(decision === 'valide' ? 'Visa apposé : la fiche est validée.' : decision === 'rejete' ? 'Fiche rejetée.' : 'Fiche renvoyée à son auteur.', 'succes');
      vueFiche(f.id);
      rafraichirCompteur();
    });
  };
  bv.onclick = () => decider(bv, 'valide');
  $('#v-revoir').onclick = (e) => decider(e.currentTarget, 'a-revoir');
  $('#v-rejeter').onclick = (e) => decider(e.currentTarget, 'rejete');
}

function monterRetrait(zone, f) {
  zone.insertAdjacentHTML('beforeend', `
  <details class="panneau-retrait">
    <summary>Retirer cette fiche de la publication (administrateur)</summary>
    <label for="r-motif">Motif</label>
    <textarea id="r-motif" rows="2" maxlength="2000"></textarea>
    <button class="btn btn-secondaire" id="r-go" type="button">Retirer et renvoyer à revoir</button>
  </details>`);
  $('#r-go').onclick = (e) => {
    const m = nfc($('#r-motif').value);
    if (!m) return notifier('Indiquez le motif du retrait.', 'erreur');
    occupe(e.currentTarget, async () => {
      await S.retirerPublication(f.id, m, { email: etat.utilisateur.email, nom: etat.membre.nom });
      notifier('Fiche retirée de la publication.');
      vueFiche(f.id);
    });
  };
}

// ---------------------------------------------------------------- Enregistreur vocal
function monterEnregistreur(zone, fiche, apres) {
  if (!enregistrementPossible()) {
    zone.innerHTML = '<p class="avis">Ce navigateur ne permet pas d\'enregistrer. Utilisez Chrome ou Firefox récents, sur téléphone ou ordinateur.</p>';
    return;
  }
  const reglage = typeDe(fiche).voixLongue ? REGLAGES.long : REGLAGES.court;
  const conseil = typeDe(fiche).voixLongue
    ? `Prêt. Jusqu'à ${duree(reglage.maxSecondes)} : laissez le locuteur dire le texte en entier.`
    : 'Prêt. Dites le mot ou la phrase clairement, une à trois fois.';
  const varietes = VARIETES[fiche.langue] || [];
  zone.innerHTML = `
  <details class="enregistreur" ${fiche.statut === 'brouillon' ? 'open' : ''}>
    <summary>+ Enregistrer une nouvelle voix</summary>
    <form id="form-voix" novalidate>
      <fieldset>
        <legend>Le locuteur</legend>
        <div class="grille-2">
          <div><label for="l-id">Pseudonyme <span class="requis">obligatoire</span></label>
            <input id="l-id" maxlength="60" required placeholder="Ex. : Locuteur-Man-01">
            <p class="aide-champ">Jamais le nom complet sans accord écrit.</p></div>
          <div><label for="l-variete">Variété ou village d'origine <span class="requis">obligatoire</span></label>
            <input id="l-variete" maxlength="80" required list="l-varietes" value="${esc(fiche.contenu?.variete || '')}">
            <datalist id="l-varietes">${varietes.map((v) => `<option value="${esc(v)}">`).join('')}</datalist></div>
          <div><label for="l-sexe">Sexe</label>
            <select id="l-sexe"><option value="">Non précisé</option><option value="F">Femme</option><option value="M">Homme</option></select></div>
          <div><label for="l-age">Tranche d'âge</label>
            <select id="l-age">${options(TRANCHES, '', 'Non précisée')}</select></div>
        </div>
        <label for="l-attribution">Comment le locuteur souhaite être crédité (facultatif)</label>
        <input id="l-attribution" maxlength="120">
        ${fiche.type === 'situationPragmatique' && (fiche.contenu?.enonces || []).length ? `
        <label for="l-enonce">Ce que dit cet enregistrement</label>
        <select id="l-enonce">
          <option value="">Toute la scène</option>
          ${fiche.contenu.enonces.map((x, i) => `<option value="${i}">Énoncé ${i + 1} : ${esc((x.texte || '').slice(0, 50))}</option>`).join('')}
        </select>
        <p class="aide-champ">Un enregistrement par énoncé permet la conversation guidée sur le site.</p>` : ''}
        <label class="case-consentement"><input type="checkbox" id="l-consent">
          <span>Le locuteur a donné son <b>accord éclairé</b> pour que sa voix soit diffusée publiquement sur MinDéWoo,
          après validation du comité. <span class="requis">obligatoire</span></span></label>
      </fieldset>
      <div class="studio">
        <canvas class="onde" width="600" height="80" aria-hidden="true"></canvas>
        <div class="studio-commandes">
          <button class="bouton-micro" id="b-micro" type="button" aria-label="Commencer l'enregistrement"><span class="pastille-micro"></span></button>
          <span class="studio-temps" id="s-temps" aria-live="off">0:00 / ${duree(reglage.maxSecondes)}</span>
          <span class="studio-etat" id="s-etat" aria-live="polite">${esc(conseil)}</span>
        </div>
        <div id="s-resultat" hidden>
          <audio controls id="s-audio"></audio>
          <div class="rangee-boutons">
            <button class="btn btn-primaire" id="b-garder" type="button">Garder cette voix</button>
            <button class="btn btn-secondaire" id="b-recommencer" type="button">Recommencer</button>
          </div>
        </div>
      </div>
    </form>
  </details>`;
  const canvas = $('.onde', zone);
  const bMicro = $('#b-micro'); const etatEl = $('#s-etat'); const tempsEl = $('#s-temps');
  let resultat = null;
  const rec = creerEnregistreur(canvas, {
    ...reglage,
    surTemps: (s) => { tempsEl.textContent = `${duree(s)} / ${duree(reglage.maxSecondes)}`; },
    surFin: (r) => {
      enregistreurActif = null;
      bMicro.classList.remove('en-cours');
      bMicro.setAttribute('aria-label', "Commencer l'enregistrement");
      resultat = r;
      $('#s-audio').src = URL.createObjectURL(r.blob);
      $('#s-resultat').hidden = false;
      etatEl.textContent = `Écoutez : ${duree(r.duree)}, ${Math.round(r.blob.size / 1024)} Ko. Gardez la voix ou recommencez.`;
    },
  });
  bMicro.onclick = async () => {
    if (bMicro.classList.contains('en-cours')) { rec.arreter(); return; }
    $('#s-resultat').hidden = true; resultat = null;
    try {
      await rec.demarrer();
      enregistreurActif = rec;
      bMicro.classList.add('en-cours');
      bMicro.setAttribute('aria-label', "Arrêter l'enregistrement");
      etatEl.textContent = 'Enregistrement en cours… Touchez de nouveau pour arrêter.';
    } catch (e) {
      etatEl.textContent = e && e.name === 'NotAllowedError'
        ? "Le micro est bloqué. Autorisez-le dans le navigateur (icône à gauche de l'adresse), puis réessayez."
        : "Impossible d'utiliser le micro sur cet appareil.";
    }
  };
  $('#b-recommencer').onclick = () => { $('#s-resultat').hidden = true; resultat = null; etatEl.textContent = conseil; };
  $('#b-garder').onclick = (ev) => {
    const locuteur = {
      id: nfc($('#l-id').value), variete: nfc($('#l-variete').value),
      ...($('#l-sexe').value ? { sexe: $('#l-sexe').value } : {}),
      ...($('#l-age').value ? { trancheAge: $('#l-age').value } : {}),
    };
    if (!locuteur.id || !locuteur.variete) return notifier('Indiquez le pseudonyme et la variété du locuteur.', 'erreur');
    if (!$('#l-consent').checked) return notifier('Sans consentement du locuteur, la voix ne peut pas être gardée.', 'erreur');
    if (!resultat) return;
    const choixEnonce = $('#l-enonce') ? $('#l-enonce').value : '';
    occupe(ev.currentTarget, async () => {
      const idVoix = await S.ajouterAudio(fiche.id, {
        blob: resultat.blob, mime: resultat.mime, duree: resultat.duree, locuteur,
        consentement: true, attribution: nfc($('#l-attribution').value),
      }, { email: etat.utilisateur.email });
      // Situation : on note quel énoncé dit cette voix (pour la conversation guidée du site).
      if (choixEnonce !== '' && idVoix) {
        const contenu = { ...fiche.contenu, voixEnonces: { ...(fiche.contenu.voixEnonces || {}), [idVoix]: Number(choixEnonce) } };
        await S.modifierFiche(fiche.id, { langue: fiche.langue, contenu, source: fiche.source, statut: fiche.statut });
      }
      notifier('Voix ajoutée à la fiche.', 'succes');
      apres();
    });
  };
}

// ---------------------------------------------------------------- Nouvelle fiche : choix du type
function vueChoixType() {
  vue.innerHTML = `
  <section class="page">
    <a class="retour" href="#/carnet">← Annuler</a>
    <h1>Quelle fiche voulez-vous créer ?</h1>
    <p class="aide">Chaque type correspond à une partie de la structure linguistique de MinDéWoo.</p>
    <div class="grille-types">${Object.entries(TYPES).map(([cle, t], i) => `
      <a class="carte-type" href="#/fiche/nouvelle/${cle}">
        <span class="carte-type-num" aria-hidden="true">${i + 1}</span>
        <span class="carte-type-nom">${esc(t.nom)}</span>
        <span class="carte-type-aide">${esc(t.aide)}</span>
      </a>`).join('')}</div>
    <div class="avis avis-info"><p class="avis-titre">Beaucoup de données à saisir ?</p>
      <p>Le <a href="#/importer">remplissage intelligent</a> prépare les fiches à partir d'un tableur, d'un document Word,
      d'un PDF, d'une photo ou de votre voix.</p></div>
  </section>`;
}

// ---------------------------------------------------------------- Éditeur (tous types)
async function vueEditeur(id, typeNouveau) {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement…</p></section>';
  const [programme, f] = await Promise.all([chargerProgramme(), id ? S.lireFiche(id) : null]);
  if (id && (!f || f.saisiPar !== etat.utilisateur.email)) {
    vue.innerHTML = '<section class="page"><p class="vide">Seul l\'auteur peut modifier cette fiche.</p></section>'; return;
  }
  const type = f ? f.type : typeNouveau;
  const t = TYPES[type];
  const pre = f ? null : lirePreremplissage(type); // texte venu du remplissage intelligent ou d'une contribution
  const contribution = f ? null : await contributionEnCours(type);
  const blobContrib = contribution ? S.blobContribution(contribution) : null;
  const c = f?.contenu || pre?.contenu || {};
  const sourceInitiale = f?.source || pre?.source;
  const importation = c.importation || null;
  const langues = estAdmin() ? ['dan', 'toura'] : (etat.membre.langues || []).filter((l) => l !== 'gouro');
  const langue = f?.langue || (langues.includes(pre?.langue) ? pre.langue : langues[0]) || 'dan';
  const unitesChoisies = new Set(c.unites || []);
  const resumeUnites = (n) => `Unités du programme concernées (${n} choisie${n > 1 ? 's' : ''})`;
  vue.innerHTML = `
  <section class="page page-editeur">
    <a class="retour" href="${id ? `#/fiche/${esc(id)}` : '#/fiche/nouvelle'}">← ${id ? 'Annuler' : 'Changer de type'}</a>
    <p class="surtitre">${esc(t.nom)}</p>
    <h1>${id ? 'Modifier la fiche' : 'Nouvelle fiche'}</h1>
    <p class="aide">Ne saisissez que des données attestées : recueillies auprès d'un locuteur, ou tirées d'une source citée.
    Les voix s'ajoutent après l'enregistrement de la fiche.</p>
    ${importation ? `<div class="avis ${lectureAutomatique(importation) ? 'avis-a-revoir' : 'avis-info'}">
      <p class="avis-titre">Fiche préparée par le remplissage intelligent</p>
      <p>Origine : ${esc(descriptionImportation(importation))}. Relisez chaque champ contre le document d'origine${lectureAutomatique(importation) ? ', lettre par lettre et ton par ton : il a été lu automatiquement' : ''}.</p></div>` : ''}
    ${contribution ? `<div class="avis avis-info contribution-origine">
      <p class="avis-titre">Contribution du public : ${esc(GENRES_CONTRIB[contribution.genre] || '')}${contribution.nom ? `, ${esc(contribution.nom)}` : ''}${contribution.village ? ` (${esc(contribution.village)})` : ''}</p>
      ${blobContrib ? `<audio controls src="${URL.createObjectURL(blobContrib)}"></audio>` : ''}
      ${contribution.texte ? `<p class="contribution-texte">${esc(contribution.texte)}</p>` : ''}
      <p>Écoutez et saisissez ce qui est dit. ${blobContrib ? 'La voix sera copiée dans la fiche à l\'enregistrement, sous le nom « ' + esc(contribution.nom || 'Contributeur anonyme') + ' ».' : ''}</p></div>` : ''}
    <form id="form-fiche" novalidate>
      <fieldset>
        <legend>Langue</legend>
        <div class="grille-2">
          <div><label for="e-langue">Langue</label>
            <select id="e-langue">${langues.map((l) => `<option value="${l}"${l === langue ? ' selected' : ''}>${esc(LANGUES[l])}</option>`).join('')}
            <option disabled>Gouro (plus tard)</option></select></div>
          <div><label for="e-variete">Variété (norme ou dialecte)</label>
            <input id="e-variete" list="e-varietes" maxlength="80" value="${esc(c.variete)}">
            <datalist id="e-varietes"></datalist></div>
        </div>
      </fieldset>

      <div id="corps-type">${t.formulaire(c)}</div>

      <fieldset>
        <legend>Programme et source</legend>
        <details class="choix-unites">
          <summary>${resumeUnites(unitesChoisies.size)}</summary>
          ${(programme.bandes || []).map((b) => `
            <div class="bande-unites"><p class="bande-nom">Bande ${b.numero} — ${esc(b.nom)}</p>
            ${b.unites.map((u) => `<label class="case-unite"><input type="checkbox" value="${esc(u.id)}"${unitesChoisies.has(u.id) ? ' checked' : ''}> <span>${esc(u.id)} · ${esc(u.titre)}</span></label>`).join('')}
            </div>`).join('')}
        </details>
        <div class="grille-2">
          <div><label for="e-source">Type de source <span class="requis">pour proposer</span></label>
            <select id="e-source">${options(SOURCES, sourceInitiale?.type, 'Choisir…')}</select></div>
          <div><label for="e-reference">Référence</label>
            <input id="e-reference" maxlength="300" value="${esc(sourceInitiale?.reference)}" placeholder="ouvrage et page, ou lieu et date d'enquête"></div>
        </div>
      </fieldset>

      <div class="barre-enregistrer">
        <button class="btn btn-primaire" type="submit">Enregistrer${id ? ' les modifications' : ' le brouillon'}</button>
      </div>
    </form>
    <div class="palette" id="palette" role="toolbar" aria-label="Caractères spéciaux" hidden>
      <span class="palette-groupe">${PALETTE_LETTRES.map((l) => `<button type="button" data-car="${l}">${l}</button>`).join('')}</span>
      <span class="palette-groupe palette-tons">${PALETTE_TONS.map(([d, nom]) => `<button type="button" data-car="${d}" title="Ton ${nom} (à taper après la voyelle)" aria-label="ton ${nom}">◌${d}</button>`).join('')}</span>
    </div>
  </section>`;

  if (t.monter) t.monter($('#corps-type'));

  const majVarietes = () => {
    $('#e-varietes').innerHTML = (VARIETES[$('#e-langue').value] || []).map((v) => `<option value="${esc(v)}">`).join('');
  };
  $('#e-langue').onchange = majVarietes; majVarietes();

  // Listes dynamiques (sens, exemples, personnes, paires) : ajouter / retirer.
  const form = $('#form-fiche');
  form.addEventListener('click', (ev) => {
    const ajout = ev.target.closest('[data-ajouter]');
    if (ajout) {
      const nom = ajout.dataset.ajouter;
      const portee = ajout.closest('[data-item]') || ajout.parentElement;
      const liste = portee.querySelector(`[data-liste="${nom}"]`);
      if (liste && MODELES[nom]) {
        liste.insertAdjacentHTML('beforeend', MODELES[nom]());
        const premier = liste.lastElementChild.querySelector('input, textarea, select');
        if (premier) premier.focus();
      }
      return;
    }
    const retrait = ev.target.closest('[data-retirer]');
    if (retrait) retrait.closest('[data-item]').remove();
  });

  // Palette de caractères : apparaît sous le champ « en langue » actif.
  const palette = $('#palette');
  let champActif = null;
  document.addEventListener('focusin', surFocus);
  function surFocus(ev) {
    if (!document.body.contains(palette)) { document.removeEventListener('focusin', surFocus); return; }
    if (ev.target.classList && ev.target.classList.contains('champ-langue')) {
      champActif = ev.target; palette.hidden = false; ev.target.insertAdjacentElement('afterend', palette);
    } else if (!palette.contains(ev.target)) { palette.hidden = true; }
  }
  palette.addEventListener('mousedown', (ev) => ev.preventDefault());
  palette.addEventListener('click', (ev) => {
    const car = ev.target.closest('[data-car]')?.dataset.car;
    if (!car || !champActif) return;
    const { selectionStart: d, selectionEnd: f2, value } = champActif;
    champActif.value = value.slice(0, d) + car + value.slice(f2);
    champActif.setSelectionRange(d + car.length, d + car.length);
    champActif.focus();
  });

  $$('.case-unite input').forEach((cb) => cb.addEventListener('change', () => {
    $('.choix-unites summary').textContent = resumeUnites($$('.case-unite input:checked').length);
  }));

  form.onsubmit = (ev) => {
    ev.preventDefault();
    const contenu = {
      ...t.lire($('#corps-type')),
      variete: nfc($('#e-variete').value),
      unites: $$('.case-unite input:checked').map((cb) => cb.value),
      ...(importation ? { importation } : {}), // trace d'origine conservée (jamais publiée)
    };
    const source = { type: $('#e-source').value, reference: nfc($('#e-reference').value) };
    const probleme = t.incomplet(contenu);
    if (probleme) {
      notifier(probleme, 'erreur');
      const principal = $('[data-principal]', form);
      if (principal && !principal.value) principal.focus();
      return;
    }
    const langueChoisie = $('#e-langue').value;
    occupe(ev.submitter || $('.barre-enregistrer button'), async () => {
      if (id) {
        await S.modifierFiche(id, { langue: langueChoisie, contenu, source, statut: f.statut });
        notifier('Modifications enregistrées.', 'succes');
        aller(`#/fiche/${id}`);
      } else {
        const nouvel = await S.creerFiche({ type, langue: langueChoisie, contenu, source, statut: 'brouillon' },
          { email: etat.utilisateur.email, nom: etat.membre.nom });
        if (contribution) {
          // La voix du contributeur rejoint la fiche (il a donné son accord sur la page Contribuer).
          if (blobContrib) {
            await S.ajouterAudio(nouvel, {
              blob: blobContrib, mime: contribution.mime, duree: contribution.duree,
              locuteur: { id: (contribution.nom || 'Contributeur anonyme').slice(0, 60), variete: (contribution.village || 'à préciser').slice(0, 80) },
              consentement: true, attribution: (contribution.nom || '').slice(0, 120),
            }, { email: etat.utilisateur.email });
          }
          await S.traiterContribution(contribution.id, 'traitee', nouvel, { email: etat.utilisateur.email });
          sessionStorage.removeItem(CLE_CONTRIBUTION);
          rafraichirCompteur();
        }
        notifier(contribution ? 'Fiche créée à partir de la contribution. Relisez-la, puis proposez-la à la validation.' : 'Brouillon enregistré. Ajoutez maintenant les voix.', 'succes');
        aller(`#/fiche/${nouvel}`);
      }
    });
  };
}

// ---------------------------------------------------------------- Membres (administrateur)
async function vueMembres() {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement…</p></section>';
  const membres = await S.listerMembres();
  vue.innerHTML = `
  <section class="page">
    <div class="tete-page"><div><p class="surtitre">Administration</p><h1>Membres du comité</h1></div></div>
    <div class="avis avis-info">
      <p class="avis-titre">Inscrire un nouveau membre : 2 étapes</p>
      <ol>
        <li>Dans la console Firebase : <b>Authentication → Utilisateurs → Ajouter un utilisateur</b> (son e-mail et un mot de passe provisoire).</li>
        <li>Ici : remplissez le formulaire ci-dessous avec <b>le même e-mail</b>.</li>
      </ol>
      <p>Le membre pourra ensuite changer son mot de passe avec « Mot de passe oublié ? » sur l'écran de connexion.</p>
    </div>
    <form id="form-membre" class="carte-formulaire" novalidate>
      <h2 class="titre-section">Ajouter un membre</h2>
      <div class="grille-2">
        <div><label for="m-email">E-mail</label><input id="m-email" type="email" required maxlength="120"></div>
        <div><label for="m-nom">Nom affiché</label><input id="m-nom" required maxlength="80"></div>
        <div><label for="m-role">Rôle</label><select id="m-role"><option value="membre">Membre</option><option value="admin">Administrateur</option></select></div>
        <div><span class="etiquette">Langues de travail</span>
          <label class="case-inline"><input type="checkbox" name="m-langue" value="dan" checked> Yacouba (dan)</label>
          <label class="case-inline"><input type="checkbox" name="m-langue" value="toura"> Toura</label></div>
      </div>
      <button class="btn btn-primaire" type="submit">Inscrire ce membre</button>
    </form>
    <h2 class="titre-section">Membres inscrits (${membres.length})</h2>
    <ul class="liste-membres">${membres.map((m) => `
      <li class="membre${m.actif ? '' : ' suspendu'}">
        <span class="avatar-initiale" aria-hidden="true">${esc((m.nom || '?').charAt(0).toUpperCase())}</span>
        <span class="membre-infos"><b>${esc(m.nom)}</b> <small>${esc(m.id)}</small>
          <span class="discret">${m.role === 'admin' ? 'Administrateur' : 'Membre'} · ${(m.langues || []).map((l) => esc(LANGUES[l] || l)).join(', ')}${m.actif ? '' : ' · suspendu'}</span></span>
        ${m.id !== etat.utilisateur.email ? `<button class="btn btn-petit btn-secondaire" type="button" data-basculer="${esc(m.id)}" data-actif="${m.actif ? '1' : ''}">${m.actif ? 'Suspendre' : 'Réactiver'}</button>` : '<span class="discret">vous</span>'}
      </li>`).join('')}</ul>
  </section>`;
  $('#form-membre').onsubmit = (ev) => {
    ev.preventDefault();
    const email = $('#m-email').value.trim().toLowerCase();
    const nom = nfc($('#m-nom').value);
    const langues = $$('input[name="m-langue"]:checked').map((c) => c.value);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return notifier("L'adresse e-mail n'est pas valide.", 'erreur');
    if (!nom) return notifier('Indiquez le nom du membre.', 'erreur');
    if (!langues.length) return notifier('Choisissez au moins une langue.', 'erreur');
    if (membres.some((m) => m.id === email)) return notifier('Ce membre est déjà inscrit.', 'erreur');
    occupe(ev.submitter, async () => {
      await S.enregistrerMembre(email, { nom, role: $('#m-role').value, langues, actif: true }, etat.utilisateur.email, true);
      notifier(`${nom} est inscrit au comité.`, 'succes');
      vueMembres();
    });
  };
  $$('[data-basculer]').forEach((b) => {
    b.onclick = () => occupe(b, async () => {
      await S.enregistrerMembre(b.dataset.basculer, { actif: !b.dataset.actif }, etat.utilisateur.email, false);
      vueMembres();
    });
  });
}

// ---------------------------------------------------------------- Publication vers le site public (administrateur)
const extension = (mime) => ({ 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a' }[mime] || 'webm');
const isoJour = (d) => (d ? new Date(d).toISOString().slice(0, 10) : undefined);
function enBase64(octets) {
  let s = '';
  for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(s);
}
const nettoyer = (v) => (Array.isArray(v) ? v.map(nettoyer)
  : v && typeof v === 'object' ? sansVides(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, nettoyer(x)]))) : v);

async function vueExport() {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement…</p></section>';
  const valides = await S.listerFiches({ statut: 'valide' });
  const archives = valides.filter((f) => f.contenu?.restreint);
  const publiables = valides.filter((f) => !f.contenu?.restreint);
  const parType = Object.entries(TYPES).map(([k, t]) => [t.nom, publiables.filter((f) => f.type === k).length]).filter(([, n]) => n);
  vue.innerHTML = `
  <section class="page">
    <div class="tete-page"><div><p class="surtitre">Administration</p><h1>Publication sur le site</h1></div></div>
    <p class="aide">Seules les fiches <b>validées par un second membre</b> partent vers le site public.
    Les e-mails des membres ne sont jamais exportés : seuls les noms affichés le sont.
    Les textes marqués « Ne pas diffuser publiquement » restent dans les archives du comité.</p>
    <div class="carte-formulaire">
      <p class="grand-chiffre">${publiables.length}</p>
      <p>fiche${publiables.length > 1 ? 's' : ''} validée${publiables.length > 1 ? 's' : ''} prête${publiables.length > 1 ? 's' : ''} à publier${parType.length ? ` : ${parType.map(([n, k]) => `${k} ${esc(n.toLowerCase())}`).join(', ')}` : ''}.</p>
      ${archives.length ? `<p class="discret">${archives.length} texte(s) validé(s) gardé(s) en archives, non publié(s).</p>` : ''}
      <button class="btn btn-primaire" id="x-go" type="button"${publiables.length ? '' : ' disabled'}>Télécharger le fichier de publication</button>
      <p class="aide-champ">Le fichier se télécharge sur cet ordinateur. Claude l'intègre ensuite au site, puis le met en ligne.</p>
    </div>
  </section>`;
  $('#x-go').onclick = (ev) => occupe(ev.currentTarget, async () => {
    const fiches = []; const audios = {};
    for (const f of publiables) {
      const c = f.contenu || {};
      const voix = await S.listerAudios(f.id);
      const enregistrements = [];
      for (const [i, a] of voix.entries()) {
        const fichier = `audio/${f.id}-${i + 1}.${extension(a.mime)}`;
        audios[`${f.langue}/${fichier}`] = enBase64(await S.octetsAudio(a));
        const enonce = (c.voixEnonces || {})[a.id];
        enregistrements.push(sansVides({
          fichier, locuteur: a.locuteur, consentement: a.consentement === true, attribution: a.attribution,
          ...(Number.isInteger(enonce) ? { enonce } : {}),
        }));
      }
      fiches.push(nettoyer({
        id: f.id, type: f.type, langue: f.langue, variete: c.variete,
        ...typeDe(f).exporter(c),
        enregistrements, unites: c.unites,
        tracabilite: {
          source: f.source || {}, saisiPar: f.saisiParNom, dateSaisie: isoJour(f.creeLe),
          statut: 'valide', validePar: f.validateurNom, dateValidation: isoJour(f.valideLe),
        },
      }));
    }
    const paquet = { format: 'mindewoo-publication', version: 2, exporteLe: new Date().toISOString(), fiches, audios };
    const url = URL.createObjectURL(new Blob([JSON.stringify(paquet)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `mindewoo-publication-${isoJour(new Date())}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    notifier('Fichier de publication téléchargé.', 'succes');
  });
}

// ---------------------------------------------------------------- Démarrage
if (MODE_APERCU) document.body.classList.add('mode-apercu');
activerDictee();
window.addEventListener('hashchange', router);
S.surConnexion(async (u) => {
  etat.utilisateur = u;
  etat.membre = null;
  if (u) {
    try { etat.membre = await S.lireMembre(u.email); } catch (e) { if (e.code !== 'permission-denied') erreur(e); }
  }
  document.body.classList.remove('demarrage');
  router();
});
