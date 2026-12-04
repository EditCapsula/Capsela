import { describe, it } from "vitest";
import { mkdirSync, writeFileSync } from "fs";
import { createClient } from "@supabase/supabase-js";
import { rowToCatalogItem, type VestiaireRow } from "../src/lib/vestiaire";
import { CHALEUR_HORS_SAISON, computeDefaultCapsule, weatherForDay } from "../src/lib/capsule";
import {
  estChaussureDeGrandFroid,
  estContexteMaison,
  estRobePull,
  estSweat,
  estVesteBlazer,
  evaluateBlocking,
  generateOutfitWithFallback,
  SEUIL_GRAND_FROID,
  SEUIL_MANTEAU,
} from "../src/lib/logic";
import { DATE_CONTEXTS, OCCASIONS, WORK_MODES } from "../src/lib/data";
import { formalityOf } from "../src/lib/attributes";
import { STYLE_ID_TO_CATALOG_LABEL, type StyleId } from "../src/lib/profile";
import type { CatalogItem } from "../src/lib/catalog";
import type { CapsuleSeason, DateContext, Item, OccasionKey, WorkMode } from "../src/lib/types";
import { assertCatalogueStyles, profilAudit } from "./harnaisAudit";

/*
 * RECETTE D'UN PROFIL (04/12/2026, demandé : « des agents de recette, par exemple pour tester un profil homme avec x styles : quelles
 * sont les tenues obtenues pour chaque température de l'hiver et chaque occasion »). LECTURE SEULE : le catalogue est lu, rien n'est
 * écrit dans la base.
 *
 * CONFIGURATION GELÉE (règle d'audit, point 1) — modifiable par variables d'environnement, valeurs par défaut entre parenthèses :
 *   · RECETTE_GENRE (homme) et RECETTE_STYLES (minimaliste,casual_chic) : le profil, sans couleurs ni colorimétrie ;
 *   · RECETTE_SAISON (Hiver) et RECETTE_TEMPERATURES (-2,2,5,8,12) : la capsule de la saison, recalculée à chaque température comme
 *     dans l'app (computeDefaultCapsule) ;
 *   · RECETTE_TIRAGES (3) : tirages du moteur par case ;
 *   · le dressing est VIDE : la tenue est tirée dans la capsule, comme pour une personne qui n'a encore rien ajouté. Une recette avec
 *     un dressing type est une autre configuration (point 4 : ne pas extrapoler).
 *   · occasions : toutes, avec les modes de travail (Présentiel, Télétravail, Entretien) et les rendez-vous (cinq types).
 *
 * SORTIE : sorties/recette-<profil>.html (la planche, images comprises) et le résumé des écarts dans la console. Les contrôles ne jugent
 * que ce qu'une règle écrite dit ; le reste est à juger à l'œil sur la planche.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SB_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const GENRE = (process.env.RECETTE_GENRE || "homme") as "homme" | "femme";
const STYLES = (process.env.RECETTE_STYLES || "minimaliste,casual_chic").split(",").map((s) => s.trim()).filter(Boolean);
const SAISON = (process.env.RECETTE_SAISON || "Hiver") as CapsuleSeason;
const TEMPERATURES = (process.env.RECETTE_TEMPERATURES || "-2,2,5,8,12").split(",").map(Number);
const TIRAGES = Number(process.env.RECETTE_TIRAGES || 3);

interface Situation {
  occasion: OccasionKey;
  workMode: WorkMode;
  dateContext: DateContext;
  libelle: string;
}

function situations(): Situation[] {
  const out: Situation[] = [];
  for (const [occasion, libelle] of OCCASIONS) {
    if (occasion === "travail_formel") for (const m of WORK_MODES) out.push({ occasion, workMode: m, dateContext: "Verre", libelle: `${libelle} · ${m}` });
    else if (occasion === "date") for (const [d] of DATE_CONTEXTS) out.push({ occasion, workMode: "Présentiel", dateContext: d, libelle: `${libelle} · ${d}` });
    else out.push({ occasion, workMode: "Présentiel", dateContext: "Verre", libelle });
  }
  return out;
}

/** Les contrôles des règles arbitrées : chaque écart dit la règle et ce qui ne va pas. */
function controler(pieces: Item[], s: Situation, temp: number, missing: string[], weather: ReturnType<typeof weatherForDay>): string[] {
  const ecarts: string[] = [];
  const maison = estContexteMaison(s.occasion, s.workMode);
  const chaussures = pieces.filter((p) => p.cat === "chaussures");
  if (missing.length) ecarts.push(`Manque signalé : ${missing.join(", ")}`);
  if (!chaussures.length) ecarts.push("Aucune paire de chaussures");
  if (maison) {
    if (chaussures.some((c) => c.shoeType !== "Chaussures d'intérieur")) ecarts.push("R-B13 : des chaussures de ville à la maison");
    if (pieces.some((p) => p.cat === "sac")) ecarts.push("R-B14 : un sac à la maison");
    if (pieces.some((p) => p.cat === "veste" || p.cat === "manteau")) ecarts.push("R-B12 : une veste ou un manteau à la maison");
  } else if (s.occasion !== "sport") {
    if (temp <= SEUIL_GRAND_FROID && chaussures.length && !chaussures.some(estChaussureDeGrandFroid) && s.occasion !== "soiree")
      ecarts.push(`R-S35 : ${chaussures.map((c) => c.name).join(", ")} par ${temp}° (bottines ou bottes attendues)`);
    if (temp < SEUIL_MANTEAU && !pieces.some((p) => p.cat === "manteau")) ecarts.push(`Sous ${SEUIL_MANTEAU}° : pas de manteau dans la tenue`);
    if (temp <= SEUIL_GRAND_FROID && pieces.some((p) => p.cat === "robe" && !estRobePull(p)) && !pieces.some((p) => p.cat === "pull" || p.cat === "veste"))
      ecarts.push("R-S36 : une robe sans maille par grand froid");
  }
  if (pieces.some(estVesteBlazer) && pieces.some(estSweat)) ecarts.push("R-B27 : un blazer avec un sweat");
  if (chaussures.some((c) => ["Sandales", "Sandales à talons", "Espadrilles"].includes(c.shoeType ?? "")) && temp < 15) ecarts.push("R-B22 : des chaussures d'été sous 15°");
  // R-B7 (porté il y a moins de deux jours) dépend de l'historique : sans objet ici, le catalogue n'a pas d'historique de port.
  for (const h of evaluateBlocking(pieces, s.occasion, weather, s.workMode, s.dateContext)) if (h.id !== "R-B7") ecarts.push(`${h.id} : ${h.message}`);
  return ecarts;
}

