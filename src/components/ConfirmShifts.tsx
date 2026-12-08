import { useState } from 'react'
import { answerOf, countTodo, shiftHours, shiftTitle, sortShifts, type Answer, type ConfirmApi, type ConfirmIntervention, type ConfirmShift } from '../lib/confirm'
import { resolveTimes } from '../lib/interventions'
import { fmtDay } from '../lib/calendar'
import { fmtMinutes, stampToMin } from '../lib/overtime'

const ICON = {
  check: <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
  plus: <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>,
  x: <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>,
  alert: <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M12 7v6M12 17h.01" /></svg>,
  trash: <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13" /></svg>,
}
const answerBtn = 'flex min-h-12 w-full items-center gap-2.5 rounded-xl bg-white px-3.5 text-left text-[15px] font-medium text-slate-900 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50'
const pill = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-semibold'

/** Stato grande in cima: arancione se manca qualcosa, verde quando è tutto compilato. */
export function StatusBanner({ shifts, compact = false }: { shifts: readonly ConfirmShift[]; compact?: boolean }) {
  const total = shifts.length
  const todo = countTodo(shifts)
  const done = total - todo
  const pct = total ? Math.round((done / total) * 100) : 100
  if (todo > 0) {
    return (
      <section aria-label="Stato" role="status" className={`flex gap-3 rounded-2xl bg-orange-50 p-4 ring-2 ring-inset ring-orange-300 ${compact ? 'items-center' : 'flex-col'}`}>
        <div className="flex flex-1 items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-orange-600 text-white">{ICON.alert}</span>
          <p className="text-xl font-bold leading-snug text-orange-950">{todo === 1 ? 'Ti manca 1 turno da confermare' : `Ti mancano ${todo} turni da confermare`}</p>
        </div>
        <div className={`flex flex-col gap-1.5 ${compact ? 'w-60' : ''}`}>
          <span className="text-sm text-orange-900">{done} di {total} confermati</span>
          <div className="h-2 rounded-full bg-orange-200"><div className="h-2 rounded-full bg-orange-600" style={{ width: `${pct}%` }} /></div>
        </div>
      </section>
    )
  }
  return (
    <section aria-label="Stato" role="status" className="flex flex-col items-center gap-2.5 rounded-2xl bg-emerald-50 px-4 py-6 text-center ring-2 ring-inset ring-emerald-300">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-emerald-600 text-white"><svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
      <p className="text-2xl font-bold text-emerald-950">{total ? 'Tutto compilato' : 'Nessun turno da confermare'}</p>
      <p className="text-[15px] text-emerald-800">{total ? 'Non devi fare altro. Grazie!' : 'I turni compaiono qui quando sono finiti.'}</p>
      {total > 0 && (
        <div className="mt-1 flex w-full max-w-sm flex-col gap-1.5">
          <span className="text-sm text-emerald-800">{total} di {total} confermati</span>
          <div className="h-2 rounded-full bg-emerald-200"><div className="h-2 w-full rounded-full bg-emerald-600" /></div>
        </div>
      )}
    </section>
  )
}

function AnswerPill({ shift, answer }: { shift: ConfirmShift; answer: Answer }) {
  if (answer === 'todo') return <span className={`${pill} bg-orange-100 text-orange-900`}>Da confermare</span>
  if (answer === 'none') return <span className={`${pill} bg-emerald-100 text-emerald-900`}>{ICON.check}Confermato · nessun intervento</span>
  if (answer === 'notdone') return <span className={`${pill} bg-violet-100 text-violet-900`}>{ICON.x}Non svolto · segnalato</span>
  const valid = shift.interventions.filter((x) => x.status !== 'rejected').length
  if (!valid) return <span className={`${pill} bg-red-100 text-red-900`}>Intervento rifiutato: correggilo</span>
  return <span className={`${pill} bg-emerald-100 text-emerald-900`}>{ICON.check}Confermato · {valid === 1 ? '1 intervento' : `${valid} interventi`}</span>
}

const ivSpan = (iv: Pick<ConfirmIntervention, 'start' | 'end'>) => `${iv.start.slice(11, 16)} → ${iv.end.slice(11, 16)} · ${fmtMinutes(stampToMin(iv.end) - stampToMin(iv.start))}`
const STATUS_PILL: Record<ConfirmIntervention['status'], [string, string]> = {
  pending: ['In approvazione', 'bg-yellow-100 text-yellow-900'],
  approved: ['Approvato', 'bg-emerald-100 text-emerald-900'],
  rejected: ['Rifiutato', 'bg-red-100 text-red-900'],
}

