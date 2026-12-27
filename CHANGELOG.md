# Journal des modifications

Ce que les joueurs lisent : seulement ce qu'ils voient et ressentent, jamais
de technique. À chaque démarrage du serveur, le bot Discord annonce sur son
salon la dernière version de ce fichier qui n'a pas encore été annoncée.
Chaque puce est un message : écrivez-les en français, courtes, concrètes.
Une version est annoncée quand son en-tête `## [x.y.z] - AAAA-MM-JJ` est dans le
fichier : ajoutez-le au moment de la publier, jamais avant. Chaque version n'est
annoncée qu'une fois.

## [0.2.0] - 2026-12-27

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
