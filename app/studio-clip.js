// MinDéWoo — Fabrication d'un clip vidéo dans le navigateur (canvas + MediaRecorder), sans serveur.
// Fond : photos de l'utilisateur (lent zoom, fondu) ou pagne tissé animé aux couleurs MinDéWoo.
// Texte : titre au début, puis la ligne de paroles en cours (et sa traduction), au rythme de la chanson.

export const FORMATS = {
  vertical: { nom: 'Vertical (téléphone, réseaux)', l: 720, h: 1280 },
  horizontal: { nom: 'Horizontal (ordinateur, télévision)', l: 1280, h: 720 },
};

export function clipPossible() {
  const c = document.createElement('canvas');
  return !!(c.captureStream && window.MediaRecorder && (window.AudioContext || window.webkitAudioContext));
}

const couleur = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim() || '#171B2E';

// Répartit les lignes sur la durée quand l'utilisateur ne les a pas calées lui-même.
export function tempsReguliers(nbLignes, duree) {
  const debut = Math.min(3, duree * 0.08);
  const pas = (duree - debut) / Math.max(1, nbLignes);
  return Array.from({ length: nbLignes }, (_, i) => debut + i * pas);
}

function ligneEnCours(temps, t) {
  let i = -1;
  for (let k = 0; k < temps.length; k++) if (t >= temps[k]) i = k;
  return i;
}

// Coupe un texte pour qu'il tienne dans la largeur.
function couper(ctx, texte, largeur) {
  const mots = texte.split(/\s+/); const lignes = []; let l = '';
  for (const m of mots) {
    const essai = l ? `${l} ${m}` : m;
    if (ctx.measureText(essai).width > largeur && l) { lignes.push(l); l = m; } else l = essai;
  }
  if (l) lignes.push(l);
  return lignes;
}

function dessinerPagne(ctx, L, H, t, teintes) {
  ctx.fillStyle = teintes.encre; ctx.fillRect(0, 0, L, H);
  const bandes = 6; const ecart = Math.round(L * 0.012); const larg = (L - ecart * (bandes + 1)) / bandes;
  const motifs = [
    [[teintes.indigo, 44], [teintes.coton, 6], [teintes.delave, 18], [teintes.coton, 6]],
    [[teintes.coton, 12], [teintes.indigo, 48], [teintes.braise, 12], [teintes.indigo, 16]],
    [[teintes.delave, 28], [teintes.encre, 8], [teintes.coton, 6], [teintes.encre, 8]],
    [[teintes.indigo, 36], [teintes.or, 8], [teintes.indigo, 36], [teintes.coton, 6]],
    [[teintes.braise, 16], [teintes.indigo, 52], [teintes.coton, 6], [teintes.indigo, 30]],
    [[teintes.coton, 8], [teintes.delave, 32], [teintes.coton, 8], [teintes.indigo, 44]],
  ];
  const echelle = H / 640;
  motifs.forEach((motif, b) => {
    const x = ecart + b * (larg + ecart);
    const periode = motif.reduce((s, [, h]) => s + h, 0) * echelle;
    const decalage = ((t * (14 + b * 5) * (b % 2 ? 1 : -1)) % periode + periode) % periode; // bandes qui glissent doucement
    let y = -periode + decalage; let k = 0;
    while (y < H) {
      const [c, h] = motif[k % motif.length];
      ctx.fillStyle = c; ctx.fillRect(x, y, larg, h * echelle);
      y += h * echelle; k++;
    }
  });
  const voile = ctx.createLinearGradient(0, 0, 0, H);
  voile.addColorStop(0, 'rgba(23,27,46,0.15)'); voile.addColorStop(0.5, 'rgba(23,27,46,0.55)'); voile.addColorStop(1, 'rgba(23,27,46,0.8)');
  ctx.fillStyle = voile; ctx.fillRect(0, 0, L, H);
}

function dessinerPhoto(ctx, L, H, img, progres, alpha) {
  const zoom = 1.04 + progres * 0.08; // lent zoom
  const r = Math.max(L / img.width, H / img.height) * zoom;
  const w = img.width * r; const h = img.height * r;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, (L - w) / 2, (H - h) / 2 - progres * H * 0.03, w, h);
  ctx.globalAlpha = 1;
}

