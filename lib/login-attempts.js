// Limite les essais de mot de passe : 10 par quart d'heure et par adresse IP.
// Table à part, sans lien avec les données de la maison (jarvis_state).
import { neon } from "@neondatabase/serverless";

const MAX_ATTEMPTS = 10;

// Enregistre l'essai avant de le juger, pour que des essais simultanés
// soient tous comptés. Renvoie true si la limite est dépassée.
export async function tooManyAttempts(ip) {
  const sql = neon(process.env.DATABASE_URL);
  await sql`CREATE TABLE IF NOT EXISTS jarvis_login_attempts (
    ip text NOT NULL,
    at timestamptz NOT NULL DEFAULT now()
  )`;
  await sql`DELETE FROM jarvis_login_attempts WHERE at < now() - interval '15 minutes'`;
  await sql`INSERT INTO jarvis_login_attempts (ip) VALUES (${ip})`;
  const rows = await sql`SELECT count(*)::int AS n FROM jarvis_login_attempts WHERE ip = ${ip}`;
  return rows[0].n > MAX_ATTEMPTS;
}

export async function clearAttempts(ip) {
  const sql = neon(process.env.DATABASE_URL);
  await sql`DELETE FROM jarvis_login_attempts WHERE ip = ${ip}`;
}
