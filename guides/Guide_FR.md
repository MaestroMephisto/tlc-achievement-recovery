# Prince of Persia: The Lost Crown — Récupérer les succès manquants sans recommencer

[English](Guide_EN.md) · [Italiano](Guida_IT.md) · [Deutsch](Guide_DE.md) · [Español](Guide_ES.md) · **Français**

**PC / Steam et Ubisoft Connect · Procédure essayée sur une partie, décembre 2026**

## À quoi sert ce guide

Tu as rempli un objectif dans The Lost Crown, mais le succès Steam ou le défi Ubisoft Connect reste verrouillé ? Vérifie d’abord si ta propre sauvegarde contient déjà la progression requise.

Le projet est né lorsque j’ai demandé de l’aide à ChatGPT pour des succès qui restaient verrouillés dans ma partie. Avec son aide, j’ai étudié la sauvegarde, essayé les étapes dans le jeu et publié l’outil pour que d’autres joueurs puissent les utiliser avec leurs propres sauvegardes.

J’ai joué avec le même exemplaire Steam sur un PC et un appareil portable. Je transférais ma partie via le cloud intégré au jeu d’Ubisoft. J’ai récupéré **six succès et deux défis Core d’Ubisoft Connect**. Pour chaque essai, j’ai modifié une copie temporaire de ma sauvegarde, relancé les événements en jeu puis restauré l’original. J’ignore quel rôle les transferts par le cloud ont pu jouer.

J’ai testé dans ma partie les huit procédures des deux tableaux ci-dessous. Pour un autre succès ou défi Core, consulte les [étapes de diagnostic pour les autres objectifs](../docs/INVESTIGATING_OTHER_OBJECTIVES.md) en anglais.

| Succès | Méthode essayée en jeu |
|---|---|
| All the Time in the World | Réactiver le compteur à 9 999, puis ramasser de nouveaux cristaux du temps. |
| Air Dancer | Réactiver le compteur à 29, puis éliminer un ennemi en l’air. |
| Shock Trooper | Réactiver le compteur à 19, puis éliminer un ennemi avec une attaque d’opportunité. |
| The Maneater | Relancer les actions qui suivent la victoire contre la manticore. |
| Parallel Universe | Relancer les actions qui suivent la victoire contre le Sargon alternatif. |
| An Honorable End | Ramener temporairement la quête terminée à l’étape du premier guerrier perdu, puis en vaincre un à nouveau. |

| Défi Core d’Ubisoft Connect | Méthode essayée en jeu |
|---|---|
| The Silver Claw | Faire réapparaître le crabe géant et le vaincre à nouveau. |
| Mixologist | Remettre en vente les trois améliorations d’efficacité des potions déjà achetées, puis les racheter. |

Ces méthodes ont été essayées manuellement au cours d’une partie sur PC. La sortie du script Python d’origine a été comparée aux fichiers corrigés manuellement avec succès dans le jeu. Les tests automatisés utilisent des sauvegardes synthétiques. La compatibilité dépend de la version du jeu et du format de la sauvegarde. Si le programme refuse une réparation, conserve ta sauvegarde d’origine.

