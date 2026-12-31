import assert from 'node:assert/strict'; import test from 'node:test';
process.env.DATABASE_URL = 'postgresql://u:p@ep-essai.neon.tech/x'; process.env.GEMINI_API_KEY = 'essai'; delete process.env.GEMINI_PLAFOND; delete process.env.GEMINI_MODEL;
// Fausse base et faux Gemini : aucun appel réel.
let depense = 0, reponses = [], appels = [], notes = [];
globalThis.fetch = async (url, o) => {
  if (String(url).includes('googleapis')) { appels.push(String(url)); const [statut, corps] = reponses.shift(); return Response.json(corps, { status: statut }); }
  const { query, params } = JSON.parse(o.body); if (/INSERT/.test(query)) notes.push(params);
  const lire = /SELECT/.test(query); return Response.json({ command: 'SELECT', rowCount: 1, fields: lire ? [{ name: 'cout', dataTypeID: 701 }, { name: 'appels', dataTypeID: 23 }] : [], rows: lire ? [[String(depense), '2']] : [] });
};
const { appelerGemini, coutDe } = await import('../lib/gemini.js');
const ok = { candidates: [{ content: { parts: [{ text: 'réflexion', thought: true }, { text: '{"a":1}' }] } }], usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 100, thoughtsTokenCount: 100 } };
const demande = { contents: [{ role: 'user', parts: [{ text: 'x' }] }] };
test('un appel est compté, la réflexion n’est pas montrée', async () => { reponses = [[200, ok]]; assert.deepEqual(await appelerGemini(demande), { texte: '{"a":1}' }); assert.equal(notes.length, 1); assert.equal(Number(notes[0][1]), coutDe(ok.usageMetadata)); assert.equal(coutDe(ok.usageMetadata), 0.0033); });
test('modèle saturé : on passe au suivant, sinon une phrase simple', async () => { appels = []; reponses = [[429, {}], [200, ok]]; assert.ok((await appelerGemini(demande)).texte); assert.equal(new Set(appels).size, 2); reponses = [[429, {}], [429, {}]]; assert.match((await appelerGemini(demande)).erreur, /trop de demandes/); });
test('plafond atteint : Gemini n’est pas appelé', async () => { depense = 5; appels = []; assert.match((await appelerGemini(demande)).erreur, /plafond/); assert.equal(appels.length, 0); });
