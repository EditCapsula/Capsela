import { describe, it } from "vitest";

/*
 * AUDIT — LES MODÈLES D'IMAGE ACCESSIBLES À LA CLÉ OPENAI (06/12/2026 : la génération des visuels du catalogue échoue, OpenAI répond
 * « The model 'gpt-image-1' does not exist » comme pour « gpt-image-1.5 »). LECTURE SEULE : la liste des modèles de la clé
 * (GET /v1/models), rien n'est généré. La clé est celle du dépôt GitHub (secret OPENAI_API_KEY), peut-être différente de celle des
 * fonctions Supabase.
 */
describe("modèles OpenAI", () => {
  it("liste les modèles d'image de la clé", async () => {
    const cle = process.env.OPENAI_API_KEY;
    if (!cle) throw new Error("OPENAI_API_KEY absente.");
    const r = await fetch("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${cle}` } });
    const j = (await r.json()) as { data?: { id: string }[]; error?: { message?: string } };
    if (!r.ok) throw new Error(`Liste refusée (${r.status}) : ${j.error?.message ?? ""}`);
    const ids = (j.data ?? []).map((m) => m.id).sort();
    console.log(`══ ${ids.length} modèles ; image : ${ids.filter((id) => /image|dall-e/i.test(id)).join(", ") || "aucun"}`);
  });
});
