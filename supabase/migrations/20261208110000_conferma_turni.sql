-- Conferma dei turni da parte del turnista, anche dal link personale della mail (senza accesso):
-- "Sì, senza interventi", "Sì, con interventi" oppure "No, non l'ho svolto io" (nota facoltativa).
-- Quando tutti i turni di un giorno sono confermati (interventi o "Nessun intervento") e l'ultimo è finito,
-- il giorno diventa erogato da solo; "non svolto" no: lo verifica il capo del team.

-- Chi agisce dal link non ha un account collegato: nello storico compare con il nome della persona
create or replace function private.actor_name()
returns text language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select coalesce(nullif(btrim(p.display_name), ''), p.email) from public.profiles p where p.id = private.actor_id()),
    nullif(current_setting('app.actor_label', true), ''),
    'Sistema')
$$;

-- ---------- Turno non svolto ----------

create table public.shift_not_done (
  slot_id text primary key,
  person_id text not null references public.people(id) on delete cascade,
  note text,
  declared_by uuid references public.profiles(id) on delete set null,
  via_link boolean not null default false,
  declared_at timestamptz not null default now()
);
alter table public.shift_not_done enable row level security;
revoke all on public.shift_not_done from anon, authenticated;
grant select on public.shift_not_done to authenticated;
create policy "shift_not_done: lettura" on public.shift_not_done for select
  using ((select private.can_read_plan()) or person_id = (select private.my_person_id()));

