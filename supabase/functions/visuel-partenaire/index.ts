// visuel-partenaire — LA PHOTO DU PARTENAIRE, DÉTOURÉE (06/12/2026, demandé : « on affiche de façon détourée les visuels du partenaire,
// mais s'il n'y a plus de stock pour une pièce on revient sur le visuel précédent »).
//
// Appelée par la vérification quotidienne du stock (scripts/verifier-stock-affiliation.mjs), avec la clé privilégiée seulement : ni
// l'app ni une personne connectée ne l'appellent. Entrée : { item_id, photo_url, empreinte }. La photo du flux du marchand est
// téléchargée, détourée par Photoroom (_shared/detourage.ts, la clé PHOTOROOM_API_KEY du détourage du dressing), convertie en WebP,
// rangée dans catalog-images/affilie/{id}-{empreinte}.webp (ou .png si la conversion échoue), puis rattachée à la pièce (affiliate_image_url). Le visuel généré de la
// pièce (url_image) n'est JAMAIS touché : c'est lui que l'app reprend quand la pièce est épuisée (vestiaire.ts).
//
// Déploiement : automatique au merge sur main (workflow « Déployer les fonctions Supabase »).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { ADMIN_KEY_MISSING, getAdminKey } from "../_shared/adminKey.ts";
import { estAppelantAdmin } from "../_shared/protection.ts";
import { detourerAvecFournisseur, TAILLE_SOURCE_MAX_OCTETS } from "../_shared/detourage.ts";
import { toWebp } from "../_shared/webp.ts";

const BUCKET = "catalog-images";

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const cleAdmin = getAdminKey();
  if (!supabaseUrl || !cleAdmin) return json({ error: ADMIN_KEY_MISSING }, 500);
  if (!estAppelantAdmin(req.headers.get("Authorization"), req.headers.get("apikey"), cleAdmin)) return json({ error: "Réservé à l'administration." }, 401);
  const cleDetourage = Deno.env.get("PHOTOROOM_API_KEY");
  if (!cleDetourage) return json({ error: "Détourage non configuré (PHOTOROOM_API_KEY)." }, 500);

  let itemId = 0;
  let photoUrl = "";
  let empreinte = "";
  try {
    const b = await req.json();
    itemId = Number(b.item_id);
    photoUrl = String(b.photo_url ?? "");
    empreinte = String(b.empreinte ?? "");
  } catch {
    return json({ error: "Requête illisible." }, 400);
  }
  if (!Number.isInteger(itemId) || itemId <= 0 || !/^https:\/\//.test(photoUrl) || !/^[0-9a-f]{8}$/.test(empreinte)) return json({ error: "Paramètres invalides." }, 400);

  // La photo du marchand : téléchargée, bornée en taille.
  const source = await fetch(photoUrl).catch(() => null);
  if (!source || !source.ok) return json({ error: `Photo du partenaire introuvable (${source?.status ?? "réseau"}).` }, 502);
  const octets = new Uint8Array(await source.arrayBuffer());
  if (!octets.length || octets.length > TAILLE_SOURCE_MAX_OCTETS) return json({ error: "Photo du partenaire trop lourde ou vide." }, 422);

  const detoure = await detourerAvecFournisseur(fetch, cleDetourage, octets);
  if (!detoure.ok) return json({ error: `Détourage impossible (${detoure.code}).` }, 502);
  // Photoroom rend un PNG (en-tête Accept) : converti en WebP ; si la conversion échoue, toWebp rend le PNG tel quel (son extension).
  const { bytes, contentType, ext } = await toWebp(detoure.octets);

  const admin = createClient(supabaseUrl, cleAdmin);
  const chemin = `affilie/${itemId}-${empreinte}.${ext}`;
  const { error: errUpload } = await admin.storage.from(BUCKET).upload(chemin, bytes, { contentType, upsert: true, cacheControl: "31536000" });
  if (errUpload) return json({ error: `Rangement impossible : ${errUpload.message}` }, 500);
  const url = admin.storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl;
  const { error: errMaj } = await admin.from("vestiaire_universel").update({ affiliate_image_url: url }).eq("id", itemId);
  if (errMaj) return json({ error: `Rattachement impossible : ${errMaj.message}` }, 500);
  return json({ ok: true, affiliate_image_url: url });
});
