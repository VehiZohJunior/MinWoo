// MinDéWoo — Console du comité scientifique.
// Écrans : connexion, carnet, à valider, toutes les fiches, fiche (lecture + voix + validation),
// éditeur d'entrée lexicale, membres (admin), export des fiches validées (admin).

import { creerEnregistreur, enregistrementPossible, DUREE_MAX } from './enregistreur.js';

const params = new URLSearchParams(location.search);
const estLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
const MODE_APERCU = estLocal && params.has('apercu');
const S = MODE_APERCU ? await import('./apercu.js') : await import('./service.js');

// ---------------------------------------------------------------- Libellés
const LANGUES = { dan: 'Yacouba (dan)', toura: 'Toura', gouro: 'Gouro' };
const VARIETES = {
  dan: ['Gouèta (Santa)', 'Blo'],
  toura: ['Naò', 'Boo', 'Yiligele', 'Gwéò', 'Wáádú', 'Guse'],
};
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
const SOURCES = {
  locuteur: 'Locuteur natif (recueilli directement)', enquete: 'Enquête de terrain',
  ouvrage: 'Ouvrage publié', corpus: 'Corpus',
};
const STATUTS = {
  brouillon: 'Brouillon', propose: 'Proposée', valide: 'Validée', 'a-revoir': 'À revoir', rejete: 'Rejetée',
};
const TRANCHES = { 'moins-de-25': 'Moins de 25 ans', '25-50': '25 à 50 ans', 'plus-de-50': 'Plus de 50 ans' };
// Palette de saisie : lettres et diacritiques de l'alphabet phonétique international (API),
// pas des mots. Les signes de ton sont des diacritiques « combinants » à taper APRÈS la voyelle.
const PALETTE_LETTRES = ['ɛ', 'ɔ', 'ə', 'ɩ', 'ʋ', 'ŋ', 'ɲ', 'ɓ', 'ɗ', 'ʔ', 'ː'];
const PALETTE_TONS = [
  ['̋', 'extra-haut'], ['́', 'haut'], ['̄', 'moyen'], ['̀', 'bas'], ['̏', 'extra-bas'],
  ['̂', 'descendant'], ['̌', 'montant'], ['̃', 'nasalité'],
];

// ---------------------------------------------------------------- Outils
const etat = { utilisateur: null, membre: null, programme: null, nbAValider: 0 };
const vue = document.getElementById('vue');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nfc = (s) => String(s ?? '').normalize('NFC').trim();
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const options = (table, choisi, vide) =>
  (vide ? `<option value="">${esc(vide)}</option>` : '') +
  Object.entries(table).map(([v, l]) => `<option value="${esc(v)}"${v === choisi ? ' selected' : ''}>${esc(l)}</option>`).join('');
const dateFr = (d) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const duree = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const estAdmin = () => etat.membre && etat.membre.role === 'admin';
const aMoiDeValider = (f) => f.saisiPar !== etat.utilisateur.email && (etat.membre.langues || []).includes(f.langue);
const aller = (h) => { location.hash = h; };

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
    lien('fiches', 'Toutes les fiches') +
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
  dessinerEntete();
}

