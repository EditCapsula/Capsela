"use client";

import { useEffect, useState } from "react";
import BottomSheet from "@/components/BottomSheet";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Input from "@/components/Input";
import { erreurLigne, ordreSuivant, VARIABLES_TEXTES, type LigneTexte, type TypeTexte } from "@/lib/textesApp";
import { enregistrerTexte, lireTextesApp, type TexteSaisi } from "@/lib/textesAppDonnees";

/*
 * L'ONGLET « TEXTES » DE L'ADMINISTRATION (03/12/2026, demandé : « pour être indépendante », point 3). Les astuces de l'écran de
 * chargement et le centre d'aide (Réglages › Aide & Support), lus dans `textes_app` (migration 0071, textesApp.ts). On modifie, on
 * ajoute, on masque : aucune suppression, une ligne masquée reste dans la liste et se réaffiche d'un geste. Une modification vaut au
 * prochain lancement de l'app (l'écran de chargement lit la version gardée sur l'appareil) ; le centre d'aide, dès sa réouverture.
 */

const ZONE = "capin bg-card border border-border rounded-bloc px-[17px] py-[13px] text-[14px] text-ink font-sans w-full leading-[1.5] min-h-[110px]";

function Champ({ titre, aide, children }: { titre: string; aide?: string; children: React.ReactNode }) {
  return (
    <label className="block mt-[16px]">
      <span className="t-surtitre text-muted">{titre}</span>
      {aide && <span className="block text-[11.5px] text-muted mt-[4px] leading-[1.4]">{aide}</span>}
      <span className="block mt-[8px]">{children}</span>
    </label>
  );
}

const vide = (type: TypeTexte, ordre: number, rubrique: string | null = null): TexteSaisi => ({
  type,
  rubrique,
  ordre,
  titre: null,
  texte: "",
  titre_en: null,
  texte_en: null,
  visible: true,
});