type Mode = 'ask' | 'iv' | 'notdone' | null

/** Un turno: domanda "Hai svolto questo turno?", modulo interventi, segnalazione "non svolto". */
export function ConfirmCard({ shift, api }: { shift: ConfirmShift; api: ConfirmApi }) {
  const answer = answerOf(shift)
  const [mode, setMode] = useState<Mode>(answer === 'todo' ? 'ask' : null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [note, setNote] = useState('')
  const [why, setWhy] = useState(shift.notDone?.note ?? '')
  const locked = !!shift.locked
  const run = async (fn: () => Promise<void>, after: Mode) => {
    setBusy(true)
    setError('')
    try { await fn(); setMode(after) } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }
  const resolved = resolveTimes(shift.slot, start, end)
  const add = () => resolved && void run(async () => { await api.addIv(shift.slot, resolved.start, resolved.end, note); setStart(''); setEnd(''); setNote('') }, 'iv')
  const ring = answer === 'todo' ? 'ring-1 ring-orange-300' : mode === 'iv' ? 'ring-2 ring-emerald-300' : ''
  const field = 'h-11 w-full rounded-xl bg-white px-3 text-[15px] text-slate-900 ring-1 ring-inset ring-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600'

  return (
    <article className={`flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 ${ring}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5">
        <h3 className="text-[17px] font-semibold text-slate-900">{shiftTitle(shift.slot)}</h3>
        <AnswerPill shift={shift} answer={answer} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-slate-600">{shiftHours(shift.slot)}</span>
        {!locked && mode === null && (
          <button type="button" onClick={() => setMode(answer === 'iv' ? 'iv' : 'ask')} className="text-sm font-medium text-blue-700 hover:underline">Modifica</button>
        )}
      </div>
      {answer === 'notdone' && mode === null && shift.notDone?.note && <p className="text-sm text-slate-700">«{shift.notDone.note}» · il referente sistemerà il calendario</p>}
      {answer === 'iv' && mode === null && shift.interventions.map((iv) => (
        <p key={iv.id} className="flex flex-wrap items-center gap-2 text-sm text-slate-700">{ivSpan(iv)}<span className={`${pill} px-2 py-0.5 text-xs ${STATUS_PILL[iv.status][1]}`}>{STATUS_PILL[iv.status][0]}</span></p>
      ))}
      {locked && <p className="text-sm text-slate-500">Giorno chiuso: non si può più modificare.</p>}

      {!locked && mode === 'ask' && (
        <>
          <p className="mt-1 text-[15px] font-semibold text-slate-900">Hai svolto questo turno?</p>
          <div className="flex flex-col gap-2">
            <button type="button" disabled={busy} className={answerBtn} onClick={() => void run(() => api.noInt(shift.slot), null)}><span className="text-emerald-600">{ICON.check}</span>Sì, senza interventi</button>
            <button type="button" disabled={busy} className={answerBtn} onClick={() => setMode('iv')}><span className="text-blue-700">{ICON.plus}</span>Sì, con interventi</button>
            <button type="button" disabled={busy} className={answerBtn} onClick={() => setMode('notdone')}><span className="text-slate-600">{ICON.x}</span>No, non l'ho svolto io</button>
          </div>
          {answer !== 'todo' && (
            <div className="flex flex-wrap gap-3 text-sm">
              <button type="button" disabled={busy} onClick={() => void run(() => api.clear(shift.slot), 'ask')} className="font-medium text-red-700 hover:underline">Annulla la risposta</button>
              <button type="button" onClick={() => setMode(null)} className="font-medium text-slate-600 hover:underline">Chiudi</button>
            </div>
          )}
        </>
      )}

      {!locked && mode === 'iv' && (
        <>
          {shift.interventions.length > 0 && <p className="mt-1 text-[15px] font-semibold text-slate-900">Interventi segnalati</p>}
          {shift.interventions.map((iv) => (
            <div key={iv.id} className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-inset ring-slate-200">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold text-slate-900">{ivSpan(iv)}</span>
                {iv.note && <span className="text-[13px] text-slate-600">Nota: {iv.note}</span>}
                {iv.status === 'rejected' && iv.rejectReason && <span className="text-[13px] text-red-800">Motivo del rifiuto: {iv.rejectReason}</span>}
              </div>
              <span className={`${pill} px-2 py-0.5 text-xs ${STATUS_PILL[iv.status][1]}`}>{STATUS_PILL[iv.status][0]}</span>
              {iv.status !== 'approved' && (
                <button type="button" disabled={busy} aria-label={`Elimina l'intervento ${ivSpan(iv)}`} onClick={() => confirm('Eliminare questo intervento?') && void run(() => api.deleteIv(iv.id), 'iv')}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-red-700 hover:bg-red-50">{ICON.trash}</button>
              )}
            </div>
          ))}
          <form className="flex flex-col gap-2.5 rounded-xl bg-blue-50 p-3" onSubmit={(e) => { e.preventDefault(); add() }}>
            <p className="text-[15px] font-semibold text-slate-900">{shift.interventions.length ? 'Aggiungi un altro intervento' : 'Aggiungi un intervento'}</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-[13px] font-medium text-slate-700">Inizio<input type="time" required value={start} onChange={(e) => setStart(e.target.value)} className={field} /></label>
              <label className="flex flex-col gap-1 text-[13px] font-medium text-slate-700">Fine<input type="time" required value={end} onChange={(e) => setEnd(e.target.value)} className={field} /></label>
            </div>
            {resolved && <p className="text-[13px] text-slate-600">{fmtDay(resolved.start.slice(0, 10))} {resolved.start.slice(11, 16)} → {resolved.end.slice(0, 10) === resolved.start.slice(0, 10) ? '' : `${fmtDay(resolved.end.slice(0, 10))} `}{resolved.end.slice(11, 16)} · {fmtMinutes(stampToMin(resolved.end) - stampToMin(resolved.start))}</p>}
            <label className="flex flex-col gap-1 text-[13px] font-medium text-slate-700">Nota (facoltativa)
              <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Per esempio il numero del ticket" className={field} />
            </label>
            <button type="submit" disabled={busy || !resolved} className="h-12 rounded-xl bg-blue-700 text-[15px] font-semibold text-white hover:bg-blue-800 disabled:opacity-50">Aggiungi intervento</button>
          </form>
          <button type="button" disabled={busy} onClick={() => setMode(shift.interventions.length ? null : 'ask')}
            className="h-12 rounded-xl bg-white text-[15px] font-medium text-slate-900 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
            {shift.interventions.length ? 'Ho finito con questo turno' : 'Indietro'}
          </button>
        </>
      )}

      {!locked && mode === 'notdone' && (
        <div className="flex flex-col gap-2.5 rounded-xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200">
          <label className="flex flex-col gap-1 text-[13px] font-medium text-slate-700">Cosa è successo? (facoltativo)
            <textarea rows={3} maxLength={500} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Per esempio: scambiato con un collega"
              className="rounded-xl bg-white px-3 py-2.5 text-[15px] text-slate-900 ring-1 ring-inset ring-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600" />
          </label>
          <p className="text-[13px] leading-relaxed text-slate-600">Il tuo referente riceve la segnalazione e sistema il calendario. Non riceverai altri solleciti per questo turno.</p>
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => setMode(answer === 'todo' ? 'ask' : null)} className="h-12 flex-1 rounded-xl bg-white text-[15px] font-medium text-slate-900 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">Annulla</button>
            <button type="button" disabled={busy} onClick={() => void run(() => api.notDone(shift.slot, why), null)} className="h-12 flex-[2] rounded-xl bg-slate-700 text-[15px] font-semibold text-white hover:bg-slate-800">Conferma: non svolto</button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
    </article>
  )
}

/** Riquadro di stato e un elenco di turni (da confermare prima). */
export function ConfirmShifts({ shifts, api, columns = false }: { shifts: readonly ConfirmShift[]; api: ConfirmApi; columns?: boolean }) {
  // L'ordine si fissa all'apertura: un turno appena confermato resta dov'è invece di saltare in fondo
  const [order] = useState(() => sortShifts(shifts).map((s) => s.slot))
  const bySlot = new Map(shifts.map((s) => [s.slot, s]))
  const known = new Set(order)
  const list = [...order.filter((x) => bySlot.has(x)).map((x) => bySlot.get(x)!), ...sortShifts(shifts.filter((s) => !known.has(s.slot)))]
  return (
    <div className="flex flex-col gap-4">
      <StatusBanner shifts={shifts} compact={columns} />
      <div className={columns ? 'grid gap-4 md:grid-cols-2' : 'flex flex-col gap-4'}>
        {list.map((s) => <ConfirmCard key={s.slot} shift={s} api={api} />)}
      </div>
    </div>
  )
}
