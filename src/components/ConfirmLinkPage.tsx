import { useCallback, useEffect, useMemo, useState } from 'react'
import { fmtExpiry, parseLinkView, type ConfirmApi, type LinkView } from '../lib/confirm'
import { supabase } from '../lib/supabase'
import { ConfirmShifts } from './ConfirmShifts'

/** 'YYYY-MM-DDTHH:MM' → formato accettato dal database */
const ts = (s: string) => `${s.replace('T', ' ')}:00`
const firstName = (name: string) => name.trim().split(/\s+/)[0] || name

/**
 * Pagina del link personale della mail: senza accesso, solo i turni finiti della persona.
 * Le regole (turni propri, a turno finito, giorno non consuntivato, link valido) le applica il database.
 */
export function ConfirmLinkPage({ token }: { token: string }) {
  const [view, setView] = useState<LinkView | null>(null)
  const [error, setError] = useState('')

  useEffect(() => { document.title = 'Conferma turni · Piano reperibilità' }, [])
  const load = useCallback(async () => {
    const { data, error: err } = await supabase.rpc('link_view', { p_token: token })
    if (err) { setError(`Pagina non disponibile: ${err.message}. Riprova tra poco.`); return }
    setError('')
    setView(parseLinkView(data))
  }, [token])
  useEffect(() => { void Promise.resolve().then(load) }, [load])

  const api = useMemo<ConfirmApi>(() => {
    const act = async (p_action: string, args: Record<string, unknown> = {}) => {
      const { data, error: err } = await supabase.rpc('link_action', { p_token: token, p_action, ...args })
      if (err) {
        if (err.code === '28000') setView({ ok: false })
        throw new Error(err.message)
      }
      setView(parseLinkView(data))
    }
    return {
      noInt: (slot) => act('no_int', { p_slot: slot }),
      notDone: (slot, note) => act('not_done', { p_slot: slot, p_note: note.trim() || null }),
      clear: (slot) => act('clear', { p_slot: slot }),
      addIv: (slot, start, end, note) => act('add_iv', { p_slot: slot, p_start: ts(start), p_end: ts(end), p_note: note.trim() || null }),
      deleteIv: (id) => act('delete_iv', { p_id: id }),
    }
  }, [token])

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="flex h-[52px] items-center justify-between border-b border-slate-200 bg-white px-4">
        <span className="text-[15px] font-bold text-slate-900">Piano reperibilità</span>
        {view?.ok && <span className="text-xs text-slate-500">Link personale</span>}
      </header>
      <main className="mx-auto flex max-w-[1040px] flex-col gap-4 px-4 py-4 sm:py-6">
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        {!view && !error && <p className="py-10 text-center text-sm text-slate-500">Caricamento…</p>}
        {view && !view.ok && <LinkInvalid />}
        {view?.ok && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Ciao {firstName(view.name)}</h1>
              <p className="mt-1 text-[15px] text-slate-600">Conferma i tuoi turni di reperibilità terminati.</p>
            </div>
            <ConfirmShifts shifts={view.shifts} api={api} />
            <p className="text-[13px] leading-relaxed text-slate-500">
              Link personale{view.expiresAt ? `, valido fino al ${fmtExpiry(view.expiresAt)}` : ''}. Ogni nuova comunicazione lo sostituisce. Puoi correggere fino alla chiusura del giorno. In caso di problemi rivolgiti al tuo referente.
            </p>
          </>
        )}
      </main>
    </div>
  )
}

/** Link scaduto o sostituito da una comunicazione più recente. */
export function LinkInvalid() {
  return (
    <>
      <section className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-2 ring-inset ring-slate-300">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-700 text-white">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /><path d="M4 4l16 16" /></svg>
        </span>
        <h1 className="text-[22px] font-bold text-slate-900">Questo link non è più valido</h1>
        <p className="text-[15px] leading-relaxed text-slate-700">È scaduto oppure è stato sostituito da una comunicazione più recente: ogni nuova mail sulla reperibilità sostituisce il link precedente.</p>
      </section>
      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-[15px] font-semibold text-slate-900">Cosa puoi fare</p>
        <div className="flex gap-2.5 text-[15px] leading-relaxed text-slate-700">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-200 text-[13px] font-semibold">1</span>
          <span>Cerca nella tua posta la mail più recente sulla reperibilità e apri il link che contiene.</span>
        </div>
        <div className="flex gap-2.5 text-[15px] leading-relaxed text-slate-700">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-200 text-[13px] font-semibold">2</span>
          <span>Oppure accedi alla tua area personale e conferma i turni da lì.</span>
        </div>
        <a href={location.pathname} className="flex h-12 items-center justify-center rounded-xl bg-blue-700 text-[15px] font-semibold text-white hover:bg-blue-800">Accedi alla tua area personale</a>
      </section>
      <p className="text-[13px] text-slate-500">In caso di problemi rivolgiti al tuo referente.</p>
    </>
  )
}
