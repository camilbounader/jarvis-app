import { bonneCle, ecrireContrat, garderPapier } from "../../../lib/coffre";
import { lireContrat } from "../../../lib/contrat";

// Écriture seulement, avec la clé NEBULEUSE_CLE. Reçoit « fichier », « contrat »
// (JSON) avec sa « reference », ou les deux : le papier est alors joint au contrat.
export async function POST(request) {
  if (!bonneCle(request)) return Response.json({ erreur: "Accès refusé" }, { status: 401 });
  try {
    const f = await request.formData().catch(() => null), fichier = f?.get("fichier"), brut = f?.get("contrat");
    let contrat = null, id = null;
    if (typeof brut === "string") {
      try { contrat = lireContrat(JSON.parse(brut)); } catch {}
      const reference = /^[a-z0-9:_-]{8,80}$/i.exec(String(f.get("reference") || ""))?.[0];
      if (!contrat || !reference) return Response.json({ erreur: "Ce contrat est incomplet." }, { status: 400 });
      id = reference;
    }
    const avecFichier = fichier && typeof fichier !== "string";
    if (!contrat && !avecFichier) return Response.json({ erreur: "Aucun fichier reçu." }, { status: 400 });
    if (avecFichier) {
      const r = await garderPapier({ octets: Buffer.from(await fichier.arrayBuffer()), nom: fichier.name, contrat: id, recu: true });
      if (r.erreur) return Response.json({ erreur: r.erreur }, { status: r.status });
    }
    if (contrat) await ecrireContrat(id, contrat);
    return Response.json({ ok: true, resume: contrat ? `« ${contrat.nom} » est dans les contrats de la maison.` : "Rangé dans le coffre-fort de JARVIS.", lien: new URL("/", request.url).href }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("Dépôt", err);
    return Response.json({ erreur: "JARVIS n'a pas pu ranger ce document. Réessaie." }, { status: 500 });
  }
}
