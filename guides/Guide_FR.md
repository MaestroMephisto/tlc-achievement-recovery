# Outil de récupération des succès sur Steam et Ubisoft Connect (PC)

[English](Guide_EN.md) · [Italiano](Guida_IT.md) · [Deutsch](Guide_DE.md) · [Español](Guide_ES.md) · **Français**

*Prince of Persia: The Lost Crown* · Procédures testées sur une seule partie · Décembre 2026

## Comment ce guide a vu le jour

J’avais déjà vaincu la manticore et le Sargon alternatif. En parcourant la liste des succès qui me manquaient, j’ai vu que ceux de ces deux boss y figuraient encore. J’ai vérifié mes autres objectifs sur Steam et Ubisoft Connect. Plusieurs restaient verrouillés, parfois avec un compteur à zéro.

J’ai cherché sur Internet si d’autres joueurs avaient rencontré le même problème. J’ai trouvé de nombreux [témoignages de joueurs](../docs/INVESTIGATING_OTHER_OBJECTIVES.md) et plusieurs outils pour examiner les sauvegardes. Je voulais pouvoir déclencher à nouveau dans ma partie l’événement qui aurait dû me donner le succès, sans tout recommencer. Aucun des outils que j’ai trouvés ne le permettait.

C’est seulement à ce moment-là que j’ai demandé à ChatGPT de m’aider à comprendre ce que le jeu avait enregistré. Les deux victoires figuraient encore dans ma sauvegarde. J’en ai modifié une copie pour voir si le jeu pouvait relancer les actions qui suivaient chaque combat. Les deux succès se sont débloqués au chargement de la copie, sans que j’aie à affronter de nouveau les boss.

Pour d’autres objectifs, j’ai dû répéter une action ou refaire un combat. Au total, j’ai récupéré **six succès et deux défis Core d’Ubisoft Connect**. Après les essais, j’ai restauré ma sauvegarde d’origine. J’ai publié l’outil et son code pour que d’autres joueurs puissent l’essayer avec leur propre sauvegarde.

Je jouais sur un PC et un PC de poche et je transférais ma partie via le cloud intégré au jeu d’Ubisoft. J’ignore si ces transferts ont joué un rôle dans le problème.

Utilisez ces procédures uniquement si vous avez déjà rempli les conditions de l’objectif. J’ai testé les huit procédures des tableaux ci-dessous dans ma partie. Pour les autres cas, consultez les [étapes de diagnostic en anglais](../docs/INVESTIGATING_OTHER_OBJECTIVES.md).

| Succès | Méthode essayée en jeu |
|---|---|
| Tout le temps du monde | Réactiver le compteur à 9 999, puis ramasser de nouveaux cristaux du temps. |
| Danseur des airs | Réactiver le compteur à 29, puis éliminer un ennemi en l’air. |
| Troupe de choc | Réactiver le compteur à 19, puis éliminer un ennemi avec une attaque d’opportunité. |
| La Mangeuse d'hommes | Relancer les actions qui suivent la victoire contre la manticore. |
| Univers parallèle | Relancer les actions qui suivent la victoire contre le Sargon alternatif. |
| Une fin honorable | Ramener temporairement la quête terminée à l’étape du premier guerrier perdu, puis en vaincre un à nouveau. |

| Défi Core d’Ubisoft Connect | Méthode essayée en jeu |
|---|---|
| The Silver Claw | Faire réapparaître le crabe géant et le vaincre à nouveau. |
| Mixologist | Remettre en vente les trois améliorations d’efficacité des potions déjà achetées, puis les racheter. |

