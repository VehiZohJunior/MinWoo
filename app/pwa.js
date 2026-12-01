// MinDéWoo — application installable : enregistrement du service hors connexion et aide à l'installation.
//
// Deux façons d'installer :
//  1. « Installer » (Chrome) : Chrome fabrique une vraie appli en passant par Google Play. Rapide en
//     général, mais peut rester bloqué selon le téléphone ou la connexion : ce n'est pas MinDéWoo qui décide.
//  2. « Ajouter à l'écran d'accueil » : instantané, marche avec toute connexion (et même hors connexion),
//     car rien n'est téléchargé : le téléphone pose simplement l'icône. Toujours proposé en secours.

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => { /* le site marche aussi sans */ });
  });
}

const dejaInstallee = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const ua = navigator.userAgent;
const estIOS = () => /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
const estSamsung = () => /samsungbrowser/i.test(ua);
const estAppIntegree = () => /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(ua);
let invitation = null;

// Consignes pas à pas pour la méthode instantanée, selon le navigateur.
function consignes() {
  if (estIOS()) {
    return `<ol>
      <li>Ouvrez cette page dans <b>Safari</b>.</li>
      <li>Touchez le bouton <b>Partager</b> (le carré avec une flèche vers le haut).</li>
      <li>Touchez <b>« Sur l'écran d'accueil »</b>, puis <b>« Ajouter »</b>.</li>
    </ol>`;
  }
  if (estSamsung()) {
    return `<ol>
      <li>Touchez le menu <b>☰</b> en bas à droite.</li>
      <li>Touchez <b>« Ajouter page à »</b>, puis <b>« Écran d'accueil »</b>.</li>
      <li>Confirmez avec <b>« Ajouter »</b>.</li>
    </ol>`;
  }
  return `<ol>
    ${estAppIntegree() ? '<li>Si une croix ✕ apparaît en haut à gauche, touchez d\'abord <b>⋮</b> puis <b>« Ouvrir dans Chrome »</b>.</li>' : ''}
    <li>Dans Chrome, touchez les trois points <b>⋮</b> en haut à droite.</li>
    <li>Touchez <b>« Ajouter à l'écran d'accueil »</b>.</li>
    <li>Si Chrome propose deux choix, prenez <b>« Créer un raccourci »</b> : c'est instantané. Confirmez avec <b>« Ajouter »</b>.</li>
  </ol>`;
}

const icone = '<img src="icones/icone-192.png" alt="" width="44" height="44">';

// Les consignes de la méthode instantanée sont TOUJOURS affichées (rien à déplier).
// Le bouton « Installation automatique » de Chrome n'est qu'un bonus : s'il ne répond pas
// (par exemple après une installation restée bloquée), les consignes restent là.
function dessiner(zone) {
  zone.innerHTML = `
    <div class="carte-installer carte-installer-ouverte">
      <div class="installer-tete">${icone}
        <span><b>Installer MinDéWoo sur ce téléphone</b><span>Instantané, avec toute connexion. Ensuite, l'application marche même sans réseau.</span></span>
      </div>
      ${consignes()}
      ${invitation ? '<button class="btn btn-secondaire installer-auto" type="button">Ou : installation automatique par Chrome</button><p class="installer-note" hidden></p>' : ''}
    </div>`;
  const bouton = zone.querySelector('.installer-auto');
  if (!bouton) return;
  bouton.onclick = () => {
    const note = zone.querySelector('.installer-note');
    const inv = invitation;
    bouton.disabled = true;
    note.hidden = false;
    note.textContent = "Demande envoyée à Chrome. Si rien ne se passe, suivez simplement les étapes ci-dessus : c'est le même résultat.";
    if (!inv) return;
    try { inv.prompt(); } catch { /* Chrome a refusé : les étapes ci-dessus suffisent */ }
    inv.userChoice.then(({ outcome }) => {
      invitation = null;
      if (outcome === 'accepted') note.textContent = "Chrome prépare l'application. Si l'icône n'apparaît pas d'ici une minute, suivez les étapes ci-dessus.";
      else { bouton.disabled = false; note.textContent = "Installation annulée. Les étapes ci-dessus fonctionnent aussi."; }
    }).catch(() => {});
  };
}

function montrer() {
  const zone = document.querySelector('[data-installer]');
  if (!zone || dejaInstallee()) return;
  // Sur ordinateur sans écran tactile, on ne propose l'installation que si le navigateur la permet.
  if (!invitation && !estIOS() && !('ontouchstart' in window)) return;
  dessiner(zone);
}

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitation = e; montrer(); });
window.addEventListener('appinstalled', () => {
  const z = document.querySelector('[data-installer]');
  if (z) z.innerHTML = '<div class="carte-installer">' + icone + '<span><b>MinDéWoo est installée</b><span>Retrouvez l\'icône sur l\'écran d\'accueil.</span></span></div>';
});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montrer); else montrer();

// Garde toutes les voix d'une liste sur l'appareil (le service hors connexion les met de côté à chaque lecture).
export async function garderVoix(urls, progres) {
  let faites = 0;
  for (const url of urls) {
    try { await fetch(url); } catch { /* on continue */ }
    faites++;
    if (progres) progres(faites, urls.length);
  }
  return faites;
}
