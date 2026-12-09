import { confirmUrl, fmtExpiry } from './confirm'
import type { DayStatusMap } from './dayStatus'
import { MAIL_FOOTER, shiftName, shiftWithHours, type NoticeEmail } from './notices'
import type { Person } from './types'

/**
 * Solleciti a compilare i turni terminati: una mail per persona con i suoi turni finiti senza interventi
 * né "Nessun intervento". Esclusi i giorni consuntivati, dove non si può più compilare.
 */

export interface ReminderRow { person_id: string; slot_id: string; at: string; by_name: string }
export interface Reminder { at: string; byName: string }
/** Ultimo sollecito per persona e turno. */
export type Reminders = Readonly<Record<string, Reminder>>
export const reminderKey = (personId: string, slot: string) => `${personId}#${slot}`
export const remindersMap = (rows: ReminderRow[]): Reminders =>
  Object.fromEntries(rows.map((r) => [reminderKey(r.person_id, r.slot_id), { at: r.at, byName: r.by_name }]))

export interface PersonTodo { person: Person; slots: string[] }

/** Turni da compilare raggruppati per persona (solo quelle che si possono sollecitare), in ordine di nome. */
export function todoByPerson(todo: { sid: string; person: Person }[], days: DayStatusMap, can: (p: Person) => boolean): PersonTodo[] {
  const by = new Map<string, PersonTodo>()
  for (const { sid, person } of todo) {
    if (days[sid.slice(0, 10)]?.consuntivatoAt || !can(person)) continue
    const t = by.get(person.id) ?? { person, slots: [] }
    t.slots.push(sid)
    by.set(person.id, t)
  }
  return [...by.values()].map((t) => ({ ...t, slots: t.slots.sort() })).sort((a, b) => a.person.name.localeCompare(b.person.name, 'it'))
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name

/** Perché confermare: solo un'informazione, senza toni di avvertimento. */
export const CONFIRM_WHY =
  'La conferma serve a consuntivare correttamente la reperibilità e gli eventuali interventi, e quindi a calcolare correttamente i compensi. I turni non confermati potrebbero non rientrare nel calcolo.'

/**
 * Mail di sollecito: solo i turni della persona e, con `link`, il suo link personale per confermarli
 * (sostituito da ogni nuova comunicazione). Senza link, l'indirizzo dell'app.
 */
export function reminderEmail(t: PersonTodo, email: string | undefined, appUrl: string, link?: { token: string; expiresAt: string }): NoticeEmail {
  const one = t.slots.length === 1
  const body = [
    `Ciao ${firstName(t.person.name)},`,
    one ? 'questo turno di reperibilità è terminato ma non è ancora stato confermato:' : 'questi turni di reperibilità sono terminati ma non sono ancora stati confermati:',
    '',
    ...t.slots.map((s) => `- ${shiftWithHours(s)}`),
    '',
    ...(link
      ? [
          `Conferma se ${one ? "l'hai svolto" : 'li hai svolti'} e indica gli interventi fatti oppure "Nessun intervento" da questo link:`,
          confirmUrl(appUrl, link.token),
          '',
          CONFIRM_WHY,
          '',
          `Il link è personale${link.expiresAt ? ` e vale fino al ${fmtExpiry(link.expiresAt)}` : ''}. Ogni nuova comunicazione lo sostituisce: se non funziona, cerca la mail più recente oppure accedi alla tua area personale e conferma i turni da lì.`,
        ]
      : [`Conferma se ${one ? "l'hai svolto" : 'li hai svolti'} e indica gli interventi fatti oppure "Nessun intervento" nella tua area personale: ${appUrl}`, '', CONFIRM_WHY, '']),
    'In caso di problemi rivolgiti al tuo referente.',
    ...MAIL_FOOTER,
  ]
  return { to: email ?? '', subject: `Reperibilità: ${one ? 'conferma il turno terminato' : 'conferma i turni terminati'}`, body: body.join('\n') }
}

/** Riassunto per lo Storico: "Lun 7 Dic · Notte; Mer 9 Dic · Notte". */
export const reminderSummary = (t: PersonTodo) => t.slots.map(shiftName).join('; ')

/** "7 dic, 10:30" (ora italiana) */
export const fmtReminder = (r: Reminder) =>
  `${new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(r.at))} · ${r.byName}`
