# Prince of Persia: The Lost Crown — Recuperar logros pendientes sin empezar de nuevo

[English](Guide_EN.md) · [Italiano](Guida_IT.md) · [Deutsch](Guide_DE.md) · **Español** · [Français](Guide_FR.md)

**PC / Steam y Ubisoft Connect · Probado en una partida, diciembre de 2026**

## Para qué sirve esta guía

¿Has cumplido un objetivo en The Lost Crown pero el logro de Steam o el desafío de Ubisoft Connect sigue bloqueado? Comprueba primero si tu propia partida ya contiene el progreso requerido.

El proyecto nació cuando pedí ayuda a ChatGPT con unos logros que seguían bloqueados en mi partida. Con su ayuda analicé el guardado, probé los pasos en el juego y publiqué la herramienta para que otros jugadores pudieran usarlos con sus propias partidas.

Jugué con la misma copia de Steam en un PC y un dispositivo portátil y transferí la partida mediante la nube del juego de Ubisoft. Recuperé **seis logros y dos desafíos Core de Ubisoft Connect**. En cada prueba modifiqué una copia temporal de la partida, volví a activar los eventos en el juego y después restauré el original. Desconozco qué papel tuvieron las transferencias por la nube.

Probé en mi partida los ocho procedimientos de las dos tablas siguientes. Para cualquier otro logro o desafío Core, consulta los [pasos de diagnóstico para otros objetivos](../docs/INVESTIGATING_OTHER_OBJECTIVES.md) en inglés.

| Logro | Método probado en el juego |
|---|---|
| All the Time in the World | Reactivar el contador en 9.999 y volver a recoger cristales del tiempo. |
| Air Dancer | Reactivar el contador en 29 y derrotar a un enemigo en el aire. |
| Shock Trooper | Reactivar el contador en 19 y derrotar a un enemigo con un ataque de oportunidad. |
| The Maneater | Repetir las acciones posteriores a la derrota de la mantícora. |
| Parallel Universe | Repetir las acciones posteriores a la derrota del Sargon alternativo. |
| An Honorable End | Retroceder temporalmente la misión completada a la fase del primer guerrero perdido y volver a derrotar a uno. |

| Desafío Core de Ubisoft Connect | Método probado en el juego |
|---|---|
| The Silver Claw | Hacer reaparecer el cangrejo gigante y derrotarlo de nuevo. |
| Mixologist | Devolver las tres mejoras ya compradas para la eficacia de las pociones y volver a comprarlas. |

Los procedimientos se probaron manualmente en una partida de PC. El resultado del script Python original se comparó con los archivos modificados manualmente que funcionaron en el juego. Las pruebas automatizadas usan partidas sintéticas. La compatibilidad depende de la versión del juego y del formato del archivo. Si el programa rechaza una reparación, conserva el original.

