"use client";

import { useState } from "react";
import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";

/**
 * LE CHAMP DE SAISIE (02/10/2026, audit design system : « chaque écran a ses propres champs stylés en dur »).
 * Un seul style pour les champs de texte, de date et de liste : fond de carte, filet fin, coin `bloc`,
 * 14 px, `font-sans`, pleine largeur. `capin` retire le contour du navigateur et colore le texte d'aide
 * (globals.css). Marges, remplissage horizontal particulier (`pr-[46px]` pour un bouton « œil ») et
 * `ref`, `aria-*`, `type`… se passent comme sur un `<input>`.
 *
 * Non concernés : les champs posés DANS une ligne (fond transparent, sans filet : heure de réception,
 * dates de la valise) — ce ne sont pas des champs autonomes.
 */
const CHAMP = "capin bg-card border border-border rounded-bloc px-[17px] py-[15px] text-[14px] text-ink font-sans";

/** Pleine largeur, sauf si l'appelant impose la sienne (`w-[120px]`). */
const largeur = (className: string) => (/(^|\s)w-/.test(className) ? "" : " w-full");

export default function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={CHAMP + largeur(className) + (className ? " " + className : "")} />;
}

/**
 * LA LISTE (01/12/2026, signalé : le chevron de la tranche d'âge n'était pas aligné sur l'œil du mot de passe, juste au-dessus). La
 * flèche du système (placée par Android ou iOS, chacun à sa façon) est retirée (`appearance-none`) ; un chevron dessiné prend la place
 * de l'œil de ChampMotDePasse — même cible de 44 px à 2 px du bord, même taille, même couleur —, et le texte garde le retrait des champs.
 */
export function Select({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={"relative" + largeur(className)}>
      <select {...props} className={CHAMP + " w-full appearance-none pr-[48px] cursor-pointer" + (className ? " " + className : "")}>
        {children}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute right-[2px] top-1/2 -translate-y-1/2 w-[44px] h-[44px] flex items-center justify-center text-muted">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </span>
    </div>
  );
}

/**
 * CHAMP MOT DE PASSE (02/11/2026, demandé : « une icône pour voir le mot de passe dans les champs, pas un lien en dessous »). L'œil est
 * DANS le champ, à droite, dans une cible de 44 px ; il bascule l'affichage de ce seul champ. Connexion, création de compte et
 * nouveau mot de passe l'utilisent tous : un seul dessin, un seul comportement.
 */
export function ChampMotDePasse({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={"pr-[48px]" + (className ? " " + className : "")} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={visible}
        className="absolute right-[2px] top-1/2 -translate-y-1/2 w-[44px] h-[44px] flex items-center justify-center text-muted cursor-pointer"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  );
}

/**
 * UN CHAMP ET SON ICÔNE (07/12/2026, création de compte : prénom et e-mail portent une icône, comme le mot de passe porte son œil).
 * L'icône est décorative : même place, même taille, même couleur que l'œil de ChampMotDePasse, et elle ne capte aucun geste.
 */
export function ChampAvecIcone({ icone, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { icone: "personne" | "enveloppe" }) {
  return (
    <div className="relative">
      <Input {...props} className={"pr-[48px]" + (className ? " " + className : "")} />
      <span aria-hidden="true" className="pointer-events-none absolute right-[2px] top-1/2 -translate-y-1/2 w-[44px] h-[44px] flex items-center justify-center text-muted">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {icone === "personne" ? (
            <>
              <circle cx="12" cy="8" r="3.6" />
              <path d="M4.8 20c.9-3.6 3.7-5.6 7.2-5.6s6.3 2 7.2 5.6" />
            </>
          ) : (
            <>
              <rect x="3" y="5.5" width="18" height="13" rx="2.2" />
              <path d="M3.8 7l8.2 6 8.2-6" />
            </>
          )}
        </svg>
      </span>
    </div>
  );
}
