import { useEffect, useMemo, useState } from 'react'
import { SLOT_BY_ID, SLOT_HOURS, SLOT_LABEL, fmtDay } from '../lib/calendar'
import { romeNow, type DayStatusMap } from '../lib/dayStatus'
import { isDirectorOf, type Me } from '../lib/roles'
import { fmtReminder, reminderEmail, reminderKey, todoByPerson } from '../lib/reminders'
import { markReminded, useReminders } from '../lib/useReminders'
import { shiftWithHours } from '../lib/notices'
import { MailDialog } from './MailDialog'
import { fmtEur } from '../lib/economics'
import { amountsVisible, bySlot, canDecide, payRal, shiftChip, type Intervention, type IvStatus } from '../lib/interventions'
import { BANDS, BAND_LABEL, callFeeText, fmtMinutes, personOvertime, type PaidIntervention } from '../lib/overtime'
import { teamLabel, type TeamDir } from '../lib/teams'
import type { Assignments, Params, Person } from '../lib/types'
import { decideIntervention, type NotDone } from '../lib/useInterventions'
import { createShiftLink } from '../lib/useReminders'
import { InterventionChip } from './InterventionChip'
import { Button } from './ui'

type Tab = 'pending' | 'approved' | 'rejected' | 'todo' | 'all'
type Sort = 'date' | 'person' | 'team'

const fmtStamp = (s: string) => `${fmtDay(s.slice(0, 10))} ${s.slice(11, 16)}`
const fmtRange = (a: string, b: string) => (a.slice(0, 10) === b.slice(0, 10) ? `${fmtStamp(a)} → ${b.slice(11, 16)}` : `${fmtStamp(a)} → ${fmtStamp(b)}`)
const shiftLabel = (slot: string) => { const s = SLOT_BY_ID[slot]; return s ? `${fmtDay(s.date)} · ${SLOT_LABEL[s.kind]}` : slot }

interface Props {
  ivs: Intervention[]
  noInt: Set<string>
  /** Turni segnalati come non svolti dal turnista (da verificare) */
  notDone: ReadonlyMap<string, NotDone>
  people: Person[]
  assignments: Assignments
  params: Params
  me: Me
  myPersonId: string | null
  teams: TeamDir
  /** Giorni erogati e consuntivati: nei consuntivati non si sollecita (non si può più compilare). */
  days: DayStatusMap
  /** Link all'app per le mail di sollecito. */
  appUrl: string
}

/**
 * Interventi da approvare e storico. Ore e fasce le vede chi legge il piano; gli importi chi vede la RAL della
 * persona. Approvano e rifiutano i Director del team della persona, i PM (tutti i team) e lo space admin;
 * un intervento approvato o rifiutato si può riportare in approvazione.
 */
