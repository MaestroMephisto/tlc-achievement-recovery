# Prince of Persia: The Lost Crown — Récupérer les succès manquants sans recommencer

[English](Guide_EN.md) · [Italiano](Guida_IT.md) · [Deutsch](Guide_DE.md) · [Español](Guide_ES.md) · **Français**

**PC / Steam et Ubisoft Connect · Procédure essayée sur une partie, décembre 2026**

## Comment ce guide a vu le jour

J’avais déjà vaincu la Manticore et le Sargon alternatif. En parcourant la liste des succès qui me manquaient, j’ai vu que ceux de ces deux boss y figuraient encore. J’ai vérifié mes autres objectifs sur Steam et Ubisoft Connect. Plusieurs restaient verrouillés, parfois avec un compteur à zéro.

J’ai cherché sur Internet si d’autres joueurs avaient rencontré le même problème. J’ai trouvé de nombreux [témoignages de joueurs](../docs/INVESTIGATING_OTHER_OBJECTIVES.md) et plusieurs outils pour examiner les sauvegardes. Je voulais pouvoir déclencher à nouveau dans ma partie l’événement qui aurait dû me donner le succès, sans tout recommencer. Aucun des outils que j’ai trouvés ne le permettait.

C’est seulement à ce moment-là que j’ai demandé à ChatGPT de m’aider à comprendre ce que le jeu avait enregistré. Les deux victoires figuraient encore dans ma sauvegarde. J’en ai modifié une copie pour voir si le jeu pouvait relancer les actions qui suivaient chaque combat. Les deux succès se sont débloqués au chargement de la copie, sans que j’aie à affronter de nouveau les boss.

Pour d’autres objectifs, j’ai dû répéter une action ou refaire un combat. Au total, j’ai récupéré **six succès et deux défis Core d’Ubisoft Connect**. Après les essais, j’ai restauré ma sauvegarde d’origine. J’ai publié l’outil et son code pour que d’autres joueurs puissent l’essayer avec leur propre sauvegarde.

Je jouais sur un PC et un appareil portable et je transférais ma partie via le cloud intégré au jeu d’Ubisoft. J’ignore si ces transferts ont joué un rôle dans le problème.

Utilise ces procédures uniquement si tu as déjà rempli les conditions de l’objectif. J’ai testé les huit procédures des tableaux ci-dessous dans ma partie. Pour les autres cas, consulte les [étapes de diagnostic en anglais](../docs/INVESTIGATING_OTHER_OBJECTIVES.md).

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

J’ai testé ces procédures sur une seule partie PC. La compatibilité dépend de la version du jeu et du format de la sauvegarde. Si le programme refuse une réparation, conserve ta sauvegarde d’origine.

