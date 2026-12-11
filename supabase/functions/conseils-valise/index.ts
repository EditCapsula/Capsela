// conseils-valise — la « Note du styliste » et le rappel d'une valise (04/12/2026, cf. _shared/conseilsValise.ts).
//
// Même protection que lire-evenement (_shared/protection.ts) : une utilisatrice connectée, un plafond par compte et par jour,
// OPENAI_API_KEY lue côté serveur seulement (secret déjà en place), journalisation refusée (store: false). Seules des données de la
// valise partent chez OpenAI. Jamais une erreur dure : un échec donne { conseils: null }, et l'app n'affiche pas de note.
//
// Déploiement : automatique au merge sur main (workflow « Déployer les fonctions Supabase »).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { ADMIN_KEY_MISSING, getAdminKey } from "../_shared/adminKey.ts";
import { authentifier, consommerQuota, estAppelantAdmin, jetonDepuisEntete, limiteDepuisEnv } from "../_shared/protection.ts";
import { conseilsLus, donneesPropres, inviteConseils } from "../_shared/conseilsValise.ts";
import { avecJournalErreurs } from "../_shared/journalErreurs.ts";

// Une note par valise composée ou recomposée : l'app la garde sur l'appareil. Secret MAX_CONSEILS_VALISE_PER_USER_PER_DAY.
const DEFAULT_DAILY_LIMIT_PER_USER = 20;
const DEFAULT_MODEL = "gpt-4.1-mini";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(avecJournalErreurs("conseils-valise", async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  const model = Deno.env.get("CONSEILS_VALISE_MODEL") || DEFAULT_MODEL;
  if (!openaiKey) return json({ error: "Configuration serveur incomplète (OPENAI_API_KEY)." }, 500);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const cleAdmin = getAdminKey();
  if (!supabaseUrl || !cleAdmin) return json({ error: ADMIN_KEY_MISSING }, 500);
  const admin = createClient(supabaseUrl, cleAdmin);
  const estAdmin = estAppelantAdmin(req.headers.get("Authorization"), req.headers.get("apikey"), cleAdmin);
  const utilisatrice = estAdmin ? null : await authentifier(admin, jetonDepuisEntete(req.headers.get("Authorization")));
  if (!estAdmin && !utilisatrice) return json({ error: "Non authentifié." }, 401);

  let donnees = null;
  try {
    donnees = donneesPropres(await req.json());
  } catch {
    donnees = null;
  }
  if (!donnees) return json({ conseils: null });

  if (utilisatrice) {
    const limite = limiteDepuisEnv(Deno.env.get("MAX_CONSEILS_VALISE_PER_USER_PER_DAY"), DEFAULT_DAILY_LIMIT_PER_USER);
    const quota = await consommerQuota(admin, utilisatrice.id, "conseils-valise", limite);
    if (quota === "limite") return json({ error: "Limite quotidienne atteinte." }, 429);
    if (quota === "indisponible") return json({ error: "Service momentanément indisponible." }, 503);
  }

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${openaiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        store: false,
        temperature: 0.5,
        response_format: { type: "json_object" },
        max_tokens: 500,
        messages: [{ role: "user", content: inviteConseils(donnees) }],
      }),
    });
    if (!res.ok) throw new Error(`Échec appel OpenAI (${res.status})`);
    const data = await res.json();
    const contenu = data?.choices?.[0]?.message?.content;
    return json({ conseils: contenu ? conseilsLus(JSON.parse(contenu), donnees) : null });
  } catch (err) {
    console.error(JSON.stringify({ fonction: "conseils-valise", error: err instanceof Error ? err.message : "inconnue" }));
    return json({ conseils: null });
  }
}));