function Editeur({ ligne, depart, rubriques, onFermer, onEnregistre }: {
  ligne: LigneTexte | null;
  depart: TexteSaisi;
  rubriques: string[];
  onFermer: () => void;
  onEnregistre: () => void;
}) {
  const [saisi, setSaisi] = useState<TexteSaisi>(depart);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const aide = saisi.type === "aide";
  const maj = (champ: Partial<TexteSaisi>) => (setSaisi((s) => ({ ...s, ...champ })), setMessage(null));
  const erreur = erreurLigne({ type: saisi.type, rubrique: saisi.rubrique, titre: saisi.titre, texte: saisi.texte });

  const enregistrer = async () => {
    if (erreur) return setMessage(erreur);
    setEnvoi(true);
    const r = await enregistrerTexte(ligne?.id ?? null, saisi);
    setEnvoi(false);
    if (!r.ok) return setMessage(r.erreur);
    onEnregistre();
  };

  return (
    <BottomSheet title={ligne ? (aide ? "Modifier la question" : "Modifier l'astuce") : aide ? "Ajouter une question" : "Ajouter une astuce"} open onClose={onFermer}>
      {aide && (
        <>
          <Champ titre="Rubrique" aide={rubriques.length ? `Existantes : ${rubriques.join(", ")}` : undefined}>
            <Input value={saisi.rubrique ?? ""} onChange={(e) => maj({ rubrique: e.target.value })} list="rubriques-aide" placeholder="Mon dressing" />
            <datalist id="rubriques-aide">
              {rubriques.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </Champ>
          <Champ titre="Question">
            <Input value={saisi.titre ?? ""} onChange={(e) => maj({ titre: e.target.value })} placeholder="Comment ajouter une pièce ?" />
          </Champ>
        </>
      )}
      <Champ
        titre={aide ? "Réponse" : "Texte de l'astuce"}
        aide={`{generations} est remplacé par ${VARIABLES_TEXTES.generations.explication} (${VARIABLES_TEXTES.generations.fr}).`}
      >
        <textarea className={ZONE} value={saisi.texte} onChange={(e) => maj({ texte: e.target.value })} maxLength={600} />
      </Champ>
      <Champ titre="En anglais (facultatif)" aide={aide ? "Le centre d'aide ne s'affiche qu'en français pour l'instant." : "Sans traduction, l'app en anglais montre la version anglaise d'origine si elle existe, sinon le texte français."}>
        {aide && <Input value={saisi.titre_en ?? ""} onChange={(e) => maj({ titre_en: e.target.value })} placeholder="Question" className="mb-[8px]" />}
        <textarea className={ZONE} value={saisi.texte_en ?? ""} onChange={(e) => maj({ texte_en: e.target.value })} maxLength={600} />
      </Champ>
      <Champ titre="Position" aide="Les textes s'affichent du plus petit nombre au plus grand.">
        <Input value={String(saisi.ordre)} onChange={(e) => maj({ ordre: Number(e.target.value.replace(/\D/g, "") || 0) })} inputMode="numeric" className="w-[120px]" />
      </Champ>
      <label className="flex items-center justify-between gap-3 mt-[18px] cursor-pointer">
        <span>
          <span className="block t-titre-ligne text-ink">Affiché dans l&apos;app</span>
          <span className="block text-[12px] text-muted mt-[2px]">Masqué, il reste ici et se réaffiche d&apos;un geste.</span>
        </span>
        <input type="checkbox" className="w-[22px] h-[22px] accent-[var(--color-terracotta-deep)]" checked={saisi.visible} onChange={(e) => maj({ visible: e.target.checked })} />
      </label>
      {message && (
        <p role="alert" className="text-[12.5px] text-rust mt-[12px] leading-[1.45]">
          {message}
        </p>
      )}
      <Button variante="principal" className="mt-5" disabled={envoi} onClick={() => void enregistrer()}>
        {envoi ? "Enregistrement…" : "Enregistrer"}
      </Button>
      <Button variante="contour" className="mt-[10px]" onClick={onFermer}>
        Annuler
      </Button>
    </BottomSheet>
  );
}

function Ligne({ titre, texte, visible, onClick }: { titre?: string | null; texte: string; visible: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full text-left px-4 py-[13px] border-b border-border last:border-b-0 cursor-pointer active:bg-selected-bg">
      {titre && <span className="block t-titre-ligne text-ink">{titre}</span>}
      <span className={"block text-[13px] leading-[1.45] " + (titre ? "text-muted-3 mt-[3px] line-clamp-2" : "text-ink")}>{texte}</span>
      {!visible && <span className="inline-block mt-[6px] text-[11px] font-semibold text-muted-3 bg-chip-soft-bg rounded-full px-[9px] py-[2px]">Masqué</span>}
    </button>
  );
}

export default function AdminTextes() {
  const [lignes, setLignes] = useState<LigneTexte[] | null | undefined>(undefined);
  const [tour, setTour] = useState(0);
  const [edition, setEdition] = useState<{ ligne: LigneTexte | null; depart: TexteSaisi } | null>(null);
  const [confirme, setConfirme] = useState<string | null>(null);

  useEffect(() => {
    let annule = false;
    void lireTextesApp(true).then((l) => {
      if (!annule) setLignes(l);
    });
    return () => {
      annule = true;
    };
  }, [tour]);

  if (lignes === undefined) return <p className="text-[13px] text-muted-3 mt-[16px]">Chargement…</p>;
  if (lignes === null)
    return (
      <p className="text-[13px] text-ink mt-[18px] leading-[1.5]">
        La table des textes ne répond pas. Si la migration 0071 n&apos;est pas encore exécutée, l&apos;app affiche les textes écrits dans son code ;
        ils deviennent modifiables ici une fois la migration faite.
      </p>
    );

  const astuces = lignes.filter((l) => l.type === "astuce");
  const aide = lignes.filter((l) => l.type === "aide");
  const rubriques = [...new Set(aide.map((l) => l.rubrique ?? "").filter(Boolean))];
  const ouvrir = (ligne: LigneTexte) =>
    setEdition({
      ligne,
      depart: { type: ligne.type, rubrique: ligne.rubrique, ordre: ligne.ordre, titre: ligne.titre, texte: ligne.texte, titre_en: ligne.titre_en, texte_en: ligne.texte_en, visible: ligne.visible },
    });

  return (
    <div className="pb-[40px]">
      {confirme && (
        <p role="status" className="text-[12.5px] text-ink mt-[14px]">
          {confirme}
        </p>
      )}

      <div className="t-surtitre text-muted mt-[22px] mb-[6px]">Astuces de l&apos;écran de chargement</div>
      <p className="text-[12px] text-muted leading-[1.45] mb-[10px]">Une astuce au hasard à chaque ouverture de l&apos;app. Prise en compte au lancement suivant.</p>
      <Card className="overflow-hidden">
        {astuces.map((l) => (
          <Ligne key={l.id} texte={l.texte} visible={l.visible} onClick={() => ouvrir(l)} />
        ))}
      </Card>
      <Button variante="secondaire" className="mt-[10px]" onClick={() => setEdition({ ligne: null, depart: vide("astuce", ordreSuivant(lignes, "astuce")) })}>
        Ajouter une astuce
      </Button>

      <div className="t-surtitre text-muted mt-[28px] mb-[6px]">Centre d&apos;aide</div>
      <p className="text-[12px] text-muted leading-[1.45] mb-[10px]">Réglages › Aide & Support › Centre d&apos;aide. Les questions sont groupées par rubrique.</p>
      {rubriques.map((r) => (
        <div key={r} className="mt-[12px]">
          <div className="text-[12.5px] font-semibold text-ink-soft mb-[6px]">{r}</div>
          <Card className="overflow-hidden">
            {aide
              .filter((l) => l.rubrique === r)
              .map((l) => (
                <Ligne key={l.id} titre={l.titre} texte={l.texte} visible={l.visible} onClick={() => ouvrir(l)} />
              ))}
          </Card>
        </div>
      ))}
      <Button variante="secondaire" className="mt-[12px]" onClick={() => setEdition({ ligne: null, depart: vide("aide", ordreSuivant(lignes, "aide"), rubriques[0] ?? null) })}>
        Ajouter une question
      </Button>

      {edition && (
        <Editeur
          key={edition.ligne?.id ?? "nouveau"}
          ligne={edition.ligne}
          depart={edition.depart}
          rubriques={rubriques}
          onFermer={() => setEdition(null)}
          onEnregistre={() => {
            setEdition(null);
            setConfirme("Texte enregistré.");
            setTour((t) => t + 1);
          }}
        />
      )}
    </div>
  );
}
