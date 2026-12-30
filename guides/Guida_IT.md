# Achievement Recovery Tool per Steam e Ubisoft Connect (PC)

[English](Guide_EN.md) · **Italiano** · [Deutsch](Guide_DE.md) · [Español](Guide_ES.md) · [Français](Guide_FR.md)

*Prince of Persia: The Lost Crown* · Procedure provate in una sola partita · Dicembre 2026

## Perché ho creato questo strumento

Quando ho controllato gli achievement che mi mancavano, ho trovato ancora bloccati quelli della Manticora e di Sargon alternativo. Eppure li avevo già sconfitti entrambi. Guardando gli altri obiettivi su Steam e Ubisoft Connect, ho notato anche alcuni contatori fermi a zero.

Ho cercato online per capire se fosse successo anche ad altri. Nelle [discussioni che ho letto](../docs/INVESTIGATING_OTHER_OBJECTIVES.md#cases-to-investigate) molti giocatori raccontavano problemi simili. Ho trovato diversi strumenti per esaminare i salvataggi, ma nessuno che mi permettesse di far scattare di nuovo l’evento nella mia partita senza ricominciare da capo.

Solo allora ho chiesto a ChatGPT di aiutarmi a capire cosa avesse registrato il gioco. Nel salvataggio risultavano entrambe le vittorie. Ho modificato una copia della partita per ripetere le azioni successive agli scontri. Quando l’ho caricata, ho ottenuto entrambi gli achievement senza dover riaffrontare i boss.

Per altri obiettivi ho dovuto ripetere un’azione o un combattimento. In tutto ho recuperato **sei achievement e due sfide Core di Ubisoft Connect**. Dopo le prove ho ripristinato il salvataggio originale. Ho pubblicato lo strumento e il codice perché tu possa provarlo sulla tua partita. Se un tentativo fallisce, mi è utile saperlo.

Giocavo su un PC e su un PC da gioco portatile e trasferivo la partita con il cloud interno di Ubisoft. Non so se questi trasferimenti abbiano contribuito al problema.

Usa queste procedure solo per obiettivi di cui hai già soddisfatto i requisiti. Ho verificato in gioco le otto procedure delle due tabelle qui sotto. Per gli altri achievement del gioco base puoi provare le [varianti sperimentali](#altri-obiettivi-bloccati).

### Obiettivi recuperati con copie modificate

| Achievement | Metodo verificato |
|---|---|
| Tutto il tempo del mondo | Riattivare il contatore a 9.999 e ottenere cristalli. |
| Danza in aria | Riattivare il contatore a 29, eliminare un nemico in aria. |
| Soldato d'assalto | Riattivare il contatore a 19, uccidere con un attacco di opportunità. |
| Il Divoratore | Rieseguire l'evento successivo alla sconfitta della Manticora. |
| Universo parallelo | Rieseguire l'evento successivo alla sconfitta di Sargon alternativo. |
| Una fine dignitosa | Simulare lo stato della missione prima del primo guerriero e sconfiggerne uno. |

Le due sfide Core che ho recuperato si controllano direttamente in Ubisoft Connect.

| Sfida | Metodo verificato |
|---|---|
| The Silver Claw | Far ricomparire e sconfiggere il granchio gigante. |
| Mixologist | Riacquistare tutti e tre i potenziamenti dell'efficacia delle pozioni. |

**Prova di caricamento.** Su Steam per Windows si sono caricate [tutte e 29 le copie del gioco base](../docs/LOAD_TESTS.md#italiano) e Sargon ha risposto al comando di attacco. Ho provato un metodo per ogni achievement. Li avevo già sbloccati tutti, quindi ho potuto verificare solo il caricamento.

**Limiti.** Ho provato queste procedure su una sola partita PC. La compatibilità dipende dalla versione del gioco e dalla struttura del salvataggio. Se il programma rifiuta una riparazione, conserva lo slot originale.

L’indice pubblico comprende 17 sfide Core. Per le altre 15 puoi consultare i requisiti nel catalogo. [Copertura delle sfide Core, in inglese](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

Per **Spirito guerriero** prova prima le Onde di Athra nella partita originale. Puoi usarle tutte e dieci, una alla volta, oppure [controllare quali ti mancano](#come-individuare-unonda-di-athra-mancante).

## 1. Trovare il salvataggio e fare il backup

1. Salva a un albero Wak-Wak, prendi nota del numero dello slot e chiudi completamente il gioco.
2. Su Windows premi **Win + R**, incolla il percorso qui sotto e premi **Invio**.

   ```text
   shell:Personal\My Games\Prince Of Persia The Lost Crown
   ```

   Il comando parte dalla cartella **Documenti** effettiva, anche quando si trova in [OneDrive](https://learn.microsoft.com/sharepoint/redirect-known-folders). Sul mio PC il percorso fisso `%USERPROFILE%\Documents` non trovava il gioco. Se la cartella non si apre, usa **Win + R** con il solo `shell:Personal`, poi apri `My Games` e `Prince Of Persia The Lost Crown`.

3. Di solito trovi una sola cartella con un codice lungo che identifica l’account di gioco. Il codice ha la forma di un GUID, con cinque gruppi di caratteri di lunghezza `8-4-4-4-12`. Può contenere cifre e lettere dalla `a` alla `f`. Ecco un esempio con un codice inventato.

   ```text
   My Games\Prince Of Persia The Lost Crown\
   └── 01234567-89ab-4cde-8f01-23456789abcd
       └── Saves
           ├── SaveSlot1
           ├── SaveSlot2
           └── SaveSlot3
   ```

4. Apri la cartella con **il tuo codice** e poi `Saves`. Ogni cartella `SaveSlot` corrisponde a una partita. Per esempio, per il terzo slot scegli `SaveSlot3`. Vedrai solo gli slot presenti sul PC. Se trovi più codici, controlla in quale cartella si è aggiornato lo slot che hai appena salvato. Lascia invariati i nomi delle cartelle.
5. Copia **l’intera cartella `Saves`** in un posto sicuro fuori dalla cartella del gioco e da OneDrive. Conserva questo backup intatto.
6. Crea uno ZIP **solo della cartella completa dello slot** che vuoi provare. Se scegli il primo slot, nello ZIP devi vedere `SaveSlot1` al primo livello, con `lastSavedFolder.txt` e tutte le sottocartelle `Save_…`. Un singolo file `.AlkSave` non basta.

   ```text
   SaveSlot1/
       lastSavedFolder.txt
       Save_<timestamp>/
           PopSaveGameSlot1Index0.AlkSave
           ...
   ```

Su Linux e Steam Deck con Proton trovi il percorso Windows nel prefisso di compatibilità del gioco (ID Steam 2751000).

Su Windows usa la compressione ZIP di Esplora file, PowerShell 7 o 7-Zip. Il comando `Compress-Archive` di Windows PowerShell 5.1 può scrivere barre rovesciate nei percorsi dell’archivio, che lo strumento rifiuta.

All’interno di uno slot puoi trovare più cartelle `Save_…`. Il numero in `lastSavedFolder.txt` corrisponde alla parte dopo `Save_` nel nome della cartella che il gioco carica. La sola data di modifica può trarre in inganno.

Durante la prova usa un solo dispositivo. Lascia Steam e Ubisoft Connect connessi per verificare lo sblocco. Non caricare lo slot di prova nel cloud interno di Ubisoft.

## 2. Analizzare lo slot e preparare una prova

Apri [TLC Achievement Recovery](https://maestromephisto.github.io/tlc-achievement-recovery/) nel browser. Lo ZIP viene elaborato sul tuo dispositivo e resta sul tuo computer.

Per lavorare offline, scarica **TLC-Recovery.html** dalla sezione **Assets** dell’[ultima release](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest) e aprilo nel browser.

1. Apri lo ZIP di uno slot. In **Analizza**, apri **Mostra obiettivi** e scegli **Gioco base Steam**, **Mask of Darkness (DLC Steam)** o **Ubisoft Connect Core**. Controlla lo stato sulla piattaforma. Se hai soddisfatto i requisiti e l’obiettivo manca, scegli **Ancora bloccato** sulla scheda.
2. Per una procedura delle tabelle, spunta **Seleziona per riparare** e premi **Rivedi le riparazioni selezionate**. Se la casella è disattivata, controlla i requisiti sulla scheda e deseleziona eventuali prove incompatibili. Per un tentativo sperimentale, scegli un solo metodo sulla scheda e premi **Ripara**.

   Per **Una fine dignitosa** seleziona solo questo obiettivo. In **Ripara** conferma a parte che la missione verrà riportata indietro e le nove insegne verranno rimosse solo sulla copia di prova.

3. In **Ripara**, conferma il backup e i rischi indicati. Premi **Mostra anteprima**, apri **Dettagli tecnici** per controllare le modifiche e scegli **Scarica ZIP di prova**.
4. Segui la [sezione 4](#4-caricare-il-file-modificato-e-ripristinare-quello-originale) per caricare la copia e ripristinare l’originale. Per provare un altro metodo riparti dallo ZIP originale. **Confronta** permette di esaminare due istantanee o due ZIP.

<details>
<summary>Schermata del sito · Danza in aria</summary>

Il salvataggio di esempio segna **37/30**. Scegli **Ancora bloccato** solo se hai controllato la piattaforma e l’achievement risulta ancora bloccato.

[![Danza in aria selezionato per la riparazione dopo il controllo sulla piattaforma](screenshots/analyze-it.png)](screenshots/analyze-it.png)

</details>

Sia nel browser sia nell’app desktop puoi provare a recuperare tutti i 29 achievement base, se lo slot contiene i dati necessari. Nella mia partita hanno funzionato sei procedure con ZIP. Per gli altri 23 ci sono metodi sperimentali.

[Un giocatore ha segnalato due sblocchi su Steam](../docs/DIAGNOSTIC_CATALOG.md#community-reports) usando solo `replay` nell’app web. Ha ottenuto **Ora d'aria** a gioco completato e **Risorse naturali** al caricamento, con tutti i lingotti già raccolti. [Esempi e resoconto della prova](#altri-obiettivi-bloccati)

Per gli 11 achievement di *Mask of Darkness*, sul desktop apri la scheda **DLC · Mask of Darkness** dopo aver analizzato lo ZIP. Nel browser seleziona il DLC in **Analizza**. Se hai soddisfatto i requisiti e sulla piattaforma risulta ancora bloccato, scegli un metodo disponibile, controlla l’anteprima e crea uno ZIP di prova. Per sette achievement ci sono tentativi sperimentali, per gli altri quattro solo indicazioni. Non ho ancora confermato lo sblocco di alcun achievement del DLC con questi metodi.

In tutti i miei salvataggi avevo già sconfitto Uvishka e completato **Una serpe nell’erba**. Mi manca una copia precedente allo scontro per capire quale passaggio, se ce n’è uno, assegni il premio. Se a te **Si muore solo due volte** risulta ancora bloccato, puoi provare separatamente il passaggio 12 dopo lo scontro o il 16 a fine missione. Entrambi sono privi di nome. Riparti sempre dallo ZIP originale e ripristina lo slot dopo ogni prova.

### Se preferisci l’interfaccia desktop

Su Windows a 64 bit puoi scegliere tra **EXE** portatile e installer **MSI** nell’[ultima release](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest). Entrambi includono Python e Tkinter. I due pacchetti sono privi di firma digitale, quindi Windows potrebbe mostrare un avviso di autore sconosciuto.

Se preferisci usare la tua installazione di Python o usi macOS o Linux, segui le istruzioni per lo ZIP.

Scarica [TLC-Recovery-Desktop.zip](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest/download/TLC-Recovery-Desktop.zip) ed estrailo mantenendo la struttura delle cartelle. [Come avviare l’app desktop](../README.md#app-desktop)

L’app desktop parte nella lingua del sistema, se disponibile. Se Ubisoft Connect ti mostra gli achievement in inglese, puoi tenere l’interfaccia in italiano. In **Nomi achievement** scegli **Italiano**, **Inglese** o **Entrambi** per vedere, ad esempio, **Ora d'aria (Time Served)**. Sul desktop trovi il menu sotto **Lingua**. Nel browser apri lo ZIP e cerca il menu accanto al filtro degli obiettivi in **Analizza**. I nomi delle sfide Core restano in inglese.

1. Scegli lo ZIP originale dello slot in **ZIP originale** e premi **Analizza salvataggio**. Controlla sulla piattaforma se l’obiettivo è ancora bloccato.
2. Per uno dei sei achievement o delle due sfide Core delle tabelle, seleziona l’obiettivo nella scheda **Procedure verificate**. Per **Una fine dignitosa**, seleziona solo questo obiettivo e conferma separatamente il ripristino della missione e la rimozione delle nove insegne sulla copia di prova.
3. Per gli altri 23 achievement base, apri **Prove sperimentali**. Per quelli del DLC apri **DLC · Mask of Darkness**. In entrambe le schede scegli l’obiettivo in **Achievement** e un solo metodo in **Metodo**. Premi **Anteprima** e controlla le modifiche. I metodi disponibili dipendono dai dati del tuo slot.
4. Verifica che **ZIP di prova** indichi un file nuovo su un’unità locale che supporta i collegamenti fisici (hard link), come un disco NTFS su Windows. Conferma di aver soddisfatto i requisiti, che l’obiettivo è ancora bloccato e che hai un backup intatto. Per una prova sperimentale accetta anche il rischio e impegnati a ripristinare il backup. Premi **Crea ZIP di prova** e segui le istruzioni in **Resoconto**.

<details>
<summary>Schermata dell’app desktop · Danza in aria</summary>

[![Danza in aria selezionato in Procedure verificate, con il resoconto dell’analisi in basso](screenshots/desktop-it.png)](screenshots/desktop-it.png)

</details>

Per confrontare le istantanee o scaricare il resoconto JSON della prova, usa il browser.

### Come leggere il risultato

Il [Save Game Completion Analyzer di GMP/PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/) è utile per verificare la percentuale di completamento. Per gli achievement, confronta i dati dello slot con quello che vedi su Steam o Ubisoft Connect.

Nel mio salvataggio il contatore interno di Danza in aria era a 31/30, quello di Soldato d’assalto a 20/20 e quello dei cristalli a 10.015/10.000. Le rispettive missioni risultavano `Ended`, ma gli achievement erano ancora bloccati. Lo stato interno del gioco da solo non conferma lo sblocco sulla piattaforma.

### Come individuare un’Onda di Athra mancante

Per **Spirito guerriero** (Warrior Within) devi usare tutte e dieci le Onde di Athra del gioco base. Nel mio salvataggio l’unica condizione ancora aperta era `Focus Anti Air`, che corrisponde a **Spirito di Shahbaz** (Shahbaz’ Spirit). Probabilmente non avevo mai usato quell’Onda. L’ho equipaggiata a un albero Wak-Wak e l’ho usata in gioco. L’achievement si è sbloccato sul salvataggio originale, senza modifiche.

Apri lo [ZIP dello slot](#1-trovare-il-salvataggio-e-fare-il-backup) nel browser. In **Analizza**, sulla scheda di **Spirito guerriero**, cerca **Onde di Athra non registrate**. Alcune hanno nomi che iniziano per `Focus`. Usa le Onde indicate nella partita originale.

- Se hai appena usato un’Onda e l’achievement resta bloccato, salva e chiudi il gioco. Fai un nuovo backup dell’intera cartella `Saves` fuori dalla cartella del gioco e da OneDrive. Conserva anche il backup precedente. Crea e analizza uno **ZIP del solo slot aggiornato**.
- Se l’app non riesce a leggere i progressi, analizza un altro backup.
- Se non risultano condizioni in sospeso e l’achievement resta bloccato dopo aver usato tutte e dieci le Onde, controlla di aver selezionato l’istantanea attiva. Sulla scheda dell’achievement imposta **Premio sulla piattaforma** su **Ancora bloccato** per vedere se è disponibile una [prova sperimentale su una copia](#altri-obiettivi-bloccati).

## 3. Cosa fare in gioco per ogni obiettivo

Qui trovi le azioni da ripetere sulla copia per gli obiettivi di cui hai già soddisfatto i requisiti. Se devi ancora creare la copia, segui la [sezione 2](#2-analizzare-lo-slot-e-preparare-una-prova). La [sezione 4](#4-caricare-il-file-modificato-e-ripristinare-quello-originale) spiega come caricarla e ripristinare l’originale. Per ripetere una prova sullo stesso salvataggio, riparti dallo ZIP originale. Conserva entrambi gli archivi in privato.

### Contatori bloccati

- **Danza in aria** — Solleva un nemico debole e finiscilo con una combo aerea.
- **Soldato d’assalto** — Para un attacco giallo e assicurati che il contrattacco uccida il nemico.
- **Tutto il tempo del mondo** — Raccogli uno o più Cristalli del Tempo.

Se il primo tentativo non basta, ripeti l’azione. Io ho selezionato Danza in aria e Soldato d’assalto insieme nella stessa copia di prova.

Al primo tentativo avevo modificato solo la statistica globale. La condizione della missione aveva un contatore separato, `m_currentCount`. Per far ripartire il conteggio ho dovuto aggiornare anche quel campo e riattivare i passaggi successivi. [I due tentativi con i cristalli, in inglese](../docs/SAVE_INVESTIGATION.md#crystals)

### Il Divoratore e Universo parallelo

Carica la copia e attendi il caricamento completo. Nel mio caso entrambi gli achievement si sono sbloccati senza ripetere i combattimenti. Il gioco aveva già registrato la sconfitta dei nemici e la modifica ha riattivato le azioni successive.

### The Silver Claw (sfida Core di Ubisoft Connect)

Raggiungi le Catacombe nelle Profondità e affronta nuovamente il granchio gigante. Dal punto di viaggio rapido delle Catacombe vai verso destra, poi sali di un livello verso il corto corridoio. Rompi la chela corazzata con un'Onda di Athra e sconfiggilo.

[Guida con immagini della posizione](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### Mixologist (sfida Core di Ubisoft Connect)

Usa questa procedura solo se avevi già comprato tutti e tre i potenziamenti dell'efficacia delle pozioni. La copia di prova ne riporta il livello a zero, ripristina gli articoli nel negozio della Maga e restituisce i 1.950 cristalli e la moneta di Serse spesi. Vai dalla Maga al Rifugio e ricompra i tre potenziamenti. Nella mia partita riacquistare soltanto l’ultimo non era bastato.

### Una fine dignitosa — attenzione

**Prova questa procedura da sola e solo se hai già completato la missione I guerrieri smarriti, sconfiggendo gli otto guerrieri e il generale.** Vengono temporaneamente azzerate le insegne dei guerrieri e del generale e riportata indietro la missione. I due guerrieri delle Profondità e della Torre del Silenzio vengono fatti ricomparire.

Prova prima a caricare la copia. Se l’achievement non scatta, sconfiggi un solo guerriero. Io ho ottenuto l’achievement sconfiggendo quello della **Torre del Silenzio**. **Non proseguire la storia su questa copia.** Ripristina l’originale subito dopo la verifica.

Quando ho sconfitto di nuovo due guerrieri a missione già conclusa, ho ottenuto solo insegne duplicate. Il tentativo ha funzionato dopo aver riportato la missione allo stato precedente alla prima sconfitta. Non so quale condizione precisa abbia impedito lo sblocco iniziale.

[Posizioni dei guerrieri — PowerPyx](https://www.powerpyx.com/prince-of-persia-the-lost-crown-all-lost-warrior-locations/).

## 4. Caricare il file modificato e ripristinare quello originale

1. Chiudi completamente il gioco.
2. Estrai lo ZIP di test in una cartella temporanea.
3. Sposta la cartella dello slot attuale fuori da `Saves`, in un posto sicuro fuori da OneDrive, quindi copia lo slot di test nella cartella `Saves` corretta. Evita cartelle annidate del tipo `SaveSlot1/SaveSlot1`.
4. Avvia il gioco e carica lo slot di prova. Se non si carica, passa subito al punto 5. Segui le istruzioni nell’**Anteprima della riparazione** sul sito o nel **Resoconto** dell’app desktop. Per i casi verificati trovi altri dettagli nella [sezione 3](#3-cosa-fare-in-gioco-per-ogni-obiettivo). Verifica l’esito sulla piattaforma, poi passa al punto 5. Le sfide Core si controllano su Ubisoft Connect.
5. Qualunque sia l’esito, chiudi il gioco e sposta lo slot di prova fuori da `Saves` prima di rimettere al suo posto la cartella originale. **Non unire le due cartelle.**
6. Confronta `lastSavedFolder.txt` con il file dello stesso slot nel backup fatto subito prima della prova. Verifica che la partita originale si carichi prima di riprendere a giocare.

I progressi fatti sulla copia di prova andranno persi. Gli achievement già registrati sulla piattaforma dovrebbero restare sbloccati quando ripristini l’originale.

## Altri obiettivi bloccati

**Basta lo ZIP di uno slot.** Nell’app desktop usa la scheda **Prove sperimentali** come descritto nella [sezione 2](#2-analizzare-lo-slot-e-preparare-una-prova). Nel browser, in **Analizza**, segna l’achievement già guadagnato come **Ancora bloccato**. Seleziona un metodo nella scheda e premi **Ripara**. Conferma il backup e il rischio, controlla l’anteprima e scarica lo ZIP. Il nome identifica obiettivo e metodo. Se il programma non riconosce i passaggi necessari o trova duplicati, verifica i dettagli tecnici e prova un backup vicino all’evento.

- Per **Ora d'aria**, prova prima a rieseguire solo il passaggio del premio. Se non basta, prova a rieseguire anche i passaggi successivi. La sconfitta del Carceriere resta registrata in entrambe le copie.
- Per **Trappola mortale** puoi riportare a 4 la condizione e la possibile statistica globale, oppure solo la condizione. Lancia un nemico sugli spuntoni per ucciderlo. La terza variante prova a ripetere l’evento già registrato al caricamento.
- Per **Sete di conoscenza** puoi rieseguire il passaggio della statistica o riaprire il controllo della collezione. Il collegamento con gli amuleti va verificato in partita.

Una prova può far ripartire altri eventi o impedire il caricamento. **Ripristina sempre lo slot originale** seguendo la [sezione 4](#4-caricare-il-file-modificato-e-ripristinare-quello-originale). Per il tentativo successivo riparti dallo stesso ZIP originale, senza sovrapporre le prove. Nel browser, nella schermata dell’anteprima, puoi segnare l’esito e scegliere **Scarica resoconto**. Il JSON contiene solo obiettivo, metodo ed esito. Puoi allegarlo a una segnalazione senza condividere la partita.

### Controlli utili

1. **Controlla entrambe le piattaforme.** Se Ubisoft Connect mostra l’achievement come già sbloccato e Steam lo mostra ancora bloccato, riavvia il gioco online con gli account collegati che usi di solito. Le sfide Core si controllano nella scheda Core di Ubisoft Connect.
2. **Ripeti una singola azione valida in gioco.** Per un evento irripetibile usa una copia separata di un backup precedente, se ce l’hai. Non caricare la copia di prova nel cloud interno di Ubisoft. Ripristina lo slot attuale dopo la verifica.
3. **Confronta le istantanee.** Nel browser usa **Confronta** con due istantanee dello stesso slot, una prima e una dopo l’azione. Il confronto copre alcuni record di missioni, statistiche, inventario, potenziamenti e scontri. Controlla l’esito su Steam o Ubisoft Connect.

Se vuoi, [segnala l’esito su GitHub](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=01-result.yml) per un obiettivo e una piattaforma alla volta. Indica il metodo, se lo slot si è caricato e cosa vedevi prima e dopo. Tieni privati ZIP, confronti completi e identificativi degli account. Se hai un dubbio, [fai una domanda](https://github.com/MaestroMephisto/tlc-achievement-recovery/discussions/categories/q-a).

## 5. Come funziona il recupero

Nell’[indagine tecnica in inglese](../docs/SAVE_INVESTIGATION.md) trovi i due contatori dei cristalli, i tentativi falliti e il metodo per indagare su un altro achievement.

Nel formato verificato, il file `.AlkSave` ha un header di 1.074 byte seguito da gzip. Dopo la decompressione, i primi 21 byte precedono un documento JSON. Vanno aggiornate le lunghezze little-endian agli offset 1.058 e 1.066 (64 bit ciascuna) e all’offset 17 nei dati decompressi (32 bit).

Lo stato esterno della missione (`m_currentState`) può essere `DataNotLoaded` anche a missione completata. Per verificarne i progressi, controlla l’elemento radice (ID 0) e i singoli passaggi in `m_questElementsFlatList`.

Entrambe le versioni rileggono il JSON modificato e verificano che nell’archivio sia cambiato solo il contenuto del file `.AlkSave` attivo. La versione desktop controlla anche che l’hash SHA-256 dello ZIP originale sia rimasto identico. Solo la prova in gioco può confermare lo sblocco sulla piattaforma.

Se vuoi contribuire, nella [mappa del codice in inglese](../docs/SAVE_INVESTIGATION.md#code) trovi i file che leggono, confrontano e modificano i dati. Un [confronto prima e dopo una sola azione](../docs/SAVE_INVESTIGATION.md#extend) può aiutare a capire perché un tentativo non ha funzionato.

## Fonti e crediti

- [Save Game Completion Analyzer di GMP/PoPRuns](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) — [codice sorgente](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer).
- [PCGamingWiki — posizione salvataggi](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown).
- [Assistenza Ubisoft — salvataggi mancanti o corrotti su Steam](https://www.ubisoft.com/en-us/help/article/000109503). Non documenta specificamente il bug achievement.
- [Prezzi dei potenziamenti presso la Maga](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/).
- [Sfide Core Ubisoft Connect](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/).

Procedura indipendente, non ufficiale. Nessun salvataggio personale viene distribuito.
