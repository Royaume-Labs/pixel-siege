# Journal des modifications

Ce que les joueurs lisent : seulement ce qu'ils voient et ressentent, jamais
de technique. À chaque démarrage du serveur, le bot Discord annonce sur son
salon la dernière version de ce fichier qui n'a pas encore été annoncée : une
carte courte avec les puces de sa rubrique `### À retenir` (6 au plus).
Tout le reste de la version s'affiche dans le jeu, page « Mises à jour ».
Écrivez les puces en français, courtes et concrètes.
Une version est annoncée quand son en-tête `## [x.y.z] - AAAA-MM-JJ` est dans le
fichier : ajoutez-le au moment de la publier, jamais avant. Chaque version n'est
annoncée qu'une fois.

## [0.6.0] - 2026-12-30

### À retenir

- Une balise d’appel se dresse avec les trois stations pendant la pause : activez-la pour lancer la vague suivante sur-le-champ. Un rayon lumineux monte au ciel, la foudre frappe, et les premiers zombies sortent du sol là où elle est tombée.
- Les trois stations forment un triangle autour de vous, la balise au milieu.
- Un pistolet jeté se ramasse : il retourne à sa place et ne remplace plus votre arme principale.
- Les zombies arrivent plus vite : il ne s’écoule jamais plus d’une seconde et demie entre deux, et jusqu’à 64 peuvent être debout à la fois.
- Une vague compte 40 % de zombies classiques et 60 % de variants, parmi ceux que la vague débloque.

### Balise d’appel

- La balise apparaît en même temps que le ravitaillement, l’établi et l’armurerie, au milieu des trois, et s’utilise comme eux avec la touche des stations.
- Son écran n’a qu’un bouton, « Appeler la vague » : la pause s’achève et la vague suivante part à l’instant. En escouade, c’est la vague de tout le monde qui part.
- À l’appel, un halo lumineux s’élève de la balise jusqu’au ciel ; en le touchant, il déclenche la foudre. Les six premiers zombies de la vague remontent du sol là où elle a frappé, puis les autres arrivent comme dans toute vague.
- La balise reste allumée le temps de voir son rayon, puis les stations disparaissent avec elle.

### Armes

- Une arme ramassée va toujours dans l’emplacement de sa taille : un pistolet jeté puis repris revient à sa place, et un fusil ramassé remplace le fusil porté, jamais le pistolet.

### Vagues

- Le rythme d’arrivée des zombies double sur les vagues courtes : il ne s’écoule jamais plus d’une seconde et demie entre deux, au lieu de plus de trois sur une vague de soixante. Les vagues longues gardent leur durée.
- Jusqu’à 64 zombies sont debout en même temps, au lieu de 48.
- Les vagues comptent 40 % de zombies classiques et 60 % de variants (rapide, hurleur, blindé…), parmi ceux que la vague a débloqués.

## [0.5.2] - 2026-12-29

### À retenir

- Une partie dont le bouclier garde une fraction de point se reprend de nouveau : le jeu la disait à tort disparue du serveur, alors qu’elle était bien là.

### Sauvegardes

- Un coup peut laisser le bouclier avec une fraction de point. Une partie dans ce cas refusait de se reprendre alors que le serveur la gardait bien : elle se reprend de nouveau, bouclier compris.
- Tant que le bouclier gardait cette fraction, la partie ne s’enregistrait plus entre deux vagues : elle s’enregistre de nouveau.

## [0.5.1] - 2026-12-28

### À retenir

