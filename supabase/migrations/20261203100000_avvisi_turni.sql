-- Avvisi dei cambi turno: per ogni persona, i turni che le sono stati comunicati.
-- I cambi da comunicare sono la differenza tra questi e i turni attuali (solo turni non ancora iniziati).
-- La mail la prepara l'app e parte dalla casella di chi la invia; qui resta solo cosa è stato comunicato.

create table public.shift_notices (
  person_id text not null references public.people(id) on delete cascade,
  slot_id text not null,
  at timestamptz not null default now(),
  primary key (person_id, slot_id)
);

-- Punto di partenza: i turni già assegnati da oggi in poi si considerano comunicati
insert into public.shift_notices (person_id, slot_id)
select a.person_id, a.slot_id from public.assignments a
 where a.person_id is not null and left(a.slot_id, 10)::date >= (now() at time zone 'Europe/Rome')::date
on conflict do nothing;

alter table public.shift_notices enable row level security;
revoke all on public.shift_notices from anon, authenticated;
grant select on public.shift_notices to authenticated;
create policy "shift_notices: lettura" on public.shift_notices for select using ((select private.can_edit()));

-- Attività: avviso inviato oppure segnato come già dato senza inviare la mail
alter table public.activity_log drop constraint activity_log_kind_check;
alter table public.activity_log add constraint activity_log_kind_check check (kind in (
  'iv_insert', 'iv_update', 'iv_delete', 'iv_approved', 'iv_rejected', 'iv_pending', 'no_int', 'no_int_clear', 'notice', 'notice_skip'));

-- Segna come comunicati i cambi di una persona: p_add sono i turni nuovi, p_remove quelli tolti.
-- p_sent: vero se la mail è stata preparata e inviata, falso se la persona era già stata avvisata in altro modo.
create or replace function public.mark_shifts_notified(p_person text, p_add text[], p_remove text[], p_note text, p_sent boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not coalesce(private.can_edit(), false) then
    raise exception 'Solo chi modifica il calendario può comunicare i cambi' using errcode = '42501';
  end if;
  if not exists (select 1 from public.people pe where pe.id = p_person) then
    raise exception 'Persona non trovata' using errcode = '22023';
  end if;
  delete from public.shift_notices n where n.person_id = p_person and n.slot_id = any (coalesce(p_remove, '{}'));
  insert into public.shift_notices (person_id, slot_id)
    select p_person, s from unnest(coalesce(p_add, '{}')) as s
     where s ~ '^\d{4}-\d{2}-\d{2}\|[DN]$'
  on conflict (person_id, slot_id) do update set at = now();
  -- i turni passati da più di un mese non servono più
  delete from public.shift_notices n where left(n.slot_id, 10)::date < (now() at time zone 'Europe/Rome')::date - 31;
  insert into public.activity_log (user_id, user_name, kind, person_id, person_name, note)
  values (private.actor_id(), private.actor_name(), case when p_sent then 'notice' else 'notice_skip' end, p_person,
          (select pe.name from public.people pe where pe.id = p_person), left(p_note, 2000));
end $$;

revoke execute on function public.mark_shifts_notified(text, text[], text[], text, boolean) from public, anon;
grant execute on function public.mark_shifts_notified(text, text[], text[], text, boolean) to authenticated;

alter publication supabase_realtime add table public.shift_notices;
