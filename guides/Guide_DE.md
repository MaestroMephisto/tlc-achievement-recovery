# Tool zur Wiederherstellung von Erfolgen auf Steam und Ubisoft Connect (PC)

[English](Guide_EN.md) · [Italiano](Guida_IT.md) · **Deutsch** · [Español](Guide_ES.md) · [Français](Guide_FR.md)

*Prince of Persia: The Lost Crown* · In einem Spieldurchlauf erprobt · Dezember 2026

## Wie diese Anleitung entstand

Ich hatte den Mantikor und den alternativen Sargon schon besiegt. Als ich meine fehlenden Erfolge durchging, standen beide noch auf der Liste. Ich sah mir auch die übrigen Ziele auf Steam und Ubisoft Connect an. Mehrere waren noch gesperrt, teilweise stand der Zähler auf null.

Ich suchte im Internet nach Spielern mit demselben Problem. Ich fand viele [Berichte über ähnliche Fälle](../docs/INVESTIGATING_OTHER_OBJECTIVES.md) und mehrere Programme zur Analyse von Spielständen. Ich wollte das verpasste Ereignis in meinem eigenen Spielstand noch einmal auslösen, ohne von vorn anzufangen. Das ging mit keinem der Programme, die ich gefunden hatte.

Erst dann bat ich ChatGPT, mir bei der Untersuchung meines Spielstands zu helfen. Beide Siege waren noch gespeichert. Ich bearbeitete eine Kopie, damit das Spiel die Aktionen nach den Kämpfen erneut ausführen konnte. Beim Laden der Kopie wurden beide Erfolge freigeschaltet. Ich musste gegen keinen der beiden Bosse erneut kämpfen.

Für andere Ziele musste ich eine Aktion oder einen Kampf wiederholen. Insgesamt konnte ich **sechs Erfolge und zwei Core-Herausforderungen von Ubisoft Connect** nachholen. Nach den Tests stellte ich den ursprünglichen Spielstand wieder her. Ich habe das Programm und den Quellcode veröffentlicht, damit andere es mit ihrem eigenen Spielstand ausprobieren können.

Ich spielte auf einem PC und einem Handheld-PC und übertrug meinen Spielstand über Ubisofts spielinterne Cloud. Ob das eine Rolle gespielt hat, weiß ich nicht.

Nutze diese Verfahren nur für Ziele, deren Voraussetzungen du bereits erfüllt hast. Die acht Verfahren in den Tabellen habe ich selbst im Spiel getestet. Für weitere Fälle gibt es [Tipps zur Fehlersuche auf Englisch](../docs/INVESTIGATING_OTHER_OBJECTIVES.md).

| Erfolg | Im Spiel erprobtes Vorgehen |
|---|---|
| Alle Zeit der Welt | Den abgeschlossenen Zähler bei 9.999 reaktivieren und erneut Zeitkristalle sammeln. |
| Lufttänzer | Den Zähler bei 29 reaktivieren und einen Gegner in der Luft besiegen. |
| Schocksoldat | Den Zähler bei 19 reaktivieren und einen Gegner mit einem Gelegenheitsangriff besiegen. |
| Der Menschenfresser | Die Aktionen nach dem Sieg über den Mantikor erneut auslösen. |
| Paralleluniversum | Die Aktionen nach dem Sieg über den alternativen Sargon erneut auslösen. |
| Ein ehrenvolles Ende | Die abgeschlossene Quest vorübergehend bis zum ersten Verlorenen Krieger zurücksetzen und einen Krieger erneut besiegen. |

| Core-Herausforderung von Ubisoft Connect | Im Spiel erprobtes Vorgehen |
|---|---|
| The Silver Claw | Die Riesenkrabbe erneut erscheinen lassen und den Kampf gewinnen. |
| Mixologist | Die drei bereits gekauften Verbesserungen der Trankwirkung zurückgeben und erneut kaufen. |

