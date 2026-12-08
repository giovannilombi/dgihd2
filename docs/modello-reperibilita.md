# Modello di reperibilità: regole, calcoli e decisioni

Documento di riferimento per riusare il modello in altri applicativi. Raccoglie le regole usate nel
Piano reperibilità, i calcoli economici, le scelte fatte e i riferimenti al CCNL. Non contiene dati
personali né valori riservati.

Stato al 20/11/2026. Decisioni confermate con HR; gli importi degli interventi restano stime finché la
retribuzione oraria esatta (art. 3 CCNL) non viene fornita dall'ufficio paghe.

---

## 1. Principi

- Chi dà la propria disponibilità deve sapere in anticipo quanto riceve, avere i riposi garantiti e
  partecipare a una rotazione equa.
- La reperibilità "passiva" (attesa della chiamata) non è orario di lavoro; lo sono gli interventi effettivi.
- Il trattamento economico **si aggiunge** a quanto previsto dal CCNL, non lo sostituisce.
- Gli importi si liquidano **a consuntivo**: solo per i turni effettivamente svolti (erogati) e per gli
  interventi approvati.

## 2. Turni e giornate

| Turno | Orario | Quando |
|---|---|---|
| Notte feriale | 18:00 – 09:00 del giorno dopo | lunedì–venerdì non festivi |
| Diurno weekend/festivo | 09:00 – 18:00 | sabato, domenica, festivi |
| Notte weekend/festivo | 18:00 – 09:00 del giorno dopo | sabato, domenica, festivi |

- Si coprono solo le giornate **richieste dal cliente**; le altre sono "non richieste" e restano fuori da
  rotazione, consuntivo e ricavi.
