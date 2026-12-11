-- 0073 — LES MATIÈRES DU DRESSING (11/12/2026)
-- La liste des matières de l'app a été élargie le 24/08/2026 (Cachemire, Viscose, Daim, Velours, Polyester, Nylon) sans la contrainte
-- de dressing_items (migration 0021) : une pièce dont l'analyse photo retenait l'une d'elles ne s'enregistrait pas (erreur 23514,
-- signalée par la propriétaire à l'ajout d'une jupe en velours). L'app n'écrit plus que les sept d'origine en attendant cette migration
-- (src/lib/dressing.ts, matiereEnBase) ; une fois exécutée, la matière choisie est enregistrée telle quelle.
-- Non destructive : la contrainte est remplacée par une liste qui contient l'ancienne ; aucune ligne n'est modifiée.

alter table public.dressing_items drop constraint if exists dressing_items_matiere_check;
alter table public.dressing_items add constraint dressing_items_matiere_check check (
  matiere is null or matiere in (
    'Coton', 'Lin', 'Laine', 'Cachemire', 'Soie', 'Viscose', 'Cuir', 'Daim', 'Denim', 'Velours', 'Polyester', 'Nylon', 'Synthétique'
  )
);
