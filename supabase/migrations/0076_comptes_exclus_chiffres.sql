-- LES CHIFFRES DE L'ADMINISTRATION SANS LES COMPTES ADMINISTRATEURS ET DE TEST (16/12/2026, demandé : « exclus les comptes
-- administrateurs et de test »).
--
-- · `comptes_test` : les comptes de test, désignés depuis la fiche d'un compte (Administration › Comptes). Une ligne par compte.
-- · `compte_exclu_des_chiffres(uid)` : vrai pour un compte administrateur (table `administrateurs`, migration 0070) ou de test.
-- · `admin_statistiques`, `admin_inscriptions` et `admin_repartitions` (migration 0072) sont réécrites à l'identique, sans ces
--   comptes ; `admin_statistiques` dit aussi combien sont exclus (`comptes_exclus`). Les chiffres du catalogue ne changent pas.
-- · `admin_utilisateur` (la fiche) dit si le compte est de test. La liste des comptes les montre toujours tous.
--
-- Aucune donnée existante n'est modifiée ni supprimée : une table créée, des fonctions remplacées. Réversible : bloc « Annuler » en bas.

-- 1. Les comptes de test
create table if not exists public.comptes_test (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ajoute_le timestamptz not null default now()
);
alter table public.comptes_test enable row level security;
revoke all on public.comptes_test from anon;
drop policy if exists "comptes_test lecture administrateurs" on public.comptes_test;
create policy "comptes_test lecture administrateurs" on public.comptes_test for select using (public.est_administrateur());
drop policy if exists "comptes_test ajout administrateurs" on public.comptes_test;
create policy "comptes_test ajout administrateurs" on public.comptes_test for insert with check (public.est_administrateur());
drop policy if exists "comptes_test retrait administrateurs" on public.comptes_test;
create policy "comptes_test retrait administrateurs" on public.comptes_test for delete using (public.est_administrateur());

-- 2. Un compte exclu des chiffres
create or replace function public.compte_exclu_des_chiffres(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.administrateurs a where a.user_id = p_user)
      or exists (select 1 from public.comptes_test t where t.user_id = p_user);
$$;
revoke all on function public.compte_exclu_des_chiffres(uuid) from public, anon, authenticated;

-- 3. La vue d'ensemble
create or replace function public.admin_statistiques()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  r jsonb;
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  with inclus as (
    select u.id from auth.users u where not public.compte_exclu_des_chiffres(u.id)
  ),
  actifs as (
    select id as user_id, last_sign_in_at as quand from auth.users where id in (select id from inclus)
    union all select user_id, jour::timestamptz from public.generation_quota where user_id in (select id from inclus)
    union all select user_id, occurred_at from public.outfit_history where user_id in (select id from inclus)
  )
  select jsonb_build_object(
    'comptes', (select count(*) from inclus),
    'comptes_exclus', (select count(*) from auth.users) - (select count(*) from inclus),
    'profils_completes', (select count(*) from public.profiles where completed and id in (select id from inclus)),
    'actifs_7j', (select count(distinct user_id) from actifs where quand > now() - interval '7 days'),
    'actifs_30j', (select count(distinct user_id) from actifs where quand > now() - interval '30 days'),
    'pieces_catalogue', (select count(*) from public.vestiaire_universel where frozen is not true),
    'pieces_gelees', (select count(*) from public.vestiaire_universel where frozen is true),
    'pieces_dressing', (select count(*) from public.dressing_items where user_id in (select id from inclus)),
    'autres_tenues_30j', (select coalesce(sum(utilisees), 0) from public.generation_quota where jour > current_date - 30 and user_id in (select id from inclus)),
    'tenues_portees', (select count(*) from public.outfit_history where user_id in (select id from inclus)),
    'tenues_portees_30j', (select count(*) from public.outfit_history where occurred_at > now() - interval '30 days' and user_id in (select id from inclus)),
    'looks', (select count(*) from public.saved_looks where user_id in (select id from inclus)),
    'planifications', (select count(*) from public.planned_outfits where user_id in (select id from inclus)),
    'valises', (select count(*) from public.valises where user_id in (select id from inclus)),
    'premium_actifs', (select count(*) from public.premium_access where actif and (expire_le is null or expire_le > now()) and user_id in (select id from inclus)),
    'premium_par_source', (
      select coalesce(jsonb_object_agg(source, n), '{}'::jsonb)
      from (
        select source, count(*) as n from public.premium_access
        where actif and (expire_le is null or expire_le > now()) and user_id in (select id from inclus)
        group by source
      ) s
    )
  ) into r;
  return r;
