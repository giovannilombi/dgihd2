import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { reminderSummary, remindersMap, type PersonTodo, type ReminderRow, type Reminders } from './reminders'

/**
 * Ultimi solleciti per turno ed email delle persone che si possono sollecitare (il PM non legge
 * l'anagrafica completa: le email arrivano dalla funzione del database, solo per queste persone).
 */
export function useReminders(enabled: boolean) {
  const [reminders, setReminders] = useState<Reminders>({})
  const [emails, setEmails] = useState<ReadonlyMap<string, string>>(new Map())
  const reload = useCallback(async () => {
    const [r, c] = await Promise.all([
      supabase.from('shift_reminders').select('person_id, slot_id, at, by_name'),
      supabase.rpc('reminder_contacts'),
    ])
    if (!r.error) setReminders(remindersMap((r.data ?? []) as ReminderRow[]))
    if (!c.error) setEmails(new Map(((c.data ?? []) as { person_id: string; email: string }[]).map((x) => [x.person_id, x.email])))
  }, [])
  useEffect(() => {
    if (!enabled) return
    void Promise.resolve().then(reload)
    const ch = supabase.channel('shift-reminders').on('postgres_changes', { event: '*', schema: 'public', table: 'shift_reminders' }, () => void reload()).subscribe()
    return () => { void supabase.removeChannel(ch) }
  }, [enabled, reload])
  return { reminders, emails, reload }
}

/** Segna come sollecitati i turni della persona (`sent` falso: sollecitata in altro modo, mail non inviata). */
export async function markReminded(t: PersonTodo, sent: boolean) {
  const { error } = await supabase.rpc('mark_reminded', { p_person: t.person.id, p_slots: t.slots, p_note: reminderSummary(t), p_sent: sent })
  if (error) throw new Error(error.message)
}

/** Nuovo link personale per confermare i turni (sostituisce il precedente): codice e scadenza. */
export async function createShiftLink(personId: string): Promise<{ token: string; expiresAt: string }> {
  const { data, error } = await supabase.rpc('create_shift_link', { p_person: personId })
  if (error) throw new Error(error.message)
  const d = data as { token?: unknown; expires_at?: unknown } | null
  if (typeof d?.token !== 'string') throw new Error('link non creato')
  return { token: d.token, expiresAt: typeof d.expires_at === 'string' ? d.expires_at : '' }
}