export function InterventionsReview({ ivs, noInt, notDone, people, assignments, params, me, myPersonId, teams, days, appUrl }: Props) {
  const [tab, setTab] = useState<Tab>('pending')
  const [sort, setSort] = useState<Sort>('date')
  const [team, setTeam] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [rejecting, setRejecting] = useState<{ id: string; reason: string } | null>(null)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const t = window.setInterval(() => setNow(new Date()), 60_000); return () => window.clearInterval(t) }, [])
  const stamp = romeNow(now)
  const byId = useMemo(() => new Map(people.map((p) => [p.id, p])), [people])

  // Calcolo per persona sugli interventi non rifiutati (gli importi dei "da approvare" sono stimati)
  const calc = useMemo(() => {
    const out = new Map<string, PaidIntervention>()
    const byPerson = new Map<string, Intervention[]>()
    for (const iv of ivs) if (iv.status !== 'rejected') byPerson.set(iv.personId, [...(byPerson.get(iv.personId) ?? []), iv])
    for (const iv of ivs) if (iv.status === 'rejected') byPerson.set(`r:${iv.id}`, [iv])
    for (const [key, list] of byPerson) {
      const pid = key.startsWith('r:') ? list[0].personId : key
      for (const item of personOvertime(list, payRal(byId.get(pid)), params).items) out.set(item.id, item)
    }
    return out
  }, [ivs, byId, params])

  const counts = { pending: ivs.filter((x) => x.status === 'pending').length, approved: ivs.filter((x) => x.status === 'approved').length, rejected: ivs.filter((x) => x.status === 'rejected').length }
  const ivBySlot = bySlot(ivs)
  const todo = Object.entries(assignments)
    .filter(([sid, pid]) => byId.has(pid) && shiftChip(sid, ivBySlot[sid] ?? [], noInt.has(sid), stamp, notDone.get(sid)?.personId === pid).chip === 'todo')
    .map(([sid, pid]) => ({ sid, person: byId.get(pid)! }))
    .filter((x) => !team || x.person.team === team)
    .sort((a, b) => a.sid.localeCompare(b.sid))
  // Segnalati come non svolti dalla persona ancora assegnata: il capo del team sistema il calendario e l'erogato
  const toCheck = Object.entries(assignments)
    .filter(([sid, pid]) => byId.has(pid) && notDone.get(sid)?.personId === pid && !(ivBySlot[sid] ?? []).length && !days[sid.slice(0, 10)]?.consuntivatoAt)
    .map(([sid, pid]) => ({ sid, person: byId.get(pid)!, note: notDone.get(sid)!.note }))
    .filter((x) => !team || x.person.team === team)
    .sort((a, b) => a.sid.localeCompare(b.sid))

  // Solleciti a compilare: Space admin, Governance e PM per tutti, il Director per le persone del suo team
  const remindRole = me.role === 'super_admin' || me.role === 'governance' || me.role === 'pm' || me.role === 'director'
  const canRemind = (p: Person) => me.role === 'super_admin' || me.role === 'governance' || me.role === 'pm' || isDirectorOf(p.team, me)
  const { reminders, emails } = useReminders(remindRole)
  const [remindOpen, setRemindOpen] = useState(false)
  const remindable = remindRole ? todoByPerson(todo, days, canRemind) : []

  const cmp = (a: Intervention, b: Intervention) => {
    const pa = byId.get(a.personId), pb = byId.get(b.personId)
    if (sort === 'person') return (pa?.name ?? '').localeCompare(pb?.name ?? '', 'it') || a.start.localeCompare(b.start)
    if (sort === 'team') return teamLabel(teams, pa?.team).localeCompare(teamLabel(teams, pb?.team), 'it') || a.start.localeCompare(b.start)
    return a.start.localeCompare(b.start)
  }
  const list = ivs.filter((x) => (tab === 'all' || x.status === tab) && (!team || byId.get(x.personId)?.team === team)).sort(cmp)
  const anyAmounts = list.some((x) => amountsVisible(byId.get(x.personId), me))

  const decide = async (iv: Intervention, status: IvStatus, reason?: string) => {
    setBusy(iv.id)
    setError('')
    try { await decideIntervention(iv.id, status, reason); setRejecting(null) } catch (e) { setError((e as Error).message) } finally { setBusy(null) }
  }

  const tabs: [Tab, string, number | null][] = [['pending', 'In approvazione', counts.pending], ['approved', 'Approvati', counts.approved], ['rejected', 'Rifiutati', counts.rejected], ['todo', 'Da compilare', todo.length], ['all', 'Tutti', null]]
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Stato" className="flex flex-wrap gap-x-5 border-b border-slate-200 text-sm font-medium">
        {tabs.map(([k, label, n]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-1 py-2.5 ${tab === k ? 'border-blue-700 text-blue-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {label}{n !== null && <span className={`ml-1 rounded-full px-1.5 text-xs ${k === 'pending' && n ? 'bg-yellow-100 text-yellow-900' : k === 'todo' && n ? 'bg-orange-100 text-orange-900' : 'bg-slate-100 text-slate-600'}`}>{n}</span>}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2 text-xs font-medium text-slate-600">Team
          <select value={team} onChange={(e) => setTeam(e.target.value)} className="rounded-md bg-white px-2 py-1 text-sm font-normal ring-1 ring-inset ring-slate-300">
            <option value="">Tutti</option>
            {teams.list.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
        {tab !== 'todo' && (
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">Ordina per
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-md bg-white px-2 py-1 text-sm font-normal ring-1 ring-inset ring-slate-300">
              <option value="date">Data</option>
              <option value="person">Turnista</option>
              <option value="team">Team</option>
            </select>
          </label>
        )}
        <span className="ml-auto text-xs text-slate-500">Approvano i Director del team della persona, i PM e lo space admin.</span>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}

      {tab === 'todo' ? (
        <div className="space-y-3">
          {toCheck.length > 0 && (
            <div className="rounded-lg bg-violet-50 px-3 py-2.5 text-sm text-violet-950 ring-1 ring-inset ring-violet-200">
              <p className="font-semibold">Da verificare: {toCheck.length === 1 ? '1 turno segnalato come non svolto' : `${toCheck.length} turni segnalati come non svolti`}</p>
              <p className="mt-0.5 text-violet-900">Assegna il turno a chi l'ha svolto davvero (che lo confermerà) oppure segna il giorno erogato dal calendario.</p>
              <ul className="mt-2 space-y-1">
                {toCheck.map((x) => (
                  <li key={x.sid} className="flex flex-wrap items-center gap-2">
                    <InterventionChip info={{ chip: 'notdone', count: 0 }} />
                    <span className="font-medium">{shiftLabel(x.sid)}</span>
                    <span>· {x.person.name}</span>
                    {x.note && <span className="text-violet-800">· «{x.note}»</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {remindRole && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-950 ring-1 ring-inset ring-orange-200">
              <span className="flex-1">{remindable.length
                ? <>Puoi sollecitare <strong>{remindable.length} {remindable.length === 1 ? 'persona' : 'persone'}</strong> a compilare i turni terminati: una mail per persona, preparata in Outlook.</>
                : 'Nessuno da sollecitare: i turni da compilare sono di giorni consuntivati o di persone di altri team.'}</span>
              {remindable.length > 0 && <Button variant="primary" onClick={() => setRemindOpen(true)}>Sollecita via mail</Button>}
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500"><th className="py-2 pr-3 font-medium">Turno</th><th className="py-2 pr-3 font-medium">Turnista</th><th className="py-2 pr-3 font-medium">Team</th><th className="py-2 pr-3 font-medium">Stato</th>{remindRole && <th className="py-2 font-medium">Ultimo sollecito</th>}</tr></thead>
              <tbody>
                {todo.map(({ sid, person }) => {
                  const r = reminders[reminderKey(person.id, sid)]
                  return (
                    <tr key={sid} className="border-b border-slate-100">
                      <td className="py-2 pr-3">{shiftLabel(sid)} <span className="text-slate-400">{SLOT_HOURS[SLOT_BY_ID[sid].kind]}</span></td>
                      <td className="py-2 pr-3 font-medium text-slate-900">{person.name}</td>
                      <td className="py-2 pr-3 text-slate-600">{teamLabel(teams, person.team) || '—'}</td>
                      <td className="py-2 pr-3"><InterventionChip info={{ chip: 'todo', count: 0 }} /></td>
                      {remindRole && <td className="py-2 text-slate-600">{r ? fmtReminder(r) : '—'}</td>}
                    </tr>
                  )
                })}
                {!todo.length && <tr><td colSpan={remindRole ? 5 : 4} className="py-6 text-center text-slate-500">Tutti i turni finiti sono compilati.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-3 font-medium">Turno</th>
                <th className="py-2 pr-3 font-medium">Turnista</th>
                <th className="py-2 pr-3 font-medium">Orario</th>
                <th className="py-2 pr-3 font-medium">Durata → riconosciute</th>
                <th className="py-2 pr-3 font-medium">Ore per fascia</th>
                {anyAmounts && <th className="py-2 pr-3 text-right font-medium" title="Straordinario + eventuale compenso per intervento (lordo)">Importo</th>}
                <th className="py-2 pr-3 font-medium">Stato</th>
                <th className="py-2"><span className="sr-only">Azioni</span></th>
              </tr>
            </thead>
            <tbody>
              {list.map((iv) => {
                const person = byId.get(iv.personId)
                const c = calc.get(iv.id)
                const show = amountsVisible(person, me)
                const can = canDecide(person, me, myPersonId)
                return (
                  <tr key={iv.id} className="border-b border-slate-100 align-top">
                    <td className="py-2 pr-3 whitespace-nowrap">{shiftLabel(iv.slot)}</td>
                    <td className="py-2 pr-3"><div className="font-medium text-slate-900">{person?.name ?? '—'}</div><div className="text-xs text-slate-500">{teamLabel(teams, person?.team) || '—'}</div></td>
                    <td className="py-2 pr-3 whitespace-nowrap">{fmtRange(iv.start, iv.end)}{iv.note && <div className="max-w-64 whitespace-normal text-xs text-slate-500">{iv.note}</div>}{iv.resendComment && iv.status === 'pending' && <div className="max-w-64 whitespace-normal text-xs text-blue-800">Rimandato: {iv.resendComment}</div>}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{c ? <>{fmtMinutes(c.minutes)} → <strong>{c.hours} h</strong></> : '—'}</td>
                    <td className="py-2 pr-3 text-xs text-slate-600">{c && BANDS.filter((b) => c.byBand[b] > 0).map((b) => <div key={b}>{BAND_LABEL[b]}: {fmtMinutes(c.byBand[b])}</div>)}</td>
                    {anyAmounts && (
                      <td className="num py-2 pr-3 text-right whitespace-nowrap">
                        {!show ? <span className="text-slate-300">—</span>
                          : c?.amount == null ? <span className="text-xs text-amber-800" title="Per calcolare l'importo serve la RAL puntuale della persona">{person?.ralNd ? 'RAL Q/: inserire la RAL puntuale' : 'RAL da inserire'}</span>
                          : <span className={iv.status === 'pending' ? 'text-slate-500' : 'font-semibold text-slate-900'} title={iv.status === 'pending' ? 'Stimato: entra nel consuntivo se approvato' : undefined}>{fmtEur(c.amount + params.callFee)}{iv.status === 'pending' ? '*' : ''}</span>}
                      </td>
                    )}
                    <td className="py-2 pr-3">
                      <InterventionChip info={{ chip: iv.status === 'approved' ? 'approved' : iv.status === 'rejected' ? 'rejected' : 'pending', count: 1 }} />
                      {iv.status !== 'pending' && <div className="mt-0.5 text-[11px] text-slate-500">{iv.decidedByName}</div>}
                      {iv.status === 'rejected' && iv.rejectReason && <div className="mt-0.5 max-w-52 text-[11px] text-red-800">“{iv.rejectReason}”</div>}
                    </td>
                    <td className="py-2 text-right whitespace-nowrap">
                      {can && rejecting?.id === iv.id ? (
                        <form className="flex flex-col items-end gap-1.5" onSubmit={(e) => { e.preventDefault(); void decide(iv, 'rejected', rejecting.reason) }}>
                          <textarea autoFocus rows={2} maxLength={500} value={rejecting.reason} onChange={(e) => setRejecting({ id: iv.id, reason: e.target.value })} placeholder="Motivo del rifiuto (obbligatorio)" className="w-64 rounded-lg px-2 py-1 text-sm ring-1 ring-inset ring-slate-300" />
                          <span className="flex gap-1.5"><Button type="button" variant="ghost" onClick={() => setRejecting(null)}>Annulla</Button><Button type="submit" variant="danger" disabled={busy === iv.id || !rejecting.reason.trim()}>Rifiuta</Button></span>
                        </form>
                      ) : can ? (
                        <span className="flex justify-end gap-1.5">
                          {iv.status === 'pending' && <Button variant="primary" disabled={busy === iv.id} onClick={() => void decide(iv, 'approved')}>Approva</Button>}
                          {iv.status === 'pending' && <Button disabled={busy === iv.id} onClick={() => setRejecting({ id: iv.id, reason: '' })}>Rifiuta</Button>}
                          {iv.status !== 'pending' && <Button variant="ghost" disabled={busy === iv.id} onClick={() => confirm('Riportare l\'intervento in approvazione?') && void decide(iv, 'pending')}>Riporta in approvazione</Button>}
                        </span>
                      ) : null}
                    </td>
                  </tr>
                )
              })}
              {!list.length && <tr><td colSpan={anyAmounts ? 8 : 7} className="py-6 text-center text-slate-500">Nessun intervento.</td></tr>}
            </tbody>
          </table>
          {anyAmounts && <p className="mt-2 text-xs text-slate-500">Importo = straordinario CCNL per fascia + {callFeeText(params.callFee)}. * stimato: entra nel consuntivo solo se approvato. Le prime {params.otDayFirstHours} ore feriali diurne si contano per giorno su tutti gli interventi della persona.</p>}
        </div>
      )}
      {remindOpen && (
        <MailDialog
          title="Sollecita a compilare"
          intro={<>Per ogni persona, i turni terminati senza interventi né "Nessun intervento". <strong>Apri in Outlook</strong> prepara la mail già scritta dalla tua casella: controllala, premi Invia, poi torna qui e segna la persona come sollecitata.</>}
          how={[
            'Ci sono i turni finiti (dopo l\'orario di fine) senza risposta; esclusi i giorni consuntivati, dove non si può più compilare.',
            me.role === 'director' ? 'Vedi le persone del tuo team.' : 'Vedi le persone di tutti i team.',
            'La mail contiene solo i turni della persona e il suo link personale: aprendolo conferma i turni senza dover accedere. Preparare una nuova mail crea un nuovo link e rende non valido quello inviato prima.',
            'Quando tutti i turni di un giorno sono confermati, il giorno diventa erogato da solo; i turni segnalati come non svolti restano da verificare.',
            <><strong>Segna come sollecitata</strong> registra il sollecito (data e chi l'ha fatto, visibili nella colonna Ultimo sollecito); <strong>Già sollecitata</strong> fa lo stesso senza mail, per esempio se l'hai già sentita a voce.</>,
            'Quando la persona compila, il turno esce da questo elenco.',
          ]}
          rows={remindable.map((t) => ({
            id: t.person.id,
            name: t.person.name,
            mail: reminderEmail(t, emails.get(t.person.id) ?? t.person.email, appUrl),
            prepare: async () => {
              const link = await createShiftLink(t.person.id)
              return reminderEmail(t, emails.get(t.person.id) ?? t.person.email, appUrl, link)
            },
            blocks: [{
              title: t.slots.length === 1 ? 'Turno da compilare' : 'Turni da compilare', tone: 'amber' as const,
              lines: t.slots.map((s) => { const r = reminders[reminderKey(t.person.id, s)]; return { key: s, text: shiftWithHours(s), note: r ? `Già sollecitato: ${fmtReminder(r)}` : undefined } }),
            }],
          }))}
          empty="Nessuno da sollecitare: tutti i turni finiti sono compilati."
          markLabel="Segna come sollecitata"
          skipLabel="Già sollecitata"
          skipTitle="Hai già sollecitato la persona in altro modo (per esempio a voce): nessuna mail"
          doneText={(name, sent) => `${name}: ${sent ? 'segnata come sollecitata' : 'segnata come già sollecitata, senza mail'}.`}
          onMark={(id, sent) => markReminded(remindable.find((t) => t.person.id === id)!, sent)}
          onClose={() => setRemindOpen(false)}
        />
      )}
    </div>
  )
}