end;
$$;

-- 4. Les inscriptions par semaine
create or replace function public.admin_inscriptions(p_semaines integer default 12)
returns table (semaine date, inscriptions bigint)
language plpgsql
stable
security definer
set search_path = public, auth
as $$
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  return query
    select s::date, count(u.id)
    from generate_series(
      date_trunc('week', now()) - make_interval(weeks => greatest(1, least(p_semaines, 104)) - 1),
      date_trunc('week', now()),
      interval '1 week'
    ) s
    left join auth.users u on date_trunc('week', u.created_at) = s and not public.compte_exclu_des_chiffres(u.id)
    group by s
    order by s;
end;
$$;

-- 5. Les répartitions des profils complétés
create or replace function public.admin_repartitions()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r jsonb;
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  with pr as (
    select * from public.profiles where completed and not public.compte_exclu_des_chiffres(id)
  )
  select jsonb_build_object(
    'profils', (select count(*) from pr),
    'genres', (
      select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
      from (select coalesce(gender, 'non_renseigne') as k, count(*) as n from pr group by 1) g
    ),
    'morphologies', (
      select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
      from (select coalesce(morphology, 'non_renseignee') as k, count(*) as n from pr group by 1) m
    ),
    'styles', (
      select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
      from (select s as k, count(*) as n from pr, unnest(pr.styles) s group by 1) st
    ),
    'colorimetries', (
      select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
      from (
        select case when colorimetrie ->> 'statut' = 'faite' then coalesce(colorimetrie ->> 'libelle', 'Faite') else 'non_faite' end as k, count(*) as n
        from pr group by 1
      ) c
    )
  ) into r;
  return r;
end;
$$;

-- 6. La fiche d'un compte : dit aussi s'il est de test
create or replace function public.admin_utilisateur(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  r jsonb;
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'id', u.id,
    'inscrit_le', u.created_at,
    'derniere_connexion', u.last_sign_in_at,
    'email_confirme', u.email_confirmed_at is not null,
    'connexion', coalesce(u.raw_app_meta_data ->> 'provider', 'email'),
    'profil_complete', coalesce(p.completed, false),
    'premium', coalesce(pa.actif and (pa.expire_le is null or pa.expire_le > now()), false),
    'premium_source', pa.source,
    'premium_expire_le', pa.expire_le,
    'pieces_dressing', (select count(*) from public.dressing_items d where d.user_id = u.id),
    'tenues_portees', (select count(*) from public.outfit_history h where h.user_id = u.id),
    'derniere_tenue_portee', (select max(h.occurred_at) from public.outfit_history h where h.user_id = u.id),
    'autres_tenues_30j', (select coalesce(sum(g.utilisees), 0) from public.generation_quota g where g.user_id = u.id and g.jour > current_date - 30),
    'looks', (select count(*) from public.saved_looks l where l.user_id = u.id),
    'planifications', (select count(*) from public.planned_outfits o where o.user_id = u.id),
    'valises', (select count(*) from public.valises v where v.user_id = u.id),
    'administrateur', exists (select 1 from public.administrateurs a where a.user_id = u.id),
    'compte_test', exists (select 1 from public.comptes_test t where t.user_id = u.id),
    'genre', p.gender,
    'morphologie', p.morphology,
    'styles', coalesce(to_jsonb(p.styles), '[]'::jsonb),
    'colorimetrie', case when p.colorimetrie ->> 'statut' = 'faite' then p.colorimetrie ->> 'libelle' else null end
  ) into r
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.premium_access pa on pa.user_id = u.id
  where u.id = p_id;
  return r;
end;
$$;

revoke all on function public.admin_statistiques() from public, anon;
revoke all on function public.admin_inscriptions(integer) from public, anon;
revoke all on function public.admin_repartitions() from public, anon;
revoke all on function public.admin_utilisateur(uuid) from public, anon;
grant execute on function public.admin_statistiques() to authenticated;
grant execute on function public.admin_inscriptions(integer) to authenticated;
grant execute on function public.admin_repartitions() to authenticated;
grant execute on function public.admin_utilisateur(uuid) to authenticated;

-- Annuler : réexécuter la migration 0072 (les quatre fonctions d'origine), puis
--   drop function if exists public.compte_exclu_des_chiffres(uuid);
--   drop table if exists public.comptes_test;
