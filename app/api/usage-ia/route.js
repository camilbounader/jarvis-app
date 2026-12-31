import { usageDuMois } from "../../../lib/gemini";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await usageDuMois());
  } catch (err) {
    console.error("Usage de Gemini illisible", err);
    return Response.json({ error: "indisponible" }, { status: 500 });
  }
}