Le catalogue en lecture seule reprend les 17 défis Core de l’index public. Consultez leur progression dans Ubisoft Connect. Les deux procédures ci-dessus ont été essayées en jeu. [Couverture Core en anglais](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

## 1. Trouver la sauvegarde et en faire une copie

1. Sauvegarde à un arbre Wak-Wak, note le numéro de l’emplacement et quitte complètement le jeu.
2. Sous Windows, appuie sur **Win + R**, colle le chemin ci-dessous et appuie sur **Entrée**.

   ```text
   shell:Personal\My Games\Prince Of Persia The Lost Crown
   ```

   Ce chemin part de ton dossier **Documents** actuel, même s’il se trouve dans [OneDrive](https://learn.microsoft.com/sharepoint/redirect-known-folders). Sur mon PC, le chemin fixe `%USERPROFILE%\Documents` ne menait pas au dossier du jeu. Si le dossier ne s’ouvre pas, appuie sur **Win + R**, saisis seulement `shell:Personal`, puis ouvre `My Games` et `Prince Of Persia The Lost Crown`.

3. Tu verras généralement un seul dossier portant l’identifiant de ton compte de jeu. Cet identifiant a la forme d’un GUID, avec cinq groupes de chiffres et de lettres de `a` à `f` au format `8-4-4-4-12`. Le code ci-dessous est fictif.

   ```text
   My Games\Prince Of Persia The Lost Crown\
   └── 01234567-89ab-4cde-8f01-23456789abcd
       └── Saves
           ├── SaveSlot1
           ├── SaveSlot2
           └── SaveSlot3
   ```

4. Ouvre le dossier portant **ton identifiant**, puis `Saves`. Chaque dossier `SaveSlot` correspond à un emplacement dans le jeu. Par exemple, choisis `SaveSlot3` pour le troisième. Seules les sauvegardes présentes sur le PC apparaissent ici. S’il y a plusieurs identifiants, vérifie sous lequel la sauvegarde que tu viens de faire a été mise à jour. Conserve les noms des dossiers.
5. Copie **tout le dossier `Saves`** en lieu sûr, en dehors du dossier du jeu et de OneDrive. Garde cette copie intacte.
6. Compresse au format ZIP **uniquement le dossier complet de l’emplacement à tester**. Pour le premier emplacement, l’archive doit contenir `SaveSlot1` à la racine, avec `lastSavedFolder.txt` et tous les sous-dossiers `Save_…` à l’intérieur. Un seul fichier `.AlkSave` ne suffit pas.

   ```text
   SaveSlot1/
       lastSavedFolder.txt
       Save_<timestamp>/
           PopSaveGameSlot1Index0.AlkSave
           ...
   ```

Sous Linux ou sur Steam Deck, le chemin Windows se trouve dans le préfixe Proton du jeu (ID Steam 2751000).

Sous Windows, utilise la compression ZIP de l’Explorateur de fichiers, PowerShell 7 ou 7-Zip. La commande `Compress-Archive` de Windows PowerShell 5.1 peut mettre des barres obliques inverses dans les chemins de l’archive, que l’outil refuse.

Le nombre dans `lastSavedFolder.txt` correspond à celui qui suit `Save_` dans le nom du dossier que le jeu charge. La date de modification d’un fichier n’est pas suffisante pour le déterminer. Utilise un seul appareil pendant le test et évite d’envoyer la sauvegarde de test dans le cloud. Si OneDrive ou un autre service interfère, mets cette synchronisation en pause et garde une copie de secours indépendante. Laisse Steam et Ubisoft Connect connectés pour la vérification des récompenses.

## 2. Examiner la sauvegarde et préparer un essai hors ligne

Le site est hors ligne. Ouvre [TLC-Recovery.html](../offline/TLC-Recovery.html) sur GitHub, clique sur **Download raw file** (↓) et ouvre le fichier téléchargé dans ton navigateur. Si tu as déjà extrait le dépôt, ouvre `offline/TLC-Recovery.html`. Le ZIP est traité sur ton appareil.

1. Ouvre le ZIP d’un emplacement de sauvegarde. Dans **Analyser**, sélectionne le jeu de base sur Steam et cherche le succès. Vérifie son état dans Steam et choisis **Toujours verrouillé** si tu as déjà rempli l’objectif.
2. Sélectionne une réparation éprouvée ou une seule méthode expérimentale. Dans **Réparer**, confirme la copie de sécurité et les risques indiqués. Clique sur **Afficher l’aperçu**, vérifie les changements puis choisis **Télécharger le ZIP de test**.
3. Suis la section 4 pour charger la copie et restaurer l’original. D’autres événements peuvent se répéter et le chargement peut échouer. Repars du ZIP original à chaque essai.

Le navigateur couvre les 29 succès du jeu de base si la sauvegarde contient les données nécessaires. Six procédures avec ZIP ont fonctionné dans ma partie. Les modifications pour les 23 autres restent expérimentales et sont réservées au navigateur. Pour Warrior Within, essaie d’abord le pouvoir d’Athra manquant.

Pour **Time Served**, relance d’abord uniquement l’étape du succès. En cas d’échec, essaie la variante qui inclut les étapes suivantes. Le geôlier reste vaincu dans les deux copies. Indique le résultat et clique sur **Télécharger le rapport**. Il contient uniquement l’objectif, la méthode et le résultat. Garde ta sauvegarde privée.

Je n’ai pas encore joué à *Mask of Darkness*. J’ajouterai les procédures de récupération après les avoir essayées en jeu. Le catalogue recense les succès du DLC pour les étudier en lecture seule.

Dans l’[interface graphique](../README.md#graphical-interface), lance `tlc_recovery_gui.py`, choisis le ZIP source et clique sur **Inspect save**. Pour préparer une copie de test, sélectionne les réparations nécessaires, confirme que tu as déjà atteint ces objectifs et clique sur **Create test ZIP**. Les exemples ci-dessous utilisent la ligne de commande.

Place `tlc_achievement_recovery.py` à côté de ton ZIP et utilise Python 3.11–3.14. Le programme utilise la bibliothèque standard de Python et fonctionne hors ligne.

```powershell
py -3 tlc_achievement_recovery.py inspect SaveSlot1.zip
```

Sous Linux ou macOS, remplace `py -3` par `python3`. L’inspection se fait en lecture seule. Cet exemple utilise des valeurs synthétiques :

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

`Ended` est un état interne. Compare la progression indiquée à ta liste de succès et de défis sur les plateformes concernées. Pour consulter la progression générale du jeu, tu peux aussi utiliser le [Save Game Completion Analyzer de GMP / PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/).

### Identifier le pouvoir d’Athra manquant

Pour obtenir **Warrior Within**, tu dois utiliser les dix pouvoirs d’Athra du jeu de base. Dans ma sauvegarde, seule la condition `Focus Anti Air` restait ouverte. Elle correspond à **Shahbaz’ Spirit**. Je n’avais probablement jamais utilisé ce pouvoir. Je l’ai équipé à un arbre Wak-Wak, puis utilisé en jeu. Le succès s’est débloqué sur ma sauvegarde d’origine, sans aucune modification.

Essaie les pouvoirs encore en attente sur ta sauvegarde d’origine. En cas de doute, utilise les dix l’un après l’autre.

## 3. Préparer une sauvegarde de test

Utilise `repair` uniquement pour des objectifs déjà atteints. Donne un nouveau nom au ZIP de sortie et choisis un dossier local accessible en écriture, sur un système de fichiers compatible avec les liens physiques, comme NTFS, APFS ou ext4. L’archive source est ouverte en lecture seule. Si un prérequis manque ou si le format est inconnu, le programme s’arrête. Garde les deux ZIP privés car ils contiennent tes données de jeu.

Pars d’une copie intacte et utilise un nom de sortie différent à chaque essai.

### Succès à compteur

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Air_TEST.zip --fix air-dancer --confirm-earned
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Shock_TEST.zip --fix shock-trooper --confirm-earned
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crystals_TEST.zip --fix crystals --confirm-earned
```

- **Air Dancer :** Projette un ennemi faible en l’air et achève-le avec un enchaînement aérien. Répète l’action au besoin.
- **Shock Trooper :** Pare une attaque signalée par un éclair jaune et élimine l’ennemi avec l’attaque d’opportunité qui suit.
- **All the Time in the World :** Ramasse à nouveau des cristaux du temps. Plusieurs cristaux sont parfois nécessaires pour déclencher le succès.

`--fix air-dancer shock-trooper` permet de combiner les deux réparations. Cette combinaison a fonctionné dans ma partie. La condition de quête cachée possède son propre compteur, `m_currentCount`. La réparation le ramène à une unité sous le seuil et réactive les étapes associées.

### The Maneater et Parallel Universe

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Bosses_TEST.zip --fix maneater parallel-universe --confirm-earned
```

Charge la copie de test et laisse le chargement se terminer. La victoire contre chaque boss reste enregistrée et les actions suivantes sont réactivées. Je n’ai pas eu à recommencer les combats.

### The Silver Claw (Ubisoft Core)

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Crab_TEST.zip --fix silver-claw --confirm-earned
```

Va au point de voyage rapide des **Catacombes, dans les Profondeurs**. Pars vers la droite puis monte dans le petit couloir qui mène au crabe géant. Brise sa pince blindée avec un pouvoir d’Athra et bats-le. J’ai obtenu le défi après avoir fait réapparaître le crabe et gagné de nouveau le combat. [Guide illustré de l’emplacement](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### Mixologist (Ubisoft Core)

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip Potions_TEST.zip --fix mixologist --confirm-earned
```

Utilise cette réparation seulement si tu as déjà amélioré l’**efficacité des potions** au maximum. La copie de test ramène l’efficacité au niveau zéro, remet les améliorations en vente et rend exactement 1 950 cristaux du temps et une pièce de Xerxès.

Rachète les trois améliorations auprès de la Mage au Refuge. Dans mon cas, répéter le dernier achat seul ne suffisait pas à faire avancer le défi bloqué à 2/3. Restaure l’original après l’essai.

### An Honorable End

```powershell
py -3 tlc_achievement_recovery.py repair SaveSlot1.zip LostWarrior_TEST.zip --fix honorable-end --confirm-earned
```

Utilise cette réparation uniquement si tu as déjà vaincu les huit guerriers perdus et le général et si la sauvegarde contient leurs insignes. La copie de test ramène temporairement la quête à une étape antérieure et retire ces neuf insignes. Évite de continuer l’histoire sur cette copie.

1. Charge la copie de test et regarde si le succès se déclenche.
2. Sinon, bats **un** guerrier restauré, dans les Profondeurs ou dans la Tour du silence. Dans ma partie, celui de la Tour a déclenché le succès.
3. Restaure ensuite la sauvegarde d’origine.

En faisant réapparaître les guerriers, j’ai d’abord obtenu des insignes en double. Le succès s’est déclenché après le retour à une étape précédente de la quête et le retrait des insignes. La condition interne exacte reste inconnue. [Emplacements des guerriers chez PowerPyx](https://www.powerpyx.com/prince-of-persia-the-lost-crown-all-lost-warrior-locations/).

## 4. Charger la copie, vérifier le succès et restaurer l’original

1. Ferme le jeu et extrais le ZIP de test dans un dossier temporaire.
2. Renomme le dossier de ton emplacement actuel ou déplace-le dans un endroit sûr. Copie le dossier de test `SaveSlotN` entier dans `Saves`. Évite une arborescence comme `SaveSlot1/SaveSlot1`.
3. Lance le jeu avec Steam et Ubisoft Connect connectés. Charge l’emplacement et effectue l’action qui correspond à la réparation.
4. Vérifie la récompense sur la plateforme concernée. Les défis Core se trouvent dans Ubisoft Connect.
5. Quitte complètement le jeu. Retire l’emplacement de test et restaure le dossier de sauvegarde d’origine. Vérifie que le jeu le charge correctement avant de reprendre ta partie ou les transferts par le cloud.

Restaure immédiatement l’original si le jeu ne charge pas la sauvegarde de test ou si le succès reste bloqué.

## 5. Détails techniques

Le rapport explique le format de la sauvegarde et les essais qui ont conduit aux réparations. [Enquête technique en anglais](../docs/SAVE_INVESTIGATION.md)

Dans le format essayé, le fichier actif `.AlkSave` contient un en-tête de 1 074 octets suivi d’un flux GZIP. Les données décompressées se composent de 21 octets suivis de JSON. Après modification, on actualise les longueurs little-endian aux positions 1 058 et 1 066 (64 bits), ainsi qu’à la position 17 dans les données décompressées (32 bits). La compression recalcule le CRC et la longueur finale du flux GZIP.

| Objectif | Quête interne | Hachage de la statistique |
|---|---|---:|
| Air Dancer | `!AirDancer_KillNMEInTheAir` | 871282877 |
| Shock Trooper | `!Fearless_DoOpportunityAttacks` | -1031447560 |
| All the Time in the World | `!SpoilOfWar_EarnCrystals` | 459411207 |
| Warrior Within | `!Silent Quest : Achievmeent WarriorWithin` | — |
| The Maneater | `!MANTICORE MANAGEMENT` | — |
| Parallel Universe | `!QUEST1002_Silent_Achievement_CorruptedSargon` | — |

Les statistiques se trouvent dans le bloc GameStats de GameManager. Les éléments de quête figurent dans `m_questElementsFlatList`. Pour les réparations à compteur, l’élément d’identifiant 1 utilise `m_currentCount`. L’état extérieur `DataNotLoaded` de la quête est généralement conservé.

Pour les boss, la condition de défaite enregistrée est conservée. La séquence principale est rouverte, l’action suivante repasse en attente avec `DataNotLoaded` et les actions ultérieures restent indisponibles jusqu’à son exécution. Pour le crabe, il faut aussi restaurer l’état d’apparition. Pour Mixologist, le stock de la marchande doit correspondre à l’inventaire et aux améliorations du joueur.

Le programme vérifie le JSON reconstruit, valide le ZIP et s’assure que seul le fichier `.AlkSave` actif a changé. Il compare le SHA-256 de l’archive source avant d’attribuer son nouveau nom à la sortie. Vérifie le succès et le chargement de la sauvegarde restaurée dans le jeu.

## Sources et crédits

- [Save Game Completion Analyzer de GMP / PoPRuns](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) et [code source](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer).
- [PCGamingWiki, chemins des sauvegardes et Proton](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown).
- [Aide Ubisoft sur les sauvegardes manquantes ou corrompues sur Steam](https://www.ubisoft.com/en-us/help/article/000109503). Cette page ne confirme pas le problème de succès.
- [Prix des améliorations des potions](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/).
- [Défis Core d’Ubisoft Connect](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/).

Ce guide est une ressource communautaire indépendante. Le dépôt contient uniquement des données de test synthétiques.
