// MinDéWoo — Accompagnement rythmique créé dans le navigateur (Web Audio), sans IA et sans fichier.
// Instruments synthétisés : tambour grave, tambour aigu, cloche, hochet, et une note tenue (bourdon)
// pour aider à trouver la hauteur du chant.

// Grilles : « x » = frappe forte, « o » = frappe douce, « . » = silence.
// 16 pas = 4 temps de 4 doubles-croches ; 12 pas = 4 temps ternaires (comme une mesure en 12/8).
export const RYTHMES = {
  douce: { nom: 'Douce', pas: 16, grave: 'x...........o...', aigu: '....x.......x...', cloche: '................', hochet: 'o.o.o.o.o.o.o.o.' },
  marche: { nom: 'Marche', pas: 16, grave: 'x...x...x...x...', aigu: '..o...o...o...o.', cloche: 'x.......x.......', hochet: '....o.......o...' },
  danse: { nom: 'Danse ternaire', pas: 12, grave: 'x.....x.....', aigu: '...o.....o..', cloche: 'x.x.xx.x.x.x', hochet: 'oooooooooooo' },
  lente: { nom: 'Lente', pas: 16, grave: 'x.......x.......', aigu: '................', cloche: '........o.......', hochet: '....o.......o...' },
};
export const NOTES = { '': 'Sans note tenue', do: 'Do', re: 'Ré', mi: 'Mi', fa: 'Fa', sol: 'Sol', la: 'La' };
const FREQ = { do: 130.81, re: 146.83, mi: 164.81, fa: 174.61, sol: 196.0, la: 220.0 };

export function creerAccompagnement(ctx, sortie) {
  let rythme = RYTHMES.douce;
  let tempo = 90;
  let note = '';
  let pas = 0;
  let prochain = 0;
  let minuterie = null;
  let bourdon = null;
  const bruit = (() => { // tampon de bruit blanc réutilisé
    const b = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  })();

  const enveloppe = (t, gain, duree) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    g.connect(sortie);
    return g;
  };
  const grave = (t, f) => {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.25);
    o.connect(enveloppe(t, f ? 0.9 : 0.5, 0.35)); o.start(t); o.stop(t + 0.4);
  };
  const aigu = (t, f) => {
    const s = ctx.createBufferSource(); s.buffer = bruit;
    const filtre = ctx.createBiquadFilter(); filtre.type = 'bandpass'; filtre.frequency.value = 1800; filtre.Q.value = 1.2;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.08);
    const g = enveloppe(t, f ? 0.45 : 0.25, 0.12);
    s.connect(filtre).connect(g); o.connect(g);
    s.start(t); s.stop(t + 0.15); o.start(t); o.stop(t + 0.15);
  };
  const cloche = (t, f) => {
    const g = enveloppe(t, f ? 0.22 : 0.12, 0.3);
    for (const fr of [830, 1245]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(g); o.start(t); o.stop(t + 0.32); }
  };
  const hochet = (t, f) => {
    const s = ctx.createBufferSource(); s.buffer = bruit;
    const filtre = ctx.createBiquadFilter(); filtre.type = 'highpass'; filtre.frequency.value = 6000;
    s.connect(filtre).connect(enveloppe(t, f ? 0.18 : 0.08, 0.06)); s.start(t); s.stop(t + 0.08);
  };
  const SONS = { grave, aigu, cloche, hochet };

  function planifier() {
    const dureePas = 60 / tempo / (rythme.pas === 12 ? 3 : 4);
    while (prochain < ctx.currentTime + 0.12) {
      const i = pas % rythme.pas;
      for (const [instr, jouer] of Object.entries(SONS)) {
        const c = rythme[instr][i];
        if (c === 'x' || c === 'o') jouer(prochain, c === 'x');
      }
      prochain += dureePas;
      pas++;
    }
  }

  function demarrerBourdon() {
    arreterBourdon();
    if (!note) return;
    const g = ctx.createGain(); g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 1.5);
    g.connect(sortie);
    const oscs = [FREQ[note], FREQ[note] * 2].map((f) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.connect(g); o.start(); return o; });
    bourdon = { g, oscs };
  }
  function arreterBourdon() {
    if (!bourdon) return;
    const { g, oscs } = bourdon;
    g.gain.cancelScheduledValues(ctx.currentTime);
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    oscs.forEach((o) => o.stop(ctx.currentTime + 1));
    bourdon = null;
  }

  return {
    regler({ rythme: r, tempo: t, note: n }) {
      if (r && RYTHMES[r]) rythme = RYTHMES[r];
      if (t) tempo = Math.min(170, Math.max(50, t));
      if (n !== undefined && n !== note) { note = n; if (minuterie) demarrerBourdon(); }
    },
    // Décompte : 4 coups de cloche avant de commencer (renvoie sa durée en secondes).
    decompte() {
      const temps = 60 / tempo;
      const t0 = ctx.currentTime + 0.05;
      for (let i = 0; i < 4; i++) cloche(t0 + i * temps, i === 0);
      return 4 * temps + 0.05;
    },
    demarrer(decalage = 0) {
      this.arreter();
      pas = 0;
      prochain = ctx.currentTime + 0.05 + decalage;
      minuterie = setInterval(planifier, 25);
      planifier();
      setTimeout(demarrerBourdon, decalage * 1000);
    },
    arreter() {
      if (minuterie) clearInterval(minuterie);
      minuterie = null;
      arreterBourdon();
    },
    get enMarche() { return !!minuterie; },
  };
}
