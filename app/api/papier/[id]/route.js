import { lirePapier } from "../../../../lib/coffre";
import { COOKIE_NAME, isValidSession } from "../../../../lib/session";

export async function GET(request, { params }) {
  // Déjà vérifié par proxy.js ; revérifié ici, au plus près du papier.
  if (!isValidSession(request.cookies.get(COOKIE_NAME)?.value)) return new Response("Connexion requise", { status: 401 });
  const p = await lirePapier((await params).id);
  if (!p) return new Response("Papier introuvable.", { status: 404 });
  return new Response(p.octets, { headers: {
    "Content-Type": p.mime, "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(p.nom)}`,
    "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store",
  } });
}