// Fabrique le clip en temps réel (durée = durée de la chanson). Renvoie { blob, type }.
export async function fabriquerClip({ canvas, audioBlob, lignes, traductions = [], temps, titre, langueTexte, images = [], format = 'vertical', mentionIa = '', surProgres }) {
  const { l: L, h: H } = FORMATS[format];
  canvas.width = L; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const actx = new (window.AudioContext || window.webkitAudioContext)();
  const tampon = await actx.decodeAudioData(await audioBlob.arrayBuffer());
  const duree = tampon.duration;
  const instants = temps && temps.length === lignes.length ? temps : tempsReguliers(lignes.length, duree);
  const teintes = {
    encre: couleur('--encre'), indigo: couleur('--indigo-tisse'), delave: couleur('--bleu-delave'),
    coton: couleur('--coton'), braise: couleur('--braise'), or: couleur('--or-parure'),
  };
  const policeTitre = getComputedStyle(document.documentElement).getPropertyValue('--police-titres').trim() || 'Georgia, serif';
  const policeTexte = getComputedStyle(document.documentElement).getPropertyValue('--police-texte').trim() || 'sans-serif';

  const dest = actx.createMediaStreamDestination();
  const source = actx.createBufferSource(); source.buffer = tampon;
  source.connect(dest); source.connect(actx.destination);
  const flux = canvas.captureStream(30);
  dest.stream.getAudioTracks().forEach((p) => flux.addTrack(p));
  // MP4 d'abord : lisible partout (WhatsApp, téléphones, télévisions) et avec sa durée ; WebM en secours.
  const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const type = types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  const rec = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 2500000 });
  const morceaux = [];
  rec.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
  const fini = new Promise((ok) => { rec.onstop = ok; });

  const marge = L * 0.08;
  function image(t) {
    // Fond
    if (images.length) {
      ctx.fillStyle = teintes.encre; ctx.fillRect(0, 0, L, H);
      const part = duree / images.length;
      const i = Math.min(images.length - 1, Math.floor(t / part));
      const local = (t - i * part) / part;
      dessinerPhoto(ctx, L, H, images[i], local, 1);
      if (local > 0.9 && i + 1 < images.length) dessinerPhoto(ctx, L, H, images[i + 1], 0, (local - 0.9) / 0.1); // fondu
      const voile = ctx.createLinearGradient(0, H * 0.35, 0, H);
      voile.addColorStop(0, 'rgba(23,27,46,0)'); voile.addColorStop(1, 'rgba(23,27,46,0.85)');
      ctx.fillStyle = voile; ctx.fillRect(0, 0, L, H);
    } else {
      dessinerPagne(ctx, L, H, t, teintes);
    }
    // Titre au début
    const k = ligneEnCours(instants, t);
    ctx.textAlign = 'center';
    if (k < 0 && titre) {
      ctx.fillStyle = teintes.coton; ctx.font = `700 ${Math.round(L * 0.075)}px ${policeTitre}`;
      couper(ctx, titre, L - marge * 2).forEach((ligne, n, tout) => ctx.fillText(ligne, L / 2, H / 2 + (n - (tout.length - 1) / 2) * L * 0.09));
      if (langueTexte) { ctx.font = `500 ${Math.round(L * 0.035)}px ${policeTexte}`; ctx.fillStyle = teintes.or; ctx.fillText(langueTexte, L / 2, H / 2 + L * 0.12); }
    }
    // Paroles en cours
    if (k >= 0) {
      const apparition = Math.min(1, (t - instants[k]) / 0.35);
      ctx.globalAlpha = apparition;
      ctx.fillStyle = teintes.coton; ctx.font = `700 ${Math.round(L * 0.062)}px ${policeTexte}`;
      const corps = couper(ctx, lignes[k], L - marge * 2);
      const base = H * (format === 'vertical' ? 0.7 : 0.66);
      corps.forEach((ligne, n) => ctx.fillText(ligne, L / 2, base + n * L * 0.075));
      if (traductions[k]) {
        ctx.font = `italic 400 ${Math.round(L * 0.038)}px ${policeTexte}`; ctx.fillStyle = teintes.or;
        couper(ctx, traductions[k], L - marge * 2).forEach((ligne, n) => ctx.fillText(ligne, L / 2, base + corps.length * L * 0.075 + L * 0.02 + n * L * 0.048));
      }
      ctx.globalAlpha = 1;
    }
    // Signature discrète
    ctx.textAlign = 'right'; ctx.font = `700 ${Math.round(L * 0.03)}px ${policeTitre}`;
    ctx.fillStyle = teintes.coton; ctx.globalAlpha = 0.85;
    ctx.fillText('MinDéWoo', L - marge * 0.6, H - marge * 0.5);
    if (mentionIa) { // ce qui vient de l'IA est signalé dans la vidéo elle-même
      ctx.textAlign = 'left'; ctx.font = `500 ${Math.round(L * 0.024)}px ${policeTexte}`;
      ctx.fillText(mentionIa, marge * 0.6, H - marge * 0.5);
    }
    ctx.globalAlpha = 1;
    // Barre de progression tissée en bas
    ctx.fillStyle = teintes.braise; ctx.fillRect(0, H - 6, L * (t / duree), 6);
  }

  image(0);
  rec.start(1000);
  const t0 = actx.currentTime + 0.1;
  source.start(t0);
  await new Promise((ok) => {
    const boucle = () => {
      const t = actx.currentTime - t0;
      if (t >= duree) { ok(); return; }
      image(Math.max(0, t));
      if (surProgres) surProgres(Math.max(0, t) / duree);
      requestAnimationFrame(boucle);
    };
    boucle();
  });
  image(duree);
  await new Promise((ok) => setTimeout(ok, 300));
  rec.stop();
  await fini;
  flux.getTracks().forEach((p) => p.stop());
  actx.close();
  const typeFinal = rec.mimeType || type || 'video/webm';
  return { blob: new Blob(morceaux, { type: typeFinal }), type: typeFinal };
}
