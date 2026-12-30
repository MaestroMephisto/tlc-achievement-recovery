# Herramienta de recuperación de logros para Steam y Ubisoft Connect (PC)

[English](Guide_EN.md) · [Italiano](Guida_IT.md) · [Deutsch](Guide_DE.md) · **Español** · [Français](Guide_FR.md)

*Prince of Persia: The Lost Crown* · Métodos probados en una sola partida · Diciembre de 2026

## Cómo surgió esta guía

Ya había derrotado a la mantícora y al Sargon alternativo. Al repasar los logros que me faltaban, vi que los de ambos jefes seguían bloqueados. Revisé el resto de los objetivos en Steam y Ubisoft Connect. Varios seguían bloqueados, algunos con el contador a cero.

Busqué en internet si le había pasado a alguien más. Encontré muchos [testimonios de otros jugadores](../docs/INVESTIGATING_OTHER_OBJECTIVES.md) y varias herramientas para analizar partidas guardadas. Yo quería volver a activar el evento que debía darme el logro en mi propia partida, sin empezar de cero. Ninguna de las herramientas que encontré me permitía hacerlo.

Solo entonces pedí ayuda a ChatGPT para entender qué había registrado el juego. Las dos victorias seguían en mi partida. Modifiqué una copia para ver si el juego volvía a ejecutar las acciones posteriores a los combates. Al cargarla, se desbloquearon los dos logros sin que tuviera que luchar de nuevo contra los jefes.

Para otros objetivos tuve que repetir una acción o un combate. En total recuperé **seis logros y dos desafíos Core de Ubisoft Connect**. Tras las pruebas restauré mi partida original. Publiqué la herramienta y el código para que otros jugadores pudieran probarla con sus propias partidas.

Jugué en un PC y un PC de mano y transferí la partida mediante la nube del juego de Ubisoft. Desconozco si esas transferencias influyeron en el problema.

Usa estos procedimientos solo si ya has cumplido los requisitos del objetivo. Probé en mi partida los ocho procedimientos de las tablas siguientes. Para otros casos, consulta los [pasos de diagnóstico en inglés](../docs/INVESTIGATING_OTHER_OBJECTIVES.md).

| Logro | Método probado en el juego |
|---|---|
| Todo el tiempo del mundo | Reactivar el contador en 9.999 y volver a recoger cristales del tiempo. |
| Bailarín aéreo | Reactivar el contador en 29 y derrotar a un enemigo en el aire. |
| Soldado de choque | Reactivar el contador en 19 y derrotar a un enemigo con un ataque de oportunidad. |
| Devorahombres | Repetir las acciones posteriores a la derrota de la mantícora. |
| Universo paralelo | Repetir las acciones posteriores a la derrota del Sargon alternativo. |
| Un final honorable | Retroceder temporalmente la misión completada a la fase del primer guerrero perdido y volver a derrotar a uno. |

| Desafío Core de Ubisoft Connect | Método probado en el juego |
|---|---|
| The Silver Claw | Hacer reaparecer el cangrejo gigante y derrotarlo de nuevo. |
| Mixologist | Devolver las tres mejoras ya compradas para la eficacia de las pociones y volver a comprarlas. |

