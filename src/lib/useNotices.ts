import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { noticesMap, noticeSummary, type NoticeRow, type Notices, type PersonChanges } from './notices'

/** Turni già comunicati a ciascuna persona, aggiornati in tempo reale (solo per chi modifica il calendario). */
export function useNotices(enabled: boolean) {
  const [notices, setNotices] = useState<Notices>({})
  const [ready, setReady] = useState(false)
  const reload = useCallback(async () => {
    const { data, error } = await supabase.from('shift_notices').select('person_id, slot_id')
    if (error) return
    setNotices(noticesMap((data ?? []) as NoticeRow[]))
    setReady(true)
  }, [])
  useEffect(() => {
    if (!enabled) return
    void Promise.resolve().then(reload)
    const ch = supabase.channel('shift-notices').on('postgres_changes', { event: '*', schema: 'public', table: 'shift_notices' }, () => void reload()).subscribe()
    return () => { void supabase.removeChannel(ch) }
  }, [enabled, reload])
  return { notices, ready, reload }
}

/** Segna come comunicati i cambi della persona (`sent` falso: avvisata in altro modo, mail non inviata). */
export async function markNotified(c: PersonChanges, sent: boolean) {
  const { error } = await supabase.rpc('mark_shifts_notified', {
    p_person: c.person.id, p_add: c.added, p_remove: c.removed, p_note: noticeSummary(c), p_sent: sent,
  })
  if (error) throw new Error(error.message)
}
