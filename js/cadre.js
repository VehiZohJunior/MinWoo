// MinDéWoo — Cadre commun du site public (menu, fil d'Ariane, bloc « Référence scientifique »).
// L'en-tête et le pied de page sont écrits dans chaque page par outils/cadre.py ; ce module les rend interactifs.

const NOMS_LANGUE = { dan: 'Yacouba (dan)', toura: 'Toura' };

/** Langue en cours : celle de l'adresse, sinon la dernière choisie sur cet appareil (même règle que app/donnees.js). */
export function langueCourante() {
  const p = new URLSearchParams(location.search).get('langue');
  if (NOMS_LANGUE[p]) return p;
  try { const l = localStorage.getItem('mindewoo-langue'); if (NOMS_LANGUE[l]) return l; } catch { /* navigation privée */ }
  return null;
}

function preparerMenu() {
  const bouton = document.querySelector('.site-menu-btn');
  const nav = document.getElementById('site-nav');
  if (!nav) return;
  const groupes = [...nav.querySelectorAll('.site-groupe-btn')];
  const fermerGroupes = (sauf) => groupes.forEach((b) => { if (b !== sauf) b.setAttribute('aria-expanded', 'false'); });

  bouton?.addEventListener('click', () => {
    const ouvert = nav.classList.toggle('ouvert');
    bouton.setAttribute('aria-expanded', String(ouvert));
  });
  for (const b of groupes) {
    b.addEventListener('click', () => {
      const ouvrir = b.getAttribute('aria-expanded') !== 'true';
      fermerGroupes(b);
      b.setAttribute('aria-expanded', String(ouvrir));
    });
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.site-groupe') && window.matchMedia('(min-width: 1000px)').matches) fermerGroupes();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const ouvert = groupes.find((b) => b.getAttribute('aria-expanded') === 'true');
    fermerGroupes();
    if (ouvert) ouvert.focus();
    else if (nav.classList.contains('ouvert')) { nav.classList.remove('ouvert'); bouton?.setAttribute('aria-expanded', 'false'); bouton?.focus(); }
  });

  // Pages d'une langue : garder la langue choisie dans les liens du menu.
  const langue = langueCourante();
  if (langue) {
    for (const a of document.querySelectorAll('a[data-cadre-l]')) {
      const u = new URL(a.href);
      u.searchParams.set('langue', langue);
      a.href = u.href;
    }
  }

  // Page en cours : marquée dans le menu, et son groupe mis en valeur.
  const chemin = (p) => p.replace(/index\.html$/, '');
  const langueIci = new URLSearchParams(location.search).get('langue');
  for (const a of nav.querySelectorAll('.site-liens a, a.site-direct')) {
    const u = new URL(a.href);
    if (u.hash || u.origin !== location.origin || chemin(u.pathname) !== chemin(location.pathname)) continue;
    if (!a.hasAttribute('data-cadre-l') && u.searchParams.has('langue') && u.searchParams.get('langue') !== langueIci) continue;
    a.setAttribute('aria-current', 'page');
    a.closest('.site-groupe')?.classList.add('actif');
    break;
  }

  // Fil d'Ariane : nom et lien de la langue en cours.
  for (const a of document.querySelectorAll('[data-cadre-langue]')) {
    const l = langue || 'dan';
    a.textContent = NOMS_LANGUE[l];
    const u = new URL(a.href);
    u.searchParams.set('langue', l);
    a.href = u.href;
  }
}

const dateFr = (d) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const echapper = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Bloc « Référence scientifique » en bas d'une page de contenu.
 * @param {object} o
 * @param {string} o.titre       titre de la page tel qu'il sera cité
 * @param {string} o.statut      état des données, en clair
 * @param {boolean} [o.valide]   vrai si le contenu affiché a reçu le visa du comité
 * @param {string[]} o.sources   sources (texte ; HTML simple autorisé, déjà sûr)
 * @param {string} [o.validation] comment le contenu est vérifié
 * @param {string} [o.maj]       date de mise à jour du contenu
 */
