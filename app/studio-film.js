// MinDéWoo — Atelier cinéma : stockage local des voix et photos, et fabrication du film (canvas + MediaRecorder).
// Rien n'est envoyé : voix et photos restent dans le navigateur (IndexedDB), le film est fabriqué sur l'appareil.

// ---------------------------------------------------------------- Boîte locale (IndexedDB) pour les fichiers
const BASE = 'mindewoo-cinema';
function ouvrir() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('fichiers');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}
async function operation(mode, faire) {
  const db = await ouvrir();
  return new Promise((ok, ko) => {
    const tx = db.transaction('fichiers', mode);
    const req = faire(tx.objectStore('fichiers'));
    tx.oncomplete = () => { ok(req && req.result); db.close(); };
    tx.onerror = () => { ko(tx.error); db.close(); };
  });
}
export const boite = {
  lire: (cle) => operation('readonly', (s) => s.get(cle)).catch(() => null),
  ecrire: (cle, blob) => operation('readwrite', (s) => s.put(blob, cle)).catch(() => null),
  effacer: (cle) => operation('readwrite', (s) => s.delete(cle)).catch(() => null),
};

// ---------------------------------------------------------------- Fabrication du film
export const FORMATS_FILM = {
  horizontal: { nom: 'Horizontal (écran, télévision)', l: 1280, h: 720 },
  vertical: { nom: 'Vertical (téléphone, réseaux)', l: 720, h: 1280 },
};
export const DECORS = {
  nuit: { nom: 'Nuit (indigo)', fond: '--encre', bande: '--indigo-tisse' },
  terre: { nom: 'Terre (braise)', fond: '--braise-sombre', bande: '--braise' },
  matin: { nom: 'Matin (coton)', fond: '--raphia', bande: '--ivoire-cauris' },
  fete: { nom: 'Fête (or)', fond: '--indigo-tisse', bande: '--or-parure' },
};
export const COULEURS_PERSO = ['--braise', '--or-parure', '--bleu-delave', '--ivoire-cauris', '--corail-alerte'];
const coul = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim() || '#171B2E';
const PAUSE = 0.5; // silence entre deux répliques (secondes)
export const dureeSansVoix = (texte) => Math.max(2.5, Math.min(8, (texte || '').length * 0.07));

function couper(ctx, texte, largeur) {
  const mots = String(texte || '').split(/\s+/); const lignes = []; let l = '';
  for (const m of mots) { const e = l ? `${l} ${m}` : m; if (ctx.measureText(e).width > largeur && l) { lignes.push(l); l = m; } else l = e; }
  if (l) lignes.push(l);
  return lignes;
}

