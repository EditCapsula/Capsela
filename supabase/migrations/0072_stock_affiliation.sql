-- 0072 · LA DISPONIBILITÉ DES PIÈCES AFFILIÉES (03/12/2026, demandé : « si une pièce est out of stock, que se passe-t-il ? »).
--
-- Deux colonnes du catalogue, écrites chaque jour par la vérification du stock (.github/workflows/stock-affiliation.yml) :
--   · affiliation_disponible : true en stock, false épuisée ou retirée du site du marchand, null jamais vérifiée ;
--   · affiliation_verifiee_le : la date de la dernière vérification.
-- L'app masque « Acheter » seulement quand la valeur vaut false ; null (avant la première vérification) l'affiche, comme avant.
-- Le lien d'affiliation n'est jamais modifié. Aucune donnée existante n'est touchée.

alter table public.vestiaire_universel add column if not exists affiliation_disponible boolean;
alter table public.vestiaire_universel add column if not exists affiliation_verifiee_le timestamptz;

-- Annuler :
-- alter table public.vestiaire_universel drop column if exists affiliation_verifiee_le;
-- alter table public.vestiaire_universel drop column if exists affiliation_disponible;
