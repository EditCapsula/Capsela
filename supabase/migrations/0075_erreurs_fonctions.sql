-- 0075 — LE JOURNAL DES ERREURS DES FONCTIONS (11/12/2026, demandé : « sur l'écran de monitoring il faut afficher une alerte si jamais
-- plusieurs utilisateurs ont un même message d'erreur, par exemple pas assez de crédit pour détourer une pièce »).
-- Les fonctions serveur (détourage, import de tenue, L'œil de Capsela, analyse d'une photo, conseils de valise, lecture d'un événement
-- ou d'un ticket, visuel d'un article) notent ici chaque erreur rendue à l'app : fonction, code, statut, et une EMPREINTE du compte
-- (SHA-256 salé, tronqué) — jamais son identifiant — pour compter les comptes touchés. Trente jours de conservation (la fonction efface
-- au-delà à chaque écriture). Aucun accès depuis l'app : RLS active, aucune politique ; l'administration lit des regroupements par
-- admin_erreurs_groupees, réservée aux administrateurs. Non destructive : une table et une fonction nouvelles.

create table if not exists public.erreurs_fonctions (
  id bigint generated always as identity primary key,
  cree_le timestamptz not null default now(),
  fonction text not null check (char_length(fonction) between 1 and 60),
  code text not null check (char_length(code) between 1 and 60),
  statut integer,
  compte text
);
create index if not exists erreurs_fonctions_cree_le_idx on public.erreurs_fonctions (cree_le desc);
alter table public.erreurs_fonctions enable row level security;
revoke all on public.erreurs_fonctions from anon, authenticated;

-- Les erreurs des dernières p_heures, regroupées par fonction et code : occurrences, comptes distincts, première et dernière.
create or replace function public.admin_erreurs_groupees(p_heures integer default 24)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  h integer := greatest(1, least(p_heures, 720));
  r jsonb;
begin
  if not public.est_administrateur() then
    raise exception 'Accès réservé à l''administration.' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(g order by g.comptes desc, g.occurrences desc), '[]'::jsonb) into r
  from (
    select fonction, code, count(*) as occurrences, count(distinct compte) as comptes, min(cree_le) as premiere, max(cree_le) as derniere
    from public.erreurs_fonctions
    where cree_le > now() - make_interval(hours => h)
    group by fonction, code
    order by count(distinct compte) desc, count(*) desc
    limit 50
  ) g;
  return r;
end;
$$;
revoke all on function public.admin_erreurs_groupees(integer) from public, anon;
grant execute on function public.admin_erreurs_groupees(integer) to authenticated;

-- RETOUR ARRIÈRE :
-- drop function if exists public.admin_erreurs_groupees(integer);
-- drop table if exists public.erreurs_fonctions;