**Prueba de carga.** En Steam para Windows se cargaron [las 29 copias de prueba del juego base](../docs/LOAD_TESTS.md#results) y Sargon respondió al comando de ataque en todas ellas. Se probó un método por logro. Los 29 logros ya estaban desbloqueados, así que esta prueba no confirma nuevos desbloqueos.

Probé estos procedimientos en una sola partida de PC. La compatibilidad depende de la versión del juego y del formato del archivo. Si el programa rechaza una reparación, conserva el original.

El catálogo incluye los 17 desafíos Core del índice público. Comprueba su progreso en Ubisoft Connect. [Cobertura Core en inglés](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

Para **El alma del guerrero**, prueba primero las Ondas de Athra en tu partida original. Puedes usar las diez una por una o [comprobar cuáles te faltan](#cómo-identificar-la-onda-de-athra-que-falta).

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

El número de `lastSavedFolder.txt` coincide con el que aparece después de `Save_` en el nombre de la carpeta que carga el juego. La fecha de modificación del archivo por sí sola no basta para identificarla.

Usa un solo dispositivo durante la prueba. Mantén iniciadas las sesiones de Steam y Ubisoft Connect para comprobar las recompensas. No subas la copia de prueba a la nube de Ubisoft desde el juego.

## 2. Examina tu partida y prepara una prueba

Abre [TLC Achievement Recovery](https://maestromephisto.github.io/tlc-achievement-recovery/) en el navegador. La aplicación procesa el ZIP de forma local y tu partida permanece en tu dispositivo.

Para trabajar sin conexión, descarga **TLC-Recovery.html** en **Assets** en la [página de la última versión](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest) y abre el archivo en el navegador.

1. Abre el ZIP de una ranura. En **Analizar**, abre **Mostrar objetivos** y elige **Juego base de Steam**, **Mask of Darkness (DLC de Steam)** o **Ubisoft Connect Core**. Comprueba el estado en la plataforma correspondiente. Elige **Sigue bloqueado** si ya cumpliste los requisitos y te falta la recompensa.
2. Para los procedimientos de las tablas, marca **Seleccionar para reparar** y pulsa **Revisar las reparaciones seleccionadas**. Si la casilla está desactivada, comprueba los requisitos de la ficha y desmarca las opciones incompatibles. Para una prueba experimental, elige un solo método en la ficha y pulsa **Reparar**.

   Para **Un final honorable**, selecciona solo ese logro. En **Reparar**, confirma por separado que se revertirá el progreso de la misión y se retirarán las nueve insignias solo en la copia de prueba.

3. En **Reparar**, confirma la copia de seguridad y los riesgos indicados. Pulsa **Ver vista previa**, abre **Detalles técnicos** para revisar los cambios y elige **Descargar ZIP de prueba**.
4. Sigue el [apartado 4](#4-carga-la-copia-comprueba-el-logro-y-restaura-el-original) para cargar la copia y restaurar el original. Pueden repetirse otros eventos o fallar la carga. Empieza cada prueba desde el ZIP original.

<details>
<summary>Captura del navegador · Bailarín aéreo</summary>

El contador de esta partida de ejemplo marca **37/30**. Elige **Sigue bloqueado** solo si has comprobado que el logro aún está bloqueado en la plataforma.

[![Bailarín aéreo seleccionado para reparar tras comprobar el logro en la plataforma](screenshots/analyze-es.png)](screenshots/analyze-es.png)

</details>

Tanto el navegador como la aplicación de escritorio cubren los 29 logros del juego base si la partida contiene los datos necesarios. Seis procedimientos con ZIP funcionaron en mi partida. Hay métodos experimentales para los otros 23.

[Un jugador informó de dos desbloqueos en Steam](../docs/DIAGNOSTIC_CATALOG.md#community-reports) usando solo `replay` en la aplicación web. Consiguió **Condena cumplida** tras terminar el juego y **Recursos naturales** al cargar la partida con todos los lingotes ya recogidos.

Para **Condena cumplida**, repite primero solo el paso del logro. Si falla, prueba la variante que incluye los pasos siguientes. El carcelero sigue derrotado en ambas copias. En el navegador, indica el resultado y pulsa **Descargar informe**. Solo incluye el objetivo, el método y el resultado. Mantén tu partida en privado.

Tras analizar el ZIP, abre **DLC · Mask of Darkness** en la aplicación de escritorio o selecciona el DLC en el navegador. Siete de los once logros ofrecen pruebas experimentales si la secuencia correspondiente está completa. Los otros cuatro solo permiten investigar. Todavía no he confirmado el desbloqueo de ningún logro del DLC con estos métodos.

En todas mis partidas ya había derrotado a Uvishka y terminado la misión. No tengo una partida anterior al combate para comparar. Si a ti **Los muertos mueren dos veces** te sigue apareciendo bloqueado, puedes repetir el paso sin nombre tras el combate (n.º 12) o al final de la misión (n.º 16). No sé si alguno concede el logro. Revisa la vista previa, parte del ZIP original y restaura la partida tras cada prueba.

### Con la aplicación de escritorio

En Windows de 64 bits, elige el **EXE** portátil o el instalador **MSI** de la [última versión](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest). Ambos incluyen Python y Tkinter. Los dos paquetes carecen de firma digital, por lo que Windows puede advertirte de que el editor es desconocido.

Si usas macOS o Linux o prefieres tu propia instalación de Python, sigue las instrucciones para el ZIP.

Descarga [TLC-Recovery-Desktop.zip](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest/download/TLC-Recovery-Desktop.zip) y extrae el contenido conservando la estructura de carpetas. [Cómo abrir la aplicación de escritorio](../README.md#graphical-interface)

La aplicación de escritorio usa el idioma del sistema si está disponible. Si Ubisoft Connect muestra los logros en inglés, puedes mantener la interfaz en español. En **Nombres de logros**, elige **Español**, **Inglés** o **Ambos**. En la aplicación de escritorio está debajo de **Idioma**. En el navegador aparece junto al filtro de objetivos al abrir el ZIP. Los desafíos Core conservan sus nombres en inglés.

1. Elige el ZIP original de tu ranura en **ZIP original** y pulsa **Analizar partida**. Comprueba en la plataforma correspondiente si el objetivo sigue bloqueado.
2. Para los seis logros y los dos desafíos Core de las tablas, elige el objetivo en **Métodos probados**. Selecciona **Un final honorable** por separado y confirma que aceptas retroceder en la misión y retirar las nueve insignias en la copia de prueba.
3. Para los otros 23 logros del juego base, abre **Pruebas experimentales**. Para los del DLC, abre **DLC · Mask of Darkness**. En cualquiera de las dos pestañas, elige el logro en **Logro** y un solo método en **Método**. Pulsa **Vista previa** y revisa los cambios. Los métodos disponibles dependen de los datos de tu partida.
4. Comprueba que **ZIP de prueba** tenga un nombre de archivo nuevo en una unidad local que admita enlaces físicos, como NTFS en Windows. Confirma que cumpliste los requisitos, que el objetivo sigue bloqueado y que conservas una copia de seguridad intacta. Si haces una prueba experimental, confirma también que aceptas el riesgo y que restaurarás la copia de seguridad. Pulsa **Crear ZIP de prueba** y sigue las instrucciones de **Informe**.

<details>
<summary>Captura de la aplicación de escritorio · Bailarín aéreo</summary>

[![Bailarín aéreo seleccionado en Métodos probados con el informe del análisis debajo](screenshots/desktop-es.png)](screenshots/desktop-es.png)

</details>

Usa el navegador para comparar instantáneas o descargar el informe de resultados en formato JSON.

### Cómo interpretar el resultado

`Ended` es un estado interno. Compáralo con la lista de logros y desafíos de tu plataforma. Para consultar el progreso general del juego, también puedes usar el [Save Game Completion Analyzer de GMP / PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/).

### Cómo identificar la Onda de Athra que falta

Para conseguir **El alma del guerrero** tienes que usar las diez Ondas de Athra del juego base. En mi partida solo quedaba pendiente `Focus Anti Air`, que corresponde a **Shahbaz’ Spirit**. Probablemente nunca había usado esa Onda. La equipé en un árbol Wak-Wak y la usé en el juego. El logro se desbloqueó en mi partida original sin modificarla.

Abre el [ZIP de la ranura](#1-localiza-la-partida-y-haz-una-copia-de-seguridad) en el navegador. En **Analizar**, busca **Ondas de Athra sin registrar** en la ficha de **El alma del guerrero**. Algunos nombres empiezan por `Focus`. Usa las Ondas indicadas en tu partida original.

- Si acabas de usar una Onda y el logro sigue bloqueado, guarda la partida y cierra el juego. Haz otra copia de seguridad de toda la carpeta `Saves` fuera de la carpeta del juego y de OneDrive. Conserva también la copia anterior. Crea y analiza un **ZIP que incluya solo la ranura actualizada**.
- Si la aplicación no puede leer tu progreso, analiza otra copia de seguridad.
- Si no quedan condiciones pendientes y el logro sigue bloqueado tras usar las diez Ondas, comprueba que has seleccionado la instantánea activa. En la ficha del logro, elige **Sigue bloqueado** en **Logro en la plataforma** para ver si hay una [prueba experimental con una copia](#2-examina-tu-partida-y-prepara-una-prueba) disponible.

## 3. Qué hacer en el juego

Estas son las acciones que realicé en las copias de prueba para objetivos cuyos requisitos ya había cumplido. Si aún tienes que preparar la copia, consulta el [apartado 2](#2-examina-tu-partida-y-prepara-una-prueba). El [apartado 4](#4-carga-la-copia-comprueba-el-logro-y-restaura-el-original) explica cómo cargarla y restaurar el original. Para repetir una prueba con la misma partida, usa el ZIP original. Mantén ambos archivos en privado.

### Logros con contador

- **Bailarín aéreo:** Lanza a un enemigo débil al aire y remátalo con un combo aéreo. Repite la acción si hace falta.
- **Soldado de choque:** Para un ataque con destello amarillo y derrota al enemigo con el ataque de oportunidad que sigue.
- **Todo el tiempo del mundo:** Recoge más cristales del tiempo. A veces el logro se activa tras conseguir varios.

Seleccioné Bailarín aéreo y Soldado de choque en la misma copia de prueba y conseguí ambos logros. La condición oculta de la misión tiene un contador propio, `m_currentCount`. La reparación lo sitúa una unidad por debajo del umbral y reactiva los pasos asociados.

### Devorahombres y Universo paralelo

Carga la copia y espera a que el juego termine de cargar. La derrota de los jefes se conserva en la partida. Se vuelven a activar los pasos posteriores. En mi partida no hizo falta combatir de nuevo.

### The Silver Claw (Ubisoft Core)

Viaja al punto de viaje rápido de **las Catacumbas, en las Profundidades**. Ve a la derecha y luego sube por el pasillo corto que lleva al cangrejo gigante. Rompe su pinza acorazada con una Onda de Athra y derrótalo. Tuve que hacer reaparecer al cangrejo y vencerlo otra vez. [Guía de la ubicación con imágenes](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### Mixologist (Ubisoft Core)

Usa esta reparación solo si ya has mejorado al máximo la **eficacia de las pociones**. La copia de prueba devuelve esa mejora al nivel cero, repone las existencias de la Maga y devuelve 1.950 cristales del tiempo y una moneda de Jerjes.

Vuelve a comprar las tres mejoras a la Maga en el Refugio. Repetir solo la última compra no resolvió el desafío cuando se quedó en 2/3. Restaura el original después de la prueba.

### Un final honorable

Prueba esta reparación por separado y solo si ya derrotaste a los ocho guerreros perdidos y al general y tu partida contiene sus insignias. La copia de prueba retrocede temporalmente la misión y retira esas nueve insignias. Evita seguir la historia con esta copia.

1. Carga la copia de prueba y comprueba si aparece el logro.
2. Si sigue pendiente, derrota a **uno** de los guerreros restaurados en las Profundidades o en la Torre del Silencio. En mi caso funcionó el de la Torre.
3. Restaura la partida original.

Cuando hice reaparecer a los guerreros y los derroté de nuevo, solo obtuve insignias duplicadas. El logro saltó tras retroceder la misión y retirar las insignias. La condición interna exacta sigue sin confirmarse. [Ubicación de los guerreros en PowerPyx](https://www.powerpyx.com/prince-of-persia-the-lost-crown-all-lost-warrior-locations/).

## 4. Carga la copia, comprueba el logro y restaura el original

1. Con el juego cerrado, extrae el ZIP de prueba en una carpeta temporal.
2. Mueve la carpeta de la ranura actual a un lugar seguro fuera de `Saves` y de OneDrive. Copia la carpeta completa de prueba `SaveSlotN` en `Saves`. Evita una carpeta anidada como `SaveSlot1/SaveSlot1`.
3. Inicia el juego e intenta cargar la partida de prueba. Si no se carga, pasa directamente al paso 5. Sigue las instrucciones de **Vista previa de la reparación** en el navegador o de **Informe** en la aplicación de escritorio. El [apartado 3](#3-qué-hacer-en-el-juego) ofrece más detalles sobre los casos que probé.
4. Comprueba el logro en la plataforma correspondiente. Los desafíos Core se consultan en Ubisoft Connect.
5. Sea cual sea el resultado, cierra el juego. Mueve la carpeta de prueba fuera de `Saves` antes de volver a colocar la original. **No combines las carpetas.** Compara `lastSavedFolder.txt` con el archivo de la misma ranura en la copia de seguridad que hiciste justo antes de la prueba. Comprueba que se carga la partida original antes de seguir jugando o reanudar las transferencias a través de la nube.

Al restaurar la partida original se perderán los avances de la copia de prueba. Los logros que la plataforma ya haya registrado deberían seguir desbloqueados.

Puedes [compartir el resultado](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=01-result.yml) aunque el logro siga bloqueado, o [hacer una pregunta](https://github.com/MaestroMephisto/tlc-achievement-recovery/discussions/categories/q-a). No publiques partidas guardadas, comparaciones completas ni identificadores de cuenta.

## 5. Detalles técnicos

El informe describe el formato del guardado y las pruebas en que se basan las reparaciones. [Investigación en inglés](../docs/SAVE_INVESTIGATION.md)

El archivo `.AlkSave` activo del formato probado contiene una cabecera externa de 1.074 bytes seguida de un flujo GZIP. Al descomprimirlo aparecen 21 bytes antes del JSON. Tras editar el archivo se actualizan las longitudes little-endian en las posiciones 1.058 y 1.066 (64 bits) y en la posición 17 de los datos descomprimidos (32 bits). La compresión recalcula el CRC y la longitud del bloque final de GZIP.

| Objetivo | Misión interna | Hash de la estadística |
|---|---|---:|
| Bailarín aéreo | `!AirDancer_KillNMEInTheAir` | 871282877 |
| Soldado de choque | `!Fearless_DoOpportunityAttacks` | -1031447560 |
| Todo el tiempo del mundo | `!SpoilOfWar_EarnCrystals` | 459411207 |
| El alma del guerrero | `!Silent Quest : Achievmeent WarriorWithin` | — |
| Devorahombres | `!MANTICORE MANAGEMENT` | — |
| Universo paralelo | `!QUEST1002_Silent_Achievement_CorruptedSargon` | — |

Las estadísticas están en el bloque GameStats de GameManager. Los elementos de misión aparecen en `m_questElementsFlatList`. En las reparaciones con contador, el elemento 1 usa `m_currentCount`. El campo `m_currentState` de la misión puede mostrar `DataNotLoaded` incluso si ya la has completado. Comprueba el elemento raíz (ID 0) y los pasos individuales.

En los jefes se conserva la condición de derrota completada. Se reabre la secuencia principal y la acción siguiente queda pendiente con `DataNotLoaded`. Las posteriores quedan inactivas hasta que se ejecute esa acción. Para el cangrejo también hay que restaurar el estado de aparición. En Mixologist, las existencias de la Maga deben coincidir con el estado del inventario y de las mejoras del jugador.

Las dos versiones comprueban el JSON reconstruido y verifican que solo haya cambiado el contenido del archivo `.AlkSave` activo en el ZIP. La aplicación de escritorio también comprueba que el SHA-256 del archivo original siga intacto. Comprueba el logro y la ranura restaurada en el juego. [Código y pasos para investigar otros casos, en inglés](../docs/SAVE_INVESTIGATION.md#extend)

## Fuentes y créditos

- [Save Game Completion Analyzer de GMP / PoPRuns](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) y [código fuente](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer).
- [PCGamingWiki, rutas de las partidas y Proton](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown).
- [Ayuda de Ubisoft para partidas ausentes o dañadas en Steam](https://www.ubisoft.com/en-us/help/article/000109503). La página no confirma este fallo de los logros.
- [Precios de las mejoras de las pociones](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/).
- [Desafíos Core de Ubisoft Connect](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/).

Esta guía es un recurso independiente de la comunidad. El repositorio solo incluye datos de prueba sintéticos.