**Test de chargement.** Sur Steam pour Windows, [les 29 copies de test du jeu de base](../docs/LOAD_TESTS.md#results) se sont chargées et Sargon a répondu à la commande d’attaque à chaque fois. Une seule méthode a été testée par succès. Les 29 succès étaient déjà débloqués.

J’ai testé ces procédures sur une seule partie PC. La compatibilité dépend de la version du jeu et du format de la sauvegarde. Si le programme refuse une réparation, conservez votre sauvegarde d’origine.

Le catalogue reprend les 17 défis Core de l’index public. Vérifiez leur progression dans Ubisoft Connect. [Couverture Core en anglais](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

Pour **L'âme du guerrier**, essayez d’abord les éruptions d’Athra sur votre sauvegarde d’origine. Vous pouvez utiliser les dix l’une après l’autre ou [vérifier lesquelles vous manquent](#identifier-léruption-dathra-manquante).

## 1. Trouver la sauvegarde et en faire une copie

1. Sauvegardez à un arbre Wak-Wak, notez le numéro de l’emplacement et quittez complètement le jeu.
2. Sous Windows, appuyez sur **Win + R**, collez le chemin ci-dessous et appuyez sur **Entrée**.

   ```text
   shell:Personal\My Games\Prince Of Persia The Lost Crown
   ```

   Ce chemin part de votre dossier **Documents** actuel, même s’il se trouve dans [OneDrive](https://learn.microsoft.com/sharepoint/redirect-known-folders). Sur mon PC, le chemin fixe `%USERPROFILE%\Documents` ne menait pas au dossier du jeu. Si le dossier ne s’ouvre pas, appuyez sur **Win + R**, saisissez seulement `shell:Personal`, puis ouvrez `My Games` et `Prince Of Persia The Lost Crown`.

3. Vous verrez généralement un seul dossier portant l’identifiant de votre compte de jeu. Cet identifiant a la forme d’un GUID, avec cinq groupes de chiffres et de lettres de `a` à `f` au format `8-4-4-4-12`. Le code ci-dessous est fictif.

   ```text
   My Games\Prince Of Persia The Lost Crown\
   └── 01234567-89ab-4cde-8f01-23456789abcd
       └── Saves
           ├── SaveSlot1
           ├── SaveSlot2
           └── SaveSlot3
   ```

4. Ouvrez le dossier portant **votre identifiant**, puis `Saves`. Chaque dossier `SaveSlot` correspond à un emplacement dans le jeu. Par exemple, choisissez `SaveSlot3` pour le troisième. Seules les sauvegardes présentes sur le PC apparaissent ici. S’il y a plusieurs identifiants, vérifiez lequel contient votre dernière sauvegarde. Conservez les noms des dossiers.
5. Copiez **tout le dossier `Saves`** en lieu sûr, en dehors du dossier du jeu et de OneDrive. Gardez cette copie intacte.
6. Compressez au format ZIP **uniquement le dossier complet de l’emplacement à tester**. Pour le premier emplacement, l’archive doit contenir `SaveSlot1` à la racine, avec `lastSavedFolder.txt` et tous les sous-dossiers `Save_…` à l’intérieur. Un seul fichier `.AlkSave` ne suffit pas.

   ```text
   SaveSlot1/
       lastSavedFolder.txt
       Save_<timestamp>/
           PopSaveGameSlot1Index0.AlkSave
           ...
   ```

Sous Linux ou sur Steam Deck, le chemin Windows se trouve dans le préfixe Proton du jeu (ID Steam 2751000).

Sous Windows, utilisez la compression ZIP de l’Explorateur de fichiers, PowerShell 7 ou 7-Zip. La commande `Compress-Archive` de Windows PowerShell 5.1 peut mettre des barres obliques inverses dans les chemins de l’archive, que l’outil refuse.

Le nombre dans `lastSavedFolder.txt` correspond à celui qui suit `Save_` dans le nom du dossier que le jeu charge. La date de modification d’un fichier n’est pas suffisante pour le déterminer.

Utilisez un seul appareil pendant le test. Restez connecté à Steam et à Ubisoft Connect pour vérifier les récompenses. N’envoyez pas la copie de test dans le cloud d’Ubisoft depuis le jeu.

## 2. Examiner la sauvegarde et préparer un essai

Ouvrez [TLC Achievement Recovery](https://maestromephisto.github.io/tlc-achievement-recovery/) dans votre navigateur. L’application traite le ZIP en local et votre sauvegarde reste sur votre appareil.

Pour travailler hors ligne, téléchargez **TLC-Recovery.html** dans la rubrique **Assets** de la [dernière version](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest) et ouvrez le fichier dans votre navigateur.

1. Ouvrez le ZIP d’un emplacement. Dans **Analyser**, ouvrez **Afficher les objectifs** et choisissez **Jeu de base Steam**, **Mask of Darkness (DLC Steam)** ou **Ubisoft Connect Core**. Vérifiez le statut sur la plateforme concernée. Choisissez **Toujours verrouillé** si vous avez rempli les conditions et que la récompense manque.
2. Pour une procédure des tableaux, cochez **Sélectionner pour la réparation**, puis cliquez sur **Examiner les réparations sélectionnées**. Si la case reste grisée, vérifiez les conditions de la fiche et désélectionnez les options incompatibles. Pour un essai expérimental, choisissez une seule méthode sur la fiche et cliquez sur **Réparer**.

   Pour **Une fin honorable**, sélectionnez uniquement ce succès. Dans **Réparer**, confirmez séparément le retour à une étape antérieure de la quête et le retrait des neuf insignes sur la seule copie de test.

3. Dans **Réparer**, confirmez la copie de sécurité et les risques indiqués. Cliquez sur **Afficher l’aperçu**, ouvrez **Détails techniques** pour vérifier les modifications puis choisissez **Télécharger le ZIP de test**.
4. Suivez la [section 4](#4-charger-la-copie-vérifier-le-succès-et-restaurer-loriginal) pour charger la copie et restaurer l’original. D’autres événements peuvent se répéter et le chargement peut échouer. Repartez du ZIP original à chaque essai.

<details>
<summary>Capture du navigateur · Danseur des airs</summary>

Le compteur de cette sauvegarde de démonstration indique **37/30**. Choisissez **Toujours verrouillé** uniquement si vous avez vérifié que le succès manque encore sur la plateforme.

[![Danseur des airs sélectionné pour la réparation après vérification sur la plateforme](screenshots/analyze-fr.png)](screenshots/analyze-fr.png)

</details>

L’application de bureau et le navigateur couvrent les 29 succès du jeu de base si la sauvegarde contient les données nécessaires. Six procédures avec ZIP ont fonctionné dans ma partie. Des méthodes expérimentales sont disponibles pour les 23 autres.

[Un joueur a signalé deux déblocages sur Steam](../docs/DIAGNOSTIC_CATALOG.md#community-reports) avec la seule méthode `replay` dans l’application web. Il a obtenu **Détention** après avoir terminé le jeu et **Ressources naturelles** au chargement, alors qu’il avait déjà ramassé tous les lingots.

Pour **Détention**, relancez d’abord uniquement l’étape du succès. En cas d’échec, essayez la variante qui inclut les étapes suivantes. Le geôlier reste vaincu dans les deux copies. Dans le navigateur, indiquez le résultat et cliquez sur **Télécharger le rapport**. Il contient uniquement l’objectif, la méthode et le résultat. Gardez votre sauvegarde privée.

Après l’analyse du ZIP, ouvrez **DLC · Mask of Darkness** sur ordinateur ou sélectionnez le DLC dans le navigateur. Sept des onze succès proposent des essais expérimentaux si la séquence correspondante est terminée. Les quatre autres restent en observation. Je n’ai encore confirmé le déblocage d’aucun succès du DLC avec ces méthodes.

Dans toutes mes sauvegardes, j’avais déjà vaincu Uvishka et terminé la quête. Je n’ai aucune sauvegarde antérieure au combat pour comparer. Si **On ne meurt que deux fois** reste verrouillé chez vous, vous pouvez relancer l’étape sans nom après le combat (n° 12) ou celle de fin de quête (n° 16). J’ignore si l’une des deux attribue le succès. Vérifiez l’aperçu, repartez du ZIP d’origine et restaurez votre sauvegarde après chaque essai.

### Avec l’application de bureau

Sous Windows 64 bits, choisissez le fichier **EXE** portable ou le programme d’installation **MSI** dans la [dernière version](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest). Les deux incluent Python et Tkinter. Comme aucun des deux fichiers ne porte de signature numérique, Windows peut signaler que l’éditeur est inconnu.

Sous macOS ou Linux, ou si vous préférez utiliser votre propre installation de Python, suivez les instructions pour le ZIP.

Téléchargez [TLC-Recovery-Desktop.zip](https://github.com/MaestroMephisto/tlc-achievement-recovery/releases/latest/download/TLC-Recovery-Desktop.zip) et décompressez l’archive en conservant l’arborescence des dossiers. [Lancer l’application de bureau](../README.md#graphical-interface)

L’application de bureau utilise la langue du système si elle est disponible. Si Ubisoft Connect affiche les succès en anglais, vous pouvez garder l’interface en français. Dans **Noms des succès**, choisissez **Français**, **Anglais** ou **Les deux**. Sur ordinateur, le menu se trouve sous **Langue**. Dans le navigateur, il apparaît à côté du filtre des objectifs après l’ouverture du ZIP. Les noms des défis Core restent en anglais.

1. Choisissez le ZIP d’origine de votre emplacement dans **ZIP d’origine** et cliquez sur **Analyser la sauvegarde**. Vérifiez sur la plateforme concernée si l’objectif est toujours verrouillé.
2. Pour les six succès et les deux défis Core des tableaux, choisissez votre objectif dans **Procédures testées**. Sélectionnez **Une fin honorable** seule et confirmez séparément le retour à une étape antérieure de la quête et le retrait des neuf insignes sur la copie de test.
3. Pour les 23 autres succès du jeu de base, ouvrez **Essais expérimentaux**. Pour les succès du DLC, ouvrez **DLC · Mask of Darkness**. Dans les deux cas, choisissez le succès dans **Succès** et une seule méthode dans **Méthode**. Cliquez sur **Aperçu** et vérifiez les changements. Les méthodes disponibles dépendent des données de votre sauvegarde.
4. Vérifiez que **ZIP de test** désigne un nouveau fichier sur un disque local prenant en charge les liens physiques, comme un volume NTFS sous Windows. Confirmez que vous avez rempli les conditions, que l’objectif est toujours verrouillé et que vous avez une copie de secours intacte. Pour un essai expérimental, confirmez aussi que vous acceptez le risque et que vous restaurerez votre copie de secours. Cliquez sur **Créer le ZIP de test** et suivez les instructions de **Rapport**.

<details>
<summary>Capture de l’application de bureau · Danseur des airs</summary>

[![Danseur des airs sélectionné dans Procédures testées, avec le rapport d’analyse en dessous](screenshots/desktop-fr.png)](screenshots/desktop-fr.png)

</details>

Utilisez le navigateur pour comparer des instantanés ou télécharger le rapport de résultat au format JSON.

### Comprendre le résultat

`Ended` est un état interne. Comparez la progression indiquée à votre liste de succès et de défis sur les plateformes concernées. Pour consulter la progression générale du jeu, vous pouvez aussi utiliser le [Save Game Completion Analyzer de GMP / PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/).

### Identifier l’éruption d’Athra manquante

Pour obtenir **L'âme du guerrier**, vous devez utiliser les dix éruptions d’Athra du jeu de base. Dans ma sauvegarde, seule la condition `Focus Anti Air` restait ouverte. Elle correspond à **Shahbaz’ Spirit**. Je n’avais probablement jamais utilisé cette éruption. Je l’ai équipée à un arbre Wak-Wak, puis utilisée en jeu. Le succès s’est débloqué sur ma sauvegarde d’origine, sans aucune modification.

Ouvrez le [ZIP de votre emplacement](#1-trouver-la-sauvegarde-et-en-faire-une-copie) dans le navigateur. Dans **Analyser**, cherchez **Éruptions d’Athra non enregistrées** sur la fiche **L'âme du guerrier**. Certains noms commencent par `Focus`. Utilisez les éruptions indiquées sur votre sauvegarde d’origine.

- Si vous venez d’utiliser une éruption et que le succès reste verrouillé, sauvegardez et quittez le jeu. Faites une nouvelle copie du dossier `Saves` complet en dehors du dossier du jeu et de OneDrive. Conservez aussi la copie précédente. Créez et analysez un **ZIP contenant uniquement l’emplacement mis à jour**.
- Si l’application ne peut pas lire votre progression, analysez une autre sauvegarde.
- Si aucune condition n’est en attente et que le succès reste verrouillé après l’utilisation des dix éruptions, vérifiez que l’instantané actif est sélectionné. Sur la fiche du succès, choisissez **Toujours verrouillé** sous **Succès sur la plateforme** pour voir si un [essai expérimental sur une copie](#2-examiner-la-sauvegarde-et-préparer-un-essai) est disponible.

## 3. Que faire en jeu ?

Voici les actions que j’ai effectuées sur les copies de test pour les objectifs dont j’avais déjà rempli les conditions. Si vous devez encore préparer la copie, consultez la [section 2](#2-examiner-la-sauvegarde-et-préparer-un-essai). La [section 4](#4-charger-la-copie-vérifier-le-succès-et-restaurer-loriginal) explique comment la charger et restaurer l’original. Pour refaire un essai sur la même sauvegarde, repartez du ZIP d’origine. Gardez les deux archives privées.

### Succès à compteur

- **Danseur des airs :** Projetez un ennemi faible en l’air et achevez-le avec un enchaînement aérien. Répétez l’action au besoin.
- **Troupe de choc :** Parez une attaque signalée par un éclair jaune et éliminez l’ennemi avec l’attaque d’opportunité qui suit.
- **Tout le temps du monde :** Ramassez à nouveau des cristaux du temps. Plusieurs cristaux sont parfois nécessaires pour déclencher le succès.

J’ai sélectionné Danseur des airs et Troupe de choc sur la même copie de test et obtenu les deux succès. La condition de quête cachée possède son propre compteur, `m_currentCount`. La réparation le ramène à une unité sous le seuil et réactive les étapes associées.

### La Mangeuse d'hommes et Univers parallèle

Chargez la copie de test et laissez le chargement se terminer. La victoire contre chaque boss reste enregistrée et les actions suivantes sont réactivées. Je n’ai pas eu à recommencer les combats.

### The Silver Claw (Ubisoft Core)

Allez au point de voyage rapide des **Catacombes, dans les Profondeurs**. Partez vers la droite puis montez dans le petit couloir qui mène au crabe géant. Brisez sa pince blindée avec une éruption d’Athra et battez-le. J’ai obtenu le défi après avoir fait réapparaître le crabe et gagné de nouveau le combat. [Guide illustré de l’emplacement](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### Mixologist (Ubisoft Core)

Utilisez cette réparation seulement si vous avez déjà amélioré l’**efficacité des potions** au maximum. La copie de test ramène l’efficacité au niveau zéro, remet les améliorations en vente et rend exactement 1 950 cristaux du temps et une pièce de Xerxès.

Rachetez les trois améliorations auprès de la Mage au Refuge. Dans mon cas, répéter le dernier achat seul ne suffisait pas à faire avancer le défi bloqué à 2/3. Restaurez l’original après l’essai.

### Une fin honorable

Essayez cette réparation séparément et uniquement si vous avez déjà vaincu les huit guerriers perdus et le général et si la sauvegarde contient leurs insignes. La copie de test ramène temporairement la quête à une étape antérieure et retire ces neuf insignes. Évitez de continuer l’histoire sur cette copie.

1. Chargez la copie de test et regardez si le succès se déclenche.
2. Sinon, battez **un** guerrier restauré, dans les Profondeurs ou dans la Tour du silence. Dans ma partie, celui de la Tour a déclenché le succès.
3. Restaurez ensuite la sauvegarde d’origine.

En faisant réapparaître les guerriers, j’ai d’abord obtenu des insignes en double. Le succès s’est déclenché après le retour à une étape précédente de la quête et le retrait des insignes. La condition interne exacte reste inconnue. [Emplacements des guerriers chez PowerPyx](https://www.powerpyx.com/prince-of-persia-the-lost-crown-all-lost-warrior-locations/).

## 4. Charger la copie, vérifier le succès et restaurer l’original

1. Fermez le jeu et extrayez le ZIP de test dans un dossier temporaire.
2. Déplacez le dossier actuel en lieu sûr, hors de `Saves` et de OneDrive. Copiez le dossier de test `SaveSlotN` entier dans `Saves`. Évitez une arborescence comme `SaveSlot1/SaveSlot1`.
3. Lancez le jeu et chargez la sauvegarde de test. Si le chargement échoue, passez directement à l’étape 5. Suivez les instructions de l’**Aperçu de la réparation** dans le navigateur ou du **Rapport** dans l’application de bureau. La [section 3](#3-que-faire-en-jeu-) détaille les cas que j’ai testés.
4. Vérifiez la récompense sur la plateforme concernée. Les défis Core se trouvent dans Ubisoft Connect.
5. Quel que soit le résultat, fermez le jeu. Déplacez le dossier de test hors de `Saves` avant de remettre le dossier d’origine. **Ne fusionnez jamais les deux dossiers.** Comparez `lastSavedFolder.txt` au fichier du même emplacement dans la copie de sauvegarde effectuée juste avant le test. Vérifiez que le jeu charge la sauvegarde d’origine avant de reprendre votre partie ou les transferts par le cloud.

En restaurant la sauvegarde d’origine, vous perdrez les progrès réalisés sur la copie de test. Les succès déjà enregistrés par la plateforme devraient rester débloqués.

Vous pouvez [partager le résultat](https://github.com/MaestroMephisto/tlc-achievement-recovery/issues/new?template=01-result.yml) même si le succès reste verrouillé, ou [poser une question](https://github.com/MaestroMephisto/tlc-achievement-recovery/discussions/categories/q-a). Gardez vos sauvegardes, comparaisons complètes et identifiants de compte privés.

## 5. Détails techniques

Le rapport explique le format de la sauvegarde et les essais qui ont conduit aux réparations. [Enquête technique en anglais](../docs/SAVE_INVESTIGATION.md)

Dans le format essayé, le fichier actif `.AlkSave` contient un en-tête de 1 074 octets suivi d’un flux GZIP. Les données décompressées se composent de 21 octets suivis de JSON. Après modification, on actualise les longueurs little-endian aux positions 1 058 et 1 066 (64 bits), ainsi qu’à la position 17 dans les données décompressées (32 bits). La compression recalcule le CRC et la longueur finale du flux GZIP.

| Objectif | Quête interne | Hachage de la statistique |
|---|---|---:|
| Danseur des airs | `!AirDancer_KillNMEInTheAir` | 871282877 |
| Troupe de choc | `!Fearless_DoOpportunityAttacks` | -1031447560 |
| Tout le temps du monde | `!SpoilOfWar_EarnCrystals` | 459411207 |
| L'âme du guerrier | `!Silent Quest : Achievmeent WarriorWithin` | — |
| La Mangeuse d'hommes | `!MANTICORE MANAGEMENT` | — |
| Univers parallèle | `!QUEST1002_Silent_Achievement_CorruptedSargon` | — |

Les statistiques se trouvent dans le bloc GameStats de GameManager. Les éléments de quête figurent dans `m_questElementsFlatList`. Pour les réparations à compteur, l’élément d’identifiant 1 utilise `m_currentCount`. Même si la quête est terminée, son champ `m_currentState` peut afficher `DataNotLoaded`. Vérifiez l’élément racine (ID 0) et chacune des étapes.

Pour les boss, la condition de défaite enregistrée est conservée. La séquence principale est rouverte, l’action suivante repasse en attente avec `DataNotLoaded` et les actions ultérieures restent indisponibles jusqu’à son exécution. Pour le crabe, il faut aussi restaurer l’état d’apparition. Pour Mixologist, le stock de la Mage doit correspondre à l’inventaire et aux améliorations du joueur.

Les deux versions vérifient le JSON reconstruit et s’assurent que seul le contenu du fichier `.AlkSave` actif a changé dans le ZIP. L’application de bureau vérifie aussi que l’empreinte SHA-256 de l’archive source reste identique. Vérifiez le succès et le chargement de la sauvegarde restaurée dans le jeu. [Code et conseils pour poursuivre l’enquête, en anglais](../docs/SAVE_INVESTIGATION.md#extend)

## Sources et crédits

- [Save Game Completion Analyzer de GMP / PoPRuns](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) et [code source](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer).
- [PCGamingWiki, chemins des sauvegardes et Proton](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown).
- [Aide Ubisoft sur les sauvegardes manquantes ou corrompues sur Steam](https://www.ubisoft.com/en-us/help/article/000109503). Cette page ne confirme pas le problème de succès.
- [Prix des améliorations des potions](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/).
- [Défis Core d’Ubisoft Connect](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/).

Ce guide est une ressource communautaire indépendante. Le dépôt contient uniquement des données de test synthétiques.