export function referenceScientifique(o) {
  const main = document.querySelector('main');
  if (!main) return;
  const url = location.href.split('#')[0];
  const citation = `Comité scientifique de MinDéWoo. ${new Date().getFullYear()}. « ${o.titre} ». MinDéWoo : langues mandé-sud de Côte d'Ivoire. ${url} (consulté le ${dateFr(new Date())}).`;
  let bloc = document.getElementById('site-ref');
  if (!bloc) { bloc = document.createElement('aside'); bloc.id = 'site-ref'; bloc.className = 'site-ref'; main.append(bloc); }
  bloc.setAttribute('aria-labelledby', 'site-ref-titre');
  bloc.innerHTML = `
    <details class="site-ref-pli"><summary class="site-ref-tete"><h2 class="site-ref-titre" id="site-ref-titre">Référence scientifique</h2><span class="site-ref-statut">${echapper(o.statut)}</span></summary>
    <dl>
      <div class="ligne"><dt>Statut</dt><dd><span class="statut${o.valide ? ' valide' : ''}">${echapper(o.statut)}</span></dd></div>
      <div class="ligne"><dt>Sources</dt><dd><ul>${o.sources.map((s) => `<li>${s}</li>`).join('')}</ul></dd></div>
      <div class="ligne"><dt>Validation</dt><dd>${o.validation || 'Toute donnée en langue est saisie par un membre du comité scientifique, puis vérifiée par un second membre avant publication. <a href="../comite-scientifique.html#validation">Méthode</a>'}</dd></div>
      <div class="ligne"><dt>Mise à jour</dt><dd>${echapper(o.maj || '2 décembre 2026')}</dd></div>
      <div class="ligne"><dt>Citer cette page</dt><dd><span class="citation" id="site-citation">${echapper(citation)}</span>
        <button class="copier" type="button" id="site-copier">Copier la référence</button></dd></div>
    </dl></details>`;
  addEventListener('beforeprint', () => { bloc.querySelector('details').open = true; });
  document.getElementById('site-copier').addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText(citation); e.target.textContent = 'Référence copiée'; }
    catch { e.target.textContent = 'Sélectionnez le texte pour le copier'; }
  });
}

/**
 * Pages de contenu : chaque grande partie (titre h2) devient un pli. Seuls les grands titres sont visibles ;
 * le texte s'ouvre d'un clic. Un lien vers une partie (#ancre) l'ouvre ; l'impression ouvre tout.
 */
function plierSections() {
  const main = document.querySelector('main.prose');
  if (!main) return;
  const titres = [...main.children].filter((e) => e.tagName === 'H2');
  if (titres.length < 2) return;
  for (const h2 of titres) {
    const suite = [];
    for (let e = h2.nextElementSibling; e && e.tagName !== 'H2' && !e.matches('.site-ref'); e = e.nextElementSibling) suite.push(e);
    const pli = document.createElement('details');
    pli.className = 'pli';
    const resume = document.createElement('summary');
    const corps = document.createElement('div');
    corps.className = 'pli-corps';
    h2.before(pli);
    resume.append(h2);
    corps.append(...suite);
    pli.append(resume, corps);
  }
  main.classList.add('plie');

  const plis = [...main.querySelectorAll('details.pli')];
  const outils = document.createElement('div');
  outils.className = 'outils-plis';
  const bouton = document.createElement('button');
  bouton.type = 'button';
  const majBouton = () => { bouton.textContent = plis.every((d) => d.open) ? 'Tout replier' : 'Tout déplier'; };
  bouton.addEventListener('click', () => { const ouvrir = !plis.every((d) => d.open); plis.forEach((d) => { d.open = ouvrir; }); majBouton(); });
  plis.forEach((d) => d.addEventListener('toggle', majBouton));
  majBouton();
  outils.append(bouton);
  plis[0].before(outils);

  const ouvrirCible = (hash, defiler) => {
    const id = decodeURIComponent((hash || '').slice(1));
    const cible = id && document.getElementById(id);
    const pli = cible && cible.closest('details.pli');
    if (!pli) return;
    pli.open = true;
    if (defiler) requestAnimationFrame(() => cible.scrollIntoView());
  };
  ouvrirCible(location.hash, true);
  addEventListener('hashchange', () => ouvrirCible(location.hash, true));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="#"]');
    if (!a) return;
    const u = new URL(a.href);
    if (u.pathname === location.pathname && u.hash) ouvrirCible(u.hash, false);
  });
  addEventListener('beforeprint', () => plis.forEach((d) => { d.open = true; }));
}

// Anti-spam : l'adresse e-mail n'est jamais écrite en clair dans les pages.
// Les liens portent data-courriel="nom|domaine" (et data-sujet) ; elle est assemblée ici, dans le navigateur.
function activerCourriels() {
  const adresse = (v) => v.split('|').join('@');
  document.querySelectorAll('a[data-courriel]').forEach((a) => {
    a.href = 'mailto:' + adresse(a.dataset.courriel) + (a.dataset.sujet ? '?subject=' + a.dataset.sujet : '');
    // Un lien « mailto: » ne fait rien sur un ordinateur sans application e-mail configurée :
    // on ouvre plutôt une fenêtre qui propose Gmail, l'application e-mail, ou de copier l'adresse.
    a.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      fenetreCourriel(adresse(a.dataset.courriel), a.dataset.sujet || '', a.dataset.consigne || '');
    });
  });
  document.querySelectorAll('[data-courriel-texte]').forEach((s) => { s.textContent = adresse(s.dataset.courrielTexte); });
}