- Le jeu règle tout seul sa qualité en fonction de votre machine, et la résolution suit les images par seconde : sur un PC portable, le jeu s’adapte au lieu de ramer.
- Une barre d’endurance sous la vie : le sprint, les roulades, les glissades et le super saut la puisent, le repos la remplit. Vide, vous êtes essoufflé et le sprint ne repart qu’avec un peu d’air.
- Un zombie se tire dès qu’il sort du sol : plus une balle ni une grenade de perdue sur une vague qui remonte.
- Les statistiques sont séparées entre le solo et le multijoueur : une vague atteinte en escouade ne compte pas pour votre solo, et votre meilleure vague suit votre partie en cours.
- Les cadeaux de skins ne s’annoncent qu’une fois : « Plus tard » les laisse dans la boutique sans vous les redire à chaque retour.
- Le bot Discord connaît votre fiche : `/profil` montre votre tenue et sa photo, vos statistiques solo et multijoueur et vos ROY ; `/classement` se parcours par mode et par onglet.

### Performances

- Au premier lancement, le jeu lit votre carte graphique et choisit la qualité conseillée : élevée sur une carte dédiée, moyenne sur le processeur d’un PC portable, basse sur une machine sans carte. L’écran des réglages dit ce qu’il a reconnu.
- En qualité « Auto », la résolution baisse toute seule quand les images par seconde tombent, et remonte quand la machine a de la marge. Rien ne bouge si vous plafonnez vous-même les images par seconde.
- Les zombies hors champ ne sont plus dessinés, et ils ne projettent plus d’ombre en qualité moyenne : c’est la moitié du travail en moins dans les moments chargés.
- Le royaume se dessine moins loin en qualité moyenne et basse, et le brouillard s’épaissit d’autant pour que rien ne se coupe à l’œil.
- Les modèles des zombies de la prochaine vague se chargent pendant la pause, et non à leur première apparition au milieu du combat.
- Les tirs n’allument plus de lumière à chaque tir en qualité moyenne : chaque lumière coûte sur chaque pixel, et chaque lumière allumée ou éteinte recompilait tous les shaders.
- Plus d’objets créés à chaque image : les à-coups liés au nettoyage de la mémoire disparaissent.

### Endurance

- Une barre d’endurance, fine et ambre, sous la barre de vie. Elle se vide en sprintant, et chaque roulade, glissade ou super saut en coûte un morceau.
- Elle se remplit dès que vous arrêtez de vous dépenser, après un court instant.
- Une barre vide vous essouffle : le sprint s’arrête, et il ne reprend que lorsque vous avez repris un peu d’endurance. Les roulades et le super saut refusent aussi de partir sans assez d’endurance.

### Interface

- La carte du joueur (nom, vie, endurance, ROY) se pose sur un fond translucide et flouté, comme celles des armes, de la vague et de la carte.
- Un seul second souffle est montré, à gauche des ROY : c’est celui qu’une partie tient.
- La minimap dit quelle touche ouvre la carte du royaume en grand.
- L’écusson tricolore des Gilets jaunes affiche son rouge.

### Commandes

- Deux emplacements d’armes, et pas neuf : les commandes n’en listent que deux, comme le sac.
- Les touches s’écrivent comme sur votre clavier, et non comme sur un clavier américain : un Z azerty reste un Z, partout dans le jeu, dès la première visite.

### Butin

- Les caisses militaires contiennent parfois deux grenades ou une trousse de soin, en plus des munitions, des soins et du bouclier.

### Boutique

- Sur la page d’un skin, chaque pièce pas encore possédée a son bouton d’achat dans « Contenu du skin », toujours en deux clics ; cliquer sur la pièce ouvre toujours sa page pour l’essayer.
- Le bouton « Acheter ses pièces séparément » disparaît de la page d’un skin : la vue « Pièces séparées » reste en haut de la boutique.
- Le vestiaire le dit clair : un essai ne s’achète pas ici, mais à la boutique, pièce par pièce ou en skin complet.

### Cadeaux

- Un skin offert n’est annoncé qu’une fois à l’arrivée. « Récupérer » le prend, « Plus tard » le laisse dans la boutique, marqué « Cadeau », sans vous le redire à chaque retour ou à chaque mise à jour du jeu.

### Statistiques

