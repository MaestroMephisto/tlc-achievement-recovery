# TLC Achievement Recovery

**[🇬🇧 English](#english)** · **[🇮🇹 Italiano](#italiano)**

*Prince of Persia: The Lost Crown* · PC · Steam & Ubisoft Connect · Created by / Creato da [MaestroMephisto](https://github.com/MaestroMephisto)

**[Open the web app / Apri il sito](https://maestromephisto.github.io/tlc-achievement-recovery/)**

[Downloads](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest) · [Discussions / Discussioni](https://github.com/MaestroMephisto/tlc-achievement-recovery/discussions) · [Support / Assistenza](SUPPORT.md) · [Report a result / Segnala un esito](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=01-result.yml)

Open a [ZIP of one save slot](guides/Guide_EN.md#1-find-your-save-and-make-a-backup) to see the progress recorded in your save. Your save stays on your device.

Apri lo [ZIP di uno slot](guides/Guida_IT.md#1-trovare-il-salvataggio-e-fare-il-backup) per vedere i progressi registrati dal gioco. Il salvataggio resta sul tuo dispositivo.

**GitHub guides / Guide su GitHub** · [English](guides/Guide_EN.md) · [Italiano](guides/Guida_IT.md) · [Deutsch](guides/Guide_DE.md) · [Español](guides/Guide_ES.md) · [Français](guides/Guide_FR.md)

**Steam guides / Guide su Steam** · [English](https://steamcommunity.com/sharedfiles/filedetails/?id=3860466576) · [Italiano](https://steamcommunity.com/sharedfiles/filedetails/?id=3860487025)

<table>
  <tr><th>Web app</th><th>Desktop app</th></tr>
  <tr>
    <td width="50%"><a href="guides/screenshots/web-en.png"><img src="guides/screenshots/web-en.png" alt="SaveSlot1.zip analyzed in the browser, showing recorded progress for the base game, DLC and Core challenges" width="460"></a></td>
    <td width="50%"><a href="guides/screenshots/desktop-en.png"><img src="guides/screenshots/desktop-en.png" alt="Air Dancer selected in the desktop app after inspecting the same sample save" width="460"></a></td>
  </tr>
</table>

*Sample save · Click to enlarge · [Schermate in italiano](#italiano)*

## English

**[Open the web app](https://maestromephisto.github.io/tlc-achievement-recovery/)** · [Offline version](#web-application) · [Desktop app](#graphical-interface) · [Full guide](guides/Guide_EN.md) · [How the code works](#how-the-code-works)

TLC Achievement Recovery is an open-source tool for investigating and recovering missing achievements in *Prince of Persia: The Lost Crown* on PC.

You can inspect the progress recorded in your save without changing it. For supported achievements, the tool can prepare a **separate test copy** so you can replay an event or repeat the final action. Only use this option if you’ve already met the requirements. All processing happens on your device. Check Steam or Ubisoft Connect to confirm whether the achievement unlocked.

### Why I built this

I’d beaten the Manticore and the alternate Sargon, yet both achievements were still locked. That made me check the whole list. Ubisoft Connect showed **0/10,000 Time Crystals**. I couldn’t remember exactly how many I’d collected, but zero? I’d made it to the final boss.

I found [other players with the same problem](docs/INVESTIGATING_OTHER_OBJECTIVES.md#cases-to-investigate) and several tools for inspecting saves. I wanted to retry the missed events in my own playthrough. When I couldn’t find a tool for that, I started looking into my save with some help from ChatGPT.

The game had recorded **10,015 crystals**. On a copy, I set the counter to 9,999 and picked up another 121. Nothing happened. The quest kept a second count. Once I set both counters to 9,999 and reset the next action, picking up more crystals unlocked the achievement.

For the two bosses, loading a copy that replayed the actions after each fight was enough. For **The Silver Claw**, I had to fight the giant crab again. And for **Warrior Within**, my save pointed to one Athra Surge I’d missed. I used **Shahbaz’ Spirit** on my original save and the achievement unlocked. That one needed no edits.

After some trial and error I recovered **six achievements and two Ubisoft Connect Core challenges** with edited copies. I’d moved my save between devices using Ubisoft’s in-game cloud. I still don’t know whether that played a part. I published the tool so other players could try it and tell me what happens in cases I can’t test myself.

| Objectives | What worked in my playthrough | What else you can try |
|---|---|---|
| 29 base-game Steam achievements | [Six procedures](guides/Guide_EN.md#objectives-i-recovered-using-edited-saves) | Experimental methods for the other 23, depending on the records in your save. |
| 17 Ubisoft Connect Core challenges | The Silver Claw and Mixologist | Check the requirements for the other 15 in the catalog and verify them in Ubisoft Connect. |
| 11 *Mask of Darkness* achievements | No DLC unlock verified with these methods | Experimental methods for seven on compatible saves. The other four have information only. |

**Community reports.** Ri-Dearg used the web app on GitHub Pages and reported two more Steam unlocks with `replay` alone. [Time Served](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/3) unlocked after finishing the game. [Natural Resources](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/4) unlocked on load with all ingots already collected. These reports cover only that method on Steam.

**Save loading on Steam for Windows.** The game loaded [one test copy for each of the 29 base-game achievements](docs/LOAD_TESTS.md#english) and Sargon executed an attack in every case. All 29 were already unlocked on Steam. These checks could not verify new unlocks.

[Coverage and experimental methods](docs/DIAGNOSTIC_CATALOG.md) · [Full investigation](docs/SAVE_INVESTIGATION.md)

### Choose an interface

Both apps work locally in English, Italian, German, Spanish and French. The browser also lets you compare snapshots or ZIPs and download a result report. The desktop app starts in your system language when supported.

If Ubisoft Connect shows English names, you can keep a different interface language and display the local Steam title, the English title or both. Look for the name selector below the desktop language menu or beside the category filter in **Analyze** after opening a ZIP. Core challenge names stay in English.

**Before you start**, save at a Wak-Wak Tree and quit the game. [Find your slot](guides/Guide_EN.md#1-find-your-save-and-make-a-backup), copy the entire `Saves` folder somewhere safe outside the game and OneDrive, then ZIP **one complete slot**, such as `SaveSlot1`. Include `lastSavedFolder.txt` and every `Save_…` subfolder.

For **An Honorable End**, select this achievement on its own in either app. Confirm separately that the test copy will roll back the quest and remove all nine insignias.

### Web application

[Visit statistics](docs/TECHNICAL.md#online-visit-statistics) apply only to the hosted site. GoatCounter receives a fixed page path and standard browser request information. It never receives your ZIP, filename, progress or repair choices. The standalone HTML and desktop versions have no counter.

[Open the site](https://maestromephisto.github.io/tlc-achievement-recovery/) in a current browser. For offline use, download **TLC-Recovery.html** under **Assets** on the [latest release page](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest) and open the file in your browser. The HTML file works on its own.

1. Open the slot ZIP. In **Analyze**, use **Show objectives** to choose the base game, DLC or Ubisoft Connect Core. If you can still complete an action normally, try that first.
2. Check the platform and mark an earned objective **Still locked**. For an established procedure, tick **Select for repair** and click **Review selected repairs**. For an experiment, choose one method on the card and click **Repair**. Missing or ambiguous records can leave you without a compatible method.
3. In **Repair**, read the next in-game action and confirm your backup and any risks shown. Click **Preview repair**, check **Technical details** and click **Download test ZIP**. [Test the copy and restore your original](#test-and-restore).

### Graphical interface

**Windows x64** · [Choose a download under Assets](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest). Both packages include Python and Tkinter.

| Download | How to use it |
|---|---|
| **…-Portable.exe** | Save the file wherever you like and double-click it. No installation needed. |
| **…-Setup.msi** | Run the installer for your Windows account and open **TLC Achievement Recovery** from Start. Remove it in Windows Settings under Apps. |

The file names include the version. The Windows packages are unsigned, so Windows may show an unknown publisher warning.

**macOS, Linux or Python users on Windows** · Extract [TLC-Recovery-Desktop.zip](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest/download/TLC-Recovery-Desktop.zip) with all folders intact and open `tlc_recovery_gui.py` with Python 3.11–3.14 and Tkinter. [Desktop setup](docs/TECHNICAL.md#desktop-setup)

1. Choose **Source ZIP**, click **Inspect save** and compare the report with Steam or Ubisoft Connect.
2. Choose **Repairs to replay** for the six achievements and two Core challenges I recovered. For the other 23 base achievements, open **Experimental**. For the DLC, open **DLC · Mask of Darkness**. In either experimental tab, choose an **Achievement** and one available **Method**, click **Preview** and check **Report**.
3. Under **Test ZIP**, choose a new filename on a local drive that supports hard links, such as NTFS. Confirm that you earned the objective, it’s still locked and you have a backup. Acknowledge any experimental risks. Click **Create test ZIP** and follow **Report**.

### Test and restore

A test may repeat other quest events or fail to load. Use one device and keep Steam and Ubisoft Connect online. Do not upload the test slot to Ubisoft’s in-game cloud.

1. With the game closed, extract the test ZIP into a temporary folder. Move your original slot somewhere safe outside `Saves` and OneDrive, then put the test slot in its place.
2. Start the game and load the test slot. If it fails to load, go straight to step 3. Follow the instructions in **Repair preview** in the browser or **Report** in the desktop app. Check the result on the platform.
3. Quit the game, move the test slot out of `Saves` and **restore the original without merging folders**, even if the award stayed locked. Check that `lastSavedFolder.txt` matches the file for the same slot in the backup you made just before the test. Make sure the original loads before continuing. Progress made on the test copy will be lost. For another test on the same save, start from the original ZIP.

**If you’ve kept playing on the original slot**, save and quit the game. Make a fresh backup of the entire `Saves` folder outside the game folder and OneDrive. Keep the previous backup too. Create and analyze a ZIP of the updated slot only.

[Full restoration instructions](guides/Guide_EN.md#4-install-the-test-verify-then-restore) · [Report a result](#help-investigate-a-missing-award) · [Releases](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases) · [Changelog](CHANGELOG.md)

---

## Italiano

**[Apri il sito](https://maestromephisto.github.io/tlc-achievement-recovery/)** · [Versione offline](#nel-browser) · [App desktop](#app-desktop) · [Guida completa in italiano](guides/Guida_IT.md) · [English](#english)

TLC Achievement Recovery è uno strumento open source per analizzare e recuperare gli achievement bloccati in *Prince of Persia: The Lost Crown* su PC.

Puoi verificare i progressi registrati nel salvataggio senza modificarlo. Per gli achievement supportati, lo strumento può preparare una **copia di prova separata** su cui ripetere un evento o l’ultima azione. Usa questa opzione solo se hai già soddisfatto i requisiti. L’elaborazione avviene sul tuo dispositivo. Per sapere se l’achievement si è sbloccato, controlla Steam o Ubisoft Connect.

<details>
<summary>Guarda il sito e l’app desktop con lo stesso salvataggio di esempio</summary>

<table>
  <tr><th>Sito</th><th>App desktop</th></tr>
  <tr>
    <td width="50%"><a href="guides/screenshots/web-it.png"><img src="guides/screenshots/web-it.png" alt="Analisi di SaveSlot1.zip nel browser con i progressi del gioco base, del DLC e delle sfide Core" width="460"></a></td>
    <td width="50%"><a href="guides/screenshots/desktop-it.png"><img src="guides/screenshots/desktop-it.png" alt="Danza in aria selezionato nell’app desktop dopo l’analisi dello stesso salvataggio di esempio" width="460"></a></td>
  </tr>
</table>

</details>

### Perché ho creato questo strumento

Mi sono accorto per caso che gli achievement della Manticora e di Sargon alternativo erano ancora bloccati. Li avevo già sconfitti entrambi, così sono andato a controllare tutta la lista. Su Ubisoft Connect, alla voce **Tutto il tempo del mondo**, leggevo **0/10.000 cristalli del tempo**. Non avrei saputo dire quanti ne avessi raccolti, ma zero? Ero arrivato al boss finale.

Ho cercato online e ho trovato [parecchi giocatori nella stessa situazione](docs/INVESTIGATING_OTHER_OBJECTIVES.md#cases-to-investigate). C’erano diversi strumenti per esaminare i salvataggi. Io volevo poter ripetere nella mia partita l’evento che avrebbe dovuto sbloccare l’achievement. Non trovando quello che mi serviva, ho iniziato a esaminare il salvataggio con l’aiuto di ChatGPT.

Il gioco aveva registrato **10.015 cristalli**. Su una copia ho portato il contatore a 9.999 e ho raccolto altri 121 cristalli. Niente. La missione aveva un secondo contatore. Quando ho portato entrambi a 9.999 e riattivato il passaggio successivo, mi è bastato raccogliere qualche altro cristallo.

Per i due boss è stato sufficiente caricare una copia che ripeteva le azioni successive agli scontri. Per **The Silver Claw** ho dovuto affrontare di nuovo il granchio gigante. Per **Spirito guerriero**, invece, dal salvataggio risultava che mi mancava un’Onda di Athra. Ho equipaggiato **Spirito di Shahbaz** sulla partita originale, l’ho usato e l’achievement si è sbloccato senza modificare nulla.

Dopo vari tentativi ho recuperato **sei achievement e due sfide Core di Ubisoft Connect** usando copie modificate. Trasferivo la partita tra due dispositivi con il cloud interno di Ubisoft e ancora oggi non so se questo abbia influito. Ho pubblicato lo strumento perché anche tu possa provarlo sulla tua partita e farmi sapere come va nei casi che non posso verificare di persona.

| Obiettivi | Cosa ha funzionato nella mia partita | Cosa puoi provare negli altri casi |
|---|---|---|
| 29 achievement Steam del gioco base | [Sei procedure](guides/Guida_IT.md#obiettivi-recuperati-con-copie-modificate) | Per gli altri 23 ci sono metodi sperimentali, se lo slot contiene i dati necessari. |
| 17 sfide Core di Ubisoft Connect | The Silver Claw e Mixologist | Per le altre 15 consulta i requisiti nel catalogo e verifica i progressi su Ubisoft Connect. |
| 11 achievement di *Mask of Darkness* | Nessuno sblocco del DLC confermato con questi metodi | Per sette ci sono prove sperimentali su slot compatibili. Per gli altri quattro trovi solo indicazioni. |

**Riscontri della community.** Ri-Dearg ha segnalato altri due sblocchi su Steam con l’app web di GitHub Pages, usando solo il metodo `replay`. Ha ottenuto [Ora d’aria](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/3) a gioco completato e [Risorse naturali](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/4) al caricamento, con tutti i lingotti già raccolti. I due riscontri riguardano solo questo metodo su Steam.

**Caricamento su Steam per Windows.** Il gioco ha caricato [una copia di prova per ciascuno dei 29 achievement del gioco base](docs/LOAD_TESTS.md#italiano) e Sargon ha risposto al comando di attacco in tutti i casi. Gli achievement erano già sbloccati su Steam, quindi queste prove non consentono di verificare nuovi sblocchi.

### Quale versione scegliere

Entrambe le app elaborano lo ZIP sul tuo dispositivo e sono disponibili in italiano, inglese, tedesco, spagnolo e francese. Nel browser puoi anche confrontare due istantanee o due ZIP e scaricare il resoconto di una prova. L’app desktop si avvia nella lingua del sistema, se disponibile.

Se Ubisoft Connect ti mostra i titoli in inglese, puoi tenere l’interfaccia in italiano. In **Nomi achievement** scegli **Italiano**, **Inglese** o **Entrambi** per vedere, ad esempio, **Ora d'aria (Time Served)**. Sul desktop trovi il menu sotto **Lingua**. Nel browser compare in **Analizza** accanto al filtro degli obiettivi dopo aver aperto lo ZIP. I nomi delle sfide Core restano in inglese.

**Prima di iniziare**, salva a un albero Wak-Wak e chiudi il gioco. [Trova lo slot e fai il backup](guides/Guida_IT.md#1-trovare-il-salvataggio-e-fare-il-backup), anche se OneDrive sincronizza la cartella Documenti. Copia l’intera cartella `Saves` in un posto sicuro fuori dalla cartella del gioco e da OneDrive. Comprimi in ZIP **un solo slot completo**, per esempio `SaveSlot1`, con `lastSavedFolder.txt` e tutte le sottocartelle `Save_…`.

Per **Una fine dignitosa** seleziona solo questo obiettivo, sia nel browser sia nell’app desktop. Conferma a parte che la missione verrà riportata indietro e le nove insegne verranno rimosse solo sulla copia di prova.

### Nel browser

Le [statistiche sulle visite](docs/TECHNICAL.md#online-visit-statistics) riguardano solo il sito online. GoatCounter riceve un percorso fisso e i dati standard di una richiesta del browser. Lo ZIP, il nome del file, i progressi e le riparazioni scelte restano privati. Il file HTML offline e l’app desktop non contengono il contatore.

[Apri il sito](https://maestromephisto.github.io/tlc-achievement-recovery/) con un browser aggiornato. Per usarlo offline, scarica **TLC-Recovery.html** dalla sezione **Assets** dell’[ultima release](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest) e aprilo nel browser. Basta il file HTML.

1. Apri lo ZIP dello slot. In **Analizza**, usa **Mostra obiettivi** per scegliere il gioco base, il DLC o Ubisoft Connect Core. Se puoi ancora completare l’azione normalmente, prova prima nella partita originale.
2. Controlla la piattaforma. Se hai soddisfatto i requisiti e l’obiettivo manca, scegli **Ancora bloccato**. Per una procedura verificata spunta **Seleziona per riparare** e premi **Rivedi le riparazioni selezionate**. Per una prova sperimentale scegli un solo metodo sulla scheda e premi **Ripara**. Se i dati mancano o sono ambigui, potresti non avere metodi disponibili.
3. In **Ripara**, leggi cosa dovrai fare in gioco e conferma il backup e gli eventuali rischi. Premi **Mostra anteprima**, controlla i **Dettagli tecnici** e scegli **Scarica ZIP di prova**. [Carica la copia e ripristina la partita originale](#prova-e-ripristino).

### App desktop

**Windows a 64 bit** · [Scegli il formato nella sezione Assets](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest). Entrambi i pacchetti includono Python e Tkinter.

| Download | Come si usa |
|---|---|
| **…-Portable.exe** | Salva il file dove preferisci e aprilo con un doppio clic. Non serve installarlo. |
| **…-Setup.msi** | Installa l’app per il tuo account Windows e apri **TLC Achievement Recovery** dal menu Start. Puoi disinstallarla da **Impostazioni → App**. |

I nomi dei file includono la versione. I pacchetti Windows non hanno una firma digitale, quindi Windows potrebbe mostrare un avviso di autore sconosciuto.

**macOS, Linux o Windows con Python** · Estrai [TLC-Recovery-Desktop.zip](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest/download/TLC-Recovery-Desktop.zip) mantenendo la struttura delle cartelle e apri `tlc_recovery_gui.py` con Python 3.11–3.14 e Tkinter.

1. Scegli il file in **ZIP originale**, premi **Analizza salvataggio** e confronta il resoconto con Steam o Ubisoft Connect.
2. Per i sei achievement e le due sfide Core che ho recuperato, apri **Procedure verificate**. Per gli altri 23 achievement del gioco base apri **Prove sperimentali**. Per il DLC apri **DLC · Mask of Darkness**. In entrambe le schede sperimentali scegli un obiettivo in **Achievement** e una sola opzione in **Metodo**, premi **Anteprima** e controlla le modifiche in **Resoconto**.
3. In **ZIP di prova** scegli un nome di file nuovo su un’unità locale che supporti i collegamenti fisici, per esempio un disco NTFS su Windows. Conferma di aver raggiunto l’obiettivo, che risulta ancora bloccato e che hai un backup intatto. Per le prove sperimentali conferma anche di aver compreso i rischi. Premi **Crea ZIP di prova** e segui le istruzioni in **Resoconto**.

### Prova e ripristino

La copia potrebbe far ripartire altri eventi o non caricarsi. Usa un solo dispositivo e lascia Steam e Ubisoft Connect connessi. Non caricare lo slot di prova nel cloud interno di Ubisoft.

1. A gioco chiuso, estrai lo ZIP di prova in una cartella temporanea. Sposta lo slot originale in un posto sicuro fuori da `Saves` e da OneDrive, poi metti al suo posto lo slot di prova.
2. Avvia il gioco e carica lo slot di prova. Se non si carica, passa subito al punto 3. Segui le istruzioni nell’**Anteprima della riparazione** sul sito o nel **Resoconto** dell’app desktop. Controlla l’esito sulla piattaforma.
3. Chiudi il gioco, sposta lo slot di prova fuori da `Saves` e **rimetti al suo posto l’originale senza unire le cartelle**, anche se l’achievement è rimasto bloccato. Confronta `lastSavedFolder.txt` con il file dello stesso slot nel backup fatto subito prima della prova. Verifica che la partita originale si carichi prima di continuare. I progressi fatti sulla copia di prova andranno persi. Per ripetere la prova sullo stesso salvataggio riparti dallo ZIP originale.

**Se hai continuato a giocare sulla partita originale**, salva e chiudi il gioco. Fai un nuovo backup dell’intera cartella `Saves` fuori dalla cartella del gioco e da OneDrive. Conserva anche il precedente. Crea e analizza uno ZIP del solo slot aggiornato.

[Procedura completa di ripristino](guides/Guida_IT.md#4-caricare-il-file-modificato-e-ripristinare-quello-originale) · [Esempi di prove alternative](guides/Guida_IT.md#altri-obiettivi-bloccati)

### Come segnalare il risultato

Mi è utile sapere anche quando una prova fallisce. [Compila il modulo su GitHub](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=01-result.yml) per un obiettivo e una piattaforma alla volta. Indica l’app usata, il metodo, se la copia si è caricata e cosa mostrava la piattaforma prima e dopo. Nel browser, dopo una prova sperimentale, puoi scegliere **Scarica resoconto**. L’invio è volontario. Se vuoi, allega il piccolo JSON dopo averlo controllato. Tieni privati lo ZIP, i confronti completi e i codici dell’account.

[Fai una domanda](https://github.com/MaestroMephisto/tlc-achievement-recovery/discussions/categories/q-a) · [Segnala un bug](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=02-bug.yml) · [Proponi un’idea](https://github.com/MaestroMephisto/tlc-achievement-recovery/discussions/categories/ideas) · [Come contribuire](CONTRIBUTING.md#italiano) · [Codice di condotta](CODE_OF_CONDUCT.md#italiano) · [Sicurezza](SECURITY.md#italiano)

Per approfondire, in inglese trovi [l’esempio dei cristalli](docs/SAVE_INVESTIGATION.md#crystals), [i tentativi falliti e riusciti](docs/SAVE_INVESTIGATION.md#timeline), [le due prove per Ora d’aria](docs/SAVE_INVESTIGATION.md#an-open-case-you-can-test) e [la mappa del codice](docs/SAVE_INVESTIGATION.md#code).

[↑ Torna all’inizio](#tlc-achievement-recovery) · [Documentazione tecnica in inglese](docs/TECHNICAL.md)

---

## How the code works

<a name="command-line"></a>

The [optional Python command line](docs/TECHNICAL.md#command-line) covers the eight established procedures.

A save can say `Ended` while the platform still shows a locked achievement. The tool prepares a temporary copy so the game can process the event again. **Only a player checking the platform can confirm the result.**

1. **Find the active save.** [`openSlot` and `openSnapshot`](web/src/save-archive.ts) read `lastSavedFolder.txt` as text and select `Save_<timestamp>/PopSaveGameSlot…Index0.AlkSave`. The reader checks the lengths in the 1,074-byte header and validates the GZIP stream, then reads UTF-8 JSON after a 21-byte prefix. The browser can compare older snapshots. Edits always target the active one.
2. **Locate the relevant records.** In `GameManager`, the engine reads quests from `QuestSaveDataFrame.m_Data` and global statistics from `GameStatsDataFrame.m_gameStatsSaves`. It matches a quest by GUID or exact internal name, its steps by `m_saveID` and a statistic by the signed `m_hashCodeStatData`. The root, condition, sequence and follow-up actions can each have a different state.
3. **Choose a change.** The [desktop GUI](tlc_recovery_gui.py) calls [`repair_archive`](tlc_achievement_recovery.py) for established repairs or [`apply_trial`](tlc_trials.py) for one experimental method. The [browser](web/src/worker-api.ts) uses [`RecoveryModel.repair`](web/src/recovery.ts) and [`applyTrial`](web/src/trials.ts) respectively. Each experimental preview and write starts from the original active snapshot.
4. **Verify the copy.** Both engines parse the edited JSON again, check it against the intended changes, update the lengths, recompress the save and reopen the new ZIP. They compare every entry’s contents with the source, allowing only the verified replacement of the active save. [File format and validation](docs/TECHNICAL.md#archive-and-save-validation)

The [parity tests](tests/test_trials.py) compare available methods and the resulting JSON for the same input in Python and TypeScript. ZIP compression may differ. These checks cannot confirm a platform unlock.

### Why changing one counter failed

For **All the Time in the World**, the target is 10,000 Time Crystals. I found two separate counters. One is `m_value` on statistic `459411207`. The other is `m_currentCount` on step 1 of `!SpoilOfWar_EarnCrystals`.

| Attempt | What I changed on the copy | What happened in the game |
|---|---|---|
| First | Set the global statistic to 9,999. The quest condition started at zero. | I picked up 121 crystals. The condition reached 121, the statistic stayed at 9,999 and the achievement stayed locked. |
| Second | Set the condition to 9,999 as well and reset follow-up action 4 to `Unavailable`. | I picked up more crystals. The statistic reached 10,000 and the achievement unlocked. |

The current `counter` implementation first requires a fully ended quest and a recorded total of at least 10,000. It sets both counts to 9,999, starts the root, condition and sequence (IDs 0, 1 and 5), and sets actions 2–4 to `Unavailable`. The next pickup gives the game a chance to process the threshold again. [Exact fields and test history](docs/SAVE_INVESTIGATION.md#crystals)

### When replaying an action is enough

| Objective | What I observed | What worked in my playthrough |
|---|---|---|
| The Maneater and Parallel Universe | Both boss deaths were already recorded. | `replayActions` kept the death condition complete and reopened the following actions. Loading the copy was enough. |
| The Silver Claw | Replaying the actions after the crab died completed them locally. The Core challenge stayed locked. | `rearmDeath` and `resetSpawner` restored the encounter. I fought the giant crab again. |
| Mixologist | My save had all three efficiency upgrades. The challenge showed 2/3. Buying only the last upgrade again failed. | `potion` removed the three upgrades from my inventory, reset their level, restocked the Mage’s shop and refunded the cost on the copy. I bought all three again. |
| An Honorable End | Respawning two warriors gave me duplicate insignias. | `honorable` reset the quest, encounters and insignias together. I defeated the Tower of Silence warrior. I have no post-award snapshot to isolate which change mattered. |

### How experimental methods are selected

The [catalog](web/src/objectives.json) lists the candidate records for each experimental method. [Observations](web/src/observations.ts) and [suggestions](web/src/recovery-suggestions.ts) help interpret a save. [`availableTrials` and `applyTrial`](web/src/trials.ts) check the actual quest GUID, step IDs, action names and sequence layout before offering or applying an edit. A missing or ambiguous match can leave no applicable method.

For [**Time Served**](docs/SAVE_INVESTIGATION.md#an-open-case-you-can-test), a completed `!Jailer Death Manager` can support two tests. One reopens the award action (step 2). The other also resets the following action (step 3). Both preserve the Jailer’s recorded death. `Jailer Escape Management` is a different quest. The [`sequence` copy loaded in game](docs/LOAD_TESTS.md#results). I checked the `replay` file separately. [A player reported a Steam unlock with that variant](docs/DIAGNOSTIC_CATALOG.md#community-reports).

## Help investigate a missing award

A failed attempt is useful too. [Fill in the GitHub form](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=01-result.yml) for one objective and platform at a time. Include the app and method, whether the copy loaded and what the platform showed before and after. After an experimental test, click **Download result report** to save a small JSON file containing the objective, method and outcome. Sharing is voluntary. You can review that file and attach it to the issue. Keep the ZIP, full comparison and account identifiers private.

[Ask a question](https://github.com/MaestroMephisto/tlc-achievement-recovery/discussions/categories/q-a) · [Report a bug](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=02-bug.yml) · [Suggest an idea](https://github.com/MaestroMephisto/tlc-achievement-recovery/discussions/categories/ideas) · [Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md)

If you can isolate one action, compare two snapshots of the same slot immediately before and after it. For example, **Deadly Trap** has two steps with the same name. Does one kill on spikes change step 1’s count, candidate statistic `-108326301`, or both? A short, anonymized list of field names, IDs and old and new values would help test that hypothesis.

[How to add a diagnostic](docs/SAVE_INVESTIGATION.md#extend) · [Source map](docs/SAVE_INVESTIGATION.md#code) · [Open questions](docs/INVESTIGATING_OTHER_OBJECTIVES.md) · [Synthetic trial tests](web/tests/trials.test.ts)

## Tests and license

[Build and test instructions](docs/TECHNICAL.md#build-and-verification) · [Python and browser regression tests](tests/web_regression.py) · [Technical documentation](docs/TECHNICAL.md)

Public CI uses generated synthetic saves. The project was also verified locally against 16 minimal real archives. Those archives are private, and the website and release downloads contain only application files, source and documentation.

The [MIT License](LICENSE) covers the project code and authored documentation. This is an independent community project for *Prince of Persia: The Lost Crown*.

The [banner artwork](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2751000/library_hero.jpg), [game logo](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2751000/logo.png) and [client icon](https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/2751000/9d9c5daf542615a34ceb7406819743331bd06965.ico) are Ubisoft assets distributed on [Steam](https://store.steampowered.com/app/2751000/). They are outside the project's MIT license.

The TLC Recovery wordmark uses [PrinceofPersia by Fereydoun Rostam](https://www.dafont.com/princeofpersia.font), an independent typeface inspired by the series. The original font permits free distribution and may not be sold. Cinzel and DM Sans are bundled under the SIL Open Font License. All graphics and fonts are included locally in both the web and offline versions.