-- ---------- Azioni sui propri turni (dall'app o dal link) ----------

create or replace function private.check_intervention_for(p_person text, p_slot text, p_start timestamp, p_end timestamp, p_except uuid)
returns text language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_person is null then
    raise exception 'Il tuo account non è collegato a una scheda del piano' using errcode = '42501';
  end if;
  if not exists (select 1 from public.assignments a where a.slot_id = p_slot and a.person_id = p_person) then
    raise exception 'Puoi segnalare interventi solo sui tuoi turni' using errcode = '42501';
  end if;
  if private.day_consuntivato(p_slot) then
    raise exception 'Giorno consuntivato: non si possono più segnalare o modificare interventi' using errcode = '22023';
  end if;
  if p_start is null or p_end is null or p_end <= p_start then
    raise exception 'La fine deve essere successiva all''inizio' using errcode = '22023';
  end if;
  if p_end > p_start + interval '16 hours' then
    raise exception 'Un intervento non può durare più di 16 ore' using errcode = '22023';
  end if;
  if p_start < private.shift_start(p_slot) or p_start >= private.shift_end(p_slot) then
    raise exception 'L''intervento deve iniziare durante il turno (% → %)', to_char(private.shift_start(p_slot), 'DD/MM HH24:MI'), to_char(private.shift_end(p_slot), 'DD/MM HH24:MI') using errcode = '22023';
  end if;
  if p_end > private.rome_now() + interval '5 minutes' then
    raise exception 'Non si può segnalare un intervento non ancora concluso' using errcode = '22023';
  end if;
  if exists (select 1 from public.interventions i where i.person_id = p_person and i.status <> 'rejected'
             and i.id is distinct from p_except and i.start_at < p_end and i.end_at > p_start) then
    raise exception 'Si sovrappone a un altro intervento già segnalato' using errcode = '22023';
  end if;
  return p_person;
end $$;

create or replace function private.check_intervention(p_slot text, p_start timestamp, p_end timestamp, p_except uuid)
returns text language sql stable security definer set search_path = ''
as $$ select private.check_intervention_for(private.my_person_id(), p_slot, p_start, p_end, p_except) $$;

-- Risposta su un turno: solo sui propri turni, a turno finito, giorno non consuntivato
create or replace function private.check_answer(p_person text, p_slot text)
returns void language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_person is null or not exists (select 1 from public.assignments a where a.slot_id = p_slot and a.person_id = p_person) then
    raise exception 'Puoi rispondere solo sui tuoi turni' using errcode = '42501';
  end if;
  if private.day_consuntivato(p_slot) then
    raise exception 'Giorno consuntivato: non si può più modificare' using errcode = '22023';
  end if;
  if private.rome_now() < private.shift_end(p_slot) then
    raise exception 'Si conferma a turno finito (%)', to_char(private.shift_end(p_slot), 'DD/MM HH24:MI') using errcode = '22023';
  end if;
end $$;

create or replace function private.do_no_intervention(p_person text, p_slot text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform private.check_answer(p_person, p_slot);
  if exists (select 1 from public.interventions i where i.slot_id = p_slot and i.person_id = p_person and i.status <> 'rejected') then
    raise exception 'Sul turno ci sono interventi segnalati: eliminali prima' using errcode = '22023';
  end if;
  delete from public.shift_not_done where slot_id = p_slot;
  insert into public.shift_no_intervention (slot_id, person_id, declared_by) values (p_slot, p_person, (select auth.uid()))
  on conflict (slot_id) do nothing;
end $$;

create or replace function private.do_not_done(p_person text, p_slot text, p_note text, p_link boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  perform private.check_answer(p_person, p_slot);
  if exists (select 1 from public.interventions i where i.slot_id = p_slot and i.person_id = p_person and i.status <> 'rejected') then
    raise exception 'Sul turno ci sono interventi segnalati: eliminali prima' using errcode = '22023';
  end if;
  delete from public.shift_no_intervention where slot_id = p_slot and person_id = p_person;
  insert into public.shift_not_done (slot_id, person_id, note, declared_by, via_link)
  values (p_slot, p_person, nullif(btrim(left(p_note, 500)), ''), (select auth.uid()), p_link)
  on conflict (slot_id) do update set person_id = excluded.person_id, note = excluded.note, declared_by = excluded.declared_by,
    via_link = excluded.via_link, declared_at = now();
end $$;

create or replace function private.do_clear_answer(p_person text, p_slot text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if p_person is null then raise exception 'Puoi rispondere solo sui tuoi turni' using errcode = '42501'; end if;
  if private.day_consuntivato(p_slot) then
    raise exception 'Giorno consuntivato: non si può più modificare' using errcode = '22023';
  end if;
  delete from public.shift_no_intervention where slot_id = p_slot and person_id = p_person;
  delete from public.shift_not_done where slot_id = p_slot and person_id = p_person;
end $$;

create or replace function private.do_add_intervention(p_person text, p_slot text, p_start timestamp, p_end timestamp, p_note text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare new_id uuid;
begin
  perform private.check_intervention_for(p_person, p_slot, p_start, p_end, null);
  insert into public.interventions (slot_id, person_id, start_at, end_at, note, created_by)
  values (p_slot, p_person, p_start, p_end, nullif(btrim(left(p_note, 500)), ''), (select auth.uid()))
  returning id into new_id;
  delete from public.shift_no_intervention where slot_id = p_slot;
  delete from public.shift_not_done where slot_id = p_slot;
  return new_id;
end $$;

create or replace function private.do_delete_intervention(p_person text, p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare i public.interventions;
begin
  select * into i from public.interventions where id = p_id for update;
  if not found or p_person is null or i.person_id is distinct from p_person then
    raise exception 'Intervento non trovato' using errcode = '42501';
  end if;
  if i.status = 'approved' then
    raise exception 'Intervento già approvato: non si elimina più' using errcode = '22023';
  end if;
  if private.day_consuntivato(i.slot_id) then
    raise exception 'Giorno consuntivato: non si possono più modificare interventi' using errcode = '22023';
  end if;
  delete from public.interventions where id = p_id;
end $$;

-- Funzioni dell'app (utente collegato): stesse regole
create or replace function public.add_intervention(p_slot text, p_start timestamp, p_end timestamp, p_note text default null)
returns uuid language plpgsql security definer set search_path = ''
as $$ begin return private.do_add_intervention(private.my_person_id(), p_slot, p_start, p_end, p_note); end $$;

create or replace function public.delete_intervention(p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$ begin perform private.do_delete_intervention(private.my_person_id(), p_id); end $$;

create or replace function public.declare_no_intervention(p_slot text)
returns void language plpgsql security definer set search_path = ''
as $$ begin perform private.do_no_intervention(private.my_person_id(), p_slot); end $$;

create or replace function public.declare_not_done(p_slot text, p_note text default null)
returns void language plpgsql security definer set search_path = ''
as $$ begin perform private.do_not_done(private.my_person_id(), p_slot, p_note, false); end $$;

create or replace function public.clear_not_done(p_slot text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if private.day_consuntivato(p_slot) then
    raise exception 'Giorno consuntivato: non si può più modificare' using errcode = '22023';
  end if;
  delete from public.shift_not_done where slot_id = p_slot and person_id = private.my_person_id();
end $$;

-- I miei turni: anche il "non svolto"
create or replace function public.my_shifts()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare me text := private.my_person_id();
begin
  if (select private.has_access()) is not true then
    raise exception 'Accesso non abilitato' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'me', (select jsonb_build_object('id', pe.id, 'name', pe.name, 'color', pe.color) from public.people pe where pe.id = me),
    'rules', (select jsonb_build_object('otMinHours', s.params->'otMinHours', 'otToleranceMin', s.params->'otToleranceMin') from public.settings s where s.id = 1),
    'shifts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slot', a.slot_id,
        'no_intervention', exists (select 1 from public.shift_no_intervention n where n.slot_id = a.slot_id and n.person_id = me),
        'not_done', (select jsonb_build_object('note', d.note) from public.shift_not_done d where d.slot_id = a.slot_id and d.person_id = me),
        'consuntivato', private.day_consuntivato(a.slot_id)
      ) order by a.slot_id)
      from public.assignments a where a.person_id = me
    ), '[]'::jsonb),
    'interventions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'slot', i.slot_id, 'start', to_char(i.start_at, 'YYYY-MM-DD"T"HH24:MI'), 'end', to_char(i.end_at, 'YYYY-MM-DD"T"HH24:MI'),
        'note', i.note, 'status', i.status, 'reject_reason', i.reject_reason, 'resend_comment', i.resend_comment,
        'decided_by_name', i.decided_by_name, 'decided_at', i.decided_at
      ) order by i.start_at)
      from public.interventions i where i.person_id = me
    ), '[]'::jsonb)
  );
