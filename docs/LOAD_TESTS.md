# Base-game save loading tests · Prove di caricamento del gioco base

*Prince of Persia: The Lost Crown* · Steam for Windows · Build 17528300 · [TLC Achievement Recovery v0.3.1](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/tag/v0.3.1) · 2026-12-21

[English](#english) · [Italiano](#italiano) · [Results by achievement / Risultati per achievement](#results)

## English

**All 29 copies loaded and Sargon responded to an attack command.** Each copy tested one method for a different base-game achievement. All 29 achievements were already unlocked on Steam, so these tests could not establish whether the methods unlock them. The [two community unlock reports](DIAGNOSTIC_CATALOG.md#community-reports) came from separate tests. The table below describes my checks only.

The tests used two saves from one playthrough. The first seven copies covered the six established procedures and **Warrior Within** in the Lower City. The next 22 started in the Haven. We restarted the game for each copy and checked that Sargon appeared in the expected area. The count excludes DLC achievements and Ubisoft Connect Core challenges. It does not cover combined edits, later quest progression or other game builds.

The desktop and browser engines produced identical edited JSON for **55 achievement and method combinations**. Each test ZIP changed only the active `.AlkSave` file. The last column lists the 26 combinations that passed file checks without an in-game test. A dash means there was no additional variant in this test set.

**Two observations during loading**

- The Moon Gatherer side quest banner appeared when loading the copy for **The True Moon**.
- During the **Written in the Sand** test, the game created an autosave in the test slot. In that snapshot, step 30 (`Achievement`) had gone from `DataNotLoaded` to `Ended`. All 223 quest records matched the original when compared by GUID. The game also updated two global files in `SaveSlot0`. Keep a [backup of the entire Saves folder](../guides/Guide_EN.md#1-find-your-save-and-make-a-backup).

## Italiano

**Tutte le 29 copie si sono caricate e Sargon ha risposto al comando di attacco.** Abbiamo provato un metodo per ciascun achievement del gioco base, usando una copia separata ogni volta. Su Steam tutti e 29 erano già sbloccati, quindi queste prove non consentono di verificare lo sblocco. I [due sblocchi segnalati dalla community](DIAGNOSTIC_CATALOG.md#community-reports) riguardano prove separate. La tabella riporta solo le mie verifiche.

Le prove hanno usato due salvataggi della stessa partita. Le prime sette copie riguardavano le sei procedure consolidate e **Spirito guerriero** nella Città bassa. Le altre 22 partivano dal Rifugio. Per ogni copia abbiamo riavviato il gioco e verificato che Sargon comparisse nell’area prevista. Sono esclusi gli achievement del DLC e le sfide Core di Ubisoft Connect. Queste prove non coprono le modifiche combinate, il proseguimento delle missioni o altre versioni del gioco.

Per **55 combinazioni di achievement e metodo**, le versioni desktop e web hanno prodotto lo stesso JSON modificato. In ogni ZIP di prova è cambiato solo il file `.AlkSave` attivo. L’ultima colonna elenca le 26 combinazioni verificate soltanto sui file. Il trattino indica che per quell’obiettivo non sono state esaminate altre varianti.

**Due osservazioni durante il caricamento**

- Per **La luna vera** è comparso il banner della missione secondaria *Il Cercaluna*.
- Per **Scritto nella sabbia** il gioco ha creato un autosalvataggio nello slot di prova. Lo stato del passaggio 30 (`Achievement`) è cambiato da `DataNotLoaded` a `Ended`. Il confronto per GUID ha confermato che i dati di tutte le 223 missioni coincidevano con quelli originali. Il gioco ha aggiornato anche due file globali in `SaveSlot0`. Conserva un [backup dell’intera cartella Saves](../guides/Guida_IT.md#1-trovare-il-salvataggio-e-fare-il-backup).

<a name="results"></a>

## Results by achievement · Risultati per achievement

| English | Italiano | Loaded in game · Caricato in gioco | File checks only · Solo file |
|---|---|---|---|
| A Warrior's End | La fine di un guerriero | `sequence` | `replay` |
| Air Dancer | Danza in aria | `standard` | — |
| All the Time in the World | Tutto il tempo del mondo | `standard` | — |
| An Honorable End | Una fine dignitosa | `standard` | — |
| Betrayal | Tradimento | `recheck` | `replay` |
| Blessing of Shamshir | Benedizione di Shamshir | `recheck` | `refresh`, `replay` |
| Charitable Soul | Benefattore | `recheck` | `replay` |
| Cyra's Last Hope | Ultima speranza di Cyra | `visit` | `replay` |
| Deadly Trap | Trappola mortale | `counter` | `condition`, `replay` |
| Elixir of Gods | Elisir degli dei | `recheck` | `replay` |
| Fists & Arrows | Pugni e frecce | `sequence` | `replay` |
| Glory of Faravahar | Gloria di Faravahar | `recheck` | `replay` |
| King of Kings | Re dei re | `sequence` | `replay` |
| Natural Resources | Risorse naturali | `counter` | `condition`, `replay` |
| Parallel Universe | Universo parallelo | `standard` | — |
| Shock Trooper | Soldato d'assalto | `standard` | — |
| Snake in the Sand | Serpe nella sabbia | `sequence` | `replay` |
| Spectre of the Seas | Spettro dei mari | `visit` | `replay` |
| The End of Time | La fine dei tempi | `sequence` | `replay` |
| The Forest Trespasser | La foresta insidiosa | `sequence` | `replay` |
| The Maneater | Il Divoratore | `standard` | — |
| The Storm Master | Maestro delle tempeste | `sequence` | `replay` |
| The True Moon | La luna vera | `sequence` | `replay` |
| The White Lion | Il Leone bianco | `sequence` | `replay` |
| Time Served | Ora d'aria | `sequence` | `replay` |
| Tools of a Prophet | Sete di conoscenza | `recheck` | `replay` |
| Tree of Life | Albero della vita | `recheck` | `replay` |
| Warrior Within | Spirito guerriero | `surge` | `replay` |
| Written in the Sand | Scritto nella sabbia | `sequence` | `replay` |

## Method key · Legenda dei metodi

| Method | English | Italiano |
|---|---|---|
| `standard` | Established procedure specific to that achievement | Procedura consolidata per il singolo achievement |
| `sequence` | Replay the award action and its follow-up steps | Ripetere l’azione del premio e i passaggi successivi |
| `recheck` | Reopen the conditions for the game to check | Riattivare la verifica delle condizioni |
| `visit` | Reopen the visit condition | Riattivare la condizione di visita |
| `counter` | Set both the quest count and the candidate statistic to four | Portare a quattro sia il contatore della missione sia la statistica candidata |
| `surge` | Reopen only Shahbaz’ Spirit | Riattivare solo Spirito di Shahbaz |
| `replay` | Replay only the award or statistics action | Ripetere solo l’azione del premio o della statistica |
| `condition` | Set only the quest count to four | Portare a quattro solo il contatore della missione |
| `refresh` | Reload pending checks and preserve their counts | Ricaricare le verifiche in sospeso mantenendo i conteggi |

[Report a platform result](../README.md#help-investigate-a-missing-award) · [Segnala l’esito sulla piattaforma](../README.md#come-segnalare-il-risultato)