El catálogo de solo lectura incluye los 17 desafíos Core del índice público. Comprueba su progreso en Ubisoft Connect. Los dos procedimientos anteriores se probaron en el juego. [Cobertura Core en inglés](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

## 1. Localiza la partida y haz una copia de seguridad

1. Guarda en un árbol Wak-Wak, anota el número de la ranura y cierra el juego por completo.
2. En Windows, pulsa **Win + R**, pega la ruta siguiente y pulsa **Intro**.

   ```text
   shell:Personal\My Games\Prince Of Persia The Lost Crown
   ```

   La ruta parte de tu carpeta **Documentos** actual, aunque esté en [OneDrive](https://learn.microsoft.com/sharepoint/redirect-known-folders). En mi PC la ruta fija `%USERPROFILE%\Documents` no llevaba a la carpeta del juego. Si no se abre, pulsa **Win + R**, escribe solo `shell:Personal` y luego abre `My Games` y `Prince Of Persia The Lost Crown`.

3. Normalmente verás una sola carpeta cuyo nombre identifica tu cuenta de juego. Tiene el formato de un GUID, con cinco grupos de cifras y letras de la `a` a la `f` que siguen el patrón `8-4-4-4-12`. El código de este ejemplo es ficticio.

   ```text
   My Games\Prince Of Persia The Lost Crown\
   └── 01234567-89ab-4cde-8f01-23456789abcd
       └── Saves
           ├── SaveSlot1
           ├── SaveSlot2
           └── SaveSlot3
   ```

4. Abre la carpeta con **tu código** y entra en `Saves`. Cada carpeta `SaveSlot` corresponde a una ranura del juego. Por ejemplo, para la tercera elige `SaveSlot3`. Solo verás las partidas guardadas en el PC. Si hay varios códigos, comprueba en cuál se ha actualizado la ranura que acabas de guardar. Conserva los nombres de las carpetas.
5. Copia **toda la carpeta `Saves`** en un lugar seguro fuera de la carpeta del juego y de OneDrive. Mantén intacta esta copia de seguridad.
6. Comprime en un ZIP **solo la carpeta completa de la ranura que quieras probar**. Para la primera ranura, el ZIP debe contener `SaveSlot1` en la raíz y, dentro, `lastSavedFolder.txt` y todas las subcarpetas `Save_…`. Un solo archivo `.AlkSave` no basta.

   ```text
   SaveSlot1/
       lastSavedFolder.txt
       Save_<timestamp>/
           PopSaveGameSlot1Index0.AlkSave
           ...
   ```

En Linux o Steam Deck, la ruta de Windows se encuentra en el prefijo de Proton del juego (ID de Steam 2751000).

En Windows, usa la opción de compresión ZIP del Explorador de archivos, PowerShell 7 o 7-Zip. `Compress-Archive` en Windows PowerShell 5.1 puede escribir barras invertidas en las rutas del ZIP, que el programa rechaza.

El número de `lastSavedFolder.txt` coincide con el que aparece después de `Save_` en el nombre de la carpeta que carga el juego. La fecha de modificación del archivo por sí sola no basta para identificarla. Usa un solo dispositivo durante la prueba y evita subir la partida de prueba a la nube. Si OneDrive u otro servicio interfiere, pon en pausa esa sincronización y conserva una copia independiente. Mantén iniciadas las sesiones de Steam y Ubisoft Connect al comprobar las recompensas.

## 2. Examina tu partida y prepara una prueba sin conexión

El sitio está fuera de línea. Abre [TLC-Recovery.html](../offline/TLC-Recovery.html) en GitHub, pulsa **Download raw file** (↓) y abre el archivo descargado en el navegador. Si ya has descomprimido el repositorio, abre `offline/TLC-Recovery.html`. El ZIP se procesa en tu dispositivo.

1. Abre el ZIP de una ranura. En **Analizar**, selecciona el juego base de Steam y busca el logro. Comprueba su estado en Steam y elige **Sigue bloqueado** si ya cumpliste el objetivo.
2. Selecciona una reparación probada o un solo método experimental. En **Reparar**, confirma la copia de seguridad y los riesgos indicados. Pulsa **Ver vista previa**, revisa los cambios y elige **Descargar ZIP de prueba**.
3. Sigue el apartado 4 para cargar la copia y restaurar el original. Pueden repetirse otros eventos o fallar la carga. Empieza cada prueba desde el ZIP original.

El navegador cubre los 29 logros del juego base si la partida contiene los datos necesarios. Seis procedimientos con ZIP funcionaron en mi partida. Los cambios para los otros 23 son experimentales y solo están disponibles en el navegador. Para Warrior Within, prueba primero el poder de Athra que falta.

Para **Time Served**, repite primero solo el paso del logro. Si falla, prueba la variante que incluye los pasos siguientes. El carcelero sigue derrotado en ambas copias. Indica el resultado y pulsa **Descargar informe**. Solo incluye el objetivo, el método y el resultado. Mantén tu partida en privado.

Aún no he jugado a *Mask of Darkness*. Añadiré los procedimientos de recuperación tras probarlos en el juego. El catálogo incluye los logros del DLC para investigarlos en modo de solo lectura.

En la [interfaz gráfica](../README.md#graphical-interface), ejecuta `tlc_recovery_gui.py`, elige el ZIP de origen y pulsa **Inspect save**. Para preparar un ZIP de prueba, elige las reparaciones necesarias, confirma que ya cumpliste esos objetivos y pulsa **Create test ZIP**. Los ejemplos siguientes usan la línea de comandos.

Coloca `tlc_achievement_recovery.py` junto al ZIP y usa Python 3.11–3.14. El programa funciona sin conexión y usa la biblioteca estándar de Python.

```powershell
py -3 tlc_achievement_recovery.py inspect SaveSlot1.zip
```

En Linux o macOS, usa `python3` en lugar de `py -3`. La inspección solo lee el archivo. Estos valores son sintéticos:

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

`Ended` es un estado interno. Compáralo con la lista de logros y desafíos de tu plataforma. Para consultar el progreso general del juego, también puedes usar el [Save Game Completion Analyzer de GMP / PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/).

### Cómo identificar el poder de Athra que falta

Para conseguir **Warrior Within** tienes que usar los diez poderes de Athra del juego base. En mi partida solo quedaba pendiente `Focus Anti Air`, que corresponde a **Shahbaz’ Spirit**. Probablemente nunca había usado ese poder. Lo equipé en un árbol Wak-Wak y lo usé en el juego. El logro se desbloqueó en mi partida original sin modificarla.

Prueba los poderes que siguen pendientes en tu partida original. Si tienes dudas, usa los diez uno por uno.

## 3. Prepara una partida temporal de prueba

Usa `repair` solo para objetivos que ya hayas cumplido. Elige un nombre de salida nuevo en una carpeta local con permisos de escritura cuyo sistema de archivos admita enlaces duros, como NTFS, APFS o ext4. El programa abre el archivo de entrada en modo de solo lectura y se detiene si falta algún requisito o si el formato no es compatible. Mantén ambos ZIP en privado porque contienen tus datos de juego.

Para cada prueba, parte de una copia de seguridad intacta y usa un nombre de salida diferente.

### Logros con contador

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Air_TEST.zip --fix air-dancer --confirm-earned
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Shock_TEST.zip --fix shock-trooper --confirm-earned
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crystals_TEST.zip --fix crystals --confirm-earned
```

- **Air Dancer:** Lanza a un enemigo débil al aire y remátalo con un combo aéreo. Repite la acción si hace falta.
- **Shock Trooper:** Para un ataque con destello amarillo y derrota al enemigo con el ataque de oportunidad que sigue.
- **All the Time in the World:** Recoge más cristales del tiempo. A veces el logro se activa tras conseguir varios.

También puedes combinar Air Dancer y Shock Trooper con `--fix air-dancer shock-trooper`. En mi partida funcionó. La condición oculta de la misión tiene un contador propio, `m_currentCount`. La reparación lo sitúa una unidad por debajo del umbral y reactiva los pasos asociados.

### The Maneater y Parallel Universe

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Bosses_TEST.zip --fix maneater parallel-universe --confirm-earned
```

Carga la copia y espera a que el juego termine de cargar. La derrota de los jefes se conserva en la partida. Se vuelven a activar los pasos posteriores. En mi partida no hizo falta combatir de nuevo.

### The Silver Claw (Ubisoft Core)

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crab_TEST.zip --fix silver-claw --confirm-earned
```

Viaja al punto de viaje rápido de **las Catacumbas, en las Profundidades**. Ve a la derecha y luego sube por el pasillo corto que lleva al cangrejo gigante. Rompe su pinza acorazada con un poder de Athra y derrótalo. Tuve que hacer reaparecer al cangrejo y vencerlo otra vez. [Guía de la ubicación con imágenes](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### Mixologist (Ubisoft Core)

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Potions_TEST.zip --fix mixologist --confirm-earned
```

Usa esta reparación solo si ya has mejorado al máximo la **eficacia de las pociones**. La copia de prueba devuelve esa mejora al nivel cero, repone las existencias de la comerciante y devuelve 1.950 cristales del tiempo y una moneda de Jerjes.

Vuelve a comprar las tres mejoras a la Maga en el Refugio. Repetir solo la última compra no resolvió el desafío cuando se quedó en 2/3. Restaura el original después de la prueba.

### An Honorable End

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip LostWarrior_TEST.zip --fix honorable-end --confirm-earned
```

Usa esta reparación solo si ya derrotaste a los ocho guerreros perdidos y al general y tu partida contiene sus insignias. La copia de prueba retrocede temporalmente la misión y retira esas nueve insignias. Evita seguir la historia con esta copia.

1. Carga la copia de prueba y comprueba si aparece el logro.
2. Si sigue pendiente, derrota a **uno** de los guerreros restaurados en las Profundidades o en la Torre del Silencio. En mi caso funcionó el de la Torre.
3. Restaura la partida original.

Cuando hice reaparecer a los guerreros y los derroté de nuevo, solo obtuve insignias duplicadas. El logro saltó tras retroceder la misión y retirar las insignias. La condición interna exacta sigue sin confirmarse. [Ubicación de los guerreros en PowerPyx](https://www.powerpyx.com/prince-of-persia-the-lost-crown-all-lost-warrior-locations/).

## 4. Carga la copia, comprueba el logro y restaura el original

1. Con el juego cerrado, extrae el ZIP de prueba en una carpeta temporal.
2. Mueve la carpeta de la ranura actual a un lugar seguro o cámbiale el nombre. Copia la carpeta completa de prueba `SaveSlotN` en `Saves`. Evita una carpeta anidada como `SaveSlot1/SaveSlot1`.
3. Inicia el juego con Steam y Ubisoft Connect conectados. Carga la ranura y realiza la acción que corresponda a la reparación.
4. Comprueba el logro en la plataforma correspondiente. Los desafíos Core se consultan en Ubisoft Connect.
5. Sal del juego por completo. Retira la ranura de prueba y restaura la copia original. Comprueba que se carga antes de volver a jugar o reanudar las transferencias por la nube.

Restaura el original de inmediato si el juego no carga la copia de prueba o el logro sigue bloqueado.

## 5. Detalles técnicos

El informe describe el formato del guardado y las pruebas en que se basan las reparaciones. [Investigación en inglés](../docs/SAVE_INVESTIGATION.md)

El archivo `.AlkSave` activo del formato probado contiene una cabecera externa de 1.074 bytes seguida de un flujo GZIP. Al descomprimirlo aparecen 21 bytes antes del JSON. Tras editar el archivo se actualizan las longitudes little-endian en las posiciones 1.058 y 1.066 (64 bits) y en la posición 17 de los datos descomprimidos (32 bits). La compresión recalcula el CRC y la longitud del bloque final de GZIP.

| Objetivo | Misión interna | Hash de la estadística |
|---|---|---:|
| Air Dancer | `!AirDancer_KillNMEInTheAir` | 871282877 |
| Shock Trooper | `!Fearless_DoOpportunityAttacks` | -1031447560 |
| All the Time in the World | `!SpoilOfWar_EarnCrystals` | 459411207 |
| Warrior Within | `!Silent Quest : Achievmeent WarriorWithin` | — |
| The Maneater | `!MANTICORE MANAGEMENT` | — |
| Parallel Universe | `!QUEST1002_Silent_Achievement_CorruptedSargon` | — |

Las estadísticas están en el bloque GameStats de GameManager. Los elementos de misión aparecen en `m_questElementsFlatList`. En las reparaciones con contador, el elemento 1 usa `m_currentCount`. El estado exterior de la misión `DataNotLoaded` suele conservarse.

En los jefes se conserva la condición de derrota completada. Se reabre la secuencia principal y la acción siguiente queda pendiente con `DataNotLoaded`. Las posteriores quedan inactivas hasta que se ejecute esa acción. Para el cangrejo también hay que restaurar el estado de aparición. En Mixologist, las existencias de la comerciante deben coincidir con el estado del inventario y de las mejoras del jugador.

El programa comprueba el JSON reconstruido, verifica el ZIP y confirma que solo cambia el archivo `.AlkSave` activo. Antes de asignar el nombre nuevo a la salida, compara el SHA-256 del archivo de entrada. Comprueba el logro y la ranura restaurada en el juego.

## Fuentes y créditos

- [Save Game Completion Analyzer de GMP / PoPRuns](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) y [código fuente](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer).
- [PCGamingWiki, rutas de las partidas y Proton](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown).
- [Ayuda de Ubisoft para partidas ausentes o dañadas en Steam](https://www.ubisoft.com/en-us/help/article/000109503). La página no confirma este fallo de los logros.
- [Precios de las mejoras de las pociones](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/).
- [Desafíos Core de Ubisoft Connect](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/).

Esta guía es un recurso independiente de la comunidad. El repositorio solo incluye datos de prueba sintéticos.
