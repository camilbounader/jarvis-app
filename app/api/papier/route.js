import { garderPapier } from "../../../lib/coffre";

// Reçoit le fichier tel quel dans le corps ; son nom et son contrat sont dans l'adresse.
export async function POST(request) {
  try {
    const q = new URL(request.url).searchParams;
    const r = await garderPapier({ octets: Buffer.from(await request.arrayBuffer()), nom: q.get("nom"), contrat: q.get("contrat") });
    return r.erreur ? Response.json({ erreur: r.erreur }, { status: r.status }) : Response.json({ id: r.id, url: `/api/papier/${r.id}` });
  } catch (err) {
    console.error("Papier", err);
    return Response.json({ erreur: "Ce papier n'a pas pu être gardé. Réessaie dans un instant." }, { status: 500 });
  }
}