- Solo et multijoueur sont comptés à part : les zombies tués, les parties et la meilleure vague.
- La meilleure vague est envoyée au fur et à mesure, à chaque vague commencée, terminée et à chaque fois que vous quittez : votre fiche Discord est à jour pendant votre partie, et plus seulement à sa fin.
- En reprenant une partie laissée sur l’écran des améliorations, la vague que vous veniez de finir n’est plus annoncée comme si elle commençait.

### Discord

- `/profil` montre un joueur comme le jeu le connaît : ses statistiques et ses rangs en solo et en multijoueur, la tenue qu’il porte avec sa photo, les skins de ses armes, ce qu’il possède et les ROY sur son compte. La carte prend la couleur de la rareté de sa tenue.
- `/classement` se change en un clic d’onglet : Zombies ou Vagues, Solo ou Multijoueur ; un bouton « Mon profil » ouvre votre fiche.
- `/stats` donne le jeu en chiffres et les meilleurs en solo ; `/aide` liste ce que sait faire le bot.
- Les salons annoncés ont un bouton « Rejoindre la partie ».
- La tenue que vous portez au vestiaire est partagée automatiquement avec le bot, avec sa photo.

## [0.5.0] - 2026-12-28

### À retenir

- Une partie en solo reprend exactement où elle s'est arrêtée, en pleine vague comme sur l'écran des améliorations : quitter ou fermer l'onglet n'enlève plus rien.
- Le panneau Multijoueur liste toutes les parties, privées comprises : joueurs, vague, pause, depuis quand. La vôtre s'y reprend d'un clic, à tout moment.
- Tirer dans la tête fait trois fois plus de dégâts, à chaque fois, avec toutes les armes à distance. Ce n'est pas un coup critique : celui-ci reste le coup de lame qui porte juste par hasard.
- Les membres comptent : un tir dans un bras ou une jambe fait moins de dégâts, et un membre assez touché est arraché. Un zombie sans jambes rampe.
- Un zombie tué d'un tir à la tête tombe avec sa propre animation.
- Les mods proposés à la fin d'une vague sont les mêmes quand vous revenez : quitter sur l'écran des améliorations ne les change pas.

### Parties enregistrées

- Reprendre une partie en solo la remet telle que vous l'avez laissée : votre place, votre vie, votre bouclier, vos munitions, l'arme en main, les grenades et les trousses, vos mods, la vague en cours avec les zombies déjà là et ceux à venir, les coffres ouverts, le butin au sol, les armes posées et les stations de la pause.
- La partie est enregistrée chaque fois que vous pouvez la quitter : à la pause, sur l'écran des améliorations, après un choix, à la sortie d'une station, au début de chaque vague, en quittant pour le menu, et en fermant l'onglet.
- Pendant une vague, elle est enregistrée toutes les 20 secondes : un onglet fermé d'un coup ne fait jamais perdre plus.
- La ROY que la vague vient de rapporter est conservée : quitter pile quand les améliorations apparaissent, puis revenir et choisir, paie la vague comme si de rien n'était.
- La reprise retrouve l'heure du ciel et ce que le hasard allait donner : les zombies à venir et le butin à tomber sont les mêmes que si vous n'étiez pas parti.
- Un joueur à terre garde la seconde chance qu'on lui proposait, avec le temps qu'il lui restait pour la prendre.
- Le menu de la pause le dit : « La partie reste enregistrée là où vous la laissez, à reprendre plus tard. »
- « Recommencer » tient sa promesse : la partie qu'on recommence n'est plus à reprendre dans « Mes parties ».
- Une partie en ligne dont le salon a disparu reprend là où son hôte s'est arrêté, au lieu du début de la vague.
- Une partie enregistrée avant cette version reprend une dernière fois au début de sa vague, puis elle est gardée comme les autres.

### Multijoueur

