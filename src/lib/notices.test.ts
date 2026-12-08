import { describe, expect, it } from 'vitest'
import { mailtoHref, noticeEmail, noticesMap, noticeSummary, outlookWebHref, pendingChanges } from './notices'
import type { Person } from './types'

const person = (id: string, name: string, email?: string): Person => ({ id, name, email, level: 'B1', ral: 0, active: true, color: '#000' })
const anna = person('a', 'Anna Maria Prova', 'anna.prova@example.com')
const bruno = person('b', 'Bruno Prova', 'bruno.prova@example.com')
// mercoledì 2 dicembre 2026, 10:00 a Roma
const NOW = new Date('2026-12-02T09:00:00Z')

describe('cambi da comunicare', () => {
  it('turni nuovi e tolti rispetto a quelli comunicati, per persona', () => {
    const notices = noticesMap([{ person_id: 'a', slot_id: '2026-12-07|N' }, { person_id: 'a', slot_id: '2026-12-10|N' }])
    const out = pendingChanges([bruno, anna], { '2026-12-07|N': 'a', '2026-12-10|N': 'b', '2026-12-12|D': 'a' }, notices, {}, NOW)
    expect(out.map((c) => [c.person.id, c.added, c.removed])).toEqual([
      ['a', ['2026-12-12|D'], ['2026-12-10|N']],
      ['b', ['2026-12-10|N'], []],
    ])
  })

  it('un cambio annullato prima di comunicarlo non lascia nulla', () => {
    const notices = noticesMap([{ person_id: 'a', slot_id: '2026-12-07|N' }])
    expect(pendingChanges([anna, bruno], { '2026-12-07|N': 'a' }, notices, {}, NOW)).toEqual([])
  })

  it('contano solo i turni non ancora iniziati e dei giorni non erogati', () => {
    const a = { '2026-12-01|N': 'a', '2026-12-02|N': 'a', '2026-12-05|D': 'a' }
    // 1 dic: notte già iniziata; 5 dic: giorno erogato
    const out = pendingChanges([anna], a, {}, { '2026-12-05': { day: '2026-12-05', erogatoAt: 'x', erogatoByName: 'x', consuntivatoAt: null, consuntivatoByName: null } }, NOW)
    expect(out[0].added).toEqual(['2026-12-02|N'])
    // la notte del 2 alle 18:00 è iniziata: non è più un cambio da comunicare
    expect(pendingChanges([anna], a, {}, {}, new Date('2026-12-02T17:30:00Z'))[0].added).toEqual(['2026-12-05|D'])
  })
})

describe('mail', () => {
  const c = { person: anna, added: ['2026-12-07|N', '2026-12-12|D'], removed: ['2026-12-10|N'] }
  const m = noticeEmail(c, 'https://example.com/app/')

  it('testo con i soli turni della persona, orari e referente', () => {
    expect(m.to).toBe('anna.prova@example.com')
    expect(m.subject).toBe('Reperibilità: i tuoi turni sono cambiati')
    expect(m.body).toBe([
      'Ciao Anna,',
      'un amministratore ha modificato i tuoi turni di reperibilità.',
      '',
      'Nuovi turni',
      '- Lun 7 Dic · Notte, dalle 18:00 alle 09:00 di Mar 8 Dic',
      '- Sab 12 Dic · Diurno, dalle 09:00 alle 18:00',
      '',
      'Turni tolti',
      '- Gio 10 Dic · Notte, dalle 18:00 alle 09:00 di Ven 11 Dic',
      '',
      'Trovi il calendario aggiornato su: https://example.com/app/',
      'In caso di problemi rivolgiti al tuo referente.',
      '',
      'Grazie',
      '',
      '--',
      'Mail generata automaticamente dal tool ARMHD2 a valle di un controllo da parte di un amministratore.',
    ].join('\n'))
  })

  it('link per Outlook con oggetto e testo codificati', () => {
    const href = mailtoHref(m)
    expect(href.startsWith('mailto:anna.prova@example.com?subject=Reperibilit%C3%A0%3A%20')).toBe(true)
    expect(href).toContain('%0D%0A')
    expect(decodeURIComponent(href.split('&body=')[1])).toBe(m.body.replace(/\n/g, '\r\n'))
    expect(outlookWebHref(m)).toContain('https://outlook.office.com/mail/deeplink/compose?to=anna.prova%40example.com')
  })

  it('riassunto per lo Storico', () => {
    expect(noticeSummary(c)).toBe('+ Lun 7 Dic · Notte; + Sab 12 Dic · Diurno; − Gio 10 Dic · Notte')
  })
})
