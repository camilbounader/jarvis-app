import { NextResponse } from "next/server";
import { COOKIE_NAME, isValidSession } from "./lib/session";

// Tout est fermé par défaut : une nouvelle page ou une nouvelle route API est
// protégée sans rien ajouter. Seuls passent l'écran de connexion et les
// fichiers statiques listés dans `matcher`.
export function proxy(request) {
  const { pathname } = request.nextUrl;
  if (pathname === "/connexion" || pathname === "/api/connexion") return NextResponse.next();
  // Appels des autres applis de Camil : ces deux routes vérifient elles-mêmes leur clé.
  if (pathname === "/api/depot" || pathname === "/api/resume") return NextResponse.next();
  if (isValidSession(request.cookies.get(COOKIE_NAME)?.value)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return Response.json({ error: "Connexion requise" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/connexion", request.url));
}

export const config = {
  matcher: [
    "/((?!_next/static/|_next/image$|favicon\\.ico$|manifest\\.json$|sw\\.js$|apple-touch-icon\\.png$|icon-192\\.png$|icon-512\\.png$).*)",
  ],
};
