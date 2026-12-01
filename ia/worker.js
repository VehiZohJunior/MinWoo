// MinDéWoo — Service IA (Cloudflare Worker + Workers AI, allocation gratuite de 10 000 neurones par jour).
// Deux usages seulement :
//   POST /ecrire  : aide à l'écriture EN FRANÇAIS (paroles de chanson, scénario de film).
//   POST /image   : une image de décor à partir d'une description.
// Règle absolue : l'IA n'écrit JAMAIS en yacouba (dan), en toura ni en gouro. La langue vient des locuteurs.
// Aucun secret dans le site public : l'accès à l'IA passe par la liaison « AI » de ce Worker.

const ORIGINES = ['https://vehizohjunior.github.io', 'http://localhost:5220'];
const MODELE_TEXTE = '@cf/mistralai/mistral-small-3.1-24b-instruct'; // ~55 neurones par demande, excellent en français
const MODELE_IMAGE = '@cf/black-forest-labs/flux-1-schnell'; // ~60 neurones par image

const REGLE = `Tu es l'assistant d'écriture de MinDéWoo, une plateforme qui fait apprendre et vivre les langues mandé-sud de Côte d'Ivoire (yacouba/dan, toura).
Tu écris UNIQUEMENT en français.
Tu n'écris JAMAIS de mots, de phrases ou de titres en yacouba, en dan, en toura, en gouro ni dans aucune autre langue africaine, même si on te le demande : tu ne les connais pas assez et tu inventerais. À la place, tu écris en français et tu rappelles qu'une personne qui parle la langue fera la version dans la langue.
Tu restes respectueux des cultures ivoiriennes : pas de clichés, pas de folklore de carte postale, pas de moquerie.
Tu réponds de façon claire et courte, avec des titres simples.`;

const CONSIGNES = {
  chanson: (d) => `Aide-moi à écrire une chanson.
Thème : ${d.theme || 'libre'}
Ambiance : ${d.ambiance || 'libre'}
Idées ou phrases que je veux garder : ${d.idees || 'aucune'}
${d.texte ? `Mon brouillon actuel (à améliorer sans le dénaturer) :\n${d.texte}` : ''}
Propose, en français : un titre, deux couplets de 4 lignes, un refrain de 4 lignes, puis 3 idées d'images pour le clip.
Termine par une phrase qui rappelle de faire traduire et chanter les paroles par une personne qui parle ${d.langue || 'la langue'}.`,
  scenario: (d) => `Aide-moi à écrire un court film (2 à 4 scènes).
Histoire : ${d.theme || 'libre'}
Ambiance : ${d.ambiance || 'libre'}
Personnages : ${d.idees || 'à proposer'}
${d.texte ? `Mon brouillon actuel :\n${d.texte}` : ''}
Pour chaque scène : un lieu, une description en une phrase, et 2 à 4 répliques courtes en français (avec le nom du personnage).
Termine par une phrase qui rappelle de faire dire les répliques par des personnes qui parlent ${d.langue || 'la langue'}.`,
};

const coupe = (v, max) => String(v ?? '').slice(0, max);

function entetes(origine) {
  return {
    'Access-Control-Allow-Origin': origine,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
const json = (corps, statut, origine) => new Response(JSON.stringify(corps), {
  status: statut, headers: { 'Content-Type': 'application/json; charset=utf-8', ...entetes(origine) },
});

export default {
  async fetch(requete, env) {
    const origine = requete.headers.get('Origin') || '';
    if (!ORIGINES.includes(origine)) return new Response('Accès réservé à MinDéWoo.', { status: 403 });
    if (requete.method === 'OPTIONS') return new Response(null, { status: 204, headers: entetes(origine) });
    if (requete.method !== 'POST') return json({ erreur: 'Méthode non permise.' }, 405, origine);

    let d;
    try { d = await requete.json(); } catch { return json({ erreur: 'Demande illisible.' }, 400, origine); }
    const chemin = new URL(requete.url).pathname;

    try {
      if (chemin === '/ecrire') {
        const genre = CONSIGNES[d.genre] ? d.genre : 'chanson';
        const donnees = {
          theme: coupe(d.theme, 300), ambiance: coupe(d.ambiance, 120), idees: coupe(d.idees, 400),
          texte: coupe(d.texte, 1500), langue: d.langue === 'toura' ? 'toura' : 'yacouba (dan)',
        };
        const r = await env.AI.run(MODELE_TEXTE, {
          messages: [{ role: 'system', content: REGLE }, { role: 'user', content: CONSIGNES[genre](donnees) }],
          max_tokens: 700, temperature: 0.8,
        });
        const texte = (r && (r.response || r.result?.response || r.choices?.[0]?.message?.content)) || '';
        return json({ texte: String(texte).trim() }, 200, origine);
      }

      if (chemin === '/image') {
        const description = coupe(d.description, 400).trim();
        if (!description) return json({ erreur: 'Décrivez l\'image souhaitée.' }, 400, origine);
        const r = await env.AI.run(MODELE_IMAGE, {
          // Consignes de style en anglais : ce modèle les respecte mieux (surtout l'interdiction d'écrire du texte).
          prompt: `${description}. Carefully painted warm illustration, set in Côte d'Ivoire, people depicted with respect and dignity, natural colours. Absolutely no text, no letters, no words, no captions, no signature, no watermark, no logo.`,
          steps: 4, // image carrée 1024×1024 : MinDéWoo la recadre au format du clip ou du film
        });
        if (!r || !r.image) return json({ erreur: 'Aucune image produite.' }, 502, origine);
        const octets = Uint8Array.from(atob(r.image), (c) => c.charCodeAt(0));
        return new Response(octets, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store', ...entetes(origine) } });
      }

      return json({ erreur: 'Adresse inconnue.' }, 404, origine);
    } catch (e) {
      const message = String(e && e.message || e);
      // Allocation gratuite du jour épuisée : on le dit clairement, sans jamais passer en payant.
      if (/neuron|quota|limit|429|4006/i.test(message)) {
        return json({ erreur: 'La limite gratuite du jour est atteinte. Réessayez demain.' }, 429, origine);
      }
      return json({ erreur: 'Le service IA n\'a pas pu répondre. Réessayez dans un moment.' }, 502, origine);
    }
  },
};
