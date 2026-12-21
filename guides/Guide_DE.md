# Prince of Persia: The Lost Crown — Fehlende Erfolge wiederherstellen, ohne neu anzufangen

[English](Guide_EN.md) · [Italiano](Guida_IT.md) · **Deutsch** · [Español](Guide_ES.md) · [Français](Guide_FR.md)

**PC / Steam und Ubisoft Connect · In einem Spieldurchlauf erprobt, Dezember 2026**

## Wofür diese Anleitung gedacht ist

Du hast ein Ziel in The Lost Crown erreicht, aber der Steam-Erfolg oder die Ubisoft-Connect-Herausforderung bleibt gesperrt? Prüfe zuerst, ob dein eigener Spielstand den erforderlichen Fortschritt enthält.

Das Projekt entstand, als ich ChatGPT um Hilfe bei Erfolgen bat, die in meinem Spielstand gesperrt blieben. Mit seiner Hilfe untersuchte ich den Spielstand, erprobte die Schritte im Spiel und veröffentlichte das Werkzeug für andere Spieler.

Ich habe dieselbe Steam-Version auf einem PC und einem Handheld gespielt und meinen Spielstand über Ubisofts spielinterne Cloud übertragen. Ich konnte **sechs Erfolge und zwei Core-Herausforderungen von Ubisoft Connect** nachholen. Für jeden Versuch habe ich eine Kopie meines Spielstands bearbeitet, die Ereignisse im Spiel erneut ausgelöst und danach das Original wiederhergestellt. Welche Rolle die Cloud-Übertragung spielte, bleibt offen.

Die acht Verfahren in den beiden Tabellen habe ich selbst im Spiel getestet. Bei einem anderen Erfolg oder einer anderen Core-Herausforderung helfen die [Diagnoseschritte für weitere Ziele](../docs/INVESTIGATING_OTHER_OBJECTIVES.md) auf Englisch.

| Erfolg | Im Spiel erprobtes Vorgehen |
|---|---|
| All the Time in the World | Den abgeschlossenen Zähler bei 9.999 reaktivieren und erneut Zeitkristalle sammeln. |
| Air Dancer | Den Zähler bei 29 reaktivieren und einen Gegner in der Luft besiegen. |
| Shock Trooper | Den Zähler bei 19 reaktivieren und einen Gegner mit einem Gelegenheitsangriff besiegen. |
| The Maneater | Die Aktionen nach dem Sieg über den Mantikor erneut auslösen. |
| Parallel Universe | Die Aktionen nach dem Sieg über den alternativen Sargon erneut auslösen. |
| An Honorable End | Die abgeschlossene Quest vorübergehend bis zum ersten verschollenen Krieger zurücksetzen und einen Krieger erneut besiegen. |

| Core-Herausforderung von Ubisoft Connect | Im Spiel erprobtes Vorgehen |
|---|---|
| The Silver Claw | Die Riesenkrabbe erneut erscheinen lassen und den Kampf gewinnen. |
| Mixologist | Die drei bereits gekauften Verbesserungen der Trankwirkung zurückgeben und erneut kaufen. |

Die Verfahren wurden in einem PC-Durchlauf manuell erprobt. Die Ausgabe des ursprünglichen Python-Skripts wurde mit den manuell bearbeiteten und im Spiel erfolgreichen Dateien verglichen. Die automatisierten Tests verwenden synthetische Spielstände. Die Kompatibilität hängt von der Spielversion und dem Aufbau des Spielstands ab. Brich ab, wenn das Programm eine Reparatur ablehnt.