// plans : [{ decor, photo (ImageBitmap|null), lieu, repliques: [{ perso, texte, traduction, voix (Blob|null) }] }]
export async function fabriquerFilm({ canvas, titre, sousTitre, plans, personnages, format = 'horizontal', credits = [], surProgres }) {
  const { l: L, h: H } = FORMATS_FILM[format];
  canvas.width = L; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const actx = new (window.AudioContext || window.webkitAudioContext)();
  const dest = actx.createMediaStreamDestination();
  const policeTitre = coul('--police-titres') || 'Georgia, serif';
  const policeTexte = coul('--police-texte') || 'sans-serif';

  // Ligne du temps : générique (3 s), puis chaque réplique (durée de la voix ou durée de lecture), puis fin (4 s).
  const DEBUT = 3; const FIN = 4;
  const morceaux = []; let t = DEBUT;
  for (const [p, plan] of plans.entries()) {
    const reps = plan.repliques.length ? plan.repliques : [{ texte: '', traduction: '', voix: null, perso: -1 }];
    for (const rep of reps) {
      let tampon = null;
      if (rep.voix) { try { tampon = await actx.decodeAudioData(await rep.voix.arrayBuffer()); } catch { tampon = null; } }
      const d = tampon ? tampon.duration : dureeSansVoix(rep.texte);
      morceaux.push({ plan: p, rep, debut: t, fin: t + d, tampon });
      t += d + PAUSE;
    }
  }
  const total = t + FIN;
  const debutPlan = plans.map((_, p) => morceaux.find((m) => m.plan === p).debut);
  const finPlan = plans.map((_, p) => [...morceaux].reverse().find((m) => m.plan === p).fin + PAUSE);

  const flux = canvas.captureStream(30);
  dest.stream.getAudioTracks().forEach((piste) => flux.addTrack(piste));
  // MP4 d'abord : lisible partout (WhatsApp, téléphones, télévisions) et avec sa durée ; WebM en secours.
  const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const type = types.find((x) => MediaRecorder.isTypeSupported(x)) || '';
  const rec = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 2500000 });
  const bouts = []; rec.ondataavailable = (e) => { if (e.data.size) bouts.push(e.data); };
  const fini = new Promise((ok) => { rec.onstop = ok; });

  const marge = Math.min(L, H) * 0.07;
  const texteCentre = (texte, y, taille, police, couleur, poids = 700) => {
    ctx.font = `${poids} ${taille}px ${police}`; ctx.fillStyle = couleur; ctx.textAlign = 'center';
    couper(ctx, texte, L - marge * 2).forEach((ligne, n) => ctx.fillText(ligne, L / 2, y + n * taille * 1.2));
  };
  function decor(plan, local) {
    const d = DECORS[plan.decor] || DECORS.nuit;
    if (plan.photo) {
      ctx.fillStyle = coul('--encre'); ctx.fillRect(0, 0, L, H);
      const zoom = 1.04 + local * 0.06;
      const r = Math.max(L / plan.photo.width, H / plan.photo.height) * zoom;
      ctx.drawImage(plan.photo, (L - plan.photo.width * r) / 2, (H - plan.photo.height * r) / 2, plan.photo.width * r, plan.photo.height * r);
    } else {
      ctx.fillStyle = coul(d.fond); ctx.fillRect(0, 0, L, H);
      const n = 7; const w = L / n;
      for (let i = 0; i < n; i++) { // bandes tissées verticales, un peu de relief
        ctx.globalAlpha = i % 2 ? 0.18 : 0.08; ctx.fillStyle = coul(d.bande);
        ctx.fillRect(i * w + w * 0.1, 0, w * 0.8, H);
      }
      ctx.globalAlpha = 1;
    }
    const voile = ctx.createLinearGradient(0, H * 0.45, 0, H);
    voile.addColorStop(0, 'rgba(23,27,46,0)'); voile.addColorStop(1, 'rgba(23,27,46,0.88)');
    ctx.fillStyle = voile; ctx.fillRect(0, 0, L, H);
  }
  function image(temps) {
    ctx.textAlign = 'center';
    if (temps < DEBUT) { // générique de début
      ctx.fillStyle = coul('--encre'); ctx.fillRect(0, 0, L, H);
      ctx.globalAlpha = Math.min(1, temps / 0.8);
      texteCentre(titre || 'Mon film', H * 0.45, Math.round(Math.min(L, H) * 0.09), policeTitre, coul('--coton'));
      texteCentre(sousTitre || '', H * 0.45 + Math.min(L, H) * 0.12, Math.round(Math.min(L, H) * 0.04), policeTexte, coul('--or-parure'), 500);
      ctx.globalAlpha = 1;
      return;
    }
    if (temps >= total - FIN) { // générique de fin
      ctx.fillStyle = coul('--encre'); ctx.fillRect(0, 0, L, H);
      const a = Math.min(1, (temps - (total - FIN)) / 0.8); ctx.globalAlpha = a;
      texteCentre('Fin', H * 0.3, Math.round(Math.min(L, H) * 0.08), policeTitre, coul('--coton'));
      credits.forEach((c, i) => texteCentre(c, H * 0.45 + i * Math.min(L, H) * 0.055, Math.round(Math.min(L, H) * 0.034), policeTexte, coul('--ivoire-cauris'), 500));
      texteCentre('Réalisé avec MinDéWoo', H * 0.9, Math.round(Math.min(L, H) * 0.03), policeTitre, coul('--or-parure'));
      ctx.globalAlpha = 1;
      return;
    }
    let p = 0; for (let k = 0; k < plans.length; k++) if (temps >= debutPlan[k]) p = k;
    const local = Math.min(1, Math.max(0, (temps - debutPlan[p]) / Math.max(0.1, finPlan[p] - debutPlan[p])));
    decor(plans[p], local);
    // Lieu de la scène, au début du plan
    if (plans[p].lieu && temps - debutPlan[p] < 2.5) {
      ctx.globalAlpha = Math.max(0, 1 - (temps - debutPlan[p] - 1.8) / 0.7);
      ctx.font = `600 ${Math.round(Math.min(L, H) * 0.035)}px ${policeTexte}`; ctx.fillStyle = coul('--coton'); ctx.textAlign = 'left';
      ctx.fillText(plans[p].lieu, marge, marge + Math.min(L, H) * 0.035);
      ctx.globalAlpha = 1; ctx.textAlign = 'center';
    }
    // Réplique en cours : nom du personnage, réplique en langue, traduction
    const m = morceaux.find((x) => temps >= x.debut && temps < x.fin + PAUSE * 0.6);
    if (m && m.rep.texte) {
      const perso = personnages[m.rep.perso];
      const taille = Math.round(Math.min(L, H) * 0.05);
      const lignesL = (() => { ctx.font = `700 ${taille}px ${policeTexte}`; return couper(ctx, m.rep.texte, L - marge * 2); })();
      const lignesT = m.rep.traduction ? (() => { ctx.font = `italic 400 ${Math.round(taille * 0.7)}px ${policeTexte}`; return couper(ctx, m.rep.traduction, L - marge * 2); })() : [];
      let y = H - marge - (lignesL.length * taille * 1.2) - (lignesT.length * taille * 0.85) - taille * 0.2;
      if (perso) { ctx.font = `700 ${Math.round(taille * 0.62)}px ${policeTexte}`; ctx.fillStyle = coul(perso.couleur); ctx.fillText(perso.nom.toUpperCase(), L / 2, y); y += taille * 1.1; }
      ctx.font = `700 ${taille}px ${policeTexte}`; ctx.fillStyle = coul('--coton');
      lignesL.forEach((ligne) => { ctx.fillText(ligne, L / 2, y); y += taille * 1.2; });
      ctx.font = `italic 400 ${Math.round(taille * 0.7)}px ${policeTexte}`; ctx.fillStyle = coul('--or-parure');
      lignesT.forEach((ligne) => { ctx.fillText(ligne, L / 2, y); y += taille * 0.85; });
    }
  }

  image(0);
  rec.start(1000);
  const t0 = actx.currentTime + 0.15;
  for (const m of morceaux) {
    if (!m.tampon) continue;
    const s = actx.createBufferSource(); s.buffer = m.tampon;
    s.connect(dest); s.connect(actx.destination); s.start(t0 + m.debut);
  }
  await new Promise((ok) => {
    const boucle = () => {
      const temps = actx.currentTime - t0;
      if (temps >= total) { ok(); return; }
      image(Math.max(0, temps));
      if (surProgres) surProgres(Math.max(0, temps) / total);
      requestAnimationFrame(boucle);
    };
    boucle();
  });
  await new Promise((ok) => setTimeout(ok, 300));
  rec.stop(); await fini;
  flux.getTracks().forEach((piste) => piste.stop());
  actx.close();
  const typeFinal = rec.mimeType || type || 'video/webm';
  return { blob: new Blob(bouts, { type: typeFinal }), type: typeFinal, duree: total };
}
