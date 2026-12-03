import { useState } from 'react'
import { MAILTO_MAX, mailtoHref, noticeEmail, outlookWebHref, shiftWithHours, type PersonChanges } from '../lib/notices'
import { isEmail } from '../lib/types'
import { Button } from './ui'

const linkBtn = 'inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'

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
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const [busy, setBusy] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const mark = async (c: PersonChanges, sent: boolean) => {
    setBusy(c.person.id)
    setMsg(null)
    try {
      await onMark(c, sent)
      setMsg({ ok: true, text: `${c.person.name}: ${sent ? 'segnata come avvisata' : 'segnata come già avvisata, senza mail'}.` })
    } catch (e) {
      setMsg({ ok: false, text: `Non riuscito: ${(e as Error).message}` })
    } finally {
      setBusy(null)
    }
  }
  const copy = async (id: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(id) } catch { setCopied(null) }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="ntc-title" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="flex max-h-[calc(100vh-2rem)] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 id="ntc-title" className="text-lg font-semibold text-slate-900">Comunica i cambi{changes.length ? ` · ${changes.length} ${changes.length === 1 ? 'persona' : 'persone'}` : ''}</h3>
          <p className="mt-1 text-sm text-slate-600">
            Per ogni persona, i turni nuovi e quelli tolti rispetto a quanto le è già stato comunicato. <strong>Apri in Outlook</strong> prepara la mail già scritta dalla tua casella: controllala, premi Invia, poi torna qui e segna la persona come avvisata.
          </p>
          <details className="mt-2 text-sm text-slate-600">
            <summary className="cursor-pointer font-medium text-blue-700">Come funziona</summary>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              <li>Contano solo i turni non ancora iniziati, nei giorni non erogati.</li>
              <li>Più modifiche si sommano: se un turno viene cambiato e poi rimesso com'era prima di comunicarlo, non resta nulla da comunicare.</li>
              <li>Nessuna mail parte da sola: la invii tu da Outlook. La mail contiene solo i turni della persona, senza nomi di colleghi.</li>
              <li><strong>Segna come avvisata</strong> registra che la persona conosce i suoi turni; <strong>Già avvisata</strong> fa lo stesso senza mail, per esempio se l'hai già sentita a voce.</li>
              <li>Ogni avviso resta nello Storico, in Attività.</li>
            </ul>
          </details>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {msg && <p role="status" className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
          {!changes.length && <p className="rounded-lg bg-slate-50 px-3 py-6 text-center text-sm text-slate-600">Nessun cambio da comunicare: ogni persona conosce già i propri turni.</p>}
          {changes.map((c) => {
            const m = noticeEmail(c, appUrl)
            const hasEmail = isEmail(m.to)
            const href = mailtoHref(m)
            const long = href.length > MAILTO_MAX
            const wasOpened = opened.has(c.person.id)
            const open = () => setOpened((s) => new Set(s).add(c.person.id))
            return (
              <article key={c.person.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-semibold text-slate-900">{c.person.name}</h4>
                  <span className={`text-sm ${hasEmail ? 'text-slate-500' : 'font-medium text-red-700'}`}>{hasEmail ? m.to : 'Email mancante: aggiungila nella pagina Team'}</span>
                </div>
                <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                  {c.added.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Nuovi turni</p>
                      <ul className="mt-0.5 space-y-0.5 text-slate-800">{c.added.map((s) => <li key={s}>+ {shiftWithHours(s)}</li>)}</ul>
                    </div>
                  )}
                  {c.removed.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-red-700">Turni tolti</p>
                      <ul className="mt-0.5 space-y-0.5 text-slate-800">{c.removed.map((s) => <li key={s}>− {shiftWithHours(s)}</li>)}</ul>
                    </div>
                  )}
                </div>
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer text-slate-500 hover:text-slate-700">Anteprima della mail</summary>
                  <div className="mt-1.5 rounded-lg bg-slate-50 p-3 text-slate-700 ring-1 ring-inset ring-slate-200">
                    <p><span className="text-slate-500">Oggetto:</span> {m.subject}</p>
                    <pre className="mt-2 whitespace-pre-wrap font-sans">{m.body}</pre>
                  </div>
                </details>
                {long && hasEmail && <p className="mt-2 text-xs text-amber-700">Mail lunga: se Outlook non riporta tutto il testo, usa Copia testo e incollalo.</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {hasEmail && <>
                    <a href={href} onClick={open} className={`${linkBtn} ${wasOpened ? 'bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50' : 'bg-blue-700 text-white shadow-sm hover:bg-blue-800'}`}>
                      {wasOpened ? 'Riapri in Outlook' : 'Apri in Outlook'}
                    </a>
                    <a href={outlookWebHref(m)} target="_blank" rel="noopener noreferrer" onClick={open} className={`${linkBtn} text-slate-600 hover:bg-slate-100`}>Outlook sul web</a>
                    <button type="button" onClick={() => void copy(c.person.id, m.body)} className={`${linkBtn} text-slate-600 hover:bg-slate-100`}>{copied === c.person.id ? 'Testo copiato' : 'Copia testo'}</button>
                  </>}
                  <span className="ml-auto flex flex-wrap gap-2">
                    {hasEmail && <Button variant={wasOpened ? 'primary' : 'secondary'} disabled={busy === c.person.id} onClick={() => void mark(c, true)}>Segna come avvisata</Button>}
                    <Button variant="ghost" disabled={busy === c.person.id} onClick={() => void mark(c, false)} title="La persona sa già dei cambi (per esempio a voce): nessuna mail">Già avvisata</Button>
                  </span>
                </div>
              </article>
            )
          })}
        </div>

        <div className="flex justify-end border-t border-slate-200 px-5 py-3">
          <Button onClick={onClose}>Chiudi</Button>
        </div>
      </div>
    </div>
  )
}