- Le panneau Multijoueur a une liste unique, « Les parties » : toutes y figurent, publiques comme privées, avec leurs joueurs (« 3 / 12 »), la vague en cours ou « en attente », « en pause » quand toute l'escouade est dans son menu, et depuis quand la partie dure.
- Une partie où vous avez joué porte « REPRENDRE » : on la reprend à tout moment, en pleine vague compris, avec son équipement et l'endroit où l'on se tenait. Une partie publique porte « REJOINDRE ».
- Une partie privée d'autres joueurs se voit sans son code et reste protégée : on n'y entre que par son code.
- Les parties en ligne n'apparaissent plus dans « Mes parties » : elles appartiennent au serveur, pas à celui qui les a ouvertes. « Mes parties » ne garde que le solo.
- Une partie dont tout le monde est parti reste listée, même vide, et se retrouve après un redémarrage du serveur. Seule une partie terminée en disparaît.
- Les parties en ligne déjà dans « Mes parties » avant cette version y restent et reprennent comme avant.

### Combat

- Un tir à la tête inflige trois fois les dégâts d'un tir au corps, à chaque fois et avec toutes les armes à distance.
- Le coup critique reste ce qu'il était : un coup de lame qui porte juste par hasard, avec le réglage « Coups critiques » de l'établi. Il n'a rien à voir avec le tir à la tête.
- Un seul tir ne prend jamais plus de 60 % de la vie d'un zombie, à la tête comme ailleurs : un tir à la tête ne tue pas d'un coup un zombie en pleine santé.
- Un tir dans un bras fait 60 % des dégâts d'un tir au corps, un tir dans une jambe 75 %.
- Un bras ou une jambe assez touché est arraché ; un zombie sans jambes rampe, plus bas et plus lent.
- Un tir au corps qui prend assez de la vie d'un zombie lui ouvre un trou, jusqu'à trois.
- Le roi et son tigre n'ont pas de membre à viser : un tir vaut le même prix partout sur eux. Sur les zombies cuirassés et mutants, tout ce qui n'est pas la tête compte comme un coup au corps.
- Le bestiaire dit juste : « Tir à la tête : dégâts × 3 » était affiché sans jamais être appliqué.

## [0.4.0] - 2026-12-28

### À retenir

- Des zombies marchent sur le nom du jeu, en haut de l'écran : survolez-le, l'escouade arrive en hélicoptère et les abat.
- L'accueil s'allège : plus de logo, et les boutons Reprendre et Démarrer une partie alignés dans une même colonne.
- En multijoueur, les autres joueurs se déplacent en douceur, sans saccades ni animations qui se figent.
- Un coéquipier à terre reste visible en entier, avec son animation de chute.
- La boutique se range en trois cartes : skins d'armes, skins personnage et caisses (bientôt). Les skins personnage s'achètent entiers, avec une réduction plus grande sur les plus communs.
- Un skin offert s'annonce dès l'accueil : « Vous avez reçu un cadeau », à récupérer ou à laisser pour plus tard.

### Accueil et navigation

- Le logo du jeu quitte l'écran d'accueil. La colonne de gauche garde « Menu principal » et ses boutons, de la même largeur, avec Reprendre ou Démarrer une partie en plus grand.
- Dans la barre du haut, « Siege » s'écrit en rouge, la couleur d'un royaume pris d'assaut : des zombies marchent sur le sommet des lettres et juste dessous.
- Survolez « Pixel Siege » : le nom passe au bleu, un hélicoptère arrive, deux soldats descendent en rappel et les zombies tombent. Ils restent au sol, et les soldats en faction, tant que la souris est sur le nom.
- Ces animations n'apparaissent que sur ordinateur ; rien ne change sur téléphone et tablette.
- Le mot « Boutique » scintille en couleurs dans la barre du haut, pour signaler ce qu'il y a à voir.
- Après une mise à jour, l'accueil propose de lire les notes (« Lire » ou « Plus tard ») ; le bouton Mises à jour affiche [1] et clignote tant qu'elles ne sont pas lues.

### Multijoueur

