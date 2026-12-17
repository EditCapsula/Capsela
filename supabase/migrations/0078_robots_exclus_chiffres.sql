-- LES ROBOTS DE TEST EXCLUS DES CHIFFRES (17/12/2026, demandé : « prépare la migration d'exclusion »). 15 comptes créés du 23/11 au
-- 16/12/2026 portent tous la ville « Mendocino County » (lue sur le GPS de l'appareil) et le même profil, le premier de chaque question
-- de l'onboarding (style minimaliste, silhouette sablier) : les appareils du rapport de pré-lancement de Google Play, qui parcourent
-- l'app tout seuls. Ils sortent des chiffres de l'administration comme les comptes administrateurs et de test (migration 0076).
--
-- Le critère est double, pour ne jamais écarter une vraie personne de Mendocino : la ville ET le style minimaliste parmi ses styles.
-- Aucun compte n'est supprimé ni modifié : seule `compte_exclu_des_chiffres` est remplacée ; les fonctions qui l'appellent
-- (admin_statistiques, admin_inscriptions, admin_repartitions) en profitent sans changer. Réversible : réexécuter la fonction de la 0076.

create or replace function public.compte_exclu_des_chiffres(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.administrateurs a where a.user_id = p_user)
      or exists (select 1 from public.comptes_test t where t.user_id = p_user)
      or exists (
        select 1 from public.profiles p
        where p.id = p_user
          and p.city = 'Mendocino County'
          and 'minimaliste' = any (coalesce(p.styles, '{}'::text[]))
      );
$$;
revoke all on function public.compte_exclu_des_chiffres(uuid) from public, anon, authenticated;

-- Vérifier ensuite (lecture seule) : combien de comptes la règle des robots écarte.
--   select count(*) from public.profiles
--   where city = 'Mendocino County' and 'minimaliste' = any (coalesce(styles, '{}'::text[]));
