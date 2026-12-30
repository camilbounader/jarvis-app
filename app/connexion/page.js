import { isConfigured } from "../../lib/session";

const ERRORS = {
  "mot-de-passe": "Mot de passe incorrect.",
  attente: "Trop d'essais. Réessaie dans 15 minutes.",
  technique: "La connexion n'a pas pu être vérifiée. Réessaie dans un instant.",
};

export default async function Connexion({ searchParams }) {
  const { erreur } = await searchParams;
  const message = isConfigured()
    ? ERRORS[erreur]
    : "JARVIS est verrouillé : ajoute dans Vercel la variable JARVIS_PASSWORD (12 caractères minimum), puis redéploie.";

  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <form method="post" action="/api/connexion" className="panel rounded-lg p-6 w-full max-w-sm">
        <h1 className="font-hud text-3xl font-bold">JARVIS</h1>
        <label htmlFor="password" className="block text-sm text-[var(--text-mid)] mt-4 mb-2">
          Mot de passe de la maison
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          className="w-full rounded px-3 py-2 text-base"
        />
        {message && <p role="alert" className="text-sm text-[var(--red)] mt-3">{message}</p>}
        <button type="submit" className="btn-primary w-full rounded px-3 py-2 mt-4">Se connecter</button>
      </form>
    </main>
  );
}
