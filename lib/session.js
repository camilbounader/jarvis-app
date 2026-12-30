// Connexion à JARVIS : un mot de passe commun à la maison (variable
// d'environnement JARVIS_PASSWORD), puis un cookie signé sur chaque appareil.
// La signature dépend du mot de passe : le changer déconnecte tout le monde.
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";

export const COOKIE_NAME = "jarvis_session";
export const SESSION_SECONDS = 180 * 24 * 60 * 60;
const MIN_PASSWORD_LENGTH = 12;

let cached = null;

// Clé dérivée du mot de passe, ou null s'il est absent ou trop court :
// dans ce cas, tout accès est refusé.
function derivedKey() {
  const password = process.env.JARVIS_PASSWORD || "";
  if (password.length < MIN_PASSWORD_LENGTH) return null;
  if (cached?.password !== password) {
    cached = { password, key: scryptSync(password, "jarvis-session", 32) };
  }
  return cached.key;
}

function sameBytes(a, b) {
  return a.length === b.length && timingSafeEqual(a, b);
}

function sign(expiresAt, key) {
  return createHmac("sha256", key).update(`session:${expiresAt}`).digest("base64url");
}

export function isConfigured() {
  return derivedKey() !== null;
}

export function checkPassword(candidate) {
  const key = derivedKey();
  if (!key || typeof candidate !== "string" || candidate.length > 200) return false;
  return sameBytes(scryptSync(candidate, "jarvis-session", 32), key);
}

export function createSession() {
  const expiresAt = Date.now() + SESSION_SECONDS * 1000;
  return `${expiresAt}.${sign(expiresAt, derivedKey())}`;
}

export function isValidSession(token) {
  const key = derivedKey();
  if (!key || !token) return false;
  const [expiresAt, signature] = token.split(".");
  if (!signature || !(Number(expiresAt) > Date.now())) return false;
  return sameBytes(Buffer.from(signature), Buffer.from(sign(expiresAt, key)));
}

export function sessionCookie(value, maxAge) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE_NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}