Le catalogue reprend les 17 défis Core de l’index public. Vérifie leur progression dans Ubisoft Connect. [Couverture Core en anglais](../docs/DIAGNOSTIC_CATALOG.md#ubisoft-connect-core)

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

## 2. Examiner la sauvegarde et préparer un essai

Ouvre [TLC Achievement Recovery](https://maestromephisto.github.io/tlc-achievement-recovery/) dans ton navigateur. L’application traite le ZIP en local et ta sauvegarde reste sur ton appareil.

Si tu préfères travailler hors ligne, ouvre [TLC-Recovery.html](../offline/TLC-Recovery.html) sur GitHub, clique sur **Download raw file** (↓) et ouvre le fichier téléchargé dans ton navigateur.

1. Ouvre le ZIP d’un emplacement de sauvegarde. Dans **Analyser**, sélectionne le jeu de base sur Steam ou les défis Core d’Ubisoft Connect. Cherche l’objectif et vérifie son état sur la plateforme concernée. Choisis **Toujours verrouillé** si tu as rempli les conditions et que la récompense manque.
2. Sélectionne une réparation éprouvée ou une seule méthode expérimentale. Dans **Réparer**, confirme la copie de sécurité et les risques indiqués. Clique sur **Afficher l’aperçu**, vérifie les changements puis choisis **Télécharger le ZIP de test**.
3. Suis la section 4 pour charger la copie et restaurer l’original. D’autres événements peuvent se répéter et le chargement peut échouer. Repars du ZIP original à chaque essai.

L’application de bureau et le navigateur couvrent les 29 succès du jeu de base si la sauvegarde contient les données nécessaires. Six procédures avec ZIP ont fonctionné dans ma partie. Les modifications pour les 23 autres restent expérimentales. Pour L'âme du guerrier, essaie d’abord le pouvoir d’Athra manquant.

Pour **Détention**, relance d’abord uniquement l’étape du succès. En cas d’échec, essaie la variante qui inclut les étapes suivantes. Le geôlier reste vaincu dans les deux copies. Dans le navigateur, indique le résultat et clique sur **Télécharger le rapport**. Il contient uniquement l’objectif, la méthode et le résultat. Garde ta sauvegarde privée.

Après l’analyse du ZIP, ouvre **DLC · Mask of Darkness** sur ordinateur ou sélectionne le DLC dans le navigateur. Sept des onze succès proposent des essais expérimentaux si la séquence correspondante est terminée. Les quatre autres restent en observation. Je n’ai vérifié aucun de ces essais en jeu.

Ma sauvegarde indique la défaite d’Uvishka et la fin de la quête. Si **On ne meurt que deux fois** reste verrouillé, tu peux relancer l’étape sans nom après le combat (n° 12) ou celle de fin de quête (n° 16). J’ignore si l’une des deux attribue le succès. Vérifie l’aperçu, repars du ZIP d’origine et restaure ta sauvegarde après chaque essai.

### Avec l’application de bureau

Télécharge [le projet complet au format ZIP](https://github.com/MaestroMephisto/tlc-achievement-recovery/archive/refs/heads/main.zip) et décompresse-le en conservant l’arborescence des dossiers. L’ancienne version v0.2.0 ne propose que les huit procédures des tableaux ci-dessus. [Lancer l’application de bureau](../README.md#graphical-interface)

L’application de bureau utilise la langue du système si elle est disponible. Si Ubisoft Connect affiche les succès en anglais, tu peux garder l’interface en français. Dans **Noms des succès**, choisis **Français**, **Anglais** ou **Les deux**. Sur ordinateur, le menu se trouve sous **Langue**. Dans le navigateur, il apparaît à côté du filtre des objectifs après l’ouverture du ZIP. Les noms des défis Core restent en anglais.

1. Choisis le ZIP d’origine de ton emplacement dans **ZIP d’origine** et clique sur **Analyser la sauvegarde**. Vérifie sur la plateforme concernée si l’objectif est toujours verrouillé.
2. Pour les six succès et les deux défis Core des tableaux, choisis ton objectif dans **Procédures testées**.
3. Pour les 23 autres succès du jeu de base, ouvre **Essais expérimentaux**. Choisis le succès dans **Succès** et une seule méthode dans **Méthode**. Clique sur **Aperçu** et vérifie les changements. Les méthodes disponibles dépendent des données de ta sauvegarde.
4. Vérifie que le nom de fichier dans **ZIP de test** est nouveau. Confirme que tu as rempli les conditions, que l’objectif est toujours verrouillé et que tu as une copie de secours intacte. Pour un essai expérimental, confirme aussi que tu acceptes le risque et que tu restaureras ta copie de secours. Clique sur **Créer le ZIP de test** et suis les instructions de **Rapport**.

Utilise le navigateur pour comparer des instantanés ou télécharger le rapport de résultat au format JSON.

### Comprendre le résultat

`Ended` est un état interne. Compare la progression indiquée à ta liste de succès et de défis sur les plateformes concernées. Pour consulter la progression générale du jeu, tu peux aussi utiliser le [Save Game Completion Analyzer de GMP / PoPRuns](https://popruns.github.io/pop-tlc/save-analyzer/).

### Identifier le pouvoir d’Athra manquant

Pour obtenir **L'âme du guerrier**, tu dois utiliser les dix pouvoirs d’Athra du jeu de base. Dans ma sauvegarde, seule la condition `Focus Anti Air` restait ouverte. Elle correspond à **Shahbaz’ Spirit**. Je n’avais probablement jamais utilisé ce pouvoir. Je l’ai équipé à un arbre Wak-Wak, puis utilisé en jeu. Le succès s’est débloqué sur ma sauvegarde d’origine, sans aucune modification.

Essaie les pouvoirs encore en attente sur ta sauvegarde d’origine. En cas de doute, utilise les dix l’un après l’autre.

## 3. Que faire en jeu ?

Crée le ZIP de test avec l’une des deux interfaces de la section 2. Charge la copie en suivant la section 4, puis effectue l’action qui correspond à ton objectif. Repars du ZIP d’origine à chaque essai et garde les deux archives privées.

### Succès à compteur

- **Danseur des airs :** Projette un ennemi faible en l’air et achève-le avec un enchaînement aérien. Répète l’action au besoin.
- **Troupe de choc :** Pare une attaque signalée par un éclair jaune et élimine l’ennemi avec l’attaque d’opportunité qui suit.
- **Tout le temps du monde :** Ramasse à nouveau des cristaux du temps. Plusieurs cristaux sont parfois nécessaires pour déclencher le succès.

J’ai sélectionné Danseur des airs et Troupe de choc sur la même copie de test et obtenu les deux succès. La condition de quête cachée possède son propre compteur, `m_currentCount`. La réparation le ramène à une unité sous le seuil et réactive les étapes associées.

### La Mangeuse d'hommes et Univers parallèle

Charge la copie de test et laisse le chargement se terminer. La victoire contre chaque boss reste enregistrée et les actions suivantes sont réactivées. Je n’ai pas eu à recommencer les combats.

### The Silver Claw (Ubisoft Core)

Va au point de voyage rapide des **Catacombes, dans les Profondeurs**. Pars vers la droite puis monte dans le petit couloir qui mène au crabe géant. Brise sa pince blindée avec un pouvoir d’Athra et bats-le. J’ai obtenu le défi après avoir fait réapparaître le crabe et gagné de nouveau le combat. [Guide illustré de l’emplacement](https://video-game-guide-walkthrough.supersoluce.com/solution/prince-of-persia-the-lost-crown-guide-walkthrough/achievements-trophies-and-hidden-challenges/the-silver-claw/).

### Mixologist (Ubisoft Core)

Utilise cette réparation seulement si tu as déjà amélioré l’**efficacité des potions** au maximum. La copie de test ramène l’efficacité au niveau zéro, remet les améliorations en vente et rend exactement 1 950 cristaux du temps et une pièce de Xerxès.

Rachète les trois améliorations auprès de la Mage au Refuge. Dans mon cas, répéter le dernier achat seul ne suffisait pas à faire avancer le défi bloqué à 2/3. Restaure l’original après l’essai.

### Une fin honorable

Essaie cette réparation séparément et uniquement si tu as déjà vaincu les huit guerriers perdus et le général et si la sauvegarde contient leurs insignes. La copie de test ramène temporairement la quête à une étape antérieure et retire ces neuf insignes. Évite de continuer l’histoire sur cette copie.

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
| Danseur des airs | `!AirDancer_KillNMEInTheAir` | 871282877 |
| Troupe de choc | `!Fearless_DoOpportunityAttacks` | -1031447560 |
| Tout le temps du monde | `!SpoilOfWar_EarnCrystals` | 459411207 |
| L'âme du guerrier | `!Silent Quest : Achievmeent WarriorWithin` | — |
| La Mangeuse d'hommes | `!MANTICORE MANAGEMENT` | — |
| Univers parallèle | `!QUEST1002_Silent_Achievement_CorruptedSargon` | — |

Les statistiques se trouvent dans le bloc GameStats de GameManager. Les éléments de quête figurent dans `m_questElementsFlatList`. Pour les réparations à compteur, l’élément d’identifiant 1 utilise `m_currentCount`. L’état extérieur `DataNotLoaded` de la quête est généralement conservé.

Pour les boss, la condition de défaite enregistrée est conservée. La séquence principale est rouverte, l’action suivante repasse en attente avec `DataNotLoaded` et les actions ultérieures restent indisponibles jusqu’à son exécution. Pour le crabe, il faut aussi restaurer l’état d’apparition. Pour Mixologist, le stock de la marchande doit correspondre à l’inventaire et aux améliorations du joueur.

Les deux versions vérifient le JSON reconstruit et s’assurent que seul le contenu du fichier `.AlkSave` actif a changé dans le ZIP. L’application de bureau vérifie aussi que l’empreinte SHA-256 de l’archive source reste identique. Vérifie le succès et le chargement de la sauvegarde restaurée dans le jeu. [Code et conseils pour poursuivre l’enquête, en anglais](../docs/SAVE_INVESTIGATION.md#extend)

## Sources et crédits

- [Save Game Completion Analyzer de GMP / PoPRuns](https://steamcommunity.com/sharedfiles/filedetails/?id=3570109146) et [code source](https://github.com/PoPRuns/popruns.github.io/tree/main/pop-tlc/save-analyzer).
- [PCGamingWiki, chemins des sauvegardes et Proton](https://www.pcgamingwiki.com/wiki/Prince_of_Persia%3A_The_Lost_Crown).
- [Aide Ubisoft sur les sauvegardes manquantes ou corrompues sur Steam](https://www.ubisoft.com/en-us/help/article/000109503). Cette page ne confirme pas le problème de succès.
- [Prix des améliorations des potions](https://guides4gamers.com/prince-of-persia-the-lost-crown/pois/vendors/).
- [Défis Core d’Ubisoft Connect](https://www.exophase.com/game/prince-of-persia-the-lost-crown-uplay/challenges/).

Ce guide est une ressource communautaire indépendante. Le dépôt contient uniquement des données de test synthétiques.
