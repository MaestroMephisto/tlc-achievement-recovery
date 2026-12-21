# Prince of Persia: The Lost Crown — come recuperare gli achievement bloccati senza ricominciare

[English](Guide_EN.md) · **Italiano** · [Deutsch](Guide_DE.md) · [Español](Guide_ES.md) · [Français](Guide_FR.md)

**PC / Steam e Ubisoft Connect · Metodo sperimentato nel dicembre 2026**

## Il problema e la soluzione

Il progetto è nato quando ho chiesto aiuto a ChatGPT per gli achievement che restavano bloccati nella mia partita. Con il suo aiuto ho analizzato il salvataggio, poi ho provato i passaggi nel gioco e ho pubblicato lo strumento perché altri potessero usarli con i propri salvataggi.

Avevamo completato numerosi obiettivi ma Steam e Ubisoft Connect li mostravano ancora bloccati, in alcuni casi con contatori a zero. La partita veniva trasferita fra PC e console portatile usando il cloud interno Ubisoft. Non abbiamo dimostrato che fosse questa la causa del bug.

Analizzando il salvataggio abbiamo scoperto che il gioco aveva conservato quasi tutti i progressi. Abbiamo recuperato **sette achievement e due sfide Core di Ubisoft Connect**. Per Spirito guerriero è bastato usare l’Onda di Athra mancante sul salvataggio originale. Per gli altri otto obiettivi abbiamo fatto ripartire gli eventi nel gioco da una copia temporanea, poi abbiamo ripristinato l’originale.

Il metodo è destinato soltanto a obiettivi già conseguiti. Non richiede una nuova partita, ma alcune riparazioni prevedono di ripetere una singola azione o un combattimento.

