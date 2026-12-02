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
  for (const a of nav.querySelectorAll('.site-liens a')) {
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
    <div class="site-ref-tete"><h2 class="site-ref-titre" id="site-ref-titre">Référence scientifique</h2></div>
    <dl>
      <div class="ligne"><dt>Statut</dt><dd><span class="statut${o.valide ? ' valide' : ''}">${echapper(o.statut)}</span></dd></div>
      <div class="ligne"><dt>Sources</dt><dd><ul>${o.sources.map((s) => `<li>${s}</li>`).join('')}</ul></dd></div>
      <div class="ligne"><dt>Validation</dt><dd>${o.validation || 'Toute donnée en langue est saisie par un membre du comité scientifique, puis vérifiée par un second membre avant publication. <a href="../fondements.html">Méthode</a>'}</dd></div>
      <div class="ligne"><dt>Mise à jour</dt><dd>${echapper(o.maj || '2 décembre 2026')}</dd></div>
      <div class="ligne"><dt>Citer cette page</dt><dd><span class="citation" id="site-citation">${echapper(citation)}</span>
        <button class="copier" type="button" id="site-copier">Copier la référence</button></dd></div>
    </dl>`;
  document.getElementById('site-copier').addEventListener('click', async (e) => {
    try { await navigator.clipboard.writeText(citation); e.target.textContent = 'Référence copiée'; }
    catch { e.target.textContent = 'Sélectionnez le texte pour le copier'; }
  });
}

preparerMenu();