Der schreibgeschützte Katalog enthält die 17 öffentlich gelisteten Core-Herausforderungen. Prüfe ihren Fortschritt in Ubisoft Connect. Die beiden Verfahren oben wurden im Spiel erprobt. [Core-Abdeckung auf Englisch](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

## 1. Spielstand finden und sichern

1. Speichere an einem Wak-Wak-Baum, merke dir die Nummer des Spielstands und beende das Spiel vollständig.
2. Drücke unter Windows **Win + R**, füge den folgenden Pfad ein und drücke die **Eingabetaste**.

   ```text
   shell:Personal\My Games\Prince Of Persia The Lost Crown
   ```

   Der Pfad beginnt im aktuellen Ordner **Dokumente**, auch wenn dieser in [OneDrive](https://learn.microsoft.com/sharepoint/redirect-known-folders) liegt. Auf meinem PC war der Spielordner unter `%USERPROFILE%\Documents` nicht zu finden. Falls sich der Ordner nicht öffnet, drücke **Win + R**, gib nur `shell:Personal` ein und öffne dann `My Games` und `Prince Of Persia The Lost Crown`.

3. Dort gibt es meist nur einen Ordner mit der Kennung deines Spielkontos. Sie hat das Format einer GUID mit fünf Gruppen aus Ziffern und Buchstaben von `a` bis `f` nach dem Muster `8-4-4-4-12`. Die Kennung im Beispiel ist frei erfunden.

   ```text
   My Games\Prince Of Persia The Lost Crown\
   └── 01234567-89ab-4cde-8f01-23456789abcd
       └── Saves
           ├── SaveSlot1
           ├── SaveSlot2
           └── SaveSlot3
   ```

4. Öffne den Ordner mit **deiner Kennung** und dann `Saves`. Jeder Ordner `SaveSlot` entspricht einem Speicherplatz im Spiel. Für den dritten wählst du zum Beispiel `SaveSlot3`. Du siehst nur lokal vorhandene Spielstände. Bei mehreren Kennungen prüfe, unter welcher der gerade gespeicherte Spielstand aktualisiert wurde. Behalte alle Ordnernamen bei.
5. Sichere den **gesamten Ordner `Saves`** außerhalb des Spielordners und von OneDrive. Bewahre diese Kopie unverändert auf.
6. Packe **nur den vollständigen Ordner des gewünschten Spielstands** als ZIP. Beim ersten Speicherplatz muss `SaveSlot1` auf der obersten Ebene liegen und `lastSavedFolder.txt` sowie alle Unterordner `Save_…` enthalten. Eine einzelne `.AlkSave`-Datei reicht nicht aus.

   ```text
   SaveSlot1/
       lastSavedFolder.txt
       Save_<timestamp>/
           PopSaveGameSlot1Index0.AlkSave
           ...
   ```

Unter Linux oder auf dem Steam Deck findest du den Windows-Pfad im Proton-Präfix des Spiels (Steam-App-ID 2751000).

Nutze unter Windows die ZIP-Funktion des Explorers, PowerShell 7 oder 7-Zip. `Compress-Archive` unter Windows PowerShell 5.1 kann umgekehrte Schrägstriche in Archivpfade schreiben, die das Programm ablehnt.

Die Zahl in `lastSavedFolder.txt` entspricht dem Teil nach `Save_` im Namen des Ordners, den das Spiel lädt. Das Änderungsdatum allein reicht zur Auswahl nicht aus. Verwende für den Test nur ein Gerät und lade den Testspielstand nicht in die Cloud hoch. Bewahre das Backup separat auf, falls OneDrive oder eine andere Synchronisierung dazwischenfunkt. Für die spätere Prüfung der Auszeichnungen bleiben Steam und Ubisoft Connect angemeldet.

## 2. Spielstand prüfen und einen Offline-Test vorbereiten

Die Website ist offline. Öffne [TLC-Recovery.html](../offline/TLC-Recovery.html) auf GitHub, klicke auf **Download raw file** (↓) und öffne die heruntergeladene Datei im Browser. Hast du das Repository bereits entpackt, öffne `offline/TLC-Recovery.html`. Die ZIP-Datei wird lokal verarbeitet.

1. Öffne die ZIP-Datei eines Speicherplatzes. Wähle unter **Prüfen** das Steam-Hauptspiel und suche den Erfolg. Prüfe ihn in Steam und wähle **Noch gesperrt**, falls du das Ziel bereits erreicht hast.
2. Wähle eine erprobte Reparatur oder einen einzelnen experimentellen Versuch. Bestätige unter **Reparieren** die Sicherung und die angezeigten Risiken. Klicke auf **Reparaturvorschau anzeigen**, prüfe die Änderungen und wähle **Test-ZIP herunterladen**.
3. Folge Abschnitt 4, um die Kopie zu laden und das Original wiederherzustellen. Andere Ereignisse könnten sich wiederholen oder das Laden könnte fehlschlagen. Beginne jeden Versuch mit der ursprünglichen ZIP-Datei.

Bei passenden Daten deckt der Browser alle 29 Erfolge des Hauptspiels ab. Sechs ZIP-Verfahren waren in meinem Durchlauf erfolgreich. Die Änderungen für die übrigen 23 sind experimentell und nur im Browser verfügbar. Probiere bei Warrior Within zuerst die fehlende Athra-Fähigkeit aus.

Probiere bei **Time Served** zuerst den Erfolgsschritt allein und danach bei Bedarf die Variante mit den Folgeschritten. Der Kerkermeister bleibt in beiden Fällen besiegt. Wähle das Ergebnis und klicke auf **Bericht herunterladen**. Der Bericht enthält nur Ziel, Methode und Ergebnis. Halte deinen Spielstand privat.

Ich habe *Mask of Darkness* noch nicht gespielt. Die Verfahren zur Wiederherstellung folgen nach Tests im Spiel. Der Katalog führt die DLC-Erfolge für Untersuchungen in schreibgeschützter Form auf.

In der [grafischen Oberfläche](../README.md#graphical-interface) öffnest du `tlc_recovery_gui.py`, wählst das ZIP und klickst auf **Inspect save**. Für ein Testarchiv wählst du die benötigten Reparaturen aus, bestätigst die bereits erreichten Ziele und klickst auf **Create test ZIP**. Die folgenden Beispiele verwenden die Kommandozeile.

Lege `tlc_achievement_recovery.py` neben das ZIP und nutze Python 3.11–3.14. Das Programm arbeitet offline und verwendet die Python-Standardbibliothek.

```powershell
py -3 tlc_achievement_recovery.py inspect SaveSlot1.zip
```

Unter Linux und macOS verwendest du `python3` statt `py -3`. Die Prüfung liest den Spielstand nur. Dieses Beispiel verwendet synthetische Werte:

```text
Active save: Save_123
Read-only assessment; 'Ended' is an internal state, NOT confirmation of a platform award.
air-dancer           stat=37/30; quest=Ended; condition=Ended; condition count=0
shock-trooper        stat=27/20; quest=Ended; condition=Ended; condition count=0
crystals             stat=10007/10000; quest=Ended; condition=Ended; condition count=0
maneater             quest=Ended
parallel-universe    quest=Ended
honorable-end        quest=Ended
silver-claw          quest=Ended
mixologist           potion efficiency=3/3
Warrior Within: non-ended Athra conditions: Focus Anti Air
```

`Ended` ist ein interner Status. Vergleiche ihn mit der tatsächlichen Liste deiner Erfolge und Herausforderungen. Zur allgemeinen Fortschrittsanzeige kannst du auch den [Save Game Completion Analyzer von GMP / PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/) verwenden.

### Die fehlende Athra-Fähigkeit erkennen

Für **Warrior Within** musst du alle zehn Athra-Fähigkeiten des Hauptspiels einsetzen. In meinem Spielstand war nur `Focus Anti Air` offen. Das entspricht **Shahbaz’ Spirit**. Vermutlich hatte ich diese Fähigkeit noch nie eingesetzt. Ich habe sie an einem Wak-Wak-Baum ausgerüstet und im Spiel eingesetzt. Dadurch wurde der Erfolg im unveränderten Originalspielstand freigeschaltet.

Probiere im ursprünglichen Spielstand zuerst die noch offenen Fähigkeiten aus. Wenn du unsicher bist, setze alle zehn der Reihe nach ein.

## 3. Einen Testspielstand erstellen

Nutze `repair` ausschließlich für Ziele, die du bereits erreicht hast. Gib einen neuen Dateinamen in einem beschreibbaren lokalen Ordner an, dessen Dateisystem Hardlinks unterstützt, etwa NTFS, APFS oder ext4. Das Eingabearchiv wird nur gelesen. Fehlende Voraussetzungen und nicht unterstützte Formate führen zum Abbruch. Bewahre Ein- und Ausgabe privat auf, da beide deine Spieldaten enthalten.

Verwende für jedes Experiment eine unveränderte Sicherung als Ausgangspunkt und einen eigenen Ausgabenamen.

### Zählerbasierte Erfolge

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Air_TEST.zip --fix air-dancer --confirm-earned
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Shock_TEST.zip --fix shock-trooper --confirm-earned
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crystals_TEST.zip --fix crystals --confirm-earned
```

- **Air Dancer:** Befördere einen schwachen Gegner in die Luft und besiege ihn mit einer Luftkombo. Wiederhole die Aktion bei Bedarf.
- **Shock Trooper:** Pariere einen gelb aufleuchtenden Angriff und besiege den Gegner mit dem folgenden Gelegenheitsangriff.
- **All the Time in the World:** Sammle erneut Zeitkristalle. Unter Umständen wird der Erfolg erst nach mehreren Kristallen ausgelöst.

`--fix air-dancer shock-trooper` kombiniert beide Reparaturen. In meinem Durchlauf hat das funktioniert. Die versteckte Questbedingung hat mit `m_currentCount` einen eigenen Zähler. Die Reparatur setzt ihn auf einen Wert knapp unter der Schwelle zurück und reaktiviert die zugehörigen Schritte.

### The Maneater und Parallel Universe

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Bosses_TEST.zip --fix maneater parallel-universe --confirm-earned
```

Lade die Testkopie und warte, bis das Spiel fertig geladen hat. Die bereits gespeicherten Siege bleiben erhalten. Die Reparatur stellt die nachfolgenden Aktionen zur erneuten Ausführung bereit. In meinem Durchlauf musste ich die Bosse nicht erneut bekämpfen.

### The Silver Claw (Ubisoft Core)

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crab_TEST.zip --fix silver-claw --confirm-earned
```

Reise zum Schnellreisepunkt **Katakomben in den Tiefen**. Gehe nach rechts und anschließend nach oben in den kurzen Gang zur Riesenkrabbe. Brich ihren gepanzerten Greifer mit einer Athra-Fähigkeit und besiege sie. Ich musste die Krabbe wieder erscheinen lassen und den Kampf erneut gewinnen. [Wegbeschreibung mit Bildern](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### Mixologist (Ubisoft Core)

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Potions_TEST.zip --fix mixologist --confirm-earned
```

Verwende diese Reparatur nur, wenn die **Trankwirkung** bereits vollständig verbessert wurde. Die Testkopie setzt die Wirkung auf Stufe null zurück, füllt den Vorrat der Händlerin wieder auf und erstattet genau 1.950 Zeitkristalle sowie eine Xerxes-Münze.

Kaufe die drei Verbesserungen bei der Magierin im Zufluchtsort erneut. Als ich nur die letzte Stufe erneut kaufte, blieb mein Fortschritt bei 2/3. Stelle danach das Original wieder her.

### An Honorable End

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip LostWarrior_TEST.zip --fix honorable-end --confirm-earned
```

Verwende diese Reparatur nur, wenn du alle acht verschollenen Krieger und ihren General bereits besiegt hast und der Spielstand ihre Abzeichen enthält. Die Testkopie setzt die Quest vorübergehend zurück und entfernt diese neun Abzeichen. Spiele die Geschichte auf dieser Kopie nicht weiter.

1. Lade die Kopie und prüfe, ob der Erfolg ausgelöst wird.
2. Wenn nicht, besiege **einen** der wiederhergestellten Krieger in den Tiefen oder im Turm des Schweigens. Ich habe den Erfolg beim Krieger im Turm freigeschaltet.
3. Stelle anschließend den ursprünglichen Spielstand wieder her.

Das bloße Wiederherstellen der Krieger brachte bei meinem Versuch doppelte Abzeichen. Erst das Zurücksetzen der Quest und das Entfernen der Abzeichen führten zum Erfolg. Die genaue interne Bedingung ist unklar. [Fundorte der Krieger (PowerPyx)](https://www.powerpyx.com/prince-of-persia-the-lost-crown-all-lost-warrior-locations/).

## 4. Testspielstand laden, Ergebnis prüfen und Original wiederherstellen

1. Beende das Spiel und entpacke das erzeugte ZIP in einen temporären Ordner.
2. Verschiebe oder benenne deinen aktuellen Slot um und bewahre ihn sicher auf. Kopiere den vollständigen Testordner `SaveSlotN` in `Saves`. Vermeide eine Verschachtelung wie `SaveSlot1/SaveSlot1`.
3. Starte das Spiel mit angemeldetem Steam und Ubisoft Connect. Lade den Slot und führe die zur Reparatur passende Aktion aus.
4. Überprüfe den tatsächlichen Erfolg bzw. die Core-Herausforderung auf der jeweiligen Plattform. Core-Herausforderungen findest du bei Ubisoft Connect.
5. Beende das Spiel vollständig. Entferne den Testslot und stelle den gesicherten Originalslot wieder her. Prüfe, ob dieser geladen werden kann, bevor du regulär weiterspielst oder Cloud-Übertragungen fortsetzt.

Stelle das Original sofort wieder her, wenn das Spiel den Testslot nicht lädt oder die Auszeichnung ausbleibt.

## 5. Technische Details

Der Bericht erklärt den Aufbau der Spielstände und die Versuche, auf denen die Reparaturen beruhen. [Untersuchung auf Englisch](../docs/SAVE_INVESTIGATION.md)

Die aktive `.AlkSave`-Datei im erprobten Format besteht aus einem 1.074 Byte langen Header, gefolgt von einem GZIP-Datenstrom. Nach dem Entpacken stehen vor dem JSON 21 Byte. Die Little-Endian-Längen bei Offset 1.058 und 1.066 (je 64 Bit) sowie bei Offset 17 in den entpackten Daten (32 Bit) werden nach der Bearbeitung aktualisiert. GZIP berechnet CRC und Länge im Trailer neu.

| Ziel | Interne Quest | Statistik-Hash |
|---|---|---:|
| Air Dancer | `!AirDancer_KillNMEInTheAir` | 871282877 |
| Shock Trooper | `!Fearless_DoOpportunityAttacks` | -1031447560 |
| All the Time in the World | `!SpoilOfWar_EarnCrystals` | 459411207 |
| Warrior Within | `!Silent Quest : Achievmeent WarriorWithin` | — |
| The Maneater | `!MANTICORE MANAGEMENT` | — |
| Parallel Universe | `!QUEST1002_Silent_Achievement_CorruptedSargon` | — |

Die Statistiken liegen im GameStats-Frame des GameManager. Quest-Elemente stehen in `m_questElementsFlatList`. Bei Zählerreparaturen verwendet Element 1 `m_currentCount`. Der äußere Queststatus `DataNotLoaded` bleibt dabei üblicherweise erhalten.

Bei Bossen bleibt die abgeschlossene Todesbedingung erhalten. Die Elternsequenz wird wieder geöffnet; die nächste Aktion wird mit `DataNotLoaded` ausstehend und spätere Aktionen bleiben bis zur Ausführung gesperrt. Bei der Krabbe muss auch der gespeicherte Spawn-Zustand zurückgesetzt werden. Bei Mixologist müssen Inventarfortschritt und Händlerbestand übereinstimmen.

Das Programm prüft das rekonstruierte JSON, verifiziert das ZIP und stellt sicher, dass nur die aktive `.AlkSave`-Datei verändert wurde. Vor der Ausgabe unter dem neuen Namen vergleicht es den SHA-256-Wert des Eingabearchivs. Prüfe das Ergebnis und den wiederhergestellten Spielstand im Spiel.

## Quellen und Mitwirkende

- [Save Game Completion Analyzer, GMP / PoPRuns](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) und [Quellcode](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer).
- [PCGamingWiki, Spielstandpfade und Proton](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown).
- [Ubisoft-Hilfe zu fehlenden oder beschädigten Spielständen unter Steam](https://www.ubisoft.com/en-us/help/article/000109503). Die Seite bestätigt diesen Fehler bei Erfolgen nicht.
- [Preise für die Trankverbesserungen](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/).
- [Core-Herausforderungen von Ubisoft Connect](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/).

Dies ist eine unabhängige Community-Anleitung. Das Repository enthält ausschließlich synthetische Testdaten.