- Les joueurs des autres machines avancent sans à-coups entre deux mises à jour du réseau : leurs pas ne se téléportent plus, et leurs animations (course, pas de côté, roulade, glissade) s'enchaînent naturellement.
- Le personnage d'un coéquipier mort reste devant tous en entier : son animation de chute se joue, au lieu de disparaître en une paire de jambes.
- Un coéquipier réapparu loin de là rejoint sa place d'un coup, sans traverser la carte à pied.
- Le nom et la barre de vie au-dessus d'un coéquipier suivent son corps en douceur.

### Boutique

- La boutique s'ouvre sur trois grandes cartes, bord à bord depuis la gauche : Skins d'armes, Skins personnage et Caisses (bientôt). Chacune montre un modèle du jeu qui tourne quand on la survole, puis revient à sa place en tournant.
- Skins d'armes est la boutique des skins telle qu'elle était.
- Skins personnage s'ouvre sur tous les skins complets, collection par collection : le prix des pièces barré, le prix du skin entier et la part prise, de 30 % sur un skin commun à 5 % sur un exclusif. Un bouton bascule sur les pièces séparées.
- La page d'un skin montre le soldat et le contenu de la tenue ; chaque pièce mène à sa propre page. Le prix est écrit dans le bouton (« Acheter pour »), désactivé tant que les ROY ne suffisent pas.
- Un skin entier s'achète en une fois ou pas du tout : sans assez de ROY, rien n'est débité.
- Les skins des bots du Royaume (Archive-9, Bloop, Cûm Slayer, Glitch) sont en vente au rang Exclusif, au-dessus du légendaire.
- Nouvelle collection Gilets jaunes avec le skin « Gilet jaune » : un manifestant en gilet fluo, pancarte dans le dos.
- Les aperçus des skins se chargent collection par collection, en disant où ils en sont ; ceux déjà vus reviennent aussitôt.
- Une pièce essayée dans la boutique n'en sort jamais : le soldat de l'accueil et du vestiaire ne porte que ce qui est possédé.

### Cadeaux

- Un skin offert s'annonce dès l'accueil par une grande carte, « Vous avez reçu un cadeau », avec « Récupérer » (ouvre sa page dans la boutique) ou « Plus tard ».
- La boutique le rappelle au-dessus des skins, et le skin offert y est marqué « Cadeau ». « Accepter le cadeau » le rend possédé, sans rien payer.

### Affichage

- Les textures ne se cassent plus en cours de partie après avoir ouvert et refermé plusieurs fois la boutique, le casier ou la garde-robe.
- Les prix des pièces s'écrivent sur une ligne, et une carte sélectionnée garde son fond.
- Les tirets cadratins disparaissent des textes du jeu.

## [0.3.0] - 2026-12-27

### À retenir

- Nouvel accueil : barre de navigation en haut, et votre opérateur en 3D qui marche, court, vise, tire et salue.
- L'écran d'accueil lance ou reprend une partie solo ; l'onglet Multijoueur remplace l'onglet Jouer.
- Une page Mises à jour affiche tout le journal, version par version.
- Chaque difficulté a ses propres armes de déploiement.
- Les réglages sont rangés en cartes, et les touches suivent les lettres de votre clavier.
- Un message confirme chaque achat réussi dans la boutique et le vestiaire.

### Accueil et navigation

- Nouvelle barre de navigation en haut : sections du jeu, mises à jour, musique, paramètres et profil Discord avec les ROY.
- L'accueil montre votre opérateur avec la tenue et le skin de fusil choisis : il marche, court, équipe son arme, vise, tire, recharge et salue en boucle.
- L'écran d'accueil propose de démarrer une partie solo, ou de reprendre une partie en cours.
- L'onglet Jouer disparaît de la navigation, remplacé par Multijoueur : parties publiques, rejoindre par code ou héberger une partie.
- Le menu Multijoueur se passe du panneau Briefing à droite ; la liste des modes gagne toute la largeur.
- Les boutons Retour en bas des pages sont retirés : on quitte une page avec Échap ou la barre du haut.

### Mises à jour

