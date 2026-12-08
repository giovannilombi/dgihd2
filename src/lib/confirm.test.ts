import { describe, expect, it } from 'vitest'
import { answerOf, confirmUrl, countTodo, linkToken, parseLinkView, shiftHours, shiftTitle, sortShifts, type ConfirmShift } from './confirm'

const sh = (slot: string, over: Partial<ConfirmShift> = {}): ConfirmShift => ({ slot, noIntervention: false, notDone: null, interventions: [], ...over })
const iv = { id: 'i', start: '2026-12-07T23:30', end: '2026-12-08T00:40', note: null, status: 'pending' as const, rejectReason: null }

describe('conferma dei turni', () => {
  it('risposta di ogni turno: da confermare, nessun intervento, con interventi, non svolto', () => {
    expect(answerOf(sh('2026-12-07|N'))).toBe('todo')
    expect(answerOf(sh('2026-12-07|N', { noIntervention: true }))).toBe('none')
    expect(answerOf(sh('2026-12-07|N', { interventions: [iv] }))).toBe('iv')
    expect(answerOf(sh('2026-12-07|N', { notDone: { note: null } }))).toBe('notdone')
  })

  it('prima i turni da confermare, poi gli altri, in ordine di data', () => {
    const list = [sh('2026-12-03|N', { noIntervention: true }), sh('2026-12-07|N'), sh('2026-12-05|D')]
    expect(sortShifts(list).map((s) => s.slot)).toEqual(['2026-12-05|D', '2026-12-07|N', '2026-12-03|N'])
    expect(countTodo(list)).toBe(2)
  })

  it('titolo e orari del turno', () => {
    expect(shiftTitle('2026-12-07|N')).toBe('Lun 7 Dic · Notte')
    expect(shiftHours('2026-12-07|N')).toBe('Dalle 18:00 alle 09:00 di Mar 8 Dic')
    expect(shiftHours('2026-12-05|D')).toBe('Dalle 09:00 alle 18:00')
  })

  it('link personale: solo codici di 64 caratteri', () => {
    const t = 'ab'.repeat(32)
    expect(linkToken(`#/conferma/${t}`)).toBe(t)
    expect(linkToken(`#conferma/${t.toUpperCase()}`)).toBe(t)
    expect(linkToken('#/conferma/abc')).toBeNull()
    expect(linkToken('#/calendario')).toBeNull()
    expect(confirmUrl('https://example.com/app/', t)).toBe(`https://example.com/app/#/conferma/${t}`)
  })

  it('risposta del link: valida o non più valida', () => {
    expect(parseLinkView({ ok: false })).toEqual({ ok: false })
    expect(parseLinkView(null)).toEqual({ ok: false })
    const v = parseLinkView({
      ok: true, name: 'Anna Prova', expires_at: '2026-12-22T10:00:00Z',
      shifts: [
        { slot: '2026-12-07|N', no_intervention: false, not_done: null, interventions: [{ id: 'x', start: '2026-12-07T23:30', end: '2026-12-08T00:40', note: 'ticket', status: 'rejected', reject_reason: 'orari' }] },
        { slot: '2026-12-05|D', no_intervention: true, not_done: { note: 'scambio' }, interventions: [] },
        { slot: 'non valido' },
      ],
    })
    expect(v).toEqual({
      ok: true, name: 'Anna Prova', expiresAt: '2026-12-22T10:00:00Z',
      shifts: [
        { slot: '2026-12-07|N', noIntervention: false, notDone: null, interventions: [{ id: 'x', start: '2026-12-07T23:30', end: '2026-12-08T00:40', note: 'ticket', status: 'rejected', rejectReason: 'orari' }] },
        { slot: '2026-12-05|D', noIntervention: true, notDone: { note: 'scambio' }, interventions: [] },
      ],
    })
  })
})
