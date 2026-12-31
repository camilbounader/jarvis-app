import { bonneCle, contenu, etatMaison } from "../../../lib/coffre";
import { composerResume } from "../../../lib/resume";

export const dynamic = "force-dynamic";

// Lecture seule, pour la nébuleuse, avec la clé NEBULEUSE_CLE.
export async function GET(request) {
  if (!bonneCle(request)) return Response.json({ erreur: "Accès refusé" }, { status: 401 });
  try {
    const [state, { contrats }] = await Promise.all([etatMaison(), contenu()]);
    const jour = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
    return Response.json({ app: "jarvis", majLe: new Date().toISOString(), ...composerResume(state, contrats, new URL(request.url).origin, jour) }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Résumé", err);
    return Response.json({ erreur: "Résumé indisponible" }, { status: 503 });
  }
}
