# TLC Achievement Recovery

Created by [MaestroMephisto](https://github.com/MaestroMephisto) for the *Prince of Persia: The Lost Crown* community.

Experimental save recovery for already-earned achievements and Ubisoft Connect Core challenges in *Prince of Persia: The Lost Crown*. The tool prepares a disposable copy of a PC save so the game can replay an event or let you perform the final action again.

[English](guides/Guide_EN.md) · [Italiano](guides/Guida_IT.md) · [Deutsch](guides/Guide_DE.md) · [Español](guides/Guide_ES.md) · [Français](guides/Guide_FR.md)

**[Open the web app](https://maestromephisto.github.io/tlc-achievement-recovery/)** · **[Get the offline app](offline/TLC-Recovery.html)** · [Desktop app](#graphical-interface) · [How the code works](#how-the-code-works) · [Help investigate](#help-investigate-a-missing-award) · [Italiano](#italiano) · [Releases](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases) · [Changelog](CHANGELOG.md)

[Open the tool](https://maestromephisto.github.io/tlc-achievement-recovery/) to process a save locally in your browser. For offline use, visit the [HTML file page](offline/TLC-Recovery.html), click **Download raw file** (↓), then open the downloaded file in your browser. You can also [download the repository ZIP](https://github.com/MaestroMephisto/tlc-achievement-recovery/archive/refs/heads/main.zip), extract it and open `offline/TLC-Recovery.html`. Neither option requires installing software.

## Why I built this

I’d already beaten the Manticore and the alternate Sargon. Both achievements were still locked, and some of my other counters showed zero. I searched online and found [many players reporting similar problems](docs/INVESTIGATING_OTHER_OBJECTIVES.md#cases-to-investigate). I found several tools for looking at saves, but none I could use to try the missed events again in my own playthrough.

That’s when I asked ChatGPT to help me read the save. Both victories were still there. I edited a copy to let the game run the actions after each fight again. Both achievements unlocked as soon as I loaded it. I published the code so other players could try this on their own saves and help figure out the cases I couldn’t test.

I recovered **six achievements and two Ubisoft Connect Core challenges** using edited copies. I unlocked Warrior Within through normal play on my original save. I transferred my save between devices through Ubisoft’s in-game cloud and still don’t know whether that contributed to the problem.

| What you can try | Worked in my game | Other cases |
|---|---|---|
| 29 base-game Steam achievements | Six ZIP repairs | Both apps offer experimental methods for the other 23 when the required records are present. |
| 17 Ubisoft Connect Core challenges | The Silver Claw and Mixologist | Check the other 15 in Ubisoft Connect. The catalog lists their requirements. |
| 11 *Mask of Darkness* achievements | None verified in game | Experimental tests for seven when the completed sequence is present. The other four are for investigation only. |

[Coverage and experimental methods](docs/DIAGNOSTIC_CATALOG.md) · [Full investigation](docs/SAVE_INVESTIGATION.md) · [Indagine tecnica in italiano](docs/INDAGINE_SALVATAGGI.md)

## Choose an interface

| Interface | What you can do | What you need |
|---|---|---|
| [Desktop GUI in the project ZIP](https://github.com/MaestroMephisto/tlc-achievement-recovery/archive/refs/heads/main.zip) | Inspect the active save, use the eight established procedures or preview and try an experimental method. | Python 3.11–3.14 with Tkinter |
| [Browser app](https://maestromephisto.github.io/tlc-achievement-recovery/) | Inspect snapshots, compare saves and generate test ZIPs, including experimental methods for the base game and seven Mask of Darkness achievements. | A current browser |

Both interfaces work locally. The game and the platform clients handle the award. The tool has no account login or upload function. Keep all save archives private.

## Web application

[Open the site](https://maestromephisto.github.io/tlc-achievement-recovery/) or launch `offline/TLC-Recovery.html` in a current browser. The app works in English, Italian, French, German and Spanish. You can give another player just the HTML file.

1. Quit the game, [find your save](guides/Guide_EN.md#1-find-your-save-and-make-a-backup), back up your entire `Saves` folder and ZIP one complete slot.
2. Open the ZIP. **Analyze** reads the active snapshot and shows saved progress for each supported objective, alongside research observations where available. Choose the base game, DLC or Ubisoft Connect Core under **Show objectives**.
3. Check each award on its platform and mark it **Still locked** in Analyze. For an established procedure, tick **Select for repair** and click **Review selected repairs**. For an experiment, choose a single method on the card and click **Repair**. If an event remains open, try completing it normally first. Missing or ambiguous records can prevent an edit.
4. Review the selected objectives in **Repair**. The app shows the next in-game action for each repair.
5. Click **Preview repair**, check **Technical details** and download a separate test ZIP. After checking the award, close the game and move the test slot out of `Saves` before restoring the original. Never merge the folders. The [full guide](guides/Guide_EN.md#4-install-the-test-verify-then-restore) has more details.
6. If needed, choose another method from the **original ZIP**. An experiment may repeat other quest events or fail to load. After a trial you can download a small JSON result and [report what happened](docs/INVESTIGATING_OTHER_OBJECTIVES.md). Keep your saves private.

## Graphical interface

After **Inspect save**, open **DLC · Mask of Darkness** for the eleven DLC achievements. [Evidence and limitations](docs/DIAGNOSTIC_CATALOG.md#mask-of-darkness)

The desktop app starts in your system language if supported. In a non-English interface, use **Achievement names** to display the local Steam title, the English title or both. This helps if Ubisoft Connect shows English names. In the desktop app look under the language selector. In the browser look next to the category filter after opening a ZIP. Core challenge names stay in English.

[Download the full project ZIP](https://github.com/MaestroMephisto/tlc-achievement-recovery/archive/refs/heads/main.zip) and extract it. Open `tlc_recovery_gui.py` with Python 3.11–3.14 and Tkinter in the extracted folder. Keep the directory structure intact. Keep all Python modules and the desktop and web resource folders together. The older v0.2.0 desktop release has only the eight established procedures. [Launch and setup help](docs/TECHNICAL.md#desktop-setup)

1. Close the game, [back up the entire `Saves` folder](guides/Guide_EN.md#1-find-your-save-and-make-a-backup) and ZIP one complete slot.
2. Select **Source ZIP** and click **Inspect save**. Compare the report with your Steam or Ubisoft Connect account.
3. Use **Repairs to replay** for the six base achievements and two Core challenges I recovered. For the other 23 base achievements, open **Experimental**. For the DLC, open **DLC · Mask of Darkness**. In either experimental tab, select an **Achievement** and a **Method**, then click **Preview**. Read the changes under **Report**. A slot can offer different methods or none at all.
4. Choose a new filename under **Test ZIP** on a local drive that supports hard links. Confirm the requirements and backup. For an experimental method, also acknowledge the risks. Click **Create test ZIP**.
5. Follow **Report** and the [installation and restoration steps](guides/Guide_EN.md#4-install-the-test-verify-then-restore). After testing, close the game and move the test slot out of `Saves` before restoring the original, even if the award stays locked. Start each alternative from your original ZIP. Snapshot comparison and downloadable trial reports are available in the browser.

<a name="command-line"></a>

The [optional Python command line](docs/TECHNICAL.md#command-line) covers the eight established procedures.

## How the code works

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

For [**Time Served**](docs/SAVE_INVESTIGATION.md#an-open-case-you-can-test), a completed `!Jailer Death Manager` can support two tests. One reopens the award action (step 2). The other also resets the following action (step 3). Both preserve the Jailer’s recorded death. `Jailer Escape Management` is a different quest. I’ve verified the ZIP structure, but I still need an in-game result from a player with the missing achievement.

## Help investigate a missing award

A failed attempt is useful too. Use the [short report template](docs/INVESTIGATING_OTHER_OBJECTIVES.md#what-to-report) to [open a GitHub issue](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new). Include what you tried, whether the copy loaded and what each platform showed before and after. After an experimental test, click **Download result report** to save a small JSON file containing the objective, method and outcome. You can attach that file to the issue. Keep the ZIP, full comparison and account identifiers private.

If you can isolate one action, compare two snapshots of the same slot immediately before and after it. For example, **Deadly Trap** has two steps with the same name. Does one kill on spikes change step 1’s count, candidate statistic `-108326301`, or both? A short, anonymized list of field names, IDs and old and new values would help test that hypothesis.

[How to add a diagnostic](docs/SAVE_INVESTIGATION.md#extend) · [Source map](docs/SAVE_INVESTIGATION.md#code) · [Open questions](docs/INVESTIGATING_OTHER_OBJECTIVES.md) · [Synthetic trial tests](web/tests/trials.test.ts)

## Italiano

Avevo già sconfitto la Manticora e Sargon alternativo, ma i due achievement erano ancora bloccati. Cercando online ho trovato molti giocatori nella stessa situazione e diversi strumenti per esaminare i salvataggi. Nessuno di quelli che ho trovato mi permetteva di riprovare l’evento nella mia partita. Solo allora ho chiesto aiuto a ChatGPT per leggere il salvataggio.

Le due vittorie erano ancora registrate. Ho modificato una copia per riattivare le azioni successive agli scontri e ho ottenuto entrambi gli achievement al caricamento. In tutto ho recuperato **sei achievement e due sfide Core**. Non so se i trasferimenti tramite il cloud di Ubisoft abbiano contribuito al problema.

[Apri il sito](https://maestromephisto.github.io/tlc-achievement-recovery/) per elaborare lo ZIP sul tuo dispositivo. Se preferisci lavorare offline, apri [TLC-Recovery.html](offline/TLC-Recovery.html), premi **Download raw file** (↓) e apri il file scaricato nel browser. In alternativa c’è l’[applicazione desktop](#graphical-interface). Segui la [guida italiana](guides/Guida_IT.md) per trovare lo slot, fare il backup e ripristinarlo dopo ogni prova.

L’app desktop parte nella lingua del sistema, se disponibile. Se Ubisoft Connect ti mostra gli achievement in inglese, puoi tenere l’interfaccia in italiano. In **Nomi achievement** scegli **Italiano**, **Inglese** o **Entrambi** per vedere, ad esempio, **Ora d'aria (Time Served)**. Sul desktop trovi il menu sotto **Lingua**. Nel browser apri lo ZIP e cerca il menu accanto al filtro degli obiettivi in **Analizza**. I nomi delle sfide Core restano in inglese.

Per gli 11 achievement del DLC apri **DLC · Mask of Darkness** sul desktop o seleziona il DLC in **Analizza** nel browser. Sette hanno prove sperimentali su slot compatibili. Nessuna è verificata in gioco.

Se il salvataggio contiene i dati necessari, entrambe le versioni permettono di provare a recuperare tutti i 29 achievement del gioco base. Per i sei achievement e le due sfide Core che ho recuperato nella mia partita, sul desktop usa **Procedure verificate**. Per gli altri 23 achievement del gioco base fai clic su **Analizza salvataggio**, apri **Prove sperimentali** e scegli l’achievement e il metodo da provare. Questi metodi non sono ancora verificati in gioco.

### Come funziona il recupero

Per i cristalli, la statistica globale `459411207` e la condizione 1 della missione `!SpoilOfWar_EarnCrystals` tengono due conteggi distinti. Avevo impostato solo il primo a 9.999. Dopo aver raccolto 121 cristalli, il secondo segnava 121 e il primo era ancora fermo. Ho ottenuto l’achievement quando ho portato anche il secondo a 9.999, ho riportato l’azione 4 a `Unavailable` e ho raccolto altri cristalli.

Nell’[indagine tecnica in italiano](docs/INDAGINE_SALVATAGGI.md) trovi [i campi modificati](docs/INDAGINE_SALVATAGGI.md#crystals), [i tentativi falliti e riusciti](docs/INDAGINE_SALVATAGGI.md#timeline), [le due prove per Time Served](docs/INDAGINE_SALVATAGGI.md#un-caso-ancora-aperto-da-verificare) e la [mappa del codice](docs/INDAGINE_SALVATAGGI.md#code). Se hai un altro obiettivo bloccato, puoi [segnalare una prova](guides/Guida_IT.md#altri-obiettivi-bloccati) oppure [confrontare due salvataggi prima e dopo una singola azione](docs/INDAGINE_SALVATAGGI.md#extend). Bastano i campi che cambiano e l’esito sulla piattaforma. Tieni privati il salvataggio e gli identificativi dell’account.

## Tests and license

[Build and test instructions](docs/TECHNICAL.md#build-and-verification) · [Python and browser regression tests](tests/web_regression.py) · [Technical documentation](docs/TECHNICAL.md)

Public CI uses generated synthetic saves. The project was also verified locally against 16 minimal real archives. Those archives are private, and the website and release downloads contain only application files, source and documentation.

The [MIT License](LICENSE) covers the project code and authored documentation. This is an independent community project for *Prince of Persia: The Lost Crown*.

The [banner artwork](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2751000/library_hero.jpg), [game logo](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2751000/logo.png) and [client icon](https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/2751000/9d9c5daf542615a34ceb7406819743331bd06965.ico) are Ubisoft assets distributed on [Steam](https://store.steampowered.com/app/2751000/). They are outside the project's MIT license.

The TLC Recovery wordmark uses [PrinceofPersia by Fereydoun Rostam](https://www.dafont.com/princeofpersia.font), an independent typeface inspired by the series. The original font permits free distribution and may not be sold. Cinzel and DM Sans are bundled under the SIL Open Font License. All graphics and fonts are included locally in both the web and offline versions.
