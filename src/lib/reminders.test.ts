import { describe, expect, it } from 'vitest'
import { dayStatusMap } from './dayStatus'
import { fmtReminder, reminderEmail, reminderKey, remindersMap, reminderSummary, todoByPerson } from './reminders'
import type { Person } from './types'

const person = (id: string, name: string, team = 'tech'): Person => ({ id, name, email: `${id}@example.com`, level: 'B1', ral: 0, active: true, color: '#000', team })
const anna = person('a', 'Anna Maria Prova'), bruno = person('b', 'Bruno Prova', 'pm')
const todo = [
  { sid: '2026-12-07|N', person: anna },
  { sid: '2026-12-01|N', person: anna },
  { sid: '2026-12-03|N', person: bruno },
  { sid: '2026-12-02|N', person: bruno }, // giorno consuntivato: non si sollecita
]
const days = dayStatusMap([{ day: '2026-12-02', erogato_at: 'x', erogato_by_name: 'x', consuntivato_at: 'y', consuntivato_by_name: 'y' }])

describe('solleciti a compilare', () => {
  it('una voce per persona con i suoi turni in ordine; esclusi i giorni consuntivati e chi non si può sollecitare', () => {
    expect(todoByPerson(todo, days, () => true).map((t) => [t.person.id, t.slots])).toEqual([['a', ['2026-12-01|N', '2026-12-07|N']], ['b', ['2026-12-03|N']]])
    expect(todoByPerson(todo, days, (p) => p.team === 'tech').map((t) => t.person.id)).toEqual(['a'])
  })

  it('mail con i soli turni della persona e il link personale; singolare con un turno', () => {
    const [a, b] = todoByPerson(todo, days, () => true)
    const token = 'a'.repeat(64)
    const m = reminderEmail(a, 'anna.prova@example.com', 'https://example.com/app/', { token, expiresAt: '2026-12-22T10:00:00Z' })
    expect(m.subject).toBe('Reperibilità: conferma i turni terminati')
    expect(m.body).toBe([
      'Ciao Anna,',
      'questi turni di reperibilità sono terminati ma non sono ancora stati confermati:',
      '',
      '- Mar 1 Dic · Notte, dalle 18:00 alle 09:00 di Mer 2 Dic',
      '- Lun 7 Dic · Notte, dalle 18:00 alle 09:00 di Mar 8 Dic',
      '',
      'Conferma se li hai svolti e indica gli interventi fatti oppure "Nessun intervento" da questo link:',
      `https://example.com/app/#/conferma/${token}`,
      '',
      'La conferma serve a consuntivare correttamente la reperibilità e gli eventuali interventi, e quindi a calcolare correttamente i compensi. I turni non confermati potrebbero non rientrare nel calcolo.',
      '',
      'Il link è personale e vale fino al 22 dicembre. Ogni nuova comunicazione lo sostituisce: se non funziona, cerca la mail più recente oppure accedi alla tua area personale e conferma i turni da lì.',
      'In caso di problemi rivolgiti al tuo referente.',
      '',
      'Grazie',
      '',
      '--',
      'Mail generata automaticamente dal tool ARMHD2 a valle di un controllo da parte di un amministratore.',
    ].join('\n'))
    expect(m.body).not.toMatch(/password/i)
    const one = reminderEmail(b, undefined, 'https://example.com/app/')
    expect(one.to).toBe('')
    expect(one.subject).toBe('Reperibilità: conferma il turno terminato')
    expect(one.body).toContain('questo turno di reperibilità è terminato ma non è ancora stato confermato:')
    expect(one.body).toContain(`Conferma se l'hai svolto e indica gli interventi fatti oppure "Nessun intervento" nella tua area personale: https://example.com/app/\n\nLa conferma serve a consuntivare`)
    expect(one.body).toContain('non rientrare nel calcolo.\n\nIn caso di problemi')
    expect(reminderSummary(a)).toBe('Mar 1 Dic · Notte; Lun 7 Dic · Notte')
  })

  it('ultimo sollecito per persona e turno', () => {
    const r = remindersMap([{ person_id: 'a', slot_id: '2026-12-07|N', at: '2026-12-08T09:30:00Z', by_name: 'Paolo Gialli' }])
    expect(fmtReminder(r[reminderKey('a', '2026-12-07|N')])).toBe('8 dic, 10:30 · Paolo Gialli')
    expect(r[reminderKey('b', '2026-12-07|N')]).toBeUndefined()
  })
})