end $$;

-- ---------- Link personale della mail ----------

-- Codice casuale di 64 caratteri: nel database resta solo la sua impronta; una persona ha un solo link valido
create table public.shift_links (
  token_hash text primary key,
  person_id text not null references public.people(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  created_by_name text not null default ''
);
create index shift_links_person on public.shift_links (person_id);
alter table public.shift_links enable row level security;
revoke all on public.shift_links from anon, authenticated;

create or replace function private.token_hash(p_token text)
returns text language sql immutable set search_path = ''
as $$ select encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex') $$;

-- Nuovo link per la persona (sostituisce il precedente): chi può sollecitarla
create or replace function public.create_shift_link(p_person text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare tok text; exp timestamptz := now() + interval '14 days';
begin
  if not coalesce(private.can_remind_for(p_person), false) then
    raise exception 'Solo lo Space admin, Governance, i PM o il Director del team possono preparare il link' using errcode = '42501';
  end if;
  if not exists (select 1 from public.people pe where pe.id = p_person) then
    raise exception 'Persona non trovata' using errcode = '22023';
  end if;
  tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  delete from public.shift_links where person_id = p_person;
  insert into public.shift_links (token_hash, person_id, expires_at, created_by_name)
  values (private.token_hash(tok), p_person, exp, private.actor_name());
  return jsonb_build_object('token', tok, 'expires_at', exp);
end $$;

-- Turni finiti e non consuntivati degli ultimi 60 giorni della persona, con le risposte date
create or replace function private.link_payload(p_person text, p_expires timestamptz)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'ok', true,
    'name', (select pe.name from public.people pe where pe.id = p_person),
    'expires_at', p_expires,
    'shifts', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slot', a.slot_id,
        'no_intervention', exists (select 1 from public.shift_no_intervention n where n.slot_id = a.slot_id and n.person_id = p_person),
        'not_done', (select jsonb_build_object('note', d.note) from public.shift_not_done d where d.slot_id = a.slot_id and d.person_id = p_person),
        'interventions', coalesce((
          select jsonb_agg(jsonb_build_object('id', i.id, 'start', to_char(i.start_at, 'YYYY-MM-DD"T"HH24:MI'), 'end', to_char(i.end_at, 'YYYY-MM-DD"T"HH24:MI'),
            'note', i.note, 'status', i.status, 'reject_reason', i.reject_reason) order by i.start_at)
          from public.interventions i where i.slot_id = a.slot_id and i.person_id = p_person), '[]'::jsonb)
      ) order by a.slot_id)
      from public.assignments a
      where a.person_id = p_person and private.shift_end(a.slot_id) <= private.rome_now()
        and not private.day_consuntivato(a.slot_id) and left(a.slot_id, 10)::date >= private.rome_now()::date - 60
    ), '[]'::jsonb))
