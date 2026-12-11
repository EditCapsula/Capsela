// Edge Function demande-marque (11/12/2026, brief « site vitrine », 4) — reçoit le formulaire « Proposer votre marque » de la page
// Marques du site vitrine (www.capsela.app/marques/, /en/brands/) et l'enregistre dans `demandes_marques` (migration 0074).
//
// Réponse { ok: true } SEULEMENT une fois la demande enregistrée (ou, si la table n'existe pas encore, envoyée par e-mail) : le site
// n'affiche « Votre demande a bien été reçue » qu'à ce moment. Sinon { ok: false, code } et le site garde les champs.
//
// Appelée par le navigateur d'une personne qui n'a pas de compte : déployée SANS vérification de JWT
// (.github/workflows/deploy-supabase-function.yml). Garde-fous : origine du site seulement (CORS), champ piège, champs vérifiés
// (_shared/demandeMarque.ts), au plus 5 demandes par heure et par adresse (empreinte SHA-256 salée, jamais l'adresse IP).
//
// Prévenir par e-mail (facultatif) : secrets RESEND_API_KEY, DEMANDES_MARQUES_A (destinataire) et DEMANDES_MARQUES_DE (expéditeur
// d'un domaine vérifié chez Resend). Sans eux, rien n'est envoyé : la demande se lit dans la table (docs : site/README.md).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getAdminKey } from "../_shared/adminKey.ts";
import { PLAFOND_HEURE, origineAutorisee, verifierDemande, type DemandeMarque } from "../_shared/demandeMarque.ts";

const entetes = (origine: string | null) => ({
  "Access-Control-Allow-Origin": origine && origineAutorisee(origine) ? origine : "https://www.capsela.app",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
  "Content-Type": "application/json",
});

const empreinte = async (valeur: string) => {
  const octets = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(valeur));
  return [...new Uint8Array(octets)].map((b) => b.toString(16).padStart(2, "0")).join("");
};

async function prevenirParEmail(d: DemandeMarque): Promise<boolean> {
  const cle = Deno.env.get("RESEND_API_KEY");
  const a = Deno.env.get("DEMANDES_MARQUES_A");
  const de = Deno.env.get("DEMANDES_MARQUES_DE");
  if (!cle || !a || !de) return false;
  try {
    const rep = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: de,
        to: [a],
        reply_to: d.email,
        subject: `Proposition de marque : ${d.marque}`,
        text: `Marque : ${d.marque}\nSite : ${d.site}\nE-mail : ${d.email}\nLangue de la page : ${d.langue}\n`,
      }),
    });
    return rep.ok;
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  const origine = req.headers.get("Origin");
  const h = entetes(origine);
  const reponse = (corps: Record<string, unknown>, statut = 200) => new Response(JSON.stringify(corps), { status: statut, headers: h });
  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return reponse({ ok: false, code: "methode" }, 405);
  if (!origineAutorisee(origine)) return reponse({ ok: false, code: "origine" }, 403);

  let corps: unknown;
  try {
    corps = await req.json();
  } catch {
    return reponse({ ok: false, code: "champs" }, 400);
  }
  const verdict = verifierDemande(corps);
  // Un robot reçoit la même réponse qu'une personne : il n'apprend rien. Rien n'est enregistré.
  if (!verdict.ok) return verdict.raison === "robot" ? reponse({ ok: true }) : reponse({ ok: false, code: "champs" }, 400);
  const d = verdict.demande;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const cleAdmin = getAdminKey();
  if (!supabaseUrl || !cleAdmin) return reponse({ ok: false, code: "indisponible" }, 503);
  const admin = createClient(supabaseUrl, cleAdmin);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "inconnue";
  const empreinteAdresse = await empreinte(`${Deno.env.get("DEMANDES_MARQUES_SEL") ?? "capsela"}:${ip}`);
  const depuis = new Date(Date.now() - 3600 * 1000).toISOString();
  const { count, error: erreurCompte } = await admin
    .from("demandes_marques")
    .select("id", { count: "exact", head: true })
    .eq("empreinte_adresse", empreinteAdresse)
    .gte("cree_le", depuis);
  if (!erreurCompte && (count ?? 0) >= PLAFOND_HEURE) return reponse({ ok: false, code: "trop" }, 429);

  const { error } = await admin.from("demandes_marques").insert({ marque: d.marque, site: d.site, email: d.email, langue: d.langue, empreinte_adresse: empreinteAdresse });
  const enregistree = !error;
  if (error) console.error("[demande-marque] enregistrement impossible :", error.code, error.message);
  const envoyee = await prevenirParEmail(d);
  // Confirmé si la demande est quelque part où on la lira : la table, ou la boîte de réception.
  if (!enregistree && !envoyee) return reponse({ ok: false, code: "indisponible" }, 503);
  return reponse({ ok: true });
});