- La page Mises à jour reprend la disposition des statistiques : les versions à gauche, tout le contenu de la version à droite.
- Le bot Discord n'envoie plus qu'une seule carte courte par version, avec les points importants et un bouton « Voir le changelog complet » ; le reste se lit dans le jeu.
- Un bandeau prévient les joueurs en jeu quand une mise à jour du serveur est en cours de déploiement.

### Boutique et équipement

- Un message « Achat réussi » s'affiche un instant après l'achat d'un skin ou d'une pièce.
- Le solde ROY ne flotte plus dans la boutique : il reste en haut à droite avec le profil.
- Le filtre de la boutique est aligné à gauche.
- Dans la boutique, Précédent et Suivant passent en pied de fiche, en petits boutons.
- Dans le casier, Précédent et Suivant permettent de passer d'une arme à l'autre sans revenir à la liste.

### Réglages

- Chaque section des réglages est présentée dans sa propre carte.
- En modifiant une touche, l'interface affiche la lettre de votre clavier : sur AZERTY, appuyer sur Z affiche bien Z.

### Difficultés et parties

- Chaque difficulté a ses armes de déploiement : AK-47 et Desert Eagle en facile, M4A1 et pistolet en normal, SCAR-H et P226 en difficile, fusil à pompe et machette en cauchemar.
- L'écran de déploiement présente les armes de la difficulté en étiquettes et son record à part.
- Reprendre une partie ne laisse plus les zombies attaquer derrière l'écran de chargement : la vague ne démarre qu'une fois le soldat et son arme prêts.
- Le chargement d'une reprise n'attend plus la musique d'arrivée.

### Jeu

- Les améliorations d'établi restent sur leur arme quand on la range, la ramasse, en récupère un doublon ou reprend la partie.
- Le bonus Chargeurs XL augmente aussi le maximum de munitions et suit les armes ramassées ou échangées.
- Un bonus amélioré plusieurs fois n'est plus perdu au chargement d'une partie reprise.
- L'établi affiche la taille réelle du chargeur de l'arme.

## [0.2.0] - 2026-12-27

### À retenir

- Toute l'interface est refaite : un look de FPS militaire, sombre et lisible.
- Seconde chance : elle s'achète quand vous tombez, une seule fois par partie.
- Le jour et la nuit se voient, et les zombies tués rapportent de nouveau des ROY.
- Écran multijoueur refait : parties publiques à rejoindre en un clic.
- Les bonus ont des niveaux et des raretés, et se votent en fin de vague.
- La boutique et le vestiaire : skins d'armes et pièces du soldat s'achètent en ROY.

### Multijoueur

- Reprendre une partie en ligne vous ramène dans votre salon, avec les autres.
- Pause collective : quand tout le monde met pause, la partie s'arrête pour
  tous.
- Tchat et vocal : les touches s'affichent en jeu (T pour écrire). Le vocal
  reste éteint tant que vous ne l'allumez pas (N), toujours en appui pour
  parler (B), et la connexion entre joueurs ne se coupe plus au démarrage.
- Les bonus de fin de vague se votent : chacun vote, le plus plébiscité est
  donné à toute l'escouade.
- Vos éliminations sont affichées séparément de celles de l'escouade.
- Dans l'avion, tout le monde est ensemble, les animations sont synchronisées
  et le bouton pour sauter répond.
- On voit les autres joueurs en vol et sous le parachute.
- Les touches de déplacement du parachute sont remises dans le bon sens.
- La vue (première ou troisième personne) est conservée quand on quitte et
  quand on revient dans une partie.
- Un zombie n'entre dans votre bestiaire que lorsque vous le voyez vous-même.
- En revenant à la vague suivante, on garde ses armes, ses bonus et ses
  améliorations.
- Un joueur qui rejoint retrouve exactement ses secondes chances.

### Jeu

- Seconde chance : elle s'achète quand vous tombez, une seule par partie, et
  elle coûte d'autant plus cher que la vague est haute. 20 secondes pour
  décider, 5 secondes d'immunité une fois relevé; sans elle, la partie
  s'arrête là.