function fenetreCourriel(mail, sujet, consigne) {
  document.querySelector('.fenetre-courriel')?.remove();
  const d = document.createElement('dialog');
  d.className = 'fenetre-courriel';
  d.setAttribute('aria-labelledby', 'fenetre-courriel-titre');
  const gmail = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(mail) + (sujet ? '&su=' + sujet : '');
  const appli = 'mailto:' + mail + (sujet ? '?subject=' + sujet : '');
  d.innerHTML = `<h2 id="fenetre-courriel-titre">Écrire à MinDéWoo</h2>
    ${consigne ? `<p>${echapper(consigne)}</p>` : ''}
    <p class="fenetre-courriel-adresse"><span>${echapper(mail)}</span>
      <button type="button" class="btn btn-secondaire" data-action="copier">Copier l'adresse</button></p>
    <div class="fenetre-courriel-choix">
      <a class="btn btn-primaire" href="${echapper(gmail)}" target="_blank" rel="noopener">Écrire avec Gmail</a>
      <a class="btn btn-secondaire" href="${echapper(appli)}">Ouvrir mon application e-mail</a>
    </div>
    <button type="button" class="fenetre-courriel-fermer" data-action="fermer" aria-label="Fermer">×</button>`;
  d.addEventListener('click', async (e) => {
    if (e.target === d) { d.close(); return; }
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'fermer') d.close();
    if (action === 'copier') {
      const btn = e.target.closest('button');
      try { await navigator.clipboard.writeText(mail); btn.textContent = 'Adresse copiée'; }
      catch { getSelection().selectAllChildren(d.querySelector('.fenetre-courriel-adresse span')); btn.textContent = 'Copiez avec Ctrl + C'; }
    }
  });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

// Mesure d'audience : Cloudflare Web Analytics (gratuit, sans cookie, sans donnée personnelle).
// Le script n'est chargé qu'après un « Accepter » ; le choix reste sur l'appareil.
// Tant que JETON_AUDIENCE est vide, rien n'est chargé et aucun bandeau n'apparaît.
const JETON_AUDIENCE = '';
const CLE_AUDIENCE = 'mindewoo-mesure-audience';

function lireChoixAudience() {
  try { return localStorage.getItem(CLE_AUDIENCE); } catch { return null; }
}

function chargerMesure() {
  if (document.querySelector('script[src*="cloudflareinsights"]')) return;
  const s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js?token=' + encodeURIComponent(JETON_AUDIENCE) + '&spa=false';
  document.body.append(s);
}

function bandeauAudience() {
  if (document.querySelector('.bandeau-audience')) return;
  const lien = document.querySelector('.site-pied a[href$="confidentialite.html"]');
  const politique = (lien ? lien.getAttribute('href') : 'confidentialite.html') + '#mesure';
  const b = document.createElement('section');
  b.className = 'bandeau-audience';
  b.setAttribute('aria-label', "Mesure d'audience");
  b.innerHTML = `<p><b>Compter les visites, sans vous suivre.</b> Avec votre accord, MinDéWoo compte les pages vues
    avec Cloudflare Web Analytics : sans cookie et sans donnée personnelle. <a href="${politique}">En savoir plus</a></p>
    <div class="bandeau-audience-choix"><button type="button" class="btn btn-secondaire" data-choix="non">Refuser</button>
    <button type="button" class="btn btn-secondaire" data-choix="oui">Accepter</button></div>`;
  b.addEventListener('click', (e) => {
    const choix = e.target.closest('[data-choix]')?.dataset.choix;
    if (!choix) return;
    try { localStorage.setItem(CLE_AUDIENCE, choix); } catch { /* navigation privée : on ne retient pas */ }
    if (choix === 'oui') chargerMesure();
    b.remove();
  });
  document.body.append(b);
}

function mesureAudience() {
  if (!JETON_AUDIENCE) return;
  document.querySelectorAll('[data-reglage-audience]').forEach((btn) => {
    btn.hidden = false;
    btn.closest('[data-reglage-audience-li]')?.removeAttribute('hidden');
    btn.addEventListener('click', bandeauAudience);
  });
  const choix = lireChoixAudience();
  if (choix === 'oui') chargerMesure();
  else if (choix !== 'non') bandeauAudience();
}

preparerMenu();
plierSections();
activerCourriels();
mesureAudience();