**Ladetest.** In der Steam-Version für Windows ließen sich [alle 29 Testkopien für das Hauptspiel](../docs/LOAD_TESTS.md#results) laden. Sargon reagierte jedes Mal auf den Angriffsbefehl. Pro Erfolg wurde eine Methode getestet. Alle Erfolge waren bereits freigeschaltet. Ich konnte also nur das Laden prüfen.

Die Tests beruhen auf einem einzigen Spieldurchlauf am PC. Die Kompatibilität hängt von der Spielversion und dem Aufbau des Spielstands ab. Falls das Programm eine Reparatur ablehnt, behalte das Original.

Der Katalog enthält die 17 öffentlich gelisteten Core-Herausforderungen. Prüfe ihren Fortschritt in Ubisoft Connect. [Core-Abdeckung auf Englisch](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

Probiere für **Warrior Within** zuerst die Athra-Wogen im ursprünglichen Spielstand aus. Du kannst alle zehn nacheinander einsetzen oder [prüfen, welche dir fehlen](#die-fehlende-athra-woge-erkennen).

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

Die Zahl in `lastSavedFolder.txt` entspricht dem Teil nach `Save_` im Namen des Ordners, den das Spiel lädt. Das Änderungsdatum allein reicht zur Auswahl nicht aus.

Verwende für den Test nur ein Gerät. Bleibe bei Steam und Ubisoft Connect angemeldet, um die Freischaltung zu prüfen. Lade den Testspielstand nicht über die Cloud-Funktion von Ubisoft im Spiel hoch.

## 2. Spielstand prüfen und einen Test vorbereiten

Öffne [TLC Achievement Recovery](https://maestromephisto.github.io/tlc-achievement-recovery/) im Browser. Die ZIP-Datei wird lokal verarbeitet und dein Spielstand bleibt auf deinem Gerät.

Für die Offline-Nutzung lade **TLC-Recovery.html** unter **Assets** auf der [Seite der neuesten Version](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest) herunter und öffne die Datei im Browser.

1. Öffne die ZIP-Datei eines Speicherplatzes. Wähle in **Prüfen** unter **Ziele anzeigen** die Kategorie **Steam-Hauptspiel**, **Mask of Darkness (Steam-DLC)** oder **Ubisoft Connect Core**. Prüfe den Status auf der jeweiligen Plattform. Wähle **Noch gesperrt**, falls du die Anforderungen erfüllt hast und die Auszeichnung fehlt.
2. Für ein Verfahren aus den Tabellen aktiviere **Für Reparatur auswählen** und klicke auf **Ausgewählte Reparaturen prüfen**. Ist das Kästchen ausgegraut, prüfe die Voraussetzungen auf der Karte und entferne unvereinbare Auswahlen. Für einen Versuch wähle eine einzelne experimentelle Methode auf der Karte und klicke auf **Reparieren**.

   Wähle **Ein ehrenvolles Ende** einzeln aus. Bestätige unter **Reparieren** gesondert, dass die Quest in der Testkopie zurückgesetzt wird und alle neun Abzeichen entfernt werden.

3. Bestätige unter **Reparieren** die Sicherung und die angezeigten Risiken. Klicke auf **Reparaturvorschau anzeigen**, prüfe die Änderungen unter **Technische Details** und wähle **Test-ZIP herunterladen**.
4. Folge [Abschnitt 4](#4-testspielstand-laden-ergebnis-prüfen-und-original-wiederherstellen), um die Kopie zu laden und das Original wiederherzustellen. Andere Ereignisse könnten sich wiederholen oder das Laden könnte fehlschlagen. Beginne jeden Versuch mit der ursprünglichen ZIP-Datei.

<details>
<summary>Screenshot im Browser · Lufttänzer</summary>

Im Beispielspielstand steht der Zähler auf **37/30**. Wähle **Noch gesperrt** nur, wenn du auf der Plattform geprüft hast, dass der Erfolg noch fehlt.

[![Lufttänzer nach der Prüfung auf der Plattform zur Reparatur ausgewählt](screenshots/analyze-de.png)](screenshots/analyze-de.png)

</details>

Bei passenden Daten decken die Browser- und die Desktop-Anwendung alle 29 Erfolge des Hauptspiels ab. Sechs ZIP-Verfahren waren in meinem Durchlauf erfolgreich. Für die übrigen 23 gibt es experimentelle Methoden.

[Ein Spieler meldete zwei Freischaltungen auf Steam](../docs/DIAGNOSTIC_CATALOG.md#community-reports) mit `replay` in der Web-App. Er erhielt **Gediente Zeit** nach Abschluss des Spiels und **Natürliches Vorkommen** beim Laden, obwohl er bereits alle Barren gesammelt hatte.

Probiere bei **Gediente Zeit** zuerst den Erfolgsschritt allein und danach bei Bedarf die Variante mit den Folgeschritten. Der Kerkermeister bleibt in beiden Fällen besiegt. Wähle im Browser das Ergebnis und klicke auf **Bericht herunterladen**. Der Bericht enthält nur Ziel, Methode und Ergebnis. Halte deinen Spielstand privat.

Öffne nach der Prüfung der ZIP auf dem Desktop **DLC · Mask of Darkness** oder wähle im Browser den DLC aus. Für sieben der elf Erfolge sind bei abgeschlossener Sequenz experimentelle Tests möglich. Die übrigen vier dienen nur der Untersuchung. Ich konnte noch nicht bestätigen, dass sich mit diesen Verfahren DLC-Erfolge freischalten lassen.

In allen meinen Spielständen war Uvishka bereits besiegt und die Quest abgeschlossen. Mir fehlt ein Spielstand von vor dem Kampf zum Vergleich. Ist **Die Toten sterben zweimal** bei dir noch gesperrt, kannst du den unbenannten Schritt nach dem Kampf (Nr. 12) oder am Questende (Nr. 16) erneut auslösen. Ob einer davon den Erfolg vergibt, ist unklar. Prüfe die Vorschau, beginne jeden Test mit der Original-ZIP und stelle danach die Sicherung wieder her.

### Mit der Desktop-Anwendung

Unter Windows x64 kannst du in der [neuesten Version](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest) die portable **EXE** oder das **MSI**-Installationspaket wählen. Beide enthalten Python und Tkinter. Da beide Pakete ohne digitale Signatur ausgeliefert werden, zeigt Windows möglicherweise eine Warnung wegen eines unbekannten Herausgebers an.

Unter macOS oder Linux oder wenn du dein eigenes Python verwenden möchtest, folge der Anleitung für die ZIP-Datei.

Lade [TLC-Recovery-Desktop.zip](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest/download/TLC-Recovery-Desktop.zip) herunter und behalte beim Entpacken die Ordnerstruktur bei. [Desktop-Anwendung starten](../README.md#graphical-interface)

Die Desktop-App übernimmt die Systemsprache, falls sie unterstützt wird. Wenn Ubisoft Connect englische Namen zeigt, kannst du die Oberfläche auf Deutsch lassen. Wähle unter **Erfolgsnamen** zwischen **Deutsch**, **Englisch** und **Beide**. Auf dem Desktop steht die Auswahl unter **Sprache**, im Browser nach dem Öffnen einer ZIP neben dem Kategoriefilter. Die Namen der Core-Herausforderungen bleiben auf Englisch.

1. Wähle unter **Original-ZIP** das Originalarchiv deines Spielstands und klicke auf **Spielstand prüfen**. Prüfe auf der jeweiligen Plattform, ob die Auszeichnung noch gesperrt ist.
2. Für die sechs Erfolge und zwei Core-Herausforderungen aus den Tabellen wählst du dein Ziel unter **Erprobte Verfahren** aus. Wähle **Ein ehrenvolles Ende** einzeln aus und bestätige gesondert, dass die Quest in der Testkopie zurückgesetzt wird und alle neun Abzeichen entfernt werden.
3. Für die übrigen 23 Erfolge des Hauptspiels öffnest du **Experimente**. Für DLC-Erfolge öffnest du **DLC · Mask of Darkness**. Wähle im jeweiligen Tab unter **Erfolg** den Erfolg und unter **Methode** eine einzelne Methode. Klicke auf **Vorschau** und prüfe die Änderungen. Die verfügbaren Methoden hängen von deinem Spielstand ab.
4. Prüfe, ob unter **Test-ZIP** ein neuer Dateiname auf einem lokalen Laufwerk mit Unterstützung für Hardlinks steht (z. B. NTFS unter Windows). Bestätige, dass du die Voraussetzungen erfüllt hast, die Auszeichnung noch gesperrt ist und du eine unveränderte Sicherung hast. Bestätige bei einem Experiment außerdem, dass du das Risiko akzeptierst und die Sicherung danach wiederherstellst. Klicke auf **Test-ZIP erstellen** und befolge die Anweisungen unter **Bericht**.

<details>
<summary>Screenshot der Desktop-App · Lufttänzer</summary>

[![Lufttänzer unter Erprobte Verfahren ausgewählt, darunter der Prüfbericht](screenshots/desktop-de.png)](screenshots/desktop-de.png)

</details>

Im Browser kannst du außerdem Spielstände vergleichen und das Testergebnis als JSON-Datei herunterladen.

### Das Ergebnis verstehen

`Ended` ist ein interner Status. Vergleiche ihn mit der tatsächlichen Liste deiner Erfolge und Herausforderungen. Zur allgemeinen Fortschrittsanzeige kannst du auch den [Save Game Completion Analyzer von GMP / PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/) verwenden.

### Die fehlende Athra-Woge erkennen

Für **Warrior Within** musst du alle zehn Athra-Wogen des Hauptspiels einsetzen. In meinem Spielstand war nur `Focus Anti Air` offen. Das entspricht **Shahbaz’ Spirit**. Vermutlich hatte ich diese Woge noch nie eingesetzt. Ich habe sie an einem Wak-Wak-Baum ausgerüstet und im Spiel eingesetzt. Dadurch wurde der Erfolg im unveränderten Originalspielstand freigeschaltet.

Öffne die [ZIP-Datei deines Spielstands](#1-spielstand-finden-und-sichern) im Browser. Suche unter **Prüfen** auf der Karte **Warrior Within** nach **Nicht erfasste Athra-Wogen**. Manche Namen beginnen mit `Focus`. Setze die aufgeführten Wogen im ursprünglichen Spielstand ein.

- Wenn du gerade eine Woge eingesetzt hast und der Erfolg gesperrt bleibt, speichere und beende das Spiel. Sichere den gesamten Ordner `Saves` erneut außerhalb des Spielordners und von OneDrive. Behalte auch die bisherige Sicherung. Erstelle und prüfe eine **ZIP-Datei nur für den aktualisierten Spielstand**.
- Kann die App deinen Fortschritt nicht lesen, prüfe eine andere Sicherung.
- Gibt es keine offenen Bedingungen und ist der Erfolg trotz Einsatz aller zehn Wogen noch gesperrt? Prüfe, ob der aktive Speicherstand ausgewählt ist. Wähle auf der Erfolgskarte unter **Auszeichnung auf der Plattform** die Option **Noch gesperrt**. Dann siehst du, ob ein [experimenteller Test mit einer Kopie](#2-spielstand-prüfen-und-einen-test-vorbereiten) verfügbar ist.

## 3. Was du im Spiel tun musst

Hier beschreibe ich, was ich in den Testkopien für bereits erfüllte Ziele getan habe. Falls du die Kopie noch vorbereiten musst, lies [Abschnitt 2](#2-spielstand-prüfen-und-einen-test-vorbereiten). [Abschnitt 4](#4-testspielstand-laden-ergebnis-prüfen-und-original-wiederherstellen) erklärt, wie du die Kopie lädst und das Original wiederherstellst. Verwende für weitere Versuche mit demselben Spielstand die ursprüngliche ZIP-Datei. Halte beide Archive privat.

### Zählerbasierte Erfolge

- **Lufttänzer:** Befördere einen schwachen Gegner in die Luft und besiege ihn mit einer Luftkombo. Wiederhole die Aktion bei Bedarf.
- **Schocksoldat:** Pariere einen gelb aufleuchtenden Angriff und besiege den Gegner mit dem folgenden Gelegenheitsangriff.
- **Alle Zeit der Welt:** Sammle erneut Zeitkristalle. Unter Umständen wird der Erfolg erst nach mehreren Kristallen ausgelöst.

Ich habe Lufttänzer und Schocksoldat in derselben Testkopie ausgewählt und beide Erfolge erhalten. Die versteckte Questbedingung hat mit `m_currentCount` einen eigenen Zähler. Die Reparatur setzt ihn auf einen Wert knapp unter der Schwelle zurück und reaktiviert die zugehörigen Schritte.

### Der Menschenfresser und Paralleluniversum

Lade die Testkopie und warte, bis das Spiel fertig geladen hat. Die bereits gespeicherten Siege bleiben erhalten. Die Reparatur stellt die nachfolgenden Aktionen zur erneuten Ausführung bereit. In meinem Durchlauf musste ich die Bosse nicht erneut bekämpfen.

### The Silver Claw (Ubisoft Core)

Reise zum Schnellreisepunkt **Katakomben in den Tiefen**. Gehe nach rechts und anschließend nach oben in den kurzen Gang zur Riesenkrabbe. Brich ihre gepanzerte Schere mit einer Athra-Woge und besiege sie. Ich musste die Krabbe wieder erscheinen lassen und den Kampf erneut gewinnen. [Wegbeschreibung mit Bildern](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### Mixologist (Ubisoft Core)

Verwende diese Reparatur nur, wenn die **Trankwirkung** bereits vollständig verbessert wurde. Die Testkopie setzt die Wirkung auf Stufe null zurück, füllt den Vorrat der Magierin wieder auf und erstattet genau 1.950 Zeitkristalle sowie eine Xerxes-Münze.

Kaufe die drei Verbesserungen bei der Magierin im Zufluchtsort erneut. Als ich nur die letzte Stufe erneut kaufte, blieb mein Fortschritt bei 2/3. Stelle danach das Original wieder her.

### Ein ehrenvolles Ende

Teste diese Reparatur einzeln und nur dann, wenn du alle acht Verlorenen Krieger und ihren General bereits besiegt hast und der Spielstand ihre Abzeichen enthält. Die Testkopie setzt die Quest vorübergehend zurück und entfernt diese neun Abzeichen. Spiele die Geschichte auf dieser Kopie nicht weiter.

1. Lade die Kopie und prüfe, ob der Erfolg ausgelöst wird.
2. Wenn nicht, besiege **einen** der wiederhergestellten Krieger in den Tiefen oder im Turm des Schweigens. Ich habe den Erfolg beim Krieger im Turm freigeschaltet.
3. Stelle anschließend den ursprünglichen Spielstand wieder her.

Das bloße Wiederherstellen der Krieger brachte bei meinem Versuch doppelte Abzeichen. Erst das Zurücksetzen der Quest und das Entfernen der Abzeichen führten zum Erfolg. Die genaue interne Bedingung ist unklar. [Fundorte der Krieger (PowerPyx)](https://www.powerpyx.com/prince-of-persia-the-lost-crown-all-lost-warrior-locations/).

## 4. Testspielstand laden, Ergebnis prüfen und Original wiederherstellen

1. Beende das Spiel und entpacke das erzeugte ZIP in einen temporären Ordner.
2. Verschiebe den aktuellen Slot aus `Saves` an einen sicheren Ort außerhalb von OneDrive. Kopiere den vollständigen Testordner `SaveSlotN` in `Saves`. Vermeide eine Verschachtelung wie `SaveSlot1/SaveSlot1`.
3. Starte das Spiel und lade den Testspielstand. Falls er sich nicht laden lässt, gehe direkt zu Schritt 5. Folge der Anleitung in der **Reparaturvorschau** im Browser oder im **Bericht** der Desktop-App. Einzelheiten zu den erprobten Verfahren findest du in [Abschnitt 3](#3-was-du-im-spiel-tun-musst).
4. Überprüfe den tatsächlichen Erfolg bzw. die Core-Herausforderung auf der jeweiligen Plattform. Core-Herausforderungen findest du bei Ubisoft Connect.
5. Beende das Spiel unabhängig vom Ergebnis. Verschiebe den Testordner aus `Saves`, bevor du den Originalordner zurückkopierst. **Führe die Ordner nie zusammen.** Vergleiche `lastSavedFolder.txt` mit der Datei desselben Speicherplatzes in der Sicherung, die du unmittelbar vor dem Test erstellt hast. Prüfe, ob sich der ursprüngliche Spielstand laden lässt, bevor du weiterspielst oder wieder Spielstände über die Cloud überträgst.

Beim Wiederherstellen des Originals gehen die Fortschritte aus der Testkopie verloren. Erfolge, die auf der Plattform bereits registriert sind, sollten freigeschaltet bleiben.

Du kannst [dein Ergebnis melden](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=01-result.yml), auch wenn der Erfolg gesperrt blieb, oder [eine Frage stellen](https://github.com/MaestroMephisto/tlc-achievement-recovery/discussions/categories/q-a). Halte Spielstände, vollständige Vergleiche und Konto-IDs privat.

## 5. Technische Details

Der Bericht erklärt den Aufbau der Spielstände und die Versuche, auf denen die Reparaturen beruhen. [Untersuchung auf Englisch](../docs/SAVE_INVESTIGATION.md)

Die aktive `.AlkSave`-Datei im erprobten Format besteht aus einem 1.074 Byte langen Header, gefolgt von einem GZIP-Datenstrom. Nach dem Entpacken stehen vor dem JSON 21 Byte. Die Little-Endian-Längen bei Offset 1.058 und 1.066 (je 64 Bit) sowie bei Offset 17 in den entpackten Daten (32 Bit) werden nach der Bearbeitung aktualisiert. GZIP berechnet CRC und Länge im Trailer neu.

| Ziel | Interne Quest | Statistik-Hash |
|---|---|---:|
| Lufttänzer | `!AirDancer_KillNMEInTheAir` | 871282877 |
| Schocksoldat | `!Fearless_DoOpportunityAttacks` | -1031447560 |
| Alle Zeit der Welt | `!SpoilOfWar_EarnCrystals` | 459411207 |
| Warrior Within | `!Silent Quest : Achievmeent WarriorWithin` | — |
| Der Menschenfresser | `!MANTICORE MANAGEMENT` | — |
| Paralleluniversum | `!QUEST1002_Silent_Achievement_CorruptedSargon` | — |

Die Statistiken liegen im GameStats-Frame des GameManager. Quest-Elemente stehen in `m_questElementsFlatList`. Bei Zählerreparaturen verwendet Element 1 `m_currentCount`. Auch bei einer abgeschlossenen Quest kann das Feld `m_currentState` der Quest selbst den Wert `DataNotLoaded` haben. Prüfe das Wurzelelement (ID 0) und die einzelnen Schritte.

Bei Bossen bleibt die abgeschlossene Todesbedingung erhalten. Die Elternsequenz wird wieder geöffnet; die nächste Aktion wird mit `DataNotLoaded` ausstehend und spätere Aktionen bleiben bis zur Ausführung gesperrt. Bei der Krabbe muss auch der gespeicherte Spawn-Zustand zurückgesetzt werden. Bei Mixologist müssen Inventarfortschritt und Händlerbestand übereinstimmen.

Beide Versionen prüfen das rekonstruierte JSON und stellen sicher, dass nur der Inhalt der aktiven `.AlkSave`-Datei im ZIP geändert wurde. Die Desktop-Anwendung vergleicht außerdem den SHA-256-Wert des Eingabearchivs vor und nach der Bearbeitung. Prüfe die Auszeichnung und den wiederhergestellten Spielstand im Spiel. [Code und Hinweise für eigene Untersuchungen auf Englisch](../docs/SAVE_INVESTIGATION.md#extend)

## Quellen und Mitwirkende

- [Save Game Completion Analyzer, GMP / PoPRuns](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) und [Quellcode](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer).
- [PCGamingWiki, Spielstandpfade und Proton](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown).
- [Ubisoft-Hilfe zu fehlenden oder beschädigten Spielständen unter Steam](https://www.ubisoft.com/en-us/help/article/000109503). Die Seite bestätigt diesen Fehler bei Erfolgen nicht.
- [Preise für die Trankverbesserungen](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/).
- [Core-Herausforderungen von Ubisoft Connect](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/).

Dies ist eine unabhängige Community-Anleitung. Das Repository enthält ausschließlich synthetische Testdaten.
