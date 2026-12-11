// LE JOURNAL DES ERREURS DES FONCTIONS (11/12/2026) — enveloppe de Deno.serve : quand une fonction rend une erreur à l'app, elle note
// la fonction, le code, le statut et une EMPREINTE du compte (SHA-256 salé, jamais son identifiant) dans `erreurs_fonctions`
// (migration 0075). L'administration (Suivi technique) compte combien de comptes ont reçu la même erreur et alerte à partir de deux.
// Le journal ne garde que 30 jours. Un échec d'écriture (migration absente, réseau) ne change rien à la réponse.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getAdminKey } from "./adminKey.ts";
import { erreurRendue } from "./erreursFonctions.ts";

const empreinte = async (valeur: string) => {
  const octets = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(valeur));
  return [...new Uint8Array(octets)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
};

async function noter(fonction: string, req: Request, res: Response): Promise<void> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const cleAdmin = getAdminKey();
  if (!supabaseUrl || !cleAdmin) return;
  let corps: unknown = null;
  try {
    corps = await res.clone().json();
  } catch {
    corps = null;
  }
  const erreur = erreurRendue(res.status, corps);
  if (!erreur) return;
  const admin = createClient(supabaseUrl, cleAdmin);
  let compte: string | null = null;
  const jeton = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (jeton && jeton !== cleAdmin) {
    const { data } = await admin.auth.getUser(jeton);
    if (data?.user?.id) compte = await empreinte(`${Deno.env.get("ERREURS_SEL") ?? "capsela-erreurs"}:${data.user.id}`);
  }
  await admin.from("erreurs_fonctions").insert({ fonction, code: erreur.code, statut: erreur.statut, compte });
  // Trente jours, pas plus.
  await admin.from("erreurs_fonctions").delete().lt("cree_le", new Date(Date.now() - 30 * 86400_000).toISOString());
}

export function avecJournalErreurs(fonction: string, traiter: (req: Request) => Promise<Response> | Response) {
  return async (req: Request): Promise<Response> => {
    const res = await traiter(req);
    if (req.method !== "OPTIONS") {
      try {
        await noter(fonction, req, res);
      } catch (err) {
        console.warn(`[${fonction}] journal des erreurs indisponible :`, err instanceof Error ? err.message : err);
      }
    }
    return res;
  };
}
