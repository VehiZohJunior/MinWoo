// MinDéWoo — Enregistreur vocal du comité.
// Son brut (sans réduction de bruit ni contrôle de gain automatiques) pour ne pas déformer
// les tons, compressé en Opus.

// Deux réglages, tous deux sous la limite de 1 Mo par document Firestore :
// - voix courte (mot, phrase) : 2 min à 32 kb/s, environ 480 Ko au maximum ;
// - voix longue (conte, chant, récit) : 6 min à 16 kb/s, environ 720 Ko au maximum.
export const REGLAGES = {
  court: { maxSecondes: 120, debit: 32000 },
  long: { maxSecondes: 360, debit: 16000 },
};
export const DUREE_MAX = REGLAGES.court.maxSecondes;

function formatPrefere() {
  const candidats = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm'];
  if (typeof MediaRecorder === 'undefined') return null;
  return candidats.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

export function enregistrementPossible() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined');
}

// Crée un enregistreur relié à un <canvas> qui dessine l'onde sonore en direct.
export function creerEnregistreur(canvas, { surTemps, surFin, maxSecondes = REGLAGES.court.maxSecondes, debit = REGLAGES.court.debit }) {
  let flux, recorder, ctxAudio, analyseur, morceaux, debut, minuterie, anim;

  function dessiner() {
    const c = canvas.getContext('2d');
    const larg = canvas.width; const haut = canvas.height;
    const donnees = new Uint8Array(analyseur.fftSize);
    const couleur = getComputedStyle(canvas).color;
    const boucle = () => {
      analyseur.getByteTimeDomainData(donnees);
      c.clearRect(0, 0, larg, haut);
      c.lineWidth = 2; c.strokeStyle = couleur; c.beginPath();
      const pas = larg / donnees.length;
      for (let i = 0; i < donnees.length; i++) {
        const y = (donnees[i] / 255) * haut;
        if (i === 0) c.moveTo(0, y); else c.lineTo(i * pas, y);
      }
      c.stroke();
      anim = requestAnimationFrame(boucle);
    };
    boucle();
  }

  function nettoyer() {
    cancelAnimationFrame(anim);
    clearInterval(minuterie);
    if (flux) flux.getTracks().forEach((p) => p.stop());
    if (ctxAudio) ctxAudio.close();
    flux = null; ctxAudio = null;
  }

  return {
    async demarrer() {
      flux = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const mime = formatPrefere();
      recorder = new MediaRecorder(flux, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: debit });
      morceaux = [];
      recorder.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
      recorder.onstop = () => {
        const duree = Math.round((performance.now() - debut) / 100) / 10;
        const type = recorder.mimeType || mime || 'audio/webm';
        nettoyer();
        surFin({ blob: new Blob(morceaux, { type }), mime: type.split(';')[0], duree });
      };
      ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
      analyseur = ctxAudio.createAnalyser();
      analyseur.fftSize = 1024;
      ctxAudio.createMediaStreamSource(flux).connect(analyseur);
      debut = performance.now();
      recorder.start(250);
      dessiner();
      minuterie = setInterval(() => {
        const s = (performance.now() - debut) / 1000;
        surTemps(s);
        if (s >= maxSecondes) this.arreter();
      }, 200);
    },
    arreter() {
      if (recorder && recorder.state === 'recording') recorder.stop();
    },
    annuler() {
      if (recorder && recorder.state === 'recording') { recorder.onstop = null; recorder.stop(); }
      nettoyer();
    },
  };
}
