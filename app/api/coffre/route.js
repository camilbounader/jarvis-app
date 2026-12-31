import { contenu, ecrireContrat, supprimerContrat, supprimerPapier } from "../../../lib/coffre";
import { lireContrat } from "../../../lib/contrat";

export const dynamic = "force-dynamic";
const panne = (err) => { console.error("Coffre-fort", err); return Response.json({ erreur: "Le coffre-fort ne répond pas. Réessaie dans un instant." }, { status: 500 }); };

export async function GET() {
  try { return Response.json(await contenu(), { headers: { "Cache-Control": "no-store" } }); }
  catch (err) { return panne(err); }
}

export async function POST(request) {
  try {
    const { action, id, contrat } = await request.json();
    if (action === "contrat") {
      const c = lireContrat(contrat);
      if (!c) return Response.json({ erreur: "Donne un nom au contrat." }, { status: 400 });
      await ecrireContrat(typeof id === "string" && id ? id.slice(0, 80) : null, c);
    } else if (action === "supprimer-contrat") await supprimerContrat(String(id));
    else if (action === "supprimer-papier") await supprimerPapier(String(id));
    else return Response.json({ erreur: "Demande inconnue." }, { status: 400 });
    return Response.json(await contenu());
  } catch (err) { return panne(err); }
}
