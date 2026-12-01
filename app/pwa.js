// MinDéWoo — application installable : enregistrement du service hors connexion et bouton « Installer ».

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => { /* le site marche aussi sans */ });
  });
}

const dejaInstallee = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
const estIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
let invitation = null;

// Remplit un emplacement <div data-installer> s'il existe sur la page.
function montrerBouton() {
  const zone = document.querySelector('[data-installer]');
  if (!zone || dejaInstallee()) return;
  if (invitation) {
    zone.innerHTML = `
      <button class="carte-installer" type="button">
        <img src="icones/icone-192.png" alt="" width="44" height="44">
        <span><b>Installer MinDéWoo</b><span>Sur l'écran d'accueil, utilisable même sans connexion</span></span>
      </button>`;
    zone.querySelector('button').onclick = async () => {
      invitation.prompt();
      await invitation.userChoice;
      invitation = null;
      zone.innerHTML = '';
    };
  } else if (estIOS()) {
    zone.innerHTML = `
      <div class="carte-installer">
        <img src="icones/icone-192.png" alt="" width="44" height="44">
        <span><b>Installer MinDéWoo</b><span>Touchez le bouton Partager, puis « Sur l'écran d'accueil ».</span></span>
      </div>`;
  }
}

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitation = e; montrerBouton(); });
window.addEventListener('appinstalled', () => { const z = document.querySelector('[data-installer]'); if (z) z.innerHTML = ''; });
document.addEventListener('DOMContentLoaded', montrerBouton);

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