- Les bonus ont des niveaux et des raretés (commun, rare, épique,
  légendaire). Les raretés les plus fortes apparaissent davantage à mesure
  que les vagues avancent, et on peut améliorer un bonus déjà pris.
- 5 nouveaux bonus : Pied ferme, Balles perçantes, Régénération, Dernier
  souffle et Surcharge.
- Les balles explosives explosent enfin sur les zombies touchés.
- À l'établi, chaque caractéristique monte en 4 paliers, et la rareté de
  l'arme débloque un palier de plus à chaque cran.
- L'établi ne propose que ce qui sert à l'arme : plus de rechargement sur un
  couteau.
- Nouveau palier pour les armes blanches : les coups critiques (10 % de
  chance par niveau, 40 % au maximum).
- Les armes blanches sont rééquilibrées : le couteau ne vaut plus une arme à
  feu, et seul le zombie le plus proche encaisse tout le coup.
- Un coup de lame qui tue est suivi d'un court temps de récupération.
- À l'achat d'une arme, l'ancienne tombe au sol au lieu de disparaître.
- Une arme achetée pendant la pause peut être revendue à l'armurerie jusqu'à
  la prochaine vague.
- Les armes gardent leurs améliorations quand on les pose, les ramasse ou
  reprend la partie.
- Les vagues comptent 70 % de zombies classiques et 30 % de mutants.
- Les derniers zombies d'une vague qui se cachent finissent par se montrer à
  travers les murs, de plus en plus visiblement, pour ne plus les chercher.
- Un zombie coincé derrière un mur ou un meuble, ou resté trop loin derrière
  vous, ressort du sol un peu plus près, là où vous le voyez venir.
- Les zombies tués rapportent des ROY à la fin de la vague (1, 5, 10, et
  rarement 500 pour un corps doré). Ce butin n'était plus crédité : il l'est
  de nouveau, et le total s'affiche à l'écran.
- Le gain d'une vague monte en douceur : environ 250 ROY au début de la
  partie, 350 à 400 dans les dernières vagues, sans explosion du butin.
- Le plafond de ROY gagnés par jour passe de 5 000 à 12 000 : une longue
  session est payée en entier.
- Le jour et la nuit se voient : la nuit est sombre et bleutée, les fenêtres et
  les lampes éclairent ; le jour est clair et chaud, sous un ciel bleu.

### Interface

- La barre des touches reste fixée en bas de l'écran.
- Une touche à part pour utiliser les stations (U), distincte du ramassage.
- Toutes les touches sont modifiables dans les paramètres.
- La carte du royaume s'ouvre en grand (K).
- Un bouton pour couper la musique des menus, en haut à côté des paramètres.
  Elle revient dans les parties, et le choix reste d'une visite à l'autre.
- Les barres de défilement sont aux couleurs du jeu, sans flèches ; la fiche
  d'un zombie n'a plus de barre horizontale.
- La boutique signale les skins animés et lumineux, et on passe d'un skin au
  suivant sans fermer l'aperçu.
- La fiche d'un zombie donne son butin en ROY (jusqu'à 500 pour le corps doré).
- Records et Statistiques ne font qu'une page, en deux onglets : Personnel et
  Global.
- La page Crédits disparaît du menu.
- Les bras en première personne suivent le skin équipé.
- Écran multijoueur refait : liste des parties publiques à rejoindre en un
  clic, et choix entre partie privée ou publique à l'hébergement.
- Toute l'interface est refaite : un look de FPS militaire, sombre et lisible,
  des menus numérotés, un HUD à quatre coins (mini-carte et quartier, boussole,
  vague et éliminations, carte du soldat et arme en main).
- Le menu principal donne le chapitre en cours sous ses entrées ; les pages
  gardent leur coin en bas pour leur contenu, et RETOUR se place à côté du
  titre.
- L'établi montre ses paliers en segments, les bonus leur rareté, et le casier
  l'icône de chaque arme.
- Les cadenas du vestiaire sont dessinés, et chaque emplacement dit la pièce
  portée.