const echapper = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

describe("recette d'un profil — tenues par température et par occasion", () => {
  it("compose la planche et liste les écarts aux règles", async () => {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) throw new Error("SUPABASE_URL et SB_SECRET_KEY sont requis.");
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: rows, error } = await supabase.from("vestiaire_universel").select("*").order("id", { ascending: true }).returns<VestiaireRow[]>();
    if (error) throw new Error(`Lecture impossible : ${error.message}`);
    const pool = rows
      .filter((r) => (r as VestiaireRow & { frozen?: boolean }).frozen !== true)
      .map(rowToCatalogItem)
      .filter((it): it is CatalogItem => Boolean(it));
    const profil = profilAudit({ gender: GENRE, styles: STYLES });
    assertCatalogueStyles(pool, profil.styles as StyleId[]);
    const nomProfil = `${GENRE} · ${STYLES.map((s) => STYLE_ID_TO_CATALOG_LABEL[s as StyleId]).join(" + ")}`;
    console.log(`\n════════ RECETTE — ${nomProfil} — capsule ${SAISON} — ${TEMPERATURES.join("°, ")}° — ${TIRAGES} tirages par case ════════`);

    const sits = situations();
    let html = "";
    let totalTenues = 0;
    let totalEcarts = 0;
    const parRegle = new Map<string, number>();
    for (const temp of TEMPERATURES) {
      const meteo = weatherForDay(temp, "Nuageux", SAISON, CHALEUR_HORS_SAISON);
      const capsule = computeDefaultCapsule(profil, meteo, [], SAISON, pool);
      console.log(`\n── ${temp}° — capsule de ${capsule.length} pièces ──`);
      // La capsule elle-même : ce que le moteur avait à disposition, avec les bornes de température et la formalité de chaque pièce.
      const borne = (p: CatalogItem) => `${p.meteoMinTemp ?? "–"}°/${p.meteoMaxTemp ?? "–"}°`;
      const lignesCapsule = [...capsule].sort((a, b) => a.cat.localeCompare(b.cat));
      for (const p of lignesCapsule) console.log(`    [capsule] ${p.cat.padEnd(11)} ${p.name} · ${p.shoeType ?? p.subtype ?? ""} · bornes ${borne(p)} · formalité ${formalityOf(p)} · #${p.id}`);
      html += `<section><h2>${temp}° <small>capsule de ${capsule.length} pièces</small></h2><details><summary>La capsule (${capsule.length} pièces)</summary><ul class="capsule">${lignesCapsule
        .map((p) => `<li>${echapper(p.cat)} · ${echapper(p.name)} · bornes ${borne(p)} · formalité ${formalityOf(p)} · #${p.id}</li>`)
        .join("")}</ul></details>`;
      for (const s of sits) {
        html += `<div class="situation"><h3>${echapper(s.libelle)}</h3><div class="tirages">`;
        for (let k = 0; k < TIRAGES; k++) {
          const r = generateOutfitWithFallback(capsule, meteo, s.occasion, s.workMode, s.dateContext, [], GENRE, SAISON);
          const pieces = r.ids.map((id) => capsule.find((i) => i.id === id)).filter((i): i is CatalogItem => Boolean(i));
          const ecarts = controler(pieces, s, temp, r.missingCats, meteo);
          totalTenues++;
          if (ecarts.length) totalEcarts++;
          for (const e of ecarts) {
            const regle = e.split(" : ")[0];
            parRegle.set(regle, (parRegle.get(regle) ?? 0) + 1);
          }
          if (ecarts.length) console.log(`  ${s.libelle} #${k + 1} : ${pieces.map((p) => p.name).join(" + ")}\n      ⚠ ${ecarts.join("\n      ⚠ ")}`);
          const infos = [r.formalityDowngraded ? "formalité abaissée" : "", r.occasionRelachee ? "occasion relâchée" : ""].filter(Boolean);
          html += `<div class="tenue${ecarts.length ? " ecart" : ""}"><div class="pieces">${
            pieces.length
              ? pieces
                  .map((p) => `<figure>${p.imageUrl ? `<img src="${echapper(p.imageUrl)}" alt="" loading="lazy">` : `<div class="vide"></div>`}<figcaption>${echapper(p.name)}<span>${echapper(p.cat)}${p.shoeType ? ` · ${echapper(p.shoeType)}` : ""} · #${p.id}</span></figcaption></figure>`)
                  .join("")
              : `<p class="aucune">Aucune tenue</p>`
          }</div>${infos.length ? `<p class="info">${infos.join(" · ")}</p>` : ""}${ecarts.length ? `<ul>${ecarts.map((e) => `<li>${echapper(e)}</li>`).join("")}</ul>` : ""}</div>`;
        }
        html += `</div></div>`;
      }
      html += `</section>`;
    }

    const resume = [...parRegle].sort((a, b) => b[1] - a[1]);
    console.log(`\n════════ RÉSUMÉ — ${totalEcarts} tenues sur ${totalTenues} avec au moins un écart ════════`);
    for (const [r, n] of resume) console.log(`  ${r.padEnd(40)} ${n}`);

    const page = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Recette ${echapper(nomProfil)}</title><style>
:root{--creme:#f3eee5;--carte:#fbf8f3;--encre:#1d1a16;--doux:#6f665c;--terre:#9c5b43;--bord:#e4dccf;--alerte:#b3462f}
*{box-sizing:border-box}body{margin:0;background:var(--creme);color:var(--encre);font:14px/1.45 system-ui,-apple-system,sans-serif;padding:24px 16px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:18px;margin:32px 0 12px;border-bottom:1px solid var(--bord);padding-bottom:6px}h2 small{font-weight:400;color:var(--doux);font-size:13px}
h3{font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:var(--terre);margin:18px 0 8px}
.resume{background:var(--carte);border:1px solid var(--bord);border-radius:14px;padding:12px 16px;margin:12px 0}.resume li{margin:2px 0}
.tirages{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}
.tenue{background:var(--carte);border:1px solid var(--bord);border-radius:14px;padding:10px}.tenue.ecart{border-color:var(--alerte)}
.pieces{display:flex;flex-wrap:wrap;gap:8px}figure{margin:0;width:84px}img,.vide{width:84px;height:100px;object-fit:contain;background:#fff;border-radius:8px;display:block}
figcaption{font-size:11px;line-height:1.25;margin-top:4px}figcaption span{display:block;color:var(--doux)}
ul.capsule{color:var(--encre);columns:2;font-size:12px}details{margin:0 0 8px}ul{margin:8px 0 0;padding-left:18px;color:var(--alerte);font-size:12px}.info{margin:6px 0 0;font-size:12px;color:var(--doux)}.aucune{color:var(--alerte)}
</style></head><body><h1>Recette · ${echapper(nomProfil)}</h1><p>Capsule ${echapper(SAISON)}, dressing vide, ${TIRAGES} tirages du moteur par occasion et par température. Catalogue lu le ${new Date().toLocaleDateString("fr-FR")}.</p>
<div class="resume"><strong>${totalEcarts} tenues sur ${totalTenues} avec au moins un écart aux règles.</strong>${resume.length ? `<ul>${resume.map(([r, n]) => `<li>${echapper(r)} : ${n}</li>`).join("")}</ul>` : ""}</div>${html}</body></html>`;
    mkdirSync("sorties", { recursive: true });
    const fichier = `sorties/recette-${GENRE}-${STYLES.join("-")}-${SAISON.toLowerCase()}.html`;
    writeFileSync(fichier, page);
    console.log(`\nPlanche : ${fichier}`);
  });
});