In gioco ho verificato solo gli obiettivi della tabella. La versione per browser include anche [prove sperimentali per il gioco base](#altri-obiettivi-bloccati).

| Achievement | Metodo verificato |
|---|---|
| Spirito guerriero (Warrior Within) | Individuare e usare l'Onda di Athra mancante. |
| Tutto il tempo del mondo | Riattivare il contatore a 9.999 e ottenere cristalli. |
| Danza in aria | Riattivare il contatore a 29, eliminare un nemico in aria. |
| Soldato d'assalto | Riattivare il contatore a 19, uccidere con un attacco di opportunità. |
| Il divoratore | Rieseguire l'evento successivo alla sconfitta della Manticora. |
| Universo parallelo | Rieseguire l'evento successivo alla sconfitta di Sargon alternativo. |
| Una fine dignitosa | Simulare lo stato della missione prima del primo guerriero e sconfiggerne uno. |

Le seguenti sono invece sfide Core di Ubisoft, non trofei Steam:

| Sfida | Metodo verificato |
|---|---|
| The Silver Claw | Far ricomparire e sconfiggere il granchio gigante. |
| Mixologist | Riacquistare tutti e tre i potenziamenti dell'efficacia delle pozioni. |

**Limiti.** Il metodo è stato provato manualmente in una partita su PC. L'output dello script originale è stato confrontato con i file modificati manualmente con successo. La release include test automatici su dati sintetici. La compatibilità dipende dalla versione del gioco e dalla struttura del salvataggio. Se lo script rifiuta una riparazione, tieni lo slot originale.

Il catalogo in sola lettura include le 17 sfide Core dell’indice pubblico. Verifica gli esiti in Ubisoft Connect. Le due procedure sopra sono quelle provate in gioco. [Copertura delle sfide Core, in inglese](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

## 1. Backup del salvataggio

Chiudi completamente il gioco. Su Windows incolla nella barra di Esplora file:

```
%USERPROFILE%\Documents\My Games\Prince Of Persia The Lost Crown\
```

Entra nella cartella identificativa del tuo account, poi in `Saves`. Fai una copia dell'intera cartella `Saves` fuori dalla directory del gioco. Comprimi in ZIP lo slot interessato, ad esempio `SaveSlot1`, mantenendo la struttura:

```
SaveSlot1/
    lastSavedFolder.txt
    Save_<timestamp>/
        PopSaveGameSlot1Index0.AlkSave
        ...
```

Su Windows usa la compressione ZIP di Esplora file, PowerShell 7 o 7-Zip. Il comando `Compress-Archive` di Windows PowerShell 5.1 può scrivere barre rovesciate nei percorsi dell’archivio, che lo strumento rifiuta.

Il file `lastSavedFolder.txt` identifica lo snapshot in uso. Non modificare la sola copia originale. Se Documents è in OneDrive, verifica il percorso effettivo; su Steam Deck/Linux con Proton il percorso Windows si trova nel prefisso di compatibilità del gioco (app ID 2751000).

Durante i test utilizza un solo dispositivo. Non sostituire il backup cloud con la copia sperimentale; lascia però Steam e Ubisoft Connect connessi per registrare i trofei.

## 2. Analizzare lo slot e preparare una prova offline

Il sito è offline. Apri [TLC-Recovery.html](../offline/TLC-Recovery.html) su GitHub, premi **Download raw file** (↓) e apri il file scaricato nel browser. Se hai già estratto il repository, fai doppio clic su `offline/TLC-Recovery.html`. Il programma elabora lo ZIP sul tuo dispositivo.

1. Apri lo ZIP di uno slot. In **Analizza**, scegli il gioco base Steam e cerca l’achievement. Controlla su Steam che sia ancora bloccato e seleziona **Ancora bloccato**.
2. Scegli una procedura già provata oppure una sola variante sperimentale. In **Ripara**, conferma il backup e i rischi indicati. Premi **Mostra anteprima**, controlla le modifiche e scegli **Scarica ZIP di prova**.
3. Segui il paragrafo 4 per caricare la copia e ripristinare l’originale. Per provare un altro metodo riparti dallo ZIP originale. **Confronta** permette di esaminare due istantanee o due ZIP.

Sono coperti tutti i 29 achievement base, quando lo slot contiene i dati necessari. In una partita 6 procedure con ZIP hanno funzionato. Le varianti per gli altri 23 sono sperimentali e disponibili solo nel browser. Per Spirito guerriero prova prima l’Onda mancante sullo slot originale. [Esempi e resoconto della prova](#altri-obiettivi-bloccati)

Devo ancora giocare *Mask of Darkness*. Aggiungerò le procedure di recupero per il DLC dopo averle verificate in gioco. Per ora il catalogo elenca gli achievement del DLC per la ricerca in sola lettura. Per iniziare da *Total Recall*, conserva due istantanee dello stesso slot subito prima e dopo aver raccolto un singolo frammento di memoria.

Se preferisci l'[interfaccia desktop](../README.md#graphical-interface), avvia `tlc_recovery_gui.py`, scegli lo ZIP sorgente e fai clic su **Inspect save**. Per preparare lo ZIP di prova, seleziona le riparazioni necessarie, conferma di aver già conseguito gli obiettivi e fai clic su **Create test ZIP**. I passaggi qui sotto usano la riga di comando.

Il [Save Game Completion Analyzer di GMP/PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/) è utile per verificare la percentuale di completamento. Il nostro piccolo script Python è invece pensato per diagnosticare e ricostruire gli eventi legati agli achievement.

Lo script funziona offline con Python 3.11–3.14 e usa la libreria standard. Metti lo script accanto allo ZIP e apri un terminale.

```powershell
py -3 tlc_achievement_recovery.py inspect SaveSlot1.zip
```

Su Linux/macOS usa `python3` invece di `py -3`. Lo script si limita a leggere.

Nel caso reale, il contatore interno di Danza in aria era 31/30, quello di Soldato d'assalto 20/20 e quello dei cristalli 10015/10000. Le rispettive missioni risultavano `Ended`, ma i trofei erano ancora bloccati. Questa è la prova del disallineamento nel nostro caso, non la garanzia che ogni altro giocatore abbia lo stesso bug.

### Spirito guerriero

Non occorre modificare il file se manca l'uso effettivo di una delle dieci Onde di Athra. Nel nostro salvataggio l'unica condizione non terminata era `Focus Anti Air`, corrispondente a **Spirito di Shahbaz**. È bastato equipaggiarlo e utilizzarlo per ricevere il trofeo. Se il programma indica altre condizioni non terminate, riprova le Onde corrispondenti oppure usale tutte sistematicamente.

## 3. Riparazioni

Lo script apre il sorgente in sola lettura e richiede un nome nuovo in una cartella locale scrivibile che supporti i collegamenti fisici, per esempio su NTFS, APFS o ext4. Tieni privati entrambi gli ZIP perché contengono i tuoi dati di gioco. Usa la copia di test per verificare un obiettivo già guadagnato e poi ripristina lo slot originale.

### Contatori bloccati

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Aria_TEST.zip --fix air-dancer --confirm-earned
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Assalto_TEST.zip --fix shock-trooper --confirm-earned
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Cristalli_TEST.zip --fix crystals --confirm-earned
```

Carica il relativo ZIP seguendo il paragrafo 4. Uccidi un nemico in aria con una combo aerea, elimina un nemico parando il suo attacco giallo e contrattaccando, oppure raccogli cristalli. Puoi provare qualche azione in più se non scatta al primo tentativo. Danza in aria e Soldato d'assalto possono anche essere riparati insieme con `--fix air-dancer shock-trooper`.

Modificare la sola statistica globale non bastava: il gioco possiede una condizione interna con il proprio `m_currentCount`. È stato necessario riattivare anche quella condizione e le azioni successive.

### Il divoratore e Universo parallelo

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Boss_TEST.zip --fix maneater parallel-universe --confirm-earned
```

Carica la copia e attendi il caricamento completo. Nel nostro caso entrambi si sono sbloccati senza combattere nuovamente: il controllo di morte dei nemici è rimasto completato, mentre sono state riattivate le azioni successive.

### The Silver Claw

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Granchio_TEST.zip --fix silver-claw --confirm-earned
```

Raggiungi le Catacombe nelle Profondità e affronta nuovamente il granchio gigante. Dal teletrasporto delle Catacombe vai verso destra, poi sali di un livello verso il corto corridoio. Rompi la chela corazzata con un'Onda di Athra e sconfiggilo.

[Guida con immagini della posizione](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### Mixologist

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Pozioni_TEST.zip --fix mixologist --confirm-earned
```

Solo se avevi già comprato tutti e tre i potenziamenti dell'efficacia delle pozioni. Lo script ne riporta il livello a zero, ripristina gli articoli nel negozio della Maga e restituisce il costo totale: 1.950 cristalli e una moneta di Serse. Vai dalla Maga al Rifugio e ricompra i tre potenziamenti. Nel nostro test, riacquistare soltanto l'ultimo non era sufficiente.

### Una fine dignitosa — attenzione

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Guerrieri_TEST.zip --fix honorable-end --confirm-earned
```

**Procedura sperimentale, esclusivamente per chi ha già completato tutta la missione I guerrieri smarriti, generale compreso.** Vengono temporaneamente azzerate le insegne dei guerrieri e del generale e riportata indietro la missione. I due guerrieri delle Profondità e della Torre del Silenzio vengono fatti ricomparire.

Prova prima a caricare la copia. Se il trofeo non scatta, sconfiggi un solo guerriero, preferibilmente quello della **Torre del Silenzio**: è quello con cui abbiamo infine ottenuto l'achievement.

Uccidere nuovamente due guerrieri sulla missione già conclusa non era bastato; avevamo soltanto ottenuto insegne duplicate. La procedura che riattiva lo stato precedente alla prima sconfitta ha risolto il problema, ma non sappiamo quale esatta condizione del codice abbia causato la mancata assegnazione.

[Posizioni dei guerrieri — PowerPyx](https://www.powerpyx.com/prince-of-persia-the-lost-crown-all-lost-warrior-locations/).

## 4. Caricare il file modificato e ripristinare quello originale

1. Chiudi completamente il gioco.
2. Estrai lo ZIP di test in una cartella temporanea.
3. Sposta al sicuro lo slot locale attuale, quindi copia lo slot di test nella cartella `Saves` corretta. Evita cartelle annidate del tipo `SaveSlot1/SaveSlot1`.
4. Avvia il gioco, carica la partita, esegui l'azione richiesta e controlla la lista achievement sulle piattaforme. Le sfide Core sono esclusive di Ubisoft.
5. Chiudi il gioco, rimuovi lo slot di test e ripristina il backup originale.
6. Verifica che il salvataggio originale funzioni prima di continuare o trasferirlo nel cloud.

Gli obiettivi già registrati dagli account non dovrebbero essere revocati ripristinando un salvataggio più vecchio. Se non hai fatto progressi che vuoi conservare durante i test, la scelta più prudente è tornare proprio al backup iniziale, mai modificato.

## Altri obiettivi bloccati

**Basta lo ZIP di uno slot.** In **Analizza** segna l’achievement già guadagnato come **Ancora bloccato**. Seleziona un metodo nella scheda e premi **Ripara**. Conferma il backup e il rischio, controlla l’anteprima e scarica lo ZIP. Il nome identifica obiettivo e metodo. Se il programma non riconosce i passaggi necessari o trova duplicati, verifica i dettagli tecnici e prova un backup vicino all’evento.

- Per **Time Served**, prova prima a rieseguire solo il passaggio del premio. Se non basta, prova a rieseguire anche i passaggi successivi. La sconfitta del Carceriere resta registrata in entrambe le copie.
- Per **Deadly Trap** puoi riportare a 4 la condizione e la possibile statistica globale, oppure solo la condizione. Lancia un nemico sugli spuntoni per ucciderlo. La terza variante prova a ripetere l’evento già registrato al caricamento.
- Per **Tools of a Prophet** puoi rieseguire il passaggio della statistica o riaprire il controllo della collezione. Il collegamento con gli amuleti va verificato in partita.

Una prova può far ripartire altri eventi o impedire il caricamento. **Ripristina sempre lo slot originale** seguendo il paragrafo 4. Per il tentativo successivo riparti dallo stesso ZIP originale, senza sovrapporre le prove. Nella schermata dell’anteprima puoi segnare l’esito e scegliere **Scarica resoconto**. Il JSON contiene solo obiettivo, metodo ed esito. Puoi allegarlo a una segnalazione senza condividere la partita.

### Controlli utili

1. **Controlla entrambe le piattaforme.** Se Ubisoft Connect mostra l’achievement come già sbloccato e Steam lo mostra ancora bloccato, riavvia il gioco online con gli account collegati che usi di solito. Le sfide Core si controllano nella scheda Core di Ubisoft Connect.
2. **Ripeti una singola azione valida in gioco.** Per un evento irripetibile usa una copia separata di un backup precedente, se ce l’hai. Tieni la copia di prova fuori dal cloud e ripristina lo slot attuale dopo la verifica.
3. **Confronta le istantanee.** Se puoi, usa Confronta con due istantanee dello stesso slot, una prima e una dopo l’azione. Il confronto copre alcuni record di missioni, statistiche, inventario, potenziamenti e scontri. Controlla l’esito su Steam o Ubisoft Connect.

Puoi aprire una segnalazione con il nome esatto dell’obiettivo, la piattaforma, la versione del gioco, l’azione eseguita e lo stato visto su ciascuna piattaforma. Tieni privati ZIP, salvataggi e identificativi account. [GitHub Issues](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues) · [Elenco dei casi segnalati, in inglese](../docs/INVESTIGATING_OTHER_OBJECTIVES.md#cases-to-investigate)

## 5. Perché funziona (aspetti tecnici)

Nella guida tecnica puoi seguire l’esempio dei cristalli dal salvataggio alla prova in gioco, vedere quali tentativi sono falliti e capire come aggiungere una diagnosi. [Cosa abbiamo scoperto nei salvataggi](../docs/INDAGINE_SALVATAGGI.md)

Nel formato verificato, il file `.AlkSave` ha un header di 1.074 byte seguito da gzip. Dopo la decompressione, i primi 21 byte precedono un documento JSON. Vanno aggiornate le lunghezze little-endian agli offset 1.058, 1.066 e 17 (quest'ultimo nei dati decompressi).

Il programma modifica solo i record necessari e verifica che il JSON risultante corrisponda alle modifiche richieste. Prima di pubblicare lo ZIP con il nuovo nome, controlla l'integrità dell'archivio, verifica che sia cambiato solo il file del salvataggio attivo e confronta l'hash SHA-256 del file sorgente. Controlla in gioco l'assegnazione dell'obiettivo e il caricamento dello slot ripristinato.

Il documento inglese contiene anche gli identificativi tecnici delle missioni e delle statistiche, per chi voglia approfondire.

## Fonti e crediti

- [Save Game Completion Analyzer di GMP/PoPRuns](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) — [codice sorgente](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer).
- [PCGamingWiki — posizione salvataggi](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown).
- [Assistenza Ubisoft — salvataggi mancanti o corrotti su Steam](https://www.ubisoft.com/en-us/help/article/000109503). Non documenta specificamente il bug achievement.
- [Prezzi dei potenziamenti presso la Maga](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/).
- [Sfide Core Ubisoft Connect](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/).

Procedura indipendente, non ufficiale. Nessun salvataggio personale viene distribuito.
