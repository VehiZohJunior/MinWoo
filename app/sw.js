// N’DéWoo — service hors connexion (service worker) de l'application.
// - Écrans, styles et programme : gardés dès l'installation.
// - Contenus validés (lexique…) : réseau d'abord, copie gardée si pas de connexion.
// - Voix : gardées dès la première écoute (ou avec « Garder les voix sur ce téléphone »).
// À CHAQUE MISE EN LIGNE qui modifie un fichier de app/ ou css/, augmenter VERSION.

const VERSION = 'v33';
const COQUILLE = `mindewoo-coquille-${VERSION}`;
const CONTENUS = 'mindewoo-contenus';
const VOIX = 'mindewoo-voix';
const POLICES = 'mindewoo-polices';

const FICHIERS_COQUILLE = [
  './', 'index.html', 'langue.html', 'histoire.html', 'carte.html', 'librairie.html', 'conversation.html', 'musique.html', 'cinema.html', 'parcours.html', 'exercice.html', 'reussite.html', 'profil.html', 'programme.html', 'lexique.html', 'alphabet.html', 'parler-ia.html', 'messagerie.html',
  'donnees.js', 'alphabets.js', 'pwa.js', 'studio-rythme.js', 'studio-clip.js', 'studio-film.js', 'ia.js', 'manifest.webmanifest',
  'icones/icone-192.png', 'icones/icone-512.png', 'icones/apple-touch-icon.png', 'icones/favicon-48.png',
  '../css/tokens.css', '../css/patterns.css', '../css/components.css', '../css/cadre.css', '../js/cadre.js',
  '../content/curriculum/programme.json', '../content/geo/tonkpi.geojson',
  '../images/fond-cascade-800.webp', '../images/fond-foret-800.webp', '../images/fond-passerelle-800.webp', '../images/fond-nimba-800.webp', '../images/fond-biankouma-800.webp',
  '../images/fond-dent-ciel-800.webp', '../images/fond-lac-800.webp', '../images/fond-bassin-800.webp', '../images/fond-chute-800.webp', '../images/fond-rochers-800.webp', '../images/fond-dent-foret-800.webp', '../images/fond-vue-man-800.webp', '../images/fond-zouan-800.webp',
];

self.addEventListener('install', (ev) => {
  // cache: 'reload' : toujours la version fraîche du serveur, jamais une copie périmée du navigateur.
  ev.waitUntil(caches.open(COQUILLE)
    .then((c) => c.addAll(FICHIERS_COQUILLE.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    for (const nom of await caches.keys()) {
      if (nom.startsWith('mindewoo-coquille-') && nom !== COQUILLE) await caches.delete(nom);
    }
    await self.clients.claim();
  })());
});

// Répond à une demande partielle (Range) à partir d'une réponse complète gardée : Safari l'exige pour l'audio.
async function partielle(requete, reponse) {
  const plage = requete.headers.get('range');
  if (!plage) return reponse;
  const donnees = await reponse.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(plage) || [];
  const debut = m[1] ? Number(m[1]) : 0;
  const fin = m[2] ? Math.min(Number(m[2]), donnees.byteLength - 1) : donnees.byteLength - 1;
  return new Response(donnees.slice(debut, fin + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': reponse.headers.get('Content-Type') || 'audio/webm',
      'Content-Range': `bytes ${debut}-${fin}/${donnees.byteLength}`,
      'Content-Length': String(fin - debut + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function voix(requete) {
  const url = requete.url.split('#')[0];
  const cache = await caches.open(VOIX);
  let reponse = await cache.match(url);
  if (!reponse) {
    reponse = await fetch(url); // demande complète, sans Range, pour pouvoir la garder
    if (reponse.ok) await cache.put(url, reponse.clone());
    else return reponse;
  }
  return partielle(requete, reponse);
}

async function reseauDabord(requete, nomCache) {
  const cache = await caches.open(nomCache);
  try {
    const reponse = await fetch(requete);
    if (reponse.ok) cache.put(requete.url.split('?')[0], reponse.clone());
    return reponse;
  } catch {
    const garde = await cache.match(requete.url.split('?')[0]) || await caches.match(requete, { ignoreSearch: true });
    if (garde) return garde;
    throw new Error('hors connexion');
  }
}

async function cacheDabord(requete, nomCache) {
  const cache = await caches.open(nomCache);
  const garde = await cache.match(requete);
  const frais = fetch(requete).then((r) => { if (r.ok || r.type === 'opaque') cache.put(requete, r.clone()); return r; }).catch(() => null);
  return garde || (await frais) || Response.error();
}

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    ev.respondWith(cacheDabord(req, POLICES));
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (/\/content\/[^/]+\/audio\//.test(url.pathname)) {
    ev.respondWith(voix(req));
    return;
  }
  if (url.pathname.includes('/content/')) {
    ev.respondWith(reseauDabord(req, CONTENUS));
    return;
  }
  // Écrans et fichiers de l'application : réseau d'abord (toujours la dernière version), copie si hors connexion.
  ev.respondWith(reseauDabord(req, COQUILLE).catch(async () =>
    (req.mode === 'navigate' ? caches.match('index.html', { ignoreSearch: true }) : Response.error())));
});
