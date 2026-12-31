import { SESSION_SECONDS, checkPassword, createSession, isConfigured, sessionCookie } from "../../../lib/session";
import { clearAttempts, tooManyAttempts } from "../../../lib/login-attempts";

function redirect(location, headers = {}) {
  return new Response(null, { status: 303, headers: { Location: location, ...headers } });
}

export async function POST(request) {
  if (!isConfigured()) return redirect("/connexion");

  const ip = request.headers.get("x-real-ip") || "inconnue";
  try {
    const password = (await request.formData()).get("password");
    if (await tooManyAttempts(ip)) return redirect("/connexion?erreur=attente");
    if (!checkPassword(password)) return redirect("/connexion?erreur=mot-de-passe");
    await clearAttempts(ip);
  } catch (err) {
    console.error("Erreur de connexion à JARVIS", err);
    return redirect("/connexion?erreur=technique");
  }
  return redirect("/", { "Set-Cookie": sessionCookie(createSession(), SESSION_SECONDS) });
}
