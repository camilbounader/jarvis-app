// Coffre-fort : contrats et papiers de la maison, dans la base et non sur un
// lien public. Un papier ne s'ouvre qu'avec une session (proxy.js + la route).
import { neon } from "@neondatabase/serverless";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";

export const MAX_OCTETS = 4.2e6; // Vercel refuse les envois de plus de 4,5 Mo
export const FORMATS = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

async function base() {
  const sql = neon(process.env.DATABASE_URL);
  await sql`CREATE TABLE IF NOT EXISTS jarvis_contrats (id text PRIMARY KEY, data jsonb NOT NULL, maj timestamptz NOT NULL DEFAULT now())`;
  await sql`CREATE TABLE IF NOT EXISTS jarvis_papiers (id text PRIMARY KEY, nom text NOT NULL, mime text NOT NULL, taille int NOT NULL, contrat text, recu boolean NOT NULL DEFAULT false, empreinte text NOT NULL, octets bytea NOT NULL, cree timestamptz NOT NULL DEFAULT now())`;
  return sql;
}

// Le vrai format, lu dans le fichier : le nom et le type annoncés ne prouvent rien.
export function formatDe(o) {
  if (o.subarray(0, 1024).includes("%PDF-")) return "application/pdf";
  if (o[0] === 0xff && o[1] === 0xd8) return "image/jpeg";
  if (o.subarray(0, 4).toString("hex") === "89504e47") return "image/png";
  if (o.subarray(0, 4).toString() === "RIFF" && o.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

const propre = (nom) => String(nom || "").replace(/[<>"\\/\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "Papier";

export async function contenu() {
  const sql = await base();
  const [c, p] = await Promise.all([
    sql`SELECT id, data FROM jarvis_contrats ORDER BY maj`,
    sql`SELECT id, nom, mime, taille, contrat, recu, to_char(cree, 'YYYY-MM-DD') AS date FROM jarvis_papiers ORDER BY cree DESC`,
  ]);
  return { contrats: c.map((x) => ({ id: x.id, ...x.data })), papiers: p };
}

export async function ecrireContrat(id, c) {
  const sql = await base(), cle = id || randomUUID();
  await sql`INSERT INTO jarvis_contrats (id, data) VALUES (${cle}, ${JSON.stringify(c)}::jsonb) ON CONFLICT (id) DO UPDATE SET data = excluded.data, maj = now()`;
  return cle;
}

// Le contrat part, ses papiers restent dans le coffre-fort.
export async function supprimerContrat(id) {
  const sql = await base();
  await sql`UPDATE jarvis_papiers SET contrat = NULL, recu = true WHERE contrat = ${id}`;
  await sql`DELETE FROM jarvis_contrats WHERE id = ${id}`;
}

// Le même fichier reçu deux fois n'est gardé qu'une fois.
export async function garderPapier({ octets, nom, contrat = null, recu = false }) {
  if (!octets.length) return { erreur: "Ce fichier est vide.", status: 400 };
  if (octets.length > MAX_OCTETS) return { erreur: "Ce fichier est trop lourd (4 Mo au plus).", status: 413 };
  const mime = formatDe(octets);
  if (!mime) return { erreur: "JARVIS garde les PDF et les photos (JPEG, PNG, WebP).", status: 415 };
  const sql = await base(), empreinte = createHash("sha256").update(octets).digest("hex");
  const [deja] = await sql`SELECT id FROM jarvis_papiers WHERE empreinte = ${empreinte} LIMIT 1`;
  if (deja) {
    if (contrat) await sql`UPDATE jarvis_papiers SET contrat = ${contrat} WHERE id = ${deja.id}`;
    return { id: deja.id, deja: true };
  }
  const id = randomUUID();
  await sql`INSERT INTO jarvis_papiers (id, nom, mime, taille, contrat, recu, empreinte, octets) VALUES (${id}, ${propre(nom)}, ${mime}, ${octets.length}, ${contrat}, ${recu}, ${empreinte}, decode(${octets.toString("base64")}, 'base64'))`;
  return { id };
}

export async function lirePapier(id) {
  const sql = await base();
  const [p] = await sql`SELECT nom, mime, encode(octets, 'base64') AS b64 FROM jarvis_papiers WHERE id = ${id}`;
  return p ? { nom: p.nom, mime: p.mime, octets: Buffer.from(p.b64, "base64") } : null;
}

export async function supprimerPapier(id) {
  const sql = await base();
  await sql`DELETE FROM jarvis_papiers WHERE id = ${id}`;
}

export async function etatMaison() {
  const sql = neon(process.env.DATABASE_URL);
  const [r] = await sql`SELECT data FROM jarvis_state WHERE id = 'household'`;
  return r ? JSON.parse(r.data) : null;
}

// Clé partagée avec la nébuleuse et SCI Bounader. Absente ou trop courte : tout est fermé.
export function bonneCle(request) {
  const cle = process.env.NEBULEUSE_CLE || "", h = (v) => createHash("sha256").update(v).digest();
  return cle.length >= 20 && timingSafeEqual(h(request.headers.get("authorization") || ""), h(`Bearer ${cle}`));
}
