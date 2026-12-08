import { SLOT_BY_ID, SLOT_LABEL, addDays, fmtDay } from './calendar'
import { romeNow, type DayStatusMap } from './dayStatus'
import { shiftWindow } from './overtime'
import type { Assignments, Person } from './types'

/**
 * Avvisi dei cambi turno. Per ogni persona il database conserva i turni che le sono stati comunicati;
 * i cambi da comunicare sono la differenza con i turni attuali: turni nuovi e turni tolti.
 * Contano solo i turni non ancora iniziati e dei giorni non erogati: un cambio annullato prima di
 * essere comunicato non lascia nulla da comunicare.
 */

/** Turni comunicati: persona → slot. */
export type Notices = Readonly<Record<string, ReadonlySet<string>>>
export interface NoticeRow { person_id: string; slot_id: string }
export const noticesMap = (rows: NoticeRow[]): Notices => {
  const out: Record<string, Set<string>> = {}
  for (const r of rows) (out[r.person_id] ??= new Set()).add(r.slot_id)
  return out
}

export interface PersonChanges {
  person: Person
  /** Turni nuovi, in ordine di data. */
  added: string[]
  /** Turni tolti, in ordine di data. */
  removed: string[]
}

/** Turno ancora da iniziare (ora italiana) e di un giorno non erogato. */
const open = (slot: string, now: string, days: DayStatusMap) => !days[slot.slice(0, 10)] && shiftWindow(slot).start > now

/** Cambi da comunicare, per persona (in ordine di nome). */
export function pendingChanges(people: Person[], assignments: Assignments, notices: Notices, days: DayStatusMap, now = new Date()): PersonChanges[] {
  const t = romeNow(now)
  const current: Record<string, string[]> = {}
  for (const [slot, pid] of Object.entries(assignments)) if (pid && open(slot, t, days)) (current[pid] ??= []).push(slot)
  const out: PersonChanges[] = []
  for (const person of people) {
    const told = notices[person.id] ?? new Set<string>()
    const mine = current[person.id] ?? []
    const added = mine.filter((s) => !told.has(s)).sort()
    const removed = [...told].filter((s) => open(s, t, days) && assignments[s] !== person.id).sort()
    if (added.length || removed.length) out.push({ person, added, removed })
  }
  return out.sort((a, b) => a.person.name.localeCompare(b.person.name, 'it'))
}

/** "Lun 7 Dic · Notte" */
export const shiftName = (slot: string) => `${fmtDay(slot.slice(0, 10))} · ${SLOT_LABEL[SLOT_BY_ID[slot]?.kind ?? (slot.endsWith('|D') ? 'WD' : 'FN')]}`
/** "Lun 7 Dic · Notte, dalle 18:00 alle 09:00 di Mar 8 Dic" */
export function shiftWithHours(slot: string) {
  const { start, end } = shiftWindow(slot)
  const day = slot.slice(0, 10)
  const endDay = end.slice(0, 10) === day ? '' : ` di ${fmtDay(addDays(day, 1))}`
  return `${shiftName(slot)}, dalle ${start.slice(11, 16)} alle ${end.slice(11, 16)}${endDay}`
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name

export interface NoticeEmail { to: string; subject: string; body: string }

/** Chiusura di tutte le mail: ringraziamento e nota sull'origine della mail. */
export const MAIL_FOOTER = ['', 'Grazie', '', '--', 'Mail generata automaticamente dal tool ARMHD2 a valle di un controllo da parte di un amministratore.']

/** Mail per la persona: solo i suoi turni, nessun nome di colleghi e nessun dato economico. */
export function noticeEmail(c: PersonChanges, appUrl: string): NoticeEmail {
  const lines = [`Ciao ${firstName(c.person.name)},`, 'un amministratore ha modificato i tuoi turni di reperibilità.', '']
  if (c.added.length) lines.push('Nuovi turni', ...c.added.map((s) => `- ${shiftWithHours(s)}`), '')
  if (c.removed.length) lines.push('Turni tolti', ...c.removed.map((s) => `- ${shiftWithHours(s)}`), '')
  lines.push(`Trovi il calendario aggiornato su: ${appUrl}`, 'In caso di problemi rivolgiti al tuo referente.', ...MAIL_FOOTER)
  return { to: c.person.email ?? '', subject: 'Reperibilità: i tuoi turni sono cambiati', body: lines.join('\n') }
}

/** Link che apre la mail già compilata nel programma di posta predefinito (Outlook). */
export const mailtoHref = (m: NoticeEmail) =>
  `mailto:${m.to}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body.replace(/\n/g, '\r\n'))}`
/** Stessa mail in Outlook sul web (Microsoft 365). */
export const outlookWebHref = (m: NoticeEmail) =>
  `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(m.to)}&subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`
/** Oltre questa lunghezza alcuni programmi di posta tagliano il testo: meglio copiarlo. */
export const MAILTO_MAX = 1900

/** Riassunto per lo Storico: "+ Lun 7 Dic · Notte; − Gio 10 Dic · Notte". */
export const noticeSummary = (c: PersonChanges) =>
  [...c.added.map((s) => `+ ${shiftName(s)}`), ...c.removed.map((s) => `− ${shiftName(s)}`)].join('; ')
