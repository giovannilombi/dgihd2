-- Solleciti a compilare i turni terminati: chi segue gli interventi prepara in Outlook una mail per persona
-- con i suoi turni finiti e non ancora compilati; qui resta l'ultimo sollecito di ogni turno.
-- Sollecitano: Space admin, Governance, PM (tutte le persone) e il Director del team della persona.

create or replace function private.can_remind_for(pid text)
returns boolean language sql stable security definer set search_path = ''
as $$ select coalesce(private.my_role() = 'governance', false) or private.can_decide_for(pid) $$;

create table public.shift_reminders (
  person_id text not null references public.people(id) on delete cascade,
  slot_id text not null,
  at timestamptz not null default now(),
  by_name text not null,
  primary key (person_id, slot_id)
);

alter table public.shift_reminders enable row level security;
revoke all on public.shift_reminders from anon, authenticated;
grant select on public.shift_reminders to authenticated;
create policy "shift_reminders: lettura" on public.shift_reminders for select using ((select private.can_remind_for(person_id)));

-- Email delle sole persone che si possono sollecitare (il PM non legge l'anagrafica completa)
create or replace function public.reminder_contacts()
returns table (person_id text, email text) language sql stable security definer set search_path = ''
as $$ select d.person_id, d.email from public.people_details d where d.email is not null and private.can_remind_for(d.person_id) $$;

alter table public.activity_log drop constraint activity_log_kind_check;
alter table public.activity_log add constraint activity_log_kind_check check (kind in (
  'iv_insert', 'iv_update', 'iv_delete', 'iv_approved', 'iv_rejected', 'iv_pending', 'no_int', 'no_int_clear',
  'notice', 'notice_skip', 'reminder', 'reminder_skip'));

-- Segna come sollecitati i turni della persona. p_sent: vero se la mail è stata preparata e inviata,
-- falso se la persona è stata sollecitata in altro modo.
create or replace function public.mark_reminded(p_person text, p_slots text[], p_note text, p_sent boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not coalesce(private.can_remind_for(p_person), false) then
    raise exception 'Solo lo Space admin, Governance, i PM o il Director del team possono sollecitare questa persona' using errcode = '42501';
  end if;
  if not exists (select 1 from public.people pe where pe.id = p_person) then
    raise exception 'Persona non trovata' using errcode = '22023';
  end if;
  insert into public.shift_reminders (person_id, slot_id, by_name)
    select p_person, s, private.actor_name() from unnest(coalesce(p_slots, '{}')) as s
     where s ~ '^\d{4}-\d{2}-\d{2}\|[DN]$'
  on conflict (person_id, slot_id) do update set at = now(), by_name = excluded.by_name;
  -- i solleciti di turni di più di quattro mesi fa non servono più
  delete from public.shift_reminders r where left(r.slot_id, 10)::date < (now() at time zone 'Europe/Rome')::date - 120;
  insert into public.activity_log (user_id, user_name, kind, person_id, person_name, note)
  values (private.actor_id(), private.actor_name(), case when p_sent then 'reminder' else 'reminder_skip' end, p_person,
          (select pe.name from public.people pe where pe.id = p_person), left(p_note, 2000));
end $$;

revoke execute on function private.can_remind_for(text) from public, anon;
grant execute on function private.can_remind_for(text) to authenticated;
revoke execute on function public.reminder_contacts(), public.mark_reminded(text, text[], text, boolean) from public, anon;
grant execute on function public.reminder_contacts(), public.mark_reminded(text, text[], text, boolean) to authenticated;

alter publication supabase_realtime add table public.shift_reminders;
