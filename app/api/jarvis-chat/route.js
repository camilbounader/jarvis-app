// Reçoit { system, messages } et répond { content: [{ type: "text", text }] }.
// En cas d'échec, `erreur` est rempli et le texte reste une réponse lisible.
import { appelerGemini } from "../../../lib/gemini";

export const maxDuration = 120;

// Un contenu est un texte, ou une liste de blocs (texte, image, PDF).
function toParts(content) {
  if (typeof content === "string") return [{ text: content }];
  if (!Array.isArray(content)) return [{ text: "" }];
  return content.map((block) =>
    block.type === "image"
      ? { inlineData: { mimeType: block.source?.media_type || "image/jpeg", data: block.source?.data || "" } }
      : { text: block.text || "" }
  );
}

export async function POST(request) {
  let r;
  try {
    const { system, messages } = await request.json();
    r = await appelerGemini({
      systeme: system,
      contents: (messages || []).map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: toParts(m.content) })),
    });
  } catch (err) {
    console.error("Erreur de la discussion", err);
    r = { erreur: "La demande n'a pas pu être traitée. Réessaie dans un instant." };
  }
  const text = r.texte ?? JSON.stringify({ reply: r.erreur, actions: [] });
  return Response.json({ content: [{ type: "text", text }], ...(r.erreur ? { erreur: r.erreur } : {}) });
}
