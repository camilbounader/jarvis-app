import { sessionCookie } from "../../../lib/session";

// Efface aussi ce que l'appareil a gardé : données hors ligne et jetons Google.
export async function POST() {
  return new Response(null, {
    status: 303,
    headers: {
      Location: "/connexion",
      "Set-Cookie": sessionCookie("", 0),
      "Clear-Site-Data": '"storage"',
    },
  });
}
