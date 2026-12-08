import { noticeEmail, shiftWithHours, type PersonChanges } from '../lib/notices'
import { MailDialog, type MailRow } from './MailDialog'

/**
 * Cambi turno da comunicare, persona per persona. "Apri in Outlook" prepara la mail già scritta nella
 * casella di chi la invia; dopo l'invio si segna la persona come avvisata.
 */
export function NoticesDialog({ changes, appUrl, onMark, onClose }: {
  changes: PersonChanges[]
  appUrl: string
  onMark: (c: PersonChanges, sent: boolean) => Promise<void>
  onClose: () => void
}) {
  const rows: MailRow[] = changes.map((c) => ({
    id: c.person.id,
    name: c.person.name,
    mail: noticeEmail(c, appUrl),
    blocks: [
      { title: 'Nuovi turni', tone: 'green', lines: c.added.map((s) => ({ key: s, text: `+ ${shiftWithHours(s)}` })) },
      { title: 'Turni tolti', tone: 'red', lines: c.removed.map((s) => ({ key: s, text: `− ${shiftWithHours(s)}` })) },
    ],
  }))
  return (
    <MailDialog
      title="Comunica i cambi"
      intro={<>Per ogni persona, i turni nuovi e quelli tolti rispetto a quanto le è già stato comunicato. <strong>Apri in Outlook</strong> prepara la mail già scritta dalla tua casella: controllala, premi Invia, poi torna qui e segna la persona come avvisata.</>}
      how={[
        'Contano solo i turni non ancora iniziati, nei giorni non erogati.',
        'Più modifiche si sommano: se un turno viene cambiato e poi rimesso com\'era prima di comunicarlo, non resta nulla da comunicare.',
        'Nessuna mail parte da sola: la invii tu da Outlook. La mail contiene solo i turni della persona, senza nomi di colleghi.',
        <><strong>Segna come avvisata</strong> registra che la persona conosce i suoi turni; <strong>Già avvisata</strong> fa lo stesso senza mail, per esempio se l'hai già sentita a voce.</>,
        'Ogni avviso resta nello Storico, in Attività.',
      ]}
      rows={rows}
      empty="Nessun cambio da comunicare: ogni persona conosce già i propri turni."
      markLabel="Segna come avvisata"
      skipLabel="Già avvisata"
      skipTitle="La persona sa già dei cambi (per esempio a voce): nessuna mail"
      doneText={(name, sent) => `${name}: ${sent ? 'segnata come avvisata' : 'segnata come già avvisata, senza mail'}.`}
      onMark={(id, sent) => onMark(changes.find((c) => c.person.id === id)!, sent)}
      onClose={onClose}
    />
  )
}
