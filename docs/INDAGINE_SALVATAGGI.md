# Cosa ho scoperto nel salvataggio

[English](SAVE_INVESTIGATION.md) · **Italiano**

Un salvataggio può registrare un obiettivo come completato mentre Steam o Ubisoft Connect lo mostrano ancora bloccato. Un obiettivo può coinvolgere una statistica, più passaggi di una missione, uno scontro o l’inventario di un negozio. Le prove vengono da una sola partita, quindi mostrano cosa ha funzionato in quel caso e lasciano aperta la causa generale.

[Contenitore](#envelope) · [Salvataggio e piattaforme](#state) · [Dati](#records) · [Esempio](#crystals) · [Prove](#timeline) · [Estendere](#extend) · [Mappa del codice](#code)

<a name="envelope"></a>
## Aprire lo snapshot giusto

```text
ZIP dello slot (SaveSlot1, 2 o 3)
 ├─ lastSavedFolder.txt ── testo "<timestamp>"
 │                              │ seleziona
 └─ Save_<timestamp>/ ◄─────────┘
     └─ PopSaveGameSlot…Index0.AlkSave
          ├─ intestazione esterna: 1.074 byte
          └─ GZIP ─► prefisso di 21 byte + JSON UTF-8
```

Il puntatore seleziona lo snapshot attivo. Il timestamp resta un testo perché può superare l'intervallo degli interi sicuri di JavaScript. Nel browser puoi analizzare e confrontare anche snapshot precedenti. Entrambe le applicazioni modificano solo quello attivo nella copia di prova.

Nel [formato verificato](TECHNICAL.md#archive-and-save-validation), due lunghezze little-endian a 64 bit agli offset 1.058 e 1.066 indicano le dimensioni decompressa e compressa. La lunghezza in byte del JSON, a 32 bit, si trova all'offset 17 del blocco decompresso. La parte GZIP è un singolo membro con flag a zero.

Il lettore controlla il CRC ZIP del salvataggio puntato, l'integrità GZIP e tutte e tre le lunghezze. Lo scrittore aggiorna le lunghezze, rilegge il JSON modificato e verifica l'archivio ricostruito. Entrambi i motori rappresentano esattamente gli interi grandi. TypeScript conserva i token originali nelle parti intatte. Python individua e sostituisce le rappresentazioni esatte dei record che modifica. Il controllo finale confronta byte per byte il contenuto delle altre voci. I metadati ZIP e i byte compressi possono differire tra le due implementazioni.

Il significato degli altri byte dell'intestazione e del prefisso è sconosciuto. Anche con un file strutturalmente valido resta da verificare come reagiranno gioco e piattaforme.

<a name="state"></a>
## Stato salvato e stato sulle piattaforme

`Ended` è lo stato locale di una missione. Un obiettivo Steam o un premio Ubisoft Connect va osservato separatamente. L’applicazione legge il salvataggio. Lo stato del premio si verifica sulla relativa piattaforma.

Anche le sfide Core di Ubisoft Connect hanno un proprio spazio di nomi. Un [indice pubblico](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/) ne elenca 17, compresi obiettivi senza un corrispettivo su Steam. Le due riparazioni Core collaudate riguardano **The Silver Claw** e **Mixologist**. Il gruppo Core comprende anche *Wak Wak Tisane*, che richiede *Mask of Darkness*. Per controllare lo stato di questa sfida si usa Ubisoft Connect. [Copertura e indagine delle sfide Core](DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

Il progresso mostrato dalla piattaforma è un'informazione a sé. Nel mio caso la sfida Mixologist segnava 2/3 anche se il salvataggio conteneva tutti e tre i potenziamenti di efficacia. Un'**ipotesi** è che l'account avanzi in base ai singoli eventi e ne abbia perso uno precedente. Il modo in cui l’account registra le singole transazioni resta sconosciuto.

<a name="records"></a>
## I dati che contano

| Dato | Come si identifica | Perché conta |
| --- | --- | --- |
| Missione | GUID, o nome interno esatto in diverse riparazioni | Conserva la fase di un obiettivo |
| Elemento della missione | `m_saveID` in `m_questElementsFlatList` | Condizioni e azioni hanno stati e conteggi propri. L’elemento 0 è la radice della missione |
| Statistica | `m_hashCodeStatData` con segno | Progresso globale, distinto dalla condizione della missione |
| Oggetti e scorte | `m_itemType` nell'inventario del giocatore o del venditore | Gli acquisti devono concordare con il livello del potenziamento |
| Scontro | Scena e `m_objectGUID` dell'entità | Indica se un'ondata è stata superata e può ricomparire |

Nel formato osservato il contenitore della missione può avere `m_currentState` a `DataNotLoaded` anche quando la radice è conclusa. Leggi insieme la radice e le condizioni pertinenti. Nelle missioni di Danza in aria e dei cristalli compaiono anche azioni con lo stesso nome, quindi confrontale ciascuna per ID.

Nel browser **Confronta** allinea campi selezionati tramite identità persistenti, con alcuni ripieghi sul nome e avvisi di ambiguità. Legge solo un elenco definito di campi, che esclude per esempio gli indici di generazione o la lista dei nuovi oggetti. Un confronto vuoto può quindi nascondere una modifica rilevante.

<a name="crystals"></a>
## Un esempio con All the Time in the World

La missione è `!SpoilOfWar_EarnCrystals`, l'hash della statistica è `459411207` e il traguardo è 10.000.

1. Ho impostato a 9.999 la statistica globale, lasciando a zero la condizione della missione. Ho raccolto 121 cristalli. Il contatore della condizione è salito a 121, la statistica è rimasta a 9.999 e l’achievement è rimasto bloccato.
2. Ho portato a 9.999 anche il contatore della condizione e ho riportato l’azione 4 a `Unavailable`. Quando ho raccolto altri cristalli, la statistica globale ha raggiunto 10.000 e ho ottenuto l’achievement.

La riparazione attuale richiede un progresso registrato di almeno 10.000 e una missione interamente conclusa. Porta la statistica a 9.999 e prepara insieme questi elementi:

| ID elemento | Stato | In attesa | Conteggio |
| --- | --- | --- | --- |
| 0, radice | `Started` | no | 0 |
| 1, condizione | `Started` | sì | 9.999 |
| 2–4 | `Unavailable` | no | 0 |
| 5, sequenza principale | `Started` | sì | 0 |

Questo **frammento sintetico**, ridotto rispetto allo schema, mostra dove si trova il conteggio della condizione:

```json
{"m_saveID": 1, "m_currentState": "Started", "m_waitForCondition": true,
 "m_logInfoState": "Started", "m_currentCount": 9999}
```

<a name="timeline"></a>
## Cosa è fallito e cosa ha funzionato

Gli esiti della stessa prova sono osservazioni collegate tra loro.

| Fase | Risultato | Cosa ho imparato |
| --- | --- | --- |
| Modifiche parziali ai contatori | Air Dancer e Crystals falliti | Il solo contatore globale era insufficiente |
| Condizione e azione successiva di Crystals | Riuscita | I passaggi collegati andavano riarmati insieme |
| Prova combinata di combattimento | Air Dancer (29) e Shock Trooper (19) riusciti | Entrambi i successi provengono dalla stessa prova combinata |
| Ripetizione dopo lo scontro | The Maneater e Parallel Universe riusciti | Ripetere le azioni successive ha conservato la morte registrata della Manticora o del Sargon alternativo |
| Stessa prova di ripetizione | Falliti Silver Claw, An Honorable End e Mixologist con il solo ultimo acquisto | Una ripetizione può riportare i dati della missione a completati mentre il premio resta assente |
| Scontri e pozioni | Silver Claw e Mixologist riusciti. An Honorable End fallito | Una nuova vittoria o un nuovo acquisto può fare la differenza |
| Ripristino coordinato | An Honorable End riuscito | Un solo successo riferito |

**Silver Claw** è riuscito dopo un nuovo combattimento contro l'ondata ripristinata, composta da un solo nemico. **Mixologist** è riuscito dopo tutti e tre gli acquisti di efficacia, partendo da una copia con il livello del potenziamento a zero, gli oggetti rimossi, le scorte ripristinate e il costo rimborsato.

Per **An Honorable End**, quando ho sconfitto di nuovo i guerrieri ho ricevuto insegne duplicate e l’achievement è rimasto bloccato. L’ho sbloccato dopo aver riportato indietro insieme lo stato della missione, degli scontri e delle insegne e aver affrontato il guerriero nella Torre del Silenzio. Non ho un salvataggio successivo allo sblocco, quindi non so quale modifica sia stata decisiva.

Per **Spirito guerriero** (Warrior Within) ho trovato una sola condizione ancora aperta, `Focus Anti Air`. Probabilmente non avevo mai usato Spirito di Shahbaz. Ho sbloccato l’achievement usando quell’Onda sul salvataggio originale, senza modifiche. Per questo lo escludo dal conteggio dei recuperi.

Non so se i trasferimenti tramite cloud abbiano contribuito agli altri problemi.

## Un caso ancora aperto da verificare

Per **Time Served** ho verificato la struttura dello ZIP di prova. Mi manca il riscontro di un giocatore a cui l’achievement sia rimasto bloccato dopo aver sconfitto il Carceriere.

Il [catalogo](../web/src/objectives.json) associa `time-served` a `!Jailer Death Manager`, la missione con GUID `6fd719fd24ad6de47bc239da093262fe`. La voce `Jailer Escape Management` riguarda un evento diverso. Il [codice web](../web/src/trials.ts) e il [modulo desktop](../tlc_trials.py) cercano una corrispondenza univoca e controllano la struttura della sequenza e i nomi dei passaggi previsti. In una sequenza compatibile già conclusa, la differenza tra le due prove riguarda un solo passaggio.

| `m_saveID` | Ruolo | `replay` | `sequence` |
|---|---|---|---|
| 0 e 4 | Radice e sequenza | `Started` | `Started` |
| 1 | Morte del Carceriere | Resta `Ended` | Resta `Ended` |
| 2 | Azione dell’achievement | `DataNotLoaded` | `DataNotLoaded` |
| 3 | Azione successiva | Invariata | `Unavailable` |

La tabella mostra il campo `m_currentState`. Per i passaggi che modifica in queste due prove, [`setState`](../web/src/recovery.ts) imposta anche `m_waitForCondition` a `false`, `m_logInfoState` a `NotStarted` e `m_currentCount` a zero. La condizione di morte resta intatta. Se l’azione successiva è già `Unavailable`, il programma omette la seconda variante perché produrrebbe la stessa modifica.

Nel browser seleziona **Ancora bloccato** in **Analizza**. Sul desktop scegli **Ora d'aria** (Time Served) nella scheda **Prove sperimentali** (Experimental) dopo aver premuto **Analizza salvataggio** (Inspect save). Prova prima `replay`. Solo se l’achievement rimane bloccato, riparti dallo **ZIP originale** e prova `sequence` se disponibile. Segnala se lo slot si carica, se il Carceriere resta sconfitto e quale piattaforma assegna il premio. Ripristinare il salvataggio non dovrebbe azzerare un achievement già registrato sulla piattaforma. Dopo lo sblocco non puoi più verificare l’altra variante in modo indipendente su quell’account.

<a name="extend"></a>
## Aggiungere una diagnosi

Parti da un’osservazione in sola lettura. Valuta un’eventuale riparazione come passo separato.

1. **Conserva due istantanee.** Conserva in privato due snapshot dello stesso slot, subito prima e dopo una singola azione valida.
2. **Stabilisci l'identità.** Usa GUID della missione, ID dell'elemento, hash della statistica, tipo di oggetto oppure ID di scena ed entità. Controlla lo schema grezzo se Confronta non mostra il dato.
3. **Scarta le congetture.** Un nome simile è insufficiente. `Jailer Escape Management` descrive un evento diverso dal gestore della morte di Time Served, e `MindBling` appartiene al DLC. Richiedi una sola corrispondenza, altrimenti segnala l'esito come sconosciuto.
4. **Descrivi le prove.** Il profilo di osservazione individua i record locali. Le evidenze contengono provenienza, ID della prova ed esiti. Aggiungili al catalogo condiviso e annota quali campi preservare. [Contratto del catalogo](DIAGNOSTIC_CATALOG.md) · [Catalogo JSON](../web/src/objectives.json)
5. **Collauda con dati sintetici.** Includi un caso positivo, un caso negativo o di controllo e record mancanti o duplicati.
6. **Verifica la modifica su una copia.** Le prove sperimentali sono disponibili nel browser e nelle schede **Prove sperimentali** (Experimental) e **DLC · Mask of Darkness** dell’app desktop. Per ogni metodo verifica che Python e TypeScript propongano le stesse modifiche a parità di dati.
7. **Verifica separatamente gli esiti.** Registra i controlli sul file, il comportamento del gioco e lo stato su ogni piattaforma.

La [guida alle segnalazioni](INVESTIGATING_OTHER_OBJECTIVES.md#what-to-report) spiega quali dati condividere. Per **Deadly Trap**, per esempio, sarebbe utile confrontare lo slot subito prima e dopo una sola uccisione sugli spuntoni. Controlla se cambiano `m_currentCount` nel passaggio 1 e `m_value` nella possibile statistica `-108326301`. I passaggi 2 e 4 hanno lo stesso nome nella struttura prevista, quindi riporta anche i loro ID e stati. Se un dato manca, segnalalo. Tieni privati lo ZIP e il confronto completo.

<a name="code"></a>
## Mappa del codice

| File | Ruolo |
| --- | --- |
| [`save-archive.ts`](../web/src/save-archive.ts) | ZIP, puntatore, contenitore e output verificato |
| [`save-json.ts`](../web/src/save-json.ts) | Lettura rigorosa e riscrittura mirata |
| [`compare.ts`](../web/src/compare.ts) | Confronto in sola lettura dei campi selezionati |
| [`objectives.json`](../web/src/objectives.json) | Copertura, profili e prove |
| [`observations.ts`](../web/src/observations.ts) | Osservazioni delle missioni in sola lettura |
| [`recovery-suggestions.ts`](../web/src/recovery-suggestions.ts) | Suggerisce una prova in base ai passaggi osservati e ai possibili contatori |
| [`trials.ts`](../web/src/trials.ts) | Prepara una variante sperimentale alla volta e la verifica di nuovo sul salvataggio fornito |
| [`recovery.ts`](../web/src/recovery.ts) | Regole di riparazione nel browser |
| [`worker-api.ts`](../web/src/worker-api.ts) | Collega le operazioni del browser |
| [`tlc_recovery_gui.py`](../tlc_recovery_gui.py) | Interfaccia desktop e istruzioni per la prova in gioco |
| [`tlc_trials.py`](../tlc_trials.py) | Metodi sperimentali per 23 achievement del gioco base e 7 del DLC nell’app desktop |
| [`tlc_achievement_recovery.py`](../tlc_achievement_recovery.py) | Motore Python condiviso dall’interfaccia desktop e dalla riga di comando |
| [`tlc_objective_catalog.py`](../tlc_objective_catalog.py) | Validazione locale e report di copertura |
| [`tests/web_regression.py`](../tests/web_regression.py) | Parità Python e TypeScript e controlli sugli archivi |