// ---------------------------------------------------------------- Routeur
async function router() {
  window.scrollTo(0, 0);
  if (enregistreurActif) { enregistreurActif.annuler(); enregistreurActif = null; }
  if (!etat.utilisateur) return vueConnexion();
  if (!etat.membre || !etat.membre.actif) return vueSansAcces();
  dessinerEntete();
  const [, route, id, action] = location.hash.split('/');
  try {
    if (route === 'a-valider') return await vueAValider();
    if (route === 'fiches') return await vueToutes();
    if (route === 'fiche' && id === 'nouvelle') return await vueEditeur(null);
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
  const sens = (c.sens || []).map((s) => s.glossFr).filter(Boolean).join(' ; ');
  return `
  <a class="fiche-carte" href="#/fiche/${esc(f.id)}">
    <span class="fiche-carte-langue">${esc(LANGUES[f.langue] || f.langue)}${c.variete ? ` · ${esc(c.variete)}` : ''}</span>
    <span class="fiche-carte-forme forme-langue" lang="${f.langue === 'dan' ? 'dnj' : 'neb'}">${esc(c.forme || '(sans forme)')}</span>
    <span class="fiche-carte-sens">${esc(sens || '—')}</span>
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
      <a class="btn btn-primaire" href="#/fiche/nouvelle">+ Nouvelle fiche</a>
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
  vue.innerHTML = `
  <section class="page">
    <div class="tete-page"><div><p class="surtitre">Tout le comité</p><h1>Toutes les fiches</h1></div></div>
    <div class="filtres">
      <label>Langue <select id="f-langue"><option value="">Toutes</option>${options({ dan: LANGUES.dan, toura: LANGUES.toura })}</select></label>
      <label>État <select id="f-statut"><option value="">Tous</option>${options(STATUTS)}</select></label>
      <label class="filtre-texte">Rechercher <input id="f-texte" type="search" placeholder="forme ou sens"></label>
    </div>
    <p class="compteur" id="f-compte"></p>
    <div id="f-liste"></div>
  </section>`;
  const filtrer = () => {
    const l = $('#f-langue').value; const st = $('#f-statut').value;
    const t = nfc($('#f-texte').value).toLowerCase();
    const liste = toutes.filter((f) => (!l || f.langue === l) && (!st || f.statut === st) &&
      (!t || JSON.stringify([f.contenu?.forme, (f.contenu?.sens || []).map((s) => s.glossFr)]).toLowerCase().includes(t)));
    $('#f-compte').textContent = `${liste.length} fiche${liste.length > 1 ? 's' : ''}`;
    $('#f-liste').innerHTML = grille(liste, 'Aucune fiche ne correspond.');
  };
  ['#f-langue', '#f-statut', '#f-texte'].forEach((s) => $(s).addEventListener('input', filtrer));
  filtrer();
}

// ---------------------------------------------------------------- Lecture d'une fiche
let enregistreurActif = null;

async function vueFiche(id) {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement de la fiche…</p></section>';
  const [f, audios] = await Promise.all([S.lireFiche(id), S.listerAudios(id)]);
  if (!f) { vue.innerHTML = '<section class="page"><p class="vide">Cette fiche n\'existe plus.</p></section>'; return; }
  const c = f.contenu || {};
  const moi = etat.utilisateur.email;
  const auteur = f.saisiPar === moi;
  const modifiable = auteur && ['brouillon', 'a-revoir', 'propose'].includes(f.statut);
  const voixModifiables = auteur && ['brouillon', 'a-revoir', 'propose'].includes(f.statut);
  const maLangue = (etat.membre.langues || []).includes(f.langue);
  const peutValider = !auteur && f.statut === 'propose' && maLangue;
  const unites = (c.unites || []).join(', ');
  const sensHtml = (c.sens || []).map((s, i) => `
    <li class="sens">
      <p class="sens-gloss"><span class="sens-num">${i + 1}</span> ${esc(s.glossFr)}${s.glossEn ? ` <span class="gloss-en" lang="en">— ${esc(s.glossEn)}</span>` : ''}</p>
      ${s.definition ? `<p>${esc(s.definition)}</p>` : ''}
      <p class="meta-ligne">${s.champSemantique ? `Champ : ${esc(s.champSemantique)} · ` : ''}Registre : ${esc(REGISTRES[s.registre] || s.registre || '—')}</p>
      ${(s.exemples || []).map((x) => `
        <div class="exemple-glose">
          <p class="forme-langue">${esc(x.texte)}</p>
          ${x.decoupage ? `<p class="glose-ligne forme-langue">${esc(x.decoupage)}</p>` : ''}
          ${x.glose ? `<p class="glose-ligne">${esc(x.glose)}</p>` : ''}
          <p class="traduction">« ${esc(x.traductionFr)} »</p>
        </div>`).join('')}
    </li>`).join('');

  vue.innerHTML = `
  <section class="page page-fiche">
    <a class="retour" href="#/carnet">← Retour</a>
    <article class="fiche">
      <div class="motif-tisse" aria-hidden="true"></div>
      <div class="fiche-corps">
        <div class="fiche-entete">
          <p class="surtitre">${esc(LANGUES[f.langue])}${c.variete ? ` · ${esc(c.variete)}` : ''} · ${esc(CATEGORIES[c.categorie] || '—')}</p>
          ${tampon(f.statut)}
        </div>
        <h1 class="forme-langue fiche-forme">${esc(c.forme)}</h1>
        <dl class="fiche-phon">
          <div><dt>API</dt><dd class="forme-langue">${c.api ? `[${esc(c.api)}]` : '—'}</dd></div>
          <div><dt>Schéma tonal</dt><dd>${esc(c.tons || '—')}</dd></div>
          <div><dt>Pluriel</dt><dd class="forme-langue">${esc(c.pluriel || '—')}</dd></div>
        </dl>
        <h2 class="titre-section">Sens</h2>
        <ol class="liste-sens">${sensHtml || '<li class="vide">Aucun sens saisi.</li>'}</ol>
        ${c.noteCulturelle ? `<h2 class="titre-section">Note culturelle</h2><p>${esc(c.noteCulturelle)}</p>` : ''}
        <dl class="fiche-trace">
          <div><dt>Source</dt><dd>${esc(SOURCES[f.source?.type] || '—')}${f.source?.reference ? ` — ${esc(f.source.reference)}` : ''}</dd></div>
          <div><dt>Unités du programme</dt><dd>${esc(unites || '—')}</dd></div>
          <div><dt>Saisie</dt><dd>${esc(f.saisiParNom)} · ${dateFr(f.creeLe)}</dd></div>
          ${f.statut === 'valide' ? `<div><dt>Validation</dt><dd>${esc(f.validateurNom)} · ${dateFr(f.valideLe)}</dd></div>` : ''}
        </dl>
        ${f.statut === 'valide' ? `<div class="sceau" aria-label="Fiche validée par ${esc(f.validateurNom)}"><span>Visa</span><b>${esc(f.validateurNom)}</b><span>${dateFr(f.valideLe)}</span></div>` : ''}
      </div>
    </article>

    ${f.dernierAvis && f.dernierAvis.motif && f.statut !== 'valide' ? `
      <div class="avis avis-${esc(f.dernierAvis.decision)}">
        <p class="avis-titre">${f.dernierAvis.decision === 'rejete' ? 'Fiche rejetée' : 'Demande de révision'} par ${esc(f.dernierAvis.nom)}</p>
        <p>${esc(f.dernierAvis.motif)}</p>
      </div>` : ''}

    <section class="bloc" id="bloc-voix">
      <h2 class="titre-section">Voix enregistrées <span class="discret">(${audios.length} / 3 visées)</span></h2>
      <ul class="liste-voix">${audios.map((a) => `
        <li class="voix">
          <audio controls preload="none" data-audio="${esc(a.id)}"></audio>
          <span class="voix-info"><b>${esc(a.locuteur?.id)}</b> · ${esc(a.locuteur?.variete || '')}
          ${a.locuteur?.sexe ? ` · ${a.locuteur.sexe === 'F' ? 'femme' : 'homme'}` : ''}
          ${a.locuteur?.trancheAge ? ` · ${esc(TRANCHES[a.locuteur.trancheAge])}` : ''} · ${a.duree ? duree(a.duree) : ''}
          <span class="consentement-ok">✓ consentement</span></span>
          ${voixModifiables ? `<button class="lien-discret danger" data-suppr-audio="${esc(a.id)}" type="button">Retirer</button>` : ''}
        </li>`).join('') || '<li class="vide">Aucune voix pour le moment.</li>'}</ul>
      ${voixModifiables ? '<div id="zone-enregistreur"></div>' : ''}
    </section>

    <section class="bloc actions-fiche" id="actions"></section>
  </section>`;

  // Lecteurs audio (chargés à la demande).
  $$('audio[data-audio]').forEach((el) => {
    const a = audios.find((x) => x.id === el.dataset.audio);
    el.src = S.urlAudio(a);
  });
  $$('[data-suppr-audio]').forEach((b) => {
    b.onclick = () => {
      if (!confirm('Retirer cet enregistrement de la fiche ?')) return;
      occupe(b, async () => { await S.supprimerAudio(id, b.dataset.supprAudio); notifier('Enregistrement retiré.'); vueFiche(id); });
    };
  });
  if (voixModifiables) monterEnregistreur($('#zone-enregistreur'), f, () => vueFiche(id));

  // Actions selon le rôle et l'état.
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
    const manque = manquesPourProposer(f);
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

function manquesPourProposer(f) {
  const c = f.contenu || {}; const m = [];
  if (!c.forme) m.push('la forme');
  if (!c.tons) m.push('le schéma tonal');
  if (!c.categorie) m.push('la catégorie');
  if (!(c.sens || []).some((s) => s.glossFr)) m.push('au moins un sens');
  if (!f.source?.type) m.push('la source');
  return m;
}

function monterValidation(zone, f, audios) {
  const points = [
    "L'orthographe et les tons de la forme sont exacts.",
    'Chaque sens est juste et bien traduit ; les exemples sont correctement glosés.',
    audios.length ? 'Chaque voix correspond à la forme écrite et s\'entend clairement.' : 'Je confirme que la fiche peut être publiée sans voix pour l\'instant.',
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
        <label class="case-consentement"><input type="checkbox" id="l-consent">
          <span>Le locuteur a donné son <b>accord éclairé</b> pour que sa voix soit diffusée publiquement sur MinDéWoo,
          après validation du comité. <span class="requis">obligatoire</span></span></label>
      </fieldset>
      <div class="studio">
        <canvas class="onde" width="600" height="80" aria-hidden="true"></canvas>
        <div class="studio-commandes">
          <button class="bouton-micro" id="b-micro" type="button" aria-label="Commencer l'enregistrement"><span class="pastille-micro"></span></button>
          <span class="studio-temps" id="s-temps" aria-live="off">0:00 / ${duree(DUREE_MAX)}</span>
          <span class="studio-etat" id="s-etat" aria-live="polite">Prêt. Dites le mot clairement, une à trois fois.</span>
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
    surTemps: (s) => { tempsEl.textContent = `${duree(s)} / ${duree(DUREE_MAX)}`; },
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
  $('#b-recommencer').onclick = () => { $('#s-resultat').hidden = true; resultat = null; etatEl.textContent = 'Prêt.'; };
  $('#b-garder').onclick = (ev) => {
    const locuteur = {
      id: nfc($('#l-id').value), variete: nfc($('#l-variete').value),
      ...($('#l-sexe').value ? { sexe: $('#l-sexe').value } : {}),
      ...($('#l-age').value ? { trancheAge: $('#l-age').value } : {}),
    };
    if (!locuteur.id || !locuteur.variete) return notifier('Indiquez le pseudonyme et la variété du locuteur.', 'erreur');
    if (!$('#l-consent').checked) return notifier('Sans consentement du locuteur, la voix ne peut pas être gardée.', 'erreur');
    if (!resultat) return;
    occupe(ev.currentTarget, async () => {
      await S.ajouterAudio(fiche.id, {
        blob: resultat.blob, mime: resultat.mime, duree: resultat.duree, locuteur,
        consentement: true, attribution: nfc($('#l-attribution').value),
      }, { email: etat.utilisateur.email });
      notifier('Voix ajoutée à la fiche.', 'succes');
      apres();
    });
  };
}

// ---------------------------------------------------------------- Éditeur d'entrée lexicale
function blocExemple(x = {}) {
  return `
  <div class="exemple-edition" data-exemple>
    <label>Phrase en langue <input class="champ-langue" data-x="texte" value="${esc(x.texte)}"></label>
    <label>Découpage en morphèmes <input class="champ-langue" data-x="decoupage" value="${esc(x.decoupage)}" placeholder="facultatif"></label>
    <label>Glose (règles de Leipzig) <input data-x="glose" value="${esc(x.glose)}" placeholder="facultatif, ex. : 1SG-PRF voir"></label>
    <label>Traduction française <input data-x="traductionFr" value="${esc(x.traductionFr)}"></label>
    <button class="lien-discret danger" type="button" data-retirer-exemple>Retirer cet exemple</button>
  </div>`;
}
function blocSens(s = {}, n = 1) {
  return `
  <fieldset class="sens-edition" data-sens>
    <legend>Sens <span data-num>${n}</span></legend>
    <div class="grille-2">
      <div><label>Équivalent français <span class="requis">obligatoire</span><input data-s="glossFr" value="${esc(s.glossFr)}" maxlength="200"></label></div>
      <div><label>Équivalent anglais<input data-s="glossEn" lang="en" value="${esc(s.glossEn)}" maxlength="200"></label></div>
      <div><label>Champ sémantique<input data-s="champSemantique" value="${esc(s.champSemantique)}" placeholder="ex. : parenté, cuisine, agriculture" maxlength="80"></label></div>
      <div><label>Registre<select data-s="registre">${options(REGISTRES, s.registre || 'courant')}</select></label></div>
    </div>
    <label>Définition (facultatif)<textarea data-s="definition" rows="2" maxlength="1000">${esc(s.definition)}</textarea></label>
    <div class="exemples" data-exemples>${(s.exemples || []).map(blocExemple).join('')}</div>
    <div class="rangee-boutons">
      <button class="btn btn-petit btn-secondaire" type="button" data-ajouter-exemple>+ Exemple glosé</button>
      <button class="lien-discret danger" type="button" data-retirer-sens>Retirer ce sens</button>
    </div>
  </fieldset>`;
}

async function vueEditeur(id) {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement…</p></section>';
  const [programme, f] = await Promise.all([chargerProgramme(), id ? S.lireFiche(id) : null]);
  if (id && (!f || f.saisiPar !== etat.utilisateur.email)) {
    vue.innerHTML = '<section class="page"><p class="vide">Seul l\'auteur peut modifier cette fiche.</p></section>'; return;
  }
  const c = f?.contenu || { sens: [{}], unites: [] };
  const langues = estAdmin() ? ['dan', 'toura'] : (etat.membre.langues || []).filter((l) => l !== 'gouro');
  const langue = f?.langue || langues[0] || 'dan';
  const unitesChoisies = new Set(c.unites || []);
  vue.innerHTML = `
  <section class="page page-editeur">
    <a class="retour" href="${id ? `#/fiche/${esc(id)}` : '#/carnet'}">← Annuler</a>
    <h1>${id ? 'Modifier la fiche' : 'Nouvelle fiche — entrée lexicale'}</h1>
    <p class="aide">Ne saisissez que des formes attestées : recueillies auprès d'un locuteur, ou tirées d'une source citée.
    Les voix s'ajoutent après l'enregistrement de la fiche.</p>
    <form id="form-fiche" novalidate>
      <fieldset>
        <legend>Le mot</legend>
        <div class="grille-2">
          <div><label for="e-langue">Langue</label>
            <select id="e-langue">${langues.map((l) => `<option value="${l}"${l === langue ? ' selected' : ''}>${esc(LANGUES[l])}</option>`).join('')}
            <option disabled>Gouro (plus tard)</option></select></div>
          <div><label for="e-variete">Variété (norme ou dialecte)</label>
            <input id="e-variete" list="e-varietes" maxlength="80" value="${esc(c.variete)}">
            <datalist id="e-varietes"></datalist></div>
        </div>
        <label for="e-forme">Forme écrite, tons notés <span class="requis">obligatoire</span></label>
        <input id="e-forme" class="champ-langue champ-forme" maxlength="120" value="${esc(c.forme)}" autocomplete="off" spellcheck="false">
        <div class="grille-3">
          <div><label for="e-api">Transcription API</label>
            <input id="e-api" class="champ-langue" maxlength="160" value="${esc(c.api)}" spellcheck="false" placeholder="sans crochets"></div>
          <div><label for="e-tons">Schéma tonal <span class="requis">pour proposer</span></label>
            <input id="e-tons" maxlength="40" value="${esc(c.tons)}" placeholder="ex. : H-B" spellcheck="false"></div>
          <div><label for="e-pluriel">Pluriel</label>
            <input id="e-pluriel" class="champ-langue" maxlength="120" value="${esc(c.pluriel)}" spellcheck="false"></div>
        </div>
        <label for="e-categorie">Catégorie grammaticale <span class="requis">pour proposer</span></label>
        <select id="e-categorie">${options(CATEGORIES, c.categorie, 'Choisir…')}</select>
      </fieldset>

      <div id="e-sens">${(c.sens && c.sens.length ? c.sens : [{}]).map((s, i) => blocSens(s, i + 1)).join('')}</div>
      <button class="btn btn-petit btn-secondaire" id="e-ajouter-sens" type="button">+ Autre sens</button>

      <fieldset>
        <legend>Contexte</legend>
        <label for="e-note">Note culturelle (facultatif)</label>
        <textarea id="e-note" rows="3" maxlength="2000">${esc(c.noteCulturelle)}</textarea>
        <details class="choix-unites">
          <summary>Unités du programme où ce mot sera enseigné (${unitesChoisies.size} choisie${unitesChoisies.size > 1 ? 's' : ''})</summary>
          ${(programme.bandes || []).map((b) => `
            <div class="bande-unites"><p class="bande-nom">Bande ${b.numero} — ${esc(b.nom)}</p>
            ${b.unites.map((u) => `<label class="case-unite"><input type="checkbox" value="${esc(u.id)}"${unitesChoisies.has(u.id) ? ' checked' : ''}> <span>${esc(u.id)} · ${esc(u.titre)}</span></label>`).join('')}
            </div>`).join('')}
        </details>
      </fieldset>

      <fieldset>
        <legend>Source</legend>
        <div class="grille-2">
          <div><label for="e-source">Type de source <span class="requis">pour proposer</span></label>
            <select id="e-source">${options(SOURCES, f?.source?.type, 'Choisir…')}</select></div>
          <div><label for="e-reference">Référence</label>
            <input id="e-reference" maxlength="300" value="${esc(f?.source?.reference)}" placeholder="ouvrage et page, ou lieu et date d'enquête"></div>
        </div>
      </fieldset>

      <div class="barre-enregistrer">
        <button class="btn btn-primaire" type="submit" data-statut="brouillon">Enregistrer${id ? ' les modifications' : ' le brouillon'}</button>
      </div>
    </form>
    <div class="palette" id="palette" role="toolbar" aria-label="Caractères spéciaux" hidden>
      <span class="palette-groupe">${PALETTE_LETTRES.map((l) => `<button type="button" data-car="${l}">${l}</button>`).join('')}</span>
      <span class="palette-groupe palette-tons">${PALETTE_TONS.map(([d, nom]) => `<button type="button" data-car="${d}" title="Ton ${nom} (à taper après la voyelle)" aria-label="ton ${nom}">◌${d}</button>`).join('')}</span>
    </div>
  </section>`;

  const majVarietes = () => {
    $('#e-varietes').innerHTML = (VARIETES[$('#e-langue').value] || []).map((v) => `<option value="${esc(v)}">`).join('');
  };
  $('#e-langue').onchange = majVarietes; majVarietes();

  // Sens et exemples dynamiques.
  const zoneSens = $('#e-sens');
  const renumeroter = () => $$('[data-sens]', zoneSens).forEach((el, i) => { $('[data-num]', el).textContent = i + 1; });
  zoneSens.addEventListener('click', (ev) => {
    const t = ev.target;
    if (t.matches('[data-ajouter-exemple]')) t.closest('[data-sens]').querySelector('[data-exemples]').insertAdjacentHTML('beforeend', blocExemple());
    if (t.matches('[data-retirer-exemple]')) t.closest('[data-exemple]').remove();
    if (t.matches('[data-retirer-sens]')) {
      if ($$('[data-sens]', zoneSens).length === 1) return notifier('Une fiche garde au moins un sens.', 'erreur');
      t.closest('[data-sens]').remove(); renumeroter();
    }
  });
  $('#e-ajouter-sens').onclick = () => { zoneSens.insertAdjacentHTML('beforeend', blocSens({}, $$('[data-sens]', zoneSens).length + 1)); };

  // Palette de caractères : apparaît sous le champ « langue » actif.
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
    const n = $$('.case-unite input:checked').length;
    $('.choix-unites summary').textContent = `Unités du programme où ce mot sera enseigné (${n} choisie${n > 1 ? 's' : ''})`;
  }));

  $('#form-fiche').onsubmit = (ev) => {
    ev.preventDefault();
    const contenu = {
      variete: nfc($('#e-variete').value), forme: nfc($('#e-forme').value), api: nfc($('#e-api').value),
      tons: nfc($('#e-tons').value), categorie: $('#e-categorie').value, pluriel: nfc($('#e-pluriel').value),
      sens: $$('[data-sens]', zoneSens).map((el) => {
        const v = (k) => nfc($(`[data-s="${k}"]`, el).value);
        return {
          glossFr: v('glossFr'), glossEn: v('glossEn'), definition: v('definition'),
          champSemantique: v('champSemantique'), registre: $('[data-s="registre"]', el).value,
          exemples: $$('[data-exemple]', el).map((x) => {
            const w = (k) => nfc($(`[data-x="${k}"]`, x).value);
            return { texte: w('texte'), decoupage: w('decoupage'), glose: w('glose'), traductionFr: w('traductionFr') };
          }).filter((x) => x.texte || x.traductionFr),
        };
      }),
      noteCulturelle: nfc($('#e-note').value),
      unites: $$('.case-unite input:checked').map((cb) => cb.value),
    };
    const source = { type: $('#e-source').value, reference: nfc($('#e-reference').value) };
    if (!contenu.forme) { notifier('La forme écrite est obligatoire.', 'erreur'); $('#e-forme').focus(); return; }
    const exempleIncomplet = contenu.sens.some((s) => s.exemples.some((x) => !x.texte || !x.traductionFr));
    if (exempleIncomplet) { notifier('Chaque exemple doit avoir sa phrase en langue et sa traduction.', 'erreur'); return; }
    const langueChoisie = $('#e-langue').value;
    occupe(ev.submitter, async () => {
      if (id) {
        const statut = f.statut === 'a-revoir' ? 'a-revoir' : f.statut;
        await S.modifierFiche(id, { langue: langueChoisie, contenu, source, statut });
        notifier('Modifications enregistrées.', 'succes');
        aller(`#/fiche/${id}`);
      } else {
        const nouvel = await S.creerFiche({ type: 'entreeLexicale', langue: langueChoisie, contenu, source, statut: 'brouillon' },
          { email: etat.utilisateur.email, nom: etat.membre.nom });
        notifier('Brouillon enregistré. Ajoutez maintenant les voix.', 'succes');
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

// ---------------------------------------------------------------- Export pour le site public (administrateur)
const extension = (mime) => ({ 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a' }[mime] || 'webm');
const sansVides = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null && !(Array.isArray(v) && !v.length)));
const isoJour = (d) => (d ? new Date(d).toISOString().slice(0, 10) : undefined);
function enBase64(octets) {
  let s = '';
  for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(s);
}

async function vueExport() {
  vue.innerHTML = '<section class="page"><p class="chargement">Chargement…</p></section>';
  const valides = await S.listerFiches({ statut: 'valide' });
  vue.innerHTML = `
  <section class="page">
    <div class="tete-page"><div><p class="surtitre">Administration</p><h1>Publication sur le site</h1></div></div>
    <p class="aide">Seules les fiches <b>validées par un second membre</b> partent vers le site public.
    Les e-mails des membres ne sont jamais exportés : seuls les noms affichés le sont.</p>
    <div class="carte-formulaire">
      <p class="grand-chiffre">${valides.length}</p>
      <p>fiche${valides.length > 1 ? 's' : ''} validée${valides.length > 1 ? 's' : ''} prête${valides.length > 1 ? 's' : ''} à publier.</p>
      <button class="btn btn-primaire" id="x-go" type="button"${valides.length ? '' : ' disabled'}>Télécharger le fichier de publication</button>
      <p class="aide-champ">Le fichier se télécharge sur cet ordinateur. Claude l'intègre ensuite au site, puis le met en ligne.</p>
    </div>
  </section>`;
  $('#x-go').onclick = (ev) => occupe(ev.currentTarget, async () => {
    const fiches = []; const audios = {};
    for (const f of valides) {
      const c = f.contenu || {};
      const voix = await S.listerAudios(f.id);
      const enregistrements = [];
      for (const [i, a] of voix.entries()) {
        const fichier = `audio/${f.id}-${i + 1}.${extension(a.mime)}`;
        audios[`${f.langue}/${fichier}`] = enBase64(await S.octetsAudio(a));
        enregistrements.push(sansVides({ fichier, locuteur: a.locuteur, consentement: a.consentement === true, attribution: a.attribution }));
      }
      fiches.push(sansVides({
        id: f.id, langue: f.langue, variete: c.variete, forme: c.forme, api: c.api, tons: c.tons,
        categorie: c.categorie, pluriel: c.pluriel,
        sens: (c.sens || []).map((s) => sansVides({ ...s, exemples: (s.exemples || []).map(sansVides) })),
        noteCulturelle: c.noteCulturelle, enregistrements, unites: c.unites,
        tracabilite: sansVides({
          source: sansVides(f.source || {}), saisiPar: f.saisiParNom, dateSaisie: isoJour(f.creeLe),
          statut: 'valide', validePar: f.validateurNom, dateValidation: isoJour(f.valideLe),
        }),
      }));
    }
    const paquet = { format: 'mindewoo-publication', version: 1, exporteLe: new Date().toISOString(), fiches, audios };
    const url = URL.createObjectURL(new Blob([JSON.stringify(paquet)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `mindewoo-publication-${isoJour(new Date())}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    notifier('Fichier de publication téléchargé.', 'succes');
  });
}

// ---------------------------------------------------------------- Démarrage
if (MODE_APERCU) document.body.classList.add('mode-apercu');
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
