import { useState, type ReactNode } from 'react'
import { MAILTO_MAX, mailtoHref, outlookWebHref, type NoticeEmail } from '../lib/notices'
import { isEmail } from '../lib/types'
import { Button } from './ui'

const linkBtn = 'inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'
const TONE = { green: 'text-emerald-700', red: 'text-red-700', amber: 'text-amber-800' } as const

export interface MailBlock { title: string; tone: keyof typeof TONE; lines: { key: string; text: string; note?: string }[] }
export interface MailRow {
  id: string
  name: string
  mail: NoticeEmail
  blocks: MailBlock[]
  /** Mail che va preparata (per esempio con un link personale nuovo): prima di aprirla in Outlook. */
  prepare?: () => Promise<NoticeEmail>
}

/**
 * Mail da preparare persona per persona: "Apri in Outlook" apre la mail già scritta nella casella di chi la
 * invia (o Outlook sul web, o il testo da copiare); dopo l'invio si registra la persona.
 */
export function MailDialog({ title, intro, how, rows, empty, markLabel, skipLabel, skipTitle, doneText, onMark, onClose }: {
  title: string
  intro: ReactNode
  how: ReactNode[]
  rows: MailRow[]
  empty: string
  markLabel: string
  skipLabel: string
  skipTitle: string
  doneText: (name: string, sent: boolean) => string
  onMark: (id: string, sent: boolean) => Promise<void>
  onClose: () => void
}) {
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const [busy, setBusy] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [prepared, setPrepared] = useState<Readonly<Record<string, NoticeEmail>>>({})
  const prepare = async (r: MailRow) => {
    setBusy(r.id)
    setMsg(null)
    try {
      const m = await r.prepare!()
      setPrepared((p) => ({ ...p, [r.id]: m }))
    } catch (e) {
      setMsg({ ok: false, text: `Mail non preparata: ${(e as Error).message}` })
    } finally {
      setBusy(null)
    }
  }

  const mark = async (r: MailRow, sent: boolean) => {
    setBusy(r.id)
    setMsg(null)
    try {
      await onMark(r.id, sent)
      setMsg({ ok: true, text: doneText(r.name, sent) })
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="mail-title" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="flex max-h-[calc(100vh-2rem)] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 id="mail-title" className="text-lg font-semibold text-slate-900">{title}{rows.length ? ` · ${rows.length} ${rows.length === 1 ? 'persona' : 'persone'}` : ''}</h3>
          <p className="mt-1 text-sm text-slate-600">{intro}</p>
          <details className="mt-2 text-sm text-slate-600">
            <summary className="cursor-pointer font-medium text-blue-700">Come funziona</summary>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">{how.map((h, i) => <li key={i}>{h}</li>)}</ul>
          </details>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {msg && <p role="status" className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>{msg.text}</p>}
          {!rows.length && <p className="rounded-lg bg-slate-50 px-3 py-6 text-center text-sm text-slate-600">{empty}</p>}
          {rows.map((r) => {
            const m = prepared[r.id] ?? r.mail
            const ready = !r.prepare || !!prepared[r.id]
            const hasEmail = isEmail(m.to)
            const href = mailtoHref(m)
            const wasOpened = opened.has(r.id)
            const open = () => setOpened((s) => new Set(s).add(r.id))
            return (
              <article key={r.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-semibold text-slate-900">{r.name}</h4>
                  <span className={`text-sm ${hasEmail ? 'text-slate-500' : 'font-medium text-red-700'}`}>{hasEmail ? m.to : 'Email mancante: aggiungila nella pagina Team'}</span>
                </div>
                <div className={`mt-2 grid gap-2 text-sm ${r.blocks.filter((b) => b.lines.length).length > 1 ? 'sm:grid-cols-2' : ''}`}>
                  {r.blocks.filter((b) => b.lines.length).map((b) => (
                    <div key={b.title}>
                      <p className={`text-xs font-semibold uppercase tracking-wide ${TONE[b.tone]}`}>{b.title}</p>
                      <ul className="mt-0.5 space-y-0.5 text-slate-800">
                        {b.lines.map((l) => <li key={l.key}>{l.text}{l.note && <span className="block text-xs text-slate-500">{l.note}</span>}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
                {!ready && hasEmail && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-blue-50 px-3 py-2.5 text-sm text-blue-950">
                    <span className="min-w-0 flex-1">La mail contiene il link personale per confermare i turni. Prepararla crea un nuovo link e rende non valido quello inviato prima.</span>
                    <Button variant="primary" disabled={busy === r.id} onClick={() => void prepare(r)}>{busy === r.id ? 'Preparazione…' : 'Prepara la mail'}</Button>
                  </div>
                )}
                {ready && <details className="mt-2 text-sm">
                  <summary className="cursor-pointer text-slate-500 hover:text-slate-700">Anteprima della mail</summary>
                  <div className="mt-1.5 rounded-lg bg-slate-50 p-3 text-slate-700 ring-1 ring-inset ring-slate-200">
                    <p><span className="text-slate-500">Oggetto:</span> {m.subject}</p>
                    <pre className="mt-2 whitespace-pre-wrap break-words font-sans">{m.body}</pre>
                  </div>
                </details>}
                {href.length > MAILTO_MAX && hasEmail && <p className="mt-2 text-xs text-amber-700">Mail lunga: se Outlook non riporta tutto il testo, usa Copia testo e incollalo.</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {hasEmail && ready && <>
                    <a href={href} onClick={open} className={`${linkBtn} ${wasOpened ? 'bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50' : 'bg-blue-700 text-white shadow-sm hover:bg-blue-800'}`}>
                      {wasOpened ? 'Riapri in Outlook' : 'Apri in Outlook'}
                    </a>
                    <a href={outlookWebHref(m)} target="_blank" rel="noopener noreferrer" onClick={open} className={`${linkBtn} text-slate-600 hover:bg-slate-100`}>Outlook sul web</a>
                    <button type="button" onClick={() => void copy(r.id, m.body)} className={`${linkBtn} text-slate-600 hover:bg-slate-100`}>{copied === r.id ? 'Testo copiato' : 'Copia testo'}</button>
                  </>}
                  <span className="ml-auto flex flex-wrap gap-2">
                    {hasEmail && ready && <Button variant={wasOpened ? 'primary' : 'secondary'} disabled={busy === r.id} onClick={() => void mark(r, true)}>{markLabel}</Button>}
                    <Button variant="ghost" disabled={busy === r.id} onClick={() => void mark(r, false)} title={skipTitle}>{skipLabel}</Button>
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
