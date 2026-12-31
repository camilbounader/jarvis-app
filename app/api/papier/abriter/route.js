import { garderPapier } from "../../../../lib/coffre";

// Copie dans le coffre-fort un papier resté sur un lien public. L'original n'est
// pas touché ici : la page l'efface une fois la nouvelle adresse enregistrée.
export async function POST(request) {
  try {
    const { url, nom } = await request.json();
    let u; try { u = new URL(url); } catch { u = null; }
    if (u?.protocol !== "https:" || !u.hostname.endsWith(".public.blob.vercel-storage.com")) return Response.json({ erreur: "Lien non autorisé." }, { status: 400 });
    const res = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(20000) });
    if (!res.ok) return Response.json({ erreur: "Ce papier est introuvable." }, { status: 404 });
    const r = await garderPapier({ octets: Buffer.from(await res.arrayBuffer()), nom });
    return r.erreur ? Response.json({ erreur: r.erreur }, { status: r.status }) : Response.json({ url: `/api/papier/${r.id}` });
  } catch (err) {
    console.error("Mise à l'abri", err);
    return Response.json({ erreur: "Ce papier n'a pas pu être mis à l'abri." }, { status: 500 });
  }
}