$$;

create or replace function public.link_view(p_token text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare pid text; exp timestamptz;
begin
  select l.person_id, l.expires_at into pid, exp from public.shift_links l
   where l.token_hash = private.token_hash(p_token) and l.expires_at > now();
  if pid is null then return jsonb_build_object('ok', false); end if;
  return private.link_payload(pid, exp);
end $$;

create or replace function public.link_action(p_token text, p_action text, p_slot text default null, p_start timestamp default null,
  p_end timestamp default null, p_note text default null, p_id uuid default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare pid text; exp timestamptz;
begin
  select l.person_id, l.expires_at into pid, exp from public.shift_links l
   where l.token_hash = private.token_hash(p_token) and l.expires_at > now();
  if pid is null then
    raise exception 'Questo link non è più valido' using errcode = '28000';
  end if;
  perform set_config('app.actor_label', coalesce((select pe.name from public.people pe where pe.id = pid), 'Turnista') || ' (dal link)', true);
  case p_action
    when 'no_int' then perform private.do_no_intervention(pid, p_slot);
    when 'not_done' then perform private.do_not_done(pid, p_slot, p_note, true);
    when 'clear' then perform private.do_clear_answer(pid, p_slot);
    when 'add_iv' then perform private.do_add_intervention(pid, p_slot, p_start, p_end, p_note);
    when 'delete_iv' then perform private.do_delete_intervention(pid, p_id);
    else raise exception 'Azione non valida' using errcode = '22023';
  end case;
  return private.link_payload(pid, exp);
end $$;

-- ---------- Erogato automatico ----------

create or replace function private.try_auto_erogato(p_day date)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare v_end timestamp; n int; ok int; who text;
begin
  if p_day is null or exists (select 1 from public.day_status d where d.day = p_day) then return false; end if;
  v_end := private.day_shift_end(p_day);
  if v_end is null or private.rome_now() < v_end then return false; end if;
  select count(*),
         count(*) filter (where exists (select 1 from public.interventions i where i.slot_id = a.slot_id and i.person_id = a.person_id)
                             or exists (select 1 from public.shift_no_intervention s where s.slot_id = a.slot_id and s.person_id = a.person_id)),
         string_agg(coalesce(pe.name, 'persona eliminata'), ', ' order by a.slot_id)
    into n, ok, who
    from public.assignments a left join public.people pe on pe.id = a.person_id
   where left(a.slot_id, 10) = p_day::text;
  if n = 0 or ok < n then return false; end if;
  insert into public.day_status (day, erogato_by, erogato_by_name) values (p_day, null, 'Automatico (turni confermati)')
  on conflict (day) do nothing;
  if not found then return false; end if;
  insert into public.day_status_log (day, action, by_id, by_name, note) values (p_day, 'erogato', null, 'Automatico', 'Turni confermati da ' || who);
  return true;
end $$;

create or replace function private.after_answer()
returns trigger language plpgsql security definer set search_path = ''
as $$ begin perform private.try_auto_erogato(left(new.slot_id, 10)::date); return null; end $$;

create trigger interventions_auto_erogato after insert on public.interventions
  for each row execute function private.after_answer();
create trigger no_intervention_auto_erogato after insert on public.shift_no_intervention
  for each row execute function private.after_answer();

-- Interventi inseriti mentre il turno era in corso: il controllo periodico chiude il giorno alla fine del turno
create or replace function private.auto_erogato_due()
returns integer language plpgsql security definer set search_path = ''
as $$
declare d date; n int := 0;
begin
  for d in select distinct left(a.slot_id, 10)::date from public.assignments a
            where left(a.slot_id, 10)::date between private.rome_now()::date - 60 and private.rome_now()::date
              and not exists (select 1 from public.day_status s where s.day = left(a.slot_id, 10)::date)
  loop
    if private.try_auto_erogato(d) then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- ---------- Storico ----------

alter table public.activity_log drop constraint activity_log_kind_check;
alter table public.activity_log add constraint activity_log_kind_check check (kind in (
  'iv_insert', 'iv_update', 'iv_delete', 'iv_approved', 'iv_rejected', 'iv_pending', 'no_int', 'no_int_clear',
  'notice', 'notice_skip', 'reminder', 'reminder_skip', 'not_done', 'not_done_clear'));

create or replace function private.log_not_done()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare r public.shift_not_done := coalesce(new, old);
begin
  insert into public.activity_log (user_id, user_name, kind, slot_id, person_id, person_name, note)
  values (private.actor_id(), private.actor_name(), case when tg_op = 'DELETE' then 'not_done_clear' else 'not_done' end, r.slot_id, r.person_id,
          (select pe.name from public.people pe where pe.id = r.person_id), case when tg_op = 'DELETE' then null else r.note end);
  return null;
end $$;
create trigger shift_not_done_history after insert or update or delete on public.shift_not_done
  for each row execute function private.log_not_done();

-- ---------- Permessi ----------

revoke execute on function private.check_intervention_for(text, text, timestamp, timestamp, uuid), private.check_answer(text, text),
  private.do_no_intervention(text, text), private.do_not_done(text, text, text, boolean), private.do_clear_answer(text, text),
  private.do_add_intervention(text, text, timestamp, timestamp, text), private.do_delete_intervention(text, uuid),
  private.token_hash(text), private.link_payload(text, timestamptz), private.try_auto_erogato(date),
  private.auto_erogato_due() from public, anon, authenticated;
-- funzioni dei trigger: come le altre dello storico (le eliminazioni a cascata partono anche da utenti collegati)
revoke execute on function private.after_answer(), private.log_not_done() from public, anon;
revoke execute on function public.declare_not_done(text, text), public.clear_not_done(text), public.create_shift_link(text) from public, anon;
grant execute on function public.declare_not_done(text, text), public.clear_not_done(text), public.create_shift_link(text) to authenticated;
revoke execute on function public.link_view(text), public.link_action(text, text, text, timestamp, timestamp, text, uuid) from public;
grant execute on function public.link_view(text), public.link_action(text, text, text, timestamp, timestamp, text, uuid) to anon, authenticated;

alter publication supabase_realtime add table public.shift_not_done;

-- Controllo ogni 15 minuti
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
select cron.schedule('auto-erogato', '*/15 * * * *', 'select private.auto_erogato_due()');
