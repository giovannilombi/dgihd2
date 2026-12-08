import { SLOT_BY_ID, fmtDay } from './calendar'
import type { IvStatus } from './interventions'
import { shiftWindow } from './overtime'

/**
 * Conferma dei turni finiti, uguale nell'app del turnista e nella pagina del link della mail:
 * per ogni turno "Sì, senza interventi", "Sì, con interventi" oppure "No, non l'ho svolto io".
 */

export interface ConfirmIntervention { id: string; start: string; end: string; note: string | null; status: IvStatus; rejectReason: string | null }
export interface ConfirmShift {
  slot: string
  noIntervention: boolean
  notDone: { note: string | null } | null
  interventions: ConfirmIntervention[]
  /** Giorno consuntivato: non si modifica più */
  locked?: boolean
}

/** Risposta data sul turno: da confermare, nessun intervento, con interventi, non svolto. */
export type Answer = 'todo' | 'none' | 'iv' | 'notdone'
export const answerOf = (s: ConfirmShift): Answer => (s.interventions.length ? 'iv' : s.notDone ? 'notdone' : s.noIntervention ? 'none' : 'todo')

/** Prima i turni da confermare, poi gli altri; ognuno in ordine di data. */
export const sortShifts = (list: readonly ConfirmShift[]) =>
  [...list].sort((a, b) => Number(answerOf(a) !== 'todo') - Number(answerOf(b) !== 'todo') || a.slot.localeCompare(b.slot))

export const countTodo = (list: readonly ConfirmShift[]) => list.filter((s) => answerOf(s) === 'todo').length

/** "Lun 7 Dic · Notte" */
export const shiftTitle = (slot: string) => `${fmtDay(slot.slice(0, 10))} · ${SLOT_BY_ID[slot]?.kind === 'WD' ? 'Diurno' : 'Notte'}`
/** "Dalle 18:00 alle 09:00 di Mar 8 Dic" */
export function shiftHours(slot: string) {
  const { start, end } = shiftWindow(slot)
  return `Dalle ${start.slice(11, 16)} alle ${end.slice(11, 16)}${end.slice(0, 10) === start.slice(0, 10) ? '' : ` di ${fmtDay(end.slice(0, 10))}`}`
}

/* ---------- Link personale della mail ---------- */

/** Token del link `#/conferma/<64 caratteri esadecimali>`, oppure null. */
export const linkToken = (hash: string) => /^#\/?conferma\/([0-9a-f]{64})\/?$/i.exec(hash)?.[1]?.toLowerCase() ?? null
export const confirmUrl = (appUrl: string, token: string) => `${appUrl}#/conferma/${token}`
/** "22 dicembre" (ora italiana) */
export const fmtExpiry = (iso: string) => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long' }).format(new Date(iso))

export type LinkView = { ok: true; name: string; expiresAt: string; shifts: ConfirmShift[] } | { ok: false }

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const STATUSES: IvStatus[] = ['pending', 'approved', 'rejected']

/** Risposta di `link_view` / `link_action`: tutto ciò che non torna viene scartato. */
export function parseLinkView(raw: unknown): LinkView {
  if (!isObj(raw) || raw.ok !== true) return { ok: false }
  const shifts = (Array.isArray(raw.shifts) ? raw.shifts : []).filter((s): s is Record<string, unknown> => isObj(s) && typeof s.slot === 'string' && !!SLOT_BY_ID[s.slot as string])
    .map((s): ConfirmShift => ({
      slot: s.slot as string,
      noIntervention: s.no_intervention === true,
      notDone: isObj(s.not_done) ? { note: typeof s.not_done.note === 'string' ? s.not_done.note : null } : null,
      interventions: (Array.isArray(s.interventions) ? s.interventions : []).filter(isObj).map((x) => ({
        id: String(x.id), start: String(x.start), end: String(x.end), note: typeof x.note === 'string' ? x.note : null,
        status: STATUSES.includes(x.status as IvStatus) ? (x.status as IvStatus) : 'pending',
        rejectReason: typeof x.reject_reason === 'string' ? x.reject_reason : null,
      })),
    }))
  return { ok: true, name: typeof raw.name === 'string' ? raw.name : '', expiresAt: typeof raw.expires_at === 'string' ? raw.expires_at : '', shifts }
}

/** Azioni sui turni: dall'app (utente collegato) o dal link. */
export interface ConfirmApi {
  noInt: (slot: string) => Promise<void>
  notDone: (slot: string, note: string) => Promise<void>
  clear: (slot: string) => Promise<void>
  addIv: (slot: string, start: string, end: string, note: string) => Promise<void>
  deleteIv: (id: string) => Promise<void>
}