- Festività considerate: nazionali più il patrono locale (es. Sant'Ambrogio a Milano).

## 3. Regole di rotazione (vincoli)

1. Adesione volontaria: volontario / massimo 1, 2 o 3 turni al mese / nessuna preferenza. Prima i
   volontari; i massimi dichiarati non si superano. Chi non aderisce (KO) è fuori rotazione.
2. Al massimo un turno al giorno per persona (riposo 11 ore).
3. Nessun turno in giorni adiacenti (venerdì notte + sabato, sabato + domenica, domenica + lunedì).
4. Al massimo 2 turni a settimana e 4 al mese per persona.
5. Chi copre un sabato, una domenica o un festivo nella settimana W non copre weekend/festivi in W+1.
6. Ferie e assenze: nessun turno nei giorni di assenza né la notte che precede il primo giorno di assenza.
7. Distribuzione equa: a parità di condizioni chi ha meno turni nel mese/periodo; riserve solo se nessun
   primario è disponibile, nell'ordine indicato.
8. Dopo un intervento notturno le 11 ore di riposo ripartono dal termine dell'intervento.

Regole che esistevano **solo** per l'alternativa "recupero come straordinario" (vedi § 5.2) e che con il
solo gettone non servono più: cap di 8 ore di compensazione su un giorno del weekend; obbligo di una
domenica libera per imputare le ore.

## 4. Modello economico del gettone integrativo (scelta adottata)

Per ogni turno svolto è definito un **netto di riferimento**, uguale per tutti:

| Turno | Netto di riferimento |
|---|---|
| Notte feriale | 50 € |
| Diurno weekend/festivo | 60 € |
| Notte weekend/festivo | 70 € |

Calcolo per persona e per turno:

1. **Lordo complessivo del turno** = netto di riferimento ÷ coefficiente netto/lordo della fascia di RAL
   (fasce allineate agli scaglioni IRPEF):

   | RAL | Coefficiente |
   |---|---|
   | fino a 28.000 € | 0,62 |
   | oltre 28.000 € e fino a 50.000 € | 0,54 |
   | oltre 50.000 € | 0,50 |

2. **Indennità di reperibilità CCNL** (già dovuta per contratto, vedi § 6.2) del livello e del tipo di giornata.
3. **Gettone integrativo** = lordo complessivo − indennità CCNL (mai negativo).
4. **Costo aziendale** = lordo complessivo × 1,35 (contributi a carico azienda; parametro).

Esempio: notte feriale, RAL fino a 28.000 € → 50 ÷ 0,62 = 80,65 € lordi.

Note importanti:
- Il netto è un **riferimento per il calcolo**, non un netto garantito in busta: al dipendente si comunica
  il lordo; il netto effettivo dipende dalla sua situazione fiscale (detrazioni, addizionali).
- Il gettone è una voce dedicata in busta paga, liquidata a fine mese per i soli turni erogati.
- Persone con RAL non comunicata ("Q/"): per gettone e costi si usa una RAL media di riferimento **solo nei
  calcoli lato server**; il valore non va mai mostrato né salvato nel browser o nel codice. Per gli
  interventi non si stimano importi: si mostrano solo le ore, finché non viene inserita la RAL puntuale.
- Sostenibilità: ricavo per notte feriale e per giornata weekend/festivo coperta h24 (parametri); il conto
  economico confronta ricavo e costo aziendale.

## 5. Gettone integrativo vs recupero come straordinario

### 5.1 Gettone integrativo (adottato dal 20/11/2026)

- Voce retributiva dedicata, pari all'integrazione lorda calcolata sopra.
- Remunera la sola disponibilità passiva; tracciabile turno per turno.
- Non richiede di registrare in presenze ore non lavorate.

### 5.2 Recupero come straordinario fittizio (alternativa scartata, archiviata)

- Stesso lordo, liquidato come ore di straordinario su un giorno del weekend.
- Ore = gettone lordo ÷ (paga oraria × (1 + maggiorazione)), con paga oraria = RAL ÷ 2.249.
  Domenica +55%; sabato a scaglioni (+25% le prime 2 ore, +30% le successive).
- Ore imputate alla domenica della settimana (al sabato se c'è un turno di domenica o il lunedì dopo);
  se sabato e domenica sono entrambi a contatto con turni, domenica successiva o precedente dello stesso
  mese. Cap di 8 ore per giorno → vincoli aggiuntivi sulla rotazione.
- Scartata perché registra ore non effettivamente lavorate (da validare col consulente) e complica la
  rotazione. Netto e costo restano identici al gettone.
- Il codice di questa versione è archiviato nel repository con l'etichetta git
  `archivio-gettone-e-alternativa-straordinario`.

## 6. Riferimenti CCNL Metalmeccanici Industria (codice CNEL C011)

Fonte principale: Testo Unico CCNL Metalmeccanica Industria (aggiornato all'11/06/2024), Sezione quarta,
Titolo III; rinnovo firmato il 22/11/2025 (vigenza fino al 30/06/2028).

### 6.1 Reperibilità (art. 6, Sezione quarta, Titolo III – sintesi)

- Articolazioni: oraria, giornaliera, settimanale; la settimanale non oltre 2 settimane continuative su 4
  e non più di 6 giorni continuativi.
- In caso di chiamata raggiungere il luogo di norma entro 30 minuti (salvo diversa pattuizione aziendale).
- Tempo di viaggio (dalla chiamata al raggiungimento e al rientro): 85% della retribuzione oraria, senza
  maggiorazioni. **Non implementato**: gli interventi sono tutti da remoto.
- Ore di intervento, anche da remoto: orario di lavoro, compensate con le maggiorazioni per straordinario,
  notturno e festivo; retribuite come straordinario se aggiuntive al normale orario.
- **Eventuale compenso per intervento** (compenso fisso per chiamata seguita da intervento effettivo, anche da
  remoto): **da confermare con HR**. In piattaforma è il parametro "Eventuale compenso per intervento", di
  default **0 €**; nei testi si cita sempre come "eventuale compenso per intervento (ad oggi impostato in
  piattaforma a X)", con X il valore in vigore.
- Indennità di reperibilità: si riconosce sempre intera; lo straordinario degli interventi è sempre **in
  aggiunta** (nessuno storno della quota oraria durante l'intervento).
- Deroga al riposo di 11 ore ammessa in reperibilità, garantendo comunque almeno 8 ore consecutive.

### 6.2 Indennità di reperibilità (lorde)

| Livello | 16 ore (giorno lavorato) | 24 ore (giorno libero) | 24 ore festive |
|---|---|---|---|
| D1-D2-C1 | 5,87 | 8,83 | 9,55 |
| C2-C3 | 7,00 | 10,98 | 11,78 |
| B1 e superiori | 8,03 | 13,23 | 13,92 |

Tabella ufficiale dal 1/6/2026 (adeguamento del rinnovo 22/11/2025, accordo Federmeccanica-Assistal del
16/6/2026), confermata.
Mappatura usata: notte feriale → "16 ore"; sabato → "24 ore giorno libero"; domenica e festivi →
"24 ore festive". Con l'opzione "intera" l'indennità giornaliera vale per ciascuno dei due turni del
weekend; con "pro quota" si ripartisce 9/24 (diurno) e 15/24 (notte).

### 6.3 Maggiorazioni per lavoro straordinario, notturno, festivo (art. 7)

Percentuali da aggiungere alla normale retribuzione oraria (per **lavoro non a turni**, caso dei reperibili):

| Voce | Non a turni | A turni |
|---|---|---|
| Straordinario: prime 2 ore | 25% | 25% |
| Straordinario: ore successive | 30% | 30% |
| Notturno fino alle 22 | 20% | 15% |
| Notturno oltre le 22 | 30% | 15% |
| Festivo | 50% | 50% |
| Straordinario festivo | 55% | 55% |
| Straordinario notturno (prime 2 ore) | 50% | 40% |
| Straordinario notturno (ore successive) | 50% | 45% |
| Notturno festivo | 60% | 55% |
| Straordinario notturno festivo | 75% | 65% |

**Regole applicate agli interventi in reperibilità (decise il 20/11/2026):**

| Fascia | Maggiorazione applicata |
|---|---|
| Feriale diurno, lunedì–venerdì (06–22) | 25% prime 2 ore del giorno, 30% successive |
| Sabato diurno | 25% prime 2 ore, 30% successive (attività di manutenzione/riparazione) |
| Feriale notturno (22–06) | 50% tutte le ore |
| Festivo diurno (domeniche e festività) | 55% dalla prima ora (straordinario festivo) |
| Festivo notturno | 75% dalla prima ora (straordinario notturno festivo) |

Motivazione: per l'art. 6 gli interventi in reperibilità si pagano come straordinario quando sono aggiuntivi
al normale orario; di domenica o in un festivo non lavorato le ore sono aggiuntive, quindi si applicano le
voci di straordinario festivo (55%) e straordinario notturno festivo (75%), non quelle di lavoro festivo in
orario (50% / 60%). Tutte le percentuali restano parametri modificabili (Parametri → blocco B "Straordinari per
interventi": maggiorazioni, fascia notturna, minimo, tolleranza, divisore della paga oraria, eventuale compenso per intervento).

Conteggio delle soglie: le "prime 2 ore" del feriale diurno si contano per giornata (data di calendario del
minuto lavorato), sommando in ordine di orario le ore diurne feriali di tutti gli interventi del giorno.
Esempio: sabato notte dopo mezzanotte è già domenica, quindi festivo notturno. Nota sul sabato: fuori da manutenzione/riparazione, oltre le 2 ore il CCNL
prevede il 50% (prolungamento concordato con la RSU): riportato come nota, non come regola attiva.
La maggiorazione aggiuntiva dell'8% del rinnovo 2025 **non si applica** (riguarda le ore oltre soglia di
orario plurisettimanale / quote esenti, non lo straordinario di reperibilità).

Altre regole dell'art. 7 rilevanti:
- Lavoro festivo: nei giorni dell'art. 9 (domeniche e festività). Il sabato, con orario su 5 giorni, è
  giorno libero non festivo: straordinario ordinario (25% / 30%).
- Notturno ai fini retributivi: dalle 12 ore successive all'inizio del turno del mattino; non è notturno il
  lavoro dalle 6 (entro un'ora) per la predisposizione impianti. Per i reperibili non turnisti si usa la
  fascia 22:00–06:00 come convenzione nei Parametri (da validare con l'ufficio paghe).
- Banca ore: il lavoratore può chiedere riposo compensativo invece del pagamento (maggiorazione al 50%).
- Base di calcolo: retribuzione oraria come definita dal CCNL (art. 3 "Mensilizzazione", Sezione quarta,
  Titolo IV) = (minimi tabellari + aumenti periodici di anzianità + aumenti di merito/superminimi + altri
  compensi fissati a mese) ÷ 173, più eventuali elementi orari (incentivi, indennità varie). Nel modello si
  approssima con RAL ÷ 2.249 (173 ore × 13 mensilità): coincide se la RAL è esattamente 13 volte la
  retribuzione mensile fissa; gli importi degli interventi sono quindi stime, il valore esatto lo calcola
  l'ufficio paghe.

## 7. Interventi in reperibilità (regole aziendali)

- Il Turnista dichiara per ogni turno svolto: **"Nessun intervento"** oppure uno o più interventi con
  ora di inizio e fine (anche dopo mezzanotte), più una nota facoltativa. Stati del turno: da compilare,
  nessun intervento, interventi in approvazione, approvati; per l'intervento: in approvazione, approvato,
  rifiutato (con motivo; il Turnista corregge e rimanda con un commento).
- Modificabili o eliminabili dal Turnista finché non sono approvati.
- Approvano i **Director del team** della persona, i **PM** (tutti i team) o lo space admin; si può
  de-approvare (torna in approvazione).
- Durata riconosciuta (regola aziendale, più favorevole del CCNL): **minimo 1 ora** per intervento; oltre
  10 minuti dopo l'ora intera si passa all'ora successiva (1 h 10' → 1 h; 1 h 11' → 2 h).
- Ripartizione per fasce: i minuti effettivi si attribuiscono alla fascia in cui sono prestati (prima/dopo
  le 22, giorno feriale/festivo, cambio di data a mezzanotte) e ogni parte si paga con la propria
  maggiorazione, esposta separatamente; i minuti aggiunti dall'arrotondamento vanno **sempre alla fascia in
  cui l'intervento termina**.
- A ogni intervento approvato si aggiunge l'eventuale compenso per intervento (§ 6.1; di default 0 €).
- "Prime 2 ore / successive" dello straordinario diurno si contano per giornata.
- Calcolo: `P_base = RAL ÷ divisore` (2.249 = 173 × 13), `S = Σ h_fascia × P_base × (1 + m_fascia) + n_interventi × c`, con `c` l'eventuale compenso per intervento.
  Si liquidano solo gli interventi **approvati**. Per le persone con RAL Q/ (o RAL non inserita) si mostrano
  solo le ore, con l'indicazione di inserire la RAL puntuale.
- Esempi (RAL di esempio 30.000 €, paga oraria ≈ 13,34 €; importi senza l'eventuale compenso per intervento):
  - giovedì 22:40 → venerdì 00:15 (95' → 2 h): 2 h notturno feriale al 50% → 40,02 €;
  - sabato 23:30 → domenica 00:40 (70' → 1 h): 30' notturno feriale al 50% + 30' notturno festivo al 75%
    → 21,68 €;
  - lunedì 18:30 → 20:00 (90' → 2 h) e 20:30 → 21:15 (45' → 1 h): 2 h al 25% + 1 h al 30% → 50,69 €.
- Regole applicate dal database (funzioni `add_intervention`, `update_intervention`, `delete_intervention`,
  `declare_no_intervention`, `decide_intervention`, `my_shifts`):
  - si dichiara solo sui propri turni (account collegato alla scheda o con la stessa email), con inizio
    durante il turno, mai per interventi non ancora conclusi, senza sovrapposizioni, al massimo 16 ore;
  - "Nessun intervento" solo a turno finito e se non ci sono interventi;
  - dopo il **consuntivato** il turnista non aggiunge, modifica o elimina più; si può ancora approvare o
    rifiutare;
  - nessuno decide sui propri interventi (salvo lo space admin); il rifiuto richiede un motivo.
- Visibilità: interventi, ore e fasce a chi legge il piano (PM compresi) e a ciascuno per i propri; importi
  a chi vede la RAL della persona.
- Dove: "I miei interventi" (turnisti e chiunque sia collegato a una scheda, da telefono e desktop),
  "Interventi" (approvazione, filtri per team, ordinamento per data, turnista, team), chip nel calendario,
  colonne Interventi e Straordinario nel Consuntivo, sezione 4 dell'Approccio con formula ed esempi.

## 8. Erogato, consuntivato, sblocco

- **Segna erogato** (Space admin, Governance, Director), **dalla fine
  del turno** (ultimo turno assegnato del giorno, ora italiana: diurno 18:00, notte 09:00 del giorno dopo): il giorno diventa definitivo; turni e persone non si cambiano più (controllo nel database:
  turni, puntine e "giorno non richiesto" rifiutati); entra nel consuntivo come erogato. Auto-compilazione e
  "Svuota" lo trattano come bloccato.
- **Consuntiva** (per giorno dal calendario, o per mese dal Consuntivo): chiude l'inserimento di nuovi
  interventi; restano quelli già segnalati, che si possono ancora approvare o rifiutare. Oltre a chi segna
  l'erogato, può consuntivare HR.
- **Sblocca**: solo i Director del team o lo space admin, un passo indietro alla volta (consuntivato →
  erogato → aperto), con motivo facoltativo. Ogni azione resta nella traccia (chi, quando, motivo).
- Consuntivo: si liquidano solo i turni dei giorni erogati; gli altri restano indicati con l'importo previsto.
- Implementazione: tabelle `day_status` e `day_status_log`, scritte solo dalle funzioni del database
  `mark_day_erogato`, `consuntiva_day`, `consuntiva_month`, `unlock_day`, che verificano i permessi.

### 8.1 Avvisi dei cambi turno

- **Comunica i cambi** (Space admin, Governance, Director), nel Calendario: per ogni persona i turni nuovi e
  quelli tolti rispetto ai turni che le sono già stati comunicati (tabella `shift_notices`). Contano i cambi
  netti, solo per i turni non ancora iniziati e dei giorni non erogati.
- La mail la prepara l'app e la invia chi la manda, da Outlook (link `mailto` o Outlook sul web): nessun
  servizio di posta esterno e nessun invio automatico. Contiene solo i turni della persona, senza nomi di
  colleghi né dati economici.
- Dopo l'invio la persona si segna come avvisata (funzione `mark_shifts_notified`); "Già avvisata" fa lo
  stesso senza mail. Ogni avviso resta nello Storico, in Attività.
- All'attivazione i turni già assegnati da quel giorno in poi sono stati considerati comunicati.

### 8.2 Solleciti a compilare

- In Interventi → Da compilare, **Sollecita via mail** (Space admin, Governance e PM per tutte le persone,
  Director per quelle del proprio team): una mail per persona con i turni terminati e non ancora confermati
  e il suo link personale (8.3), esclusi i giorni consuntivati e i turni segnalati come non svolti. Come per
  gli avvisi, la mail la prepara l'app e parte da Outlook di chi la invia.
- Dopo l'invio la persona si segna come sollecitata (funzione `mark_reminded`, tabella `shift_reminders`
  con l'ultimo sollecito di ogni turno, visibile nella colonna "Ultimo sollecito"). Le email per il PM
  arrivano dalla funzione `reminder_contacts`, solo per le persone che può sollecitare. Ogni sollecito resta
  nello Storico, in Attività.

### 8.3 Conferma dei turni ed erogato automatico

- Per ogni turno finito il turnista risponde "Hai svolto questo turno?": *Sì, senza interventi* ("Nessun
  intervento"), *Sì, con interventi* (il turno è confermato dal primo) oppure *No, non l'ho svolto io* (tabella
  `shift_not_done`, nota facoltativa). Le risposte si escludono a vicenda e si correggono finché il giorno non è
  consuntivato.
- **Link personale** nella mail di sollecito (`create_shift_link`, chi può sollecitare la persona): codice
  casuale di 64 caratteri, nel database solo la sua impronta (`shift_links`), valido 14 giorni, uno solo per
  persona (ogni nuova mail lo sostituisce). La pagina `#/conferma/<codice>` si apre senza accedere e mostra
  solo i turni finiti e non consuntivati della persona negli ultimi 60 giorni (`link_view`); le risposte
  passano da `link_action`, con le stesse regole dell'app, e nello Storico risultano "dal link". Link scaduto
  o sostituito: la pagina invita a cercare la mail più recente o ad accedere all'area personale.
- **Erogato automatico**: quando tutti i turni assegnati di un giorno hanno una conferma (interventi o
  "Nessun intervento") e l'ultimo è finito, il giorno diventa erogato da solo (`try_auto_erogato`, alla
  conferma e ogni 15 minuti con `pg_cron`), con la traccia "Automatico · Turni confermati da …". Un turno
  "non svolto" non conferma: il capo del team sistema il calendario o segna erogato a mano.

### 8.4 Storico delle modifiche

- Chi lo vede: Space admin; Governance in sola lettura. Solo lo Space admin ripristina.
- **Turni**: ogni assegnazione, sostituzione, puntina e "giorno non richiesto", con autore e ora. Le modifiche
  della stessa persona a meno di 30 minuti l'una dall'altra formano una **sessione**; dopo 30 minuti senza
  modifiche ne inizia una nuova. All'inizio di ogni sessione il database salva com'era il piano (turni,
  puntine, giorni non richiesti). Due viste: *Per persona* (sessioni con i singoli passaggi) e *Per turno*
  (la storia di ogni turno).
- **Ripristino**: riporta il piano com'era prima di una sessione, annullando anche le successive. Non tocca i
  giorni erogati e non riporta persone eliminate. Il ripristino è a sua volta una sessione, quindi si può
  annullare.
- **Dati e parametri**: parametri, anagrafica, team, account e impostazioni, con il valore prima e dopo. Per
  livello e RAL si registra solo che sono cambiati, mai i valori.
- **Attività**: erogato, consuntivato e sblocchi (da `day_status_log`), interventi inseriti, modificati,
  eliminati, approvati e rifiutati, "Nessun intervento", avvisi dei cambi turno, solleciti a compilare.
- Implementazione: trigger del database (`plan_sessions`, `plan_changes`, `data_changes`, `activity_log`),
  quindi ogni modifica viene registrata qualunque sia la sua origine. Funzione `restore_plan_session`, solo
  Space admin.

## 9. Visibilità dei dati (privacy)

- Profili (uno per account; il team indica solo l'appartenenza):
  - **Space admin**: uno solo (vincolo nel database), non si assegna, cambia o elimina dall'app; può essere
    a capo di un team (oggi il team PM) e in quel caso ne è il capo;
  - **Governance**: modifica tutto il piano (anche il team delle risorse); vede lo Storico in sola lettura;
  - **Director**: modifica il piano, approva gli interventi del team e sblocca i giorni dei turni del team;
    **un solo capo per team** (Director, oppure lo Space admin assegnato al team), vincolo nel database;
  - **HR** (anche più di uno): sola lettura, consuntiva ed esporta il riepilogo per le paghe;
  - **PM**: Approccio (con i parametri applicati, senza la pagina Parametri), calendario e interventi con le
    sole ore; approva gli interventi di tutti i team;
  - **Viewer**: solo calendario; **Turnista**: calendario e i propri interventi.
- RAL e livelli restano nel database (tabella separata dall'anagrafica), protetti dalle regole di accesso:
  il browser li riceve solo dove le regole lo consentono. Gli importi seguono la stessa regola (dagli importi
  si ricaverebbe la paga oraria). Ore e fasce a chi legge il piano (anche PM).
- Approvazione degli interventi: capo del team della persona, PM, space admin; mai sui propri interventi
  (salvo lo space admin).
- Prima di ogni modifica che può dare accesso alle RAL l'app dice quante e quali RAL la persona vedrà e
  chiede conferma.
- Persone con RAL "Q/": gli importi derivano da un valore medio riservato; non mostrare dati da cui
  ricavarlo. Per gli interventi si mostrano solo ore e fasce, con l'indicazione di inserire la RAL puntuale
  per calcolare gli importi.
- Turnista: vede solo il calendario; nomi degli altri secondo l'impostazione (tutti / solo i propri / per
  persona). I dati filtrati arrivano dal server, mai nascosti solo a schermo.
- Tutti i permessi sono applicati nel database (Row Level Security), non solo nell'interfaccia.

## 10. Export per l'ufficio paghe

### 10.1 Riepilogo turni e interventi (senza importi)

Pagina **Riepilogo** (Space admin, Governance, Director, HR; il Director vede solo il proprio team, salvo
abilitazione dello Space admin a tutti i team dalla pagina Utenti): per mese o settimana, e per team, una riga per
persona con i turni per categoria e gli interventi approvati in ore. Da qui si consuntiva il mese e si
esporta il file per l'ufficio paghe, che calcola gli importi con livello e RAL che già conosce.

- **Giorno di riferimento** del turno: quello in cui inizia. Notte 18:00 → 09:00 del giorno dopo; diurno di
  sabato, domenica e festivi 09:00 → 18:00. La notte di domenica (18:00 di domenica → 09:00 di lunedì) è
  "domenica/festivo notturno".
- **Categorie**: feriale notturno (lunedì–venerdì non festivi), sabato diurno, sabato notturno,
  domenica/festivo diurno, domenica/festivo notturno. Un sabato festivo conta come festivo: è la stessa
  distinzione dell'indennità CCNL (§ 6.2).
- **Interventi**: minuti effettivi per fascia (feriale diurno, notturno feriale, festivo diurno, festivo
  notturno) secondo il giorno e l'ora di ogni minuto, quindi dopo la mezzanotte di domenica è notturno
  feriale; poi ore riconosciute per voce con le regole del § 7 (minimo, tolleranza, arrotondamento nella
  fascia in cui l'intervento finisce, prime 2 ore feriali diurne del giorno).
- Solo turni dei giorni erogati e interventi approvati; un turno appartiene al periodo del suo giorno di
  riferimento e gli interventi seguono il turno. Con **Anche programmati** (previsionale) si aggiungono i
  turni del calendario non ancora erogati, segnati come programmati; gli interventi restano solo quelli
  effettuati e approvati. L'export segue la scelta (file `…-previsionale-<mese>.xlsx`, con colonne
  effettuati/programmati per categoria e lo stato di ogni turno). Avvisi per turni non ancora erogati, turni finiti senza
  risposta, interventi in approvazione o rifiutati.
- Periodo: mese, settimana oppure intervallo di date (sempre scritto nei file).
- Export in Excel o in PDF, in un file unico oppure uno per turnista (archivio ZIP con un file per persona,
  stesso schema e dettaglio). File `AAAAMMGG-ARM-HD2-paghe-ore-<mese>.xlsx` (o `…-settimana-<lunedì>`,
  `…-daAAAAMMGG_aAAAAMMGG`, con `-<persona>` per i file singoli). Excel e PDF hanno lo stesso contenuto
  (nell'Excel un foglio per persona al posto della pagina; durate in ore:minuti, sommabili):
  1. Riepilogo (se le persone sono più di una) – per persona turni per categoria (e programmati nel
     previsionale), interventi, ore riconosciute per voce e totale;
  2. per ogni persona: il suo riepilogo; i turni di reperibilità – giorno di riferimento, giorno della
     settimana, tipo di gettone (categoria), inizio, fine, stato, interventi approvati e ore riconosciute del
     turno; gli interventi approvati – giorno e tipo di gettone del turno, inizio e fine intervento, durata
     effettiva e per fascia, ore riconosciute per voce e totale, nota.
- Nessuna RAL, livello, importo o regola di calcolo nel file: le regole restano in questo documento e
  nella pagina Approccio.

### 10.2 Export con gli importi

Periodo selezionabile: **mese** o **settimana**. File Excel con 4 fogli:
1. Reperibilità CCNL – indennità per turno erogato;
2. Gettoni integrativi – gettone lordo per turno erogato;
3. Straordinario per interventi – interventi approvati: orari, durata, ore per fascia, maggiorazione, importo;
4. Riepilogo paghe – una riga per persona (e per settimana se scelta) con i tre importi e il totale.

Solo turni erogati e interventi approvati.

Dettagli dell'implementazione (Consuntivo → "Esporta per paghe (Excel)"):
- settimana = lunedì–domenica (settimana ISO); il file si chiama `AAAAMMGG-ARM-HD2-paghe-<mese>.xlsx` o
  `…-paghe-settimana-<lunedì>.xlsx` e resta solo sul computer di chi lo scarica (contiene dati personali);
- colonne: persona, email, team; nel foglio 1 anche il livello; nel foglio 3 inizio, fine, durata, ore
  riconosciute, ore per voce (feriale diurno prime 2 h, successive, notturno feriale, festivo, notturno
  festivo), straordinario, eventuale compenso per intervento, totale, nota;
- importi arrotondati al centesimo riga per riga; i totali sono la somma delle righe;
- le persone di cui l'utente non vede la RAL restano fuori, con un avviso nel file; per RAL Q/ o non
  inserita, e per chi non può vedere gli importi degli interventi, lo straordinario riporta solo le ore;
- le prime 2 ore feriali diurne si contano per giorno su tutti gli interventi approvati della persona,
  anche se il periodo esportato taglia una giornata.

## 11. Quadro normativo (sintesi)

- D.Lgs. 66/2003: riposo giornaliero 11 ore (art. 7), riposo settimanale 24 ore + 11 (art. 9), durata
  massima media 48 ore settimanali (art. 4), definizione di lavoratore notturno (art. 1).
- Reperibilità passiva non è orario di lavoro se i vincoli non limitano in modo significativo il tempo
  libero (Corte di Giustizia UE, 9/3/2021, C-344/19 e C-580/19); gli interventi sono orario di lavoro.
- Liquidazione a consuntivo, dopo verifica dell'effettivo svolgimento (coerenza con la copertura INAIL).
