// Tout appel à Gemini passe par ici : il est compté, et refusé une fois le
// plafond du mois atteint. Réglages facultatifs dans Vercel : GEMINI_MODEL et
// GEMINI_PLAFOND (en dollars par mois, 5 par défaut).
import { neon } from "@neondatabase/serverless";

const MODELES = [...new Set([process.env.GEMINI_MODEL, "gemini-3.5-flash", "gemini-3.1-flash-lite"].filter(Boolean))];
// Dollars par million de jetons (entrée, sortie), tarif payant de gemini-3.5-flash au 31/12/2026.
// Appliqué à tous les modèles : le plafond est atteint trop tôt plutôt que trop tard.
const PRIX = [1.5, 9];

export function plafond() {
  const n = Number(process.env.GEMINI_PLAFOND);
  return process.env.GEMINI_PLAFOND && n >= 0 ? n : 5;
}
export const coutDe = (u) => ((u?.promptTokenCount || 0) * PRIX[0] + ((u?.candidatesTokenCount || 0) + (u?.thoughtsTokenCount || 0)) * PRIX[1]) / 1e6;

async function base() {
  const sql = neon(process.env.DATABASE_URL);
  await sql`CREATE TABLE IF NOT EXISTS jarvis_usage_ia (at timestamptz NOT NULL DEFAULT now(), modele text, cout double precision NOT NULL)`;
  return sql;
}

export async function usageDuMois() {
  const sql = await base();
  const [r] = await sql`SELECT coalesce(sum(cout), 0)::float AS cout, count(*)::int AS appels FROM jarvis_usage_ia WHERE at >= date_trunc('month', now())`;
  return { cout: r.cout, appels: r.appels, plafond: plafond() };
}

// Renvoie { texte } ou { erreur } : une phrase simple, à montrer telle quelle.
export async function appelerGemini({ systeme, contents }) {
  const cle = process.env.GEMINI_API_KEY;
  if (!cle) return { erreur: "Gemini n'est pas encore activé : la clé manque dans Vercel." };
  const usage = await usageDuMois();
  if (usage.cout >= usage.plafond) return { erreur: `Le plafond de Gemini pour ce mois (${usage.plafond} $) est atteint. Il repart à zéro le 1er.` };

  let statut = 0;
  for (const modele of MODELES) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": cle },
      body: JSON.stringify({
        ...(systeme ? { systemInstruction: { parts: [{ text: systeme }] } } : {}),
        contents,
        generationConfig: { responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(50000),
    }).catch((e) => { console.error("Gemini injoignable", e.name); return null; });
    if (!res) continue;
    const data = await res.json().catch(() => null);
    if (res.ok) {
      const sql = await base();
      await sql`INSERT INTO jarvis_usage_ia (modele, cout) VALUES (${modele}, ${coutDe(data?.usageMetadata)})`;
      const texte = (data?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || "").join("");
      if (texte) return { texte };
      continue;
    }
    statut = res.status;
    console.error("Gemini :", modele, statut, data?.error?.message);
    if (![404, 429, 500, 502, 503, 504].includes(statut)) break;
  }
  return { erreur: statut === 429 ? "Gemini a reçu trop de demandes pour le moment. Réessaie dans quelques minutes." : "Gemini ne répond pas pour le moment. Réessaie dans un instant." };
}
