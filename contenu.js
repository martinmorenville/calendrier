/* =========================================================
   C’EST ICI QUE TU PERSONNALISES TON CALENDRIER
   Tu n’as besoin de toucher qu’à ce fichier (et au dossier images/).
   ========================================================= */

const CONFIG = {
  annee: 2026,                        // l’année du calendrier
  nbJours: 31,                        // nombre de cases (de 1 à 31)
  titre: "Calendrier du Groupe Sport",
  sousTitre: "31 jours, 31 cases. Chaque case s’ouvre à sa date, pas avant. Les défis de Tisma tombent le dimanche.",
  piedDePage: "Joyeuses fêtes et bon sport !",   // message sur la neige, en bas

  /* DÉVERROUILLER UNE CASE EN AVANCE
     Mets ici les numéros des jours à ouvrir tout de suite, pour tout le monde.
     Exemple : deverrouilles: [6]  ou  deverrouilles: [6, 13]
     Pour la reverrouiller, retire simplement son numéro de la liste.
     (Après modification, envoie le fichier sur GitHub : le site se met à jour en ~1 minute.) */
  deverrouilles: [],

  /* Épreuves spéciales : une case flamboyante tous les N jours, à partir d’un jour donné.
     Ici : le 6, puis le 13, le 20 et le 27 décembre (des dimanches en 2026, donc en bout de ligne).
     Elles sont verrouillées comme les autres cases, jusqu’à leur date ou jusqu’à ce que
     tu les ajoutes à la liste ci-dessus. Mets epreuveTousLes à 0 pour les désactiver. */
  epreuveTousLes: 4,
  epreuveDebut: 22,
  nomEpreuve: "Épreuve de Tinmar",
  imageEpreuve: "images/tinmar.jpg",  // image affichée en fond de ces cases

  /* Défis de Tisma : des maillots gelés, pour des jours précis (ici les dimanches 6, 13 et 27).
     Même principe que les épreuves de Tinmar : verrouillés jusqu’à leur date, ou jusqu’à ce que
     tu les ajoutes à la liste « deverrouilles » plus haut.
     Si un jour figure à la fois ici et dans les épreuves de Tinmar, c’est Tisma qui l’emporte
     (ex. ajoute 20 ci-dessous pour que le dimanche 20 devienne un défi de Tisma).
     Laisse la liste vide ([]) pour désactiver les défis de Tisma. */
  tismaJours: [6, 13],
  nomTisma: "Défi de Tisma",     // titre dans la fenêtre
  etiquetteTisma: "Tisma",       // nom écrit sur le maillot, au-dessus du numéro (vide = rien)
  imageTisma: "",                // (facultatif) image en haut de la fenêtre, ex. "images/tisma.jpg"

  /* Texte affiché sur le post-it à côté du classement */
  reglesTitre: "Règles et Actus",
  reglesTexte: "Un défi tous les jours pendant un mois, vous dites sur le groupe quand vous avez réussi.\n\n" +
               "Il y a un classement, rien de bien sérieux. Les défis journaliers rapportent 5 ou 10 points selon leur difficulté. Le week-end, les défis de Tinmar sont plus durs et valent 15 points ! Votre régulatrité durant ce mois sera également récompensé avec 15 points à la fin de chaque semaine si vous avez réussi tous les défis, -5 points par défis manqués (he ouais on déconne pas) !\n\n" +
               "Vous avez certainement vu les Épreuves de Tinmar sur le site, et nous avons décidé que ça serait plus drôle de les faire quand vous êtes en vacances à Villeneuve, donc on preparera bientôt des dates où on pourra faire ça ensemble !"
};
/* =========================================================
   CLASSEMENT ET PARTICIPANTS
   - nom    : le nom affiché
   - points : son total de points (à mettre à jour toi-même après chaque épreuve)
   - image  : sa photo de profil Discord. Dépose le fichier dans le dossier images/
              puis écris son nom ici, ex. "images/pseudo.png".
              Si l’image est absente, une pastille avec l’initiale s’affiche.
   Le classement se trie tout seul par points. Les noms ci-dessous sont des exemples :
   remplace-les, ajoute ou supprime des lignes comme tu veux.
   ========================================================= */

const PARTICIPANTS = [
  { nom: "Matthys", points: 100, image: "images/participant1.png" },
  { nom: "Lilian", points: 180,  image: "images/participant2.png" },
  { nom: "Naël", points: 170,  image: "images/participant3.png" },
  { nom: "Mathias", points: 158,  image: "images/participant4.png" },
  { nom: "Ny-Harena", points: 85,  image: "images/participant5.png" },
  { nom: "Edgar", points: 75,  image: "images/participant7.png" },
  { nom: "Mattéo", points: 35,  image: "images/participant8.png" },
  { nom: "Martin", points: 120, image: "images/participant6.png" },
  { nom: "Zakari", points: 113,  image: "images/participant9.png" }
];

/* Catégories affichées sous le classement.
   participant : nom présent dans PARTICIPANTS
   abreviation : (facultatif) badge affiché avant le nom
   fond        : couleur de fond de la ligne
   fondBadge   : (facultatif) couleur de fond du badge
   horsClassement : (facultatif, false pour rester aussi dans le classement) */
const CATEGORIES_HORS_CLASSEMENT = [
  { titre: "Développeur", participant: "Martin", abreviation: "DEV", fond: "rgba(69, 237, 176, 0.12)", fondBadge: "#45edb0", couleurBadge: "#073b32" },
  { titre: "Penseur Disparu", participant: "Matthys", fond: "#bd303f", couleurTexte: "#ffffff", horsClassement: false }
];

/* =========================================================
   LES CASES
   Pour chaque jour, tu peux renseigner :
   - titre  : le titre de la case
   - texte  : le message / le défi du jour (\n pour passer à la ligne)
              Pour rendre un mot cliquable, écris-le [mot](adresse). Exemple :
                "… à présenter au [SAV](https://exemple.com/image.png)"
              L’adresse peut être un lien https://… ou une image du dossier : images/troll.png
              (évite les parenthèses et les espaces dans l’adresse). Le lien s’ouvre dans un nouvel onglet.
   - image  : (facultatif) chemin d’une image, ex. "images/jour1.jpg"
   - lien   : (facultatif) une adresse web
   - lienTexte : (facultatif) le texte du bouton du lien
   - de     : (facultatif) un dé à lancer dans la fenêtre de la case. Exemple :
                de: { lancers: 5, probas: [1, 1, 1, 1, 1, 1], unite: "pompes", uniteSingulier: "pompe" }
              · lancers : combien de fois on peut le lancer. Les résultats sont gardés dans le
                          navigateur : fermer la fenêtre ne permet pas de relancer.
              · probas  : le « poids » de chaque face, de la 1 à la dernière. Le nombre de valeurs
                          = le nombre de faces (6 valeurs = dé à 6 faces). Ce ne sont pas des
                          pourcentages : le total n’a pas besoin de faire 100.
                            [1, 1, 1, 1, 1, 1]  dé normal (1 chance sur 6 partout)
                            [1, 1, 1, 1, 1, 3]  le 6 sort 3 fois plus souvent (3 chances sur 8)
                            [0, 0, 1, 1, 1, 1]  les faces 1 et 2 ne sortent jamais
                            [0, 0, 0, 0, 0, 1]  le dé tombe toujours sur 6
              · unite   : (facultatif) mot affiché après chaque résultat, ex. "pompes"
              · uniteSingulier : (facultatif) le même mot pour un résultat de 1, ex. "pompe"
              Au-delà de 6 valeurs, le dé affiche un nombre (ex. 20 valeurs = dé à 20 faces).
   - piece  : (facultatif) un « pile ou face » à jouer dans la fenêtre de la case.
              On part d’un nombre de base. Le joueur choisit Pile ou Face : s’il se trompe, le
              nombre double, et il rejoue jusqu’à ce qu’il ait juste. Exemple :
                piece: { base: 5, probas: [1, 1], unite: "squats", uniteSingulier: "squat" }
              · base    : le nombre de départ (base 5 -> 5, 10, 20, 40… à chaque erreur)
              · facteur : (facultatif) par combien le nombre est multiplié à chaque erreur
                          (2 par défaut = il double ; 3 = il triple…)
              · probas  : le poids de [Pile, Face] pour le tirage de la pièce (pas des pourcentages).
                            [1, 1]  pièce normale (1 chance sur 2 de deviner)
                            [3, 1]  Pile sort 3 fois sur 4 : parier Face fait doubler plus souvent
                            [0, 1]  la pièce tombe toujours sur Face
              · unite, uniteSingulier : le mot affiché après le nombre ("squats" / "squat")
              Les essais sont gardés dans le navigateur : fermer la fenêtre ne permet pas de recommencer.
   - chrono : (facultatif) un mini-jeu du « chrono caché » dans la fenêtre de la case.
              Le joueur voit le chrono un instant, puis il disparaît : il doit appuyer sur STOP
              quand il pense avoir atteint la cible. Plus il est loin de la cible, plus il a de
              secondes à ajouter à sa base. Exemple :
                chrono: { cible: 5, visible: 1, base: 60, ecart: 0.01, penalite: 1, libelle: "de gainage" }
              · cible    : le temps à viser, en secondes (5 = « arrête-toi à 5 secondes pile »)
              · visible  : combien de temps le chrono reste visible au début, en secondes
                           (1 par défaut ; 0 = il est caché dès le départ)
              · base     : le nombre de secondes de départ (60 = 1 minute)
              · ecart    : la taille d’un « palier » d’écart avec la cible, en secondes. Par défaut 0.01
                           (1 centième de seconde), qui est aussi la précision minimale. On compte les
                           paliers complets : avec ecart: 0.5, un écart de 0,74 s = 1 palier.
              · penalite : les secondes de gainage ajoutées à chaque palier d’écart (1 par défaut).
                           Par défaut, c’est donc +1 s tous les 0,01 s d’écart. Ex. cible 5 s, arrêt à
                           5,43 s : 43 centièmes d’écart = +43 s, donc 1 min 43 s au total.
                           Autre réglage : ecart: 0.5, penalite: 5 = +5 s tous les 0,5 s d’écart.
              · libelle  : (facultatif) mots affichés après le résultat, ex. "de gainage"
              Une seule partie par joueur : le résultat est gardé dans le navigateur. Fermer la
              fenêtre pendant que le chrono tourne l’arrête (et compte comme essai).
   - gobelets : (facultatif) le jeu des gobelets : une balle est cachée sous l’un des 3 gobelets, qui
              sont mélangés sous les yeux du joueur. Il doit retrouver la balle ; chaque raté double
              le nombre de départ, et il rejoue jusqu’à la trouver. Exemple :
                gobelets: { base: 10, melanges: 7, vitesse: 450, unite: "burpees", uniteSingulier: "burpee" }
              · base     : le nombre de départ (base 10 -> 10, 20, 40… à chaque raté)
              · facteur  : (facultatif) par combien le nombre est multiplié à chaque raté
                           (2 par défaut = il double ; 3 = il triple…)
              · melanges : le nombre d’échanges de gobelets à chaque manche (7 par défaut).
                           Plus il y en a, plus c’est difficile.
              · vitesse  : la durée d’un échange, en millisecondes (450 par défaut, 150 au minimum).
                           Plus c’est petit, plus c’est rapide, donc difficile.
              · unite, uniteSingulier : le mot affiché après le nombre ("burpees" / "burpee")
              Les essais sont gardés dans le navigateur : fermer la fenêtre en pleine manche ne compte
              pas, mais un gobelet choisi est définitif.
   - justePrix : (facultatif) le joueur estime un loyer à partir des photos. Chaque euro d’écart
                 ajoute des secondes de sport. Exemple :
                   justePrix: {
                     prix: 850,
                     photos: ["images/appartement-1.jpg", "images/appartement-2.jpg"],
                     secondesBase: 60,
                     secondesParEuro: 1,
                     unite: "secondes de jumping jacks",
                     uniteSingulier: "seconde de jumping jack"
                   }
                 · prix : loyer mensuel exact en euros (reste caché avant la validation)
                 · photos : chemins des images à déposer dans le dossier images/
                 · secondesBase : temps d’exercice minimum, même si le prix est trouvé (0 par défaut)
                 · secondesParEuro : secondes ajoutées par euro d’écart (1 par défaut)
                 · unite, uniteSingulier : exercice et unités affichés pour le résultat
                 Une seule estimation par navigateur ; le résultat est mémorisé.
   - dino   : (facultatif) le jeu du dinosaure de Google. On saute par-dessus des sapins et on se
              baisse sous les oiseaux ; chaque point du score fait baisser un nombre de départ
              (une distance, un temps, un nombre de répétitions…). Exemple :
                dino: { base: 10, unite: "km", points: 1, retrait: 1, retraitUnite: "m", libelle: "de course" }
              ici : on part de 10 km et chaque point retire 1 m.
              · base         : le nombre de départ (10 -> 10 km)
              · unite        : l’unité de ce nombre (« km », « min », « pompes »…)
              · uniteSingulier : (facultatif) la même unité pour 1, ex. « pompe »
              · points       : le nombre de points nécessaires pour un retrait (1 par défaut).
                               points: 10 -> « tous les 10 points », on retire « retrait ».
              · retrait      : la quantité retirée à chaque palier de points (1 par défaut)
              · retraitUnite : l’unité du retrait. Elle peut être différente de « unite » : la
                               conversion est faite toute seule pour km/m/cm, h/min/s et kg/g
                               (ex. base 10 km, retrait 1 m = 0,001 km). Si absente : même unité.
                               Exemples de réglages :
                                 { base: 10, unite: "km", points: 1, retrait: 1, retraitUnite: "m" }
                                    1 point = 1 m en moins
                                 { base: 10, unite: "km", points: 10, retrait: 50, retraitUnite: "m" }
                                    10 points = 50 m en moins
                                 { base: 60, unite: "pompes", points: 5, retrait: 1 }
                                    5 points = 1 pompe en moins
              · minimum      : la valeur sous laquelle on ne peut pas descendre (0 par défaut)
              · essais       : nombre de parties autorisées (1 par défaut) ; le meilleur score compte
              · vitesse      : difficulté, entre 0.5 (lent) et 2 (très rapide). 1 par défaut.
              · oiseaux      : false pour jouer sans oiseaux (uniquement des sapins). true par défaut.
              · libelle      : (facultatif) mots affichés après le résultat, ex. « de course »
              Les parties sont gardées dans le navigateur : fermer la fenêtre en pleine course
              termine la partie (le score est gardé), on ne peut pas recommencer.
   - tonneau : (facultatif) l’épreuve du tonneau (comme dans Wii Party) : un tonneau est en chute
              libre au-dessus de la tête du bonhomme de neige (la ligne rouge). Il faut appuyer
              (toucher l’écran, cliquer ou barre Espace) au bon moment pour le freiner le plus près
              possible de la ligne rouge, sans se faire écraser. L’écart est mesuré en centimètres
              (0 cm = parfait) et ajoute des répétitions au nombre de départ. Exemple :
                tonneau: { base: 10, unite: "squats sautés", ecart: 1, penalite: 1, ecrase: 30 }
              ici : on part de 10 squats sautés, chaque cm d’écart en ajoute 1, et un tonneau qui
              t’écrase compte comme 30 cm d’écart (donc +30).
              · base         : le nombre de départ (10 -> 10 squats sautés)
              · unite        : l’unité de ce nombre (« squats sautés », « burpees », « pompes »…)
              · uniteSingulier : (facultatif) la même unité pour 1, ex. « squat sauté »
              · ecart        : la tranche d’écart, en cm, qui fait ajouter la pénalité (1 par défaut).
                               Seules les tranches entières comptent (12,7 cm -> 12 tranches de 1 cm)
              · penalite     : ce qu’on ajoute à chaque tranche d’écart (1 par défaut).
                               Exemple : ecart: 5, penalite: 2 -> « tous les 5 cm, +2 »
              · ecrase       : l’écart compté, en cm, quand le tonneau écrase le bonhomme (30 par défaut)
              · essais       : nombre d’essais autorisés (3 par défaut) ; le meilleur essai compte
              · vitesse      : difficulté, entre 0.5 (lent) et 2 (très rapide). 1 par défaut.
              · inertie      : 0 pour arrêter le tonneau instantanément à l’appui ; de 0.3 à 3
                               pour un freinage progressif (1 par défaut). Plus elle est grande,
                               plus le tonneau glisse après le frein : avec 2, il faut deux fois
                               plus de distance pour l’arrêter. N’agit pas sur la vitesse de chute
                               (c’est le rôle de « vitesse »).
              · libelle      : (facultatif) mots affichés après le résultat
              À chaque essai, la hauteur de départ, le moment du lâcher et la vitesse de chute changent
              un peu : impossible d’apprendre la durée par cœur. Les essais sont gardés dans le
              navigateur : fermer la fenêtre en pleine chute compte comme un essai « écrasé ».
   - canards : (facultatif) la pêche aux canards, comme à la fête foraine : des canards flottent sur le
              bassin, on en pêche quelques-uns et chacun cache un exercice. Les exercices pêchés forment
              le programme à faire. C’est un jeu de chance : tous les canards se ressemblent. Exemple :
                canards: {
                  aPecher: 3,
                  niveaux: [
                    { nom: "Facile",    couleur: "#43b581", exos: ["20 squats", "30 secondes de planche"] },
                    { nom: "Moyen",     couleur: "#f5a524", exos: ["40 squats", "1 minute de planche"] },
                    { nom: "Difficile", couleur: "#e5484d", exos: ["20 burpees", "40 fentes"] },
                    { nom: "Extrême",   couleur: "#9b5de5", exos: ["50 burpees"] }
                  ],
                  consigne: "Enchaîne tes 3 exercices, avec 1 minute de pause entre chaque."
                }
              ici : 7 canards (un canard par exercice : 2 faciles, 2 moyens, 2 difficiles, 1 extrême),
              on en pêche 3.
              · aPecher  : le nombre de canards à pêcher (3 par défaut)
              · niveaux  : la liste des difficultés, dans l’ordre que tu veux. Tu peux en ajouter, en
                           retirer ou en renommer (« Débutant », « Boss »…). Pour chacune :
                  · nom     : le nom affiché sur l’étiquette (« Facile »…)
                  · couleur : (facultatif) sa couleur, au format #rrggbb
                  · exos    : la liste des exercices de ce niveau. Il y a un canard par exercice :
                              ajoute ou retire des exercices pour changer le nombre de canards.
                  · canards : (facultatif) le nombre de canards de ce niveau, si tu veux en mettre
                              moins que d’exercices (ex. 5 exercices mais 2 canards : les 2 exercices
                              cachés sont tirés au sort, une fois pour toutes pour cette case).
              · titre    : (facultatif) le titre de la liste, « Ton programme » par défaut
              · consigne : (facultatif) un message affiché quand le programme est prêt (pauses, ordre…)
              · vitesse  : (facultatif) la vitesse des canards, de 0.3 (très lent) à 3. 1 par défaut.
              Le tirage est gardé dans le navigateur : fermer la fenêtre ou recharger la page ne permet
              pas de repêcher. Le nombre total de canards est limité à 40.
   - tusmo  : (facultatif) le mot mystère, façon Tusmo / Wordle : il faut deviner un mot. Après chaque
              essai, les lettres bien placées passent en vert, celles qui sont dans le mot mais mal
              placées en jaune. Les essais sont illimités, mais chaque essai raté ajoute une pénalité.
              Quand le mot est trouvé, une petite fiche (description + image) s’affiche. Exemple :
                tusmo: {
                  mot: "Traîneau",
                  penalite: 15,
                  description: "Le traîneau est un véhicule qui glisse sur la neige…",
                  image: "images/traineau.jpg"
                }
              ici : chaque essai raté ajoute 15 secondes de russian twist.
              · mot            : le mot à trouver. Accents, majuscules, tirets et espaces sont gérés
                                 (« Traîneau » devient TRAINEAU : le joueur tape T R A I N E A U sans
                                 accent). Évite « œ » et « æ » : ils comptent pour 2 lettres (OE, AE).
              · mode           : « tusmo » (par défaut) : la première lettre est donnée, et les lettres
                                 déjà trouvées en vert sont rappelées dans l’essai suivant.
                                 « wordle » : aucune aide, on part de zéro.
              · penalite       : ce que coûte chaque essai raté (15 par défaut)
              · base           : ce qu’on doit faire quoi qu’il arrive (0 par défaut)
              · unite          : l’exercice et son unité, « secondes de russian twist » par défaut.
                                 Pour changer d’exercice : unite: "pompes", uniteSingulier: "pompe"
              · uniteSingulier : (facultatif) la même unité pour 1, ex. « seconde de russian twist »
              · description    : (facultatif) le texte affiché quand le mot est trouvé
              · image          : (facultatif) le chemin d’une image, ex. "images/traineau.jpg". Dépose
                                 le fichier dans le dossier images/. Tant qu’il n’existe pas, l’image
                                 est simplement cachée.
              · dictionnaire   : (facultatif) une liste de mots acceptés, ex. ["traineau", "sapin"…].
                                 Si elle est donnée, un essai qui n’est pas dedans est refusé sans
                                 pénalité. Sans liste, toute suite de lettres de la bonne longueur est
                                 acceptée (et compte comme un essai raté si ce n’est pas le mot).
              La partie est gardée dans le navigateur : fermer la fenêtre ou recharger la page ne permet
              pas de repartir de zéro.
   - pedantix : (facultatif) un extrait Wikipédia masqué, façon Pedantix. Il faut proposer les mots
                de l’extrait pour les révéler et deviner le titre (ses mots peuvent être proposés
                séparément, dans n’importe quel ordre). Exemple :
                  pedantix: { page: "Père Noël", base: 0, penalite: 1 }
                · page     : titre de la page sur fr.wikipedia.org (à choisir pour le jour)
                · base     : nombre de pompes de départ (0 par défaut)
                · penalite : pompes ajoutées à chaque proposition (1 par défaut, proposition gagnante comprise)
                · unite, uniteSingulier : (facultatifs) exercice et unités affichés, "pompes" / "pompe" par défaut
                Une connexion est nécessaire pour charger l’extrait. Les propositions sont gardées dans le navigateur.
   - sudoku : (facultatif) un sudoku jouable dans la fenêtre de la case. Chaque ligne, chaque colonne et
              chaque carré de 3×3 doivent contenir une seule fois les chiffres de 1 à 9. Chaque chiffre
              posé est vérifié tout de suite : un mauvais chiffre apparaît en rouge et compte comme une
              erreur ; les bons chiffres sont verrouillés. Un mode « Notes » permet de noter au crayon les
              chiffres possibles. Exemple :
                sudoku: {
                  grille: [
                    "..69.....",
                    "..18..3..",
                    "..5..461.",
                    "2..7..4..",
                    "3....9..7",
                    ".......96",
                    "8..4..1..",
                    ".........",
                    "..3.5.7.."
                  ],
                  base: 10,
                  penalite: 5
                }
              ici : on part de 10 pompes et chaque erreur en ajoute 5.
              · grille   : la grille de départ, 9 lignes de 9 caractères : un chiffre de 1 à 9 pour un
                           indice, un « . » (ou un 0) pour une case vide. Une seule chaîne de 81
                           caractères marche aussi. La grille doit avoir UNE SEULE solution, sinon les
                           « erreurs » ne sont pas fiables (une grille sans solution affiche un message
                           d’erreur au lieu du jeu).
              · base     : le nombre de départ (10 par défaut)
              · penalite : ce que coûte chaque erreur (5 par défaut). Une erreur = un chiffre faux posé
                           dans une case (même si on le corrige juste après).
              · unite, uniteSingulier : (facultatifs) exercice et unités affichés, "pompes" / "pompe"
                           par défaut
              Si tu changes la grille, les anciennes parties enregistrées sont ignorées. La partie est gardée
              dans le navigateur : fermer la fenêtre ou recharger la page ne remet pas les erreurs à zéro.
   - echecs : (facultatif) un problème d’échecs : un mat forcé à trouver en N coups. Le joueur joue le camp
              qui a le trait (il touche une pièce, puis sa case d’arrivée) et l’ordinateur répond tout seul
              avec la meilleure défense. Un coup qui ne mène pas au mat forcé est refusé, remis en place, et
              ajoute une pénalité. Tout coup qui gagne aussi vite (ou plus vite) est accepté. Exemple :
                echecs: { fen: "4r2k/3r1pRp/1pQpp3/8/7B/4P1b1/PPP2PPP/1K3N2 w - -", matEn: 3,
                          base: 60, penalite: 30, libelle: "de gainage" }
              ici : on part de 60 s de gainage et chaque erreur en ajoute 30.
              · fen      : la position de départ, au format FEN (copie-la depuis lichess.org : une analyse ou
                           un puzzle -> « Copier le FEN »). Le camp qui joue est celui indiqué dans le FEN
                           (« w » = les blancs, « b » = les noirs) ; il est affiché en bas de l’échiquier.
                           Attention : avec un puzzle Lichess, le FEN est la position AVANT le premier coup de
                           l’adversaire : joue d’abord ce coup, puis recopie le FEN de la position obtenue.
              · matEn    : le nombre de coups du mat forcé (3 par défaut, 4 au maximum). La position DOIT
                           contenir un mat forcé en autant de coups (ou moins), sinon un message d’erreur
                           s’affiche à la place du jeu. Seuls les problèmes « mat en N » sont gérés (pas ceux
                           où il faut juste gagner du matériel).
              · base     : le temps de départ, en secondes (60 par défaut = 1 minute)
              · penalite : les secondes ajoutées à chaque mauvais coup (30 par défaut)
              · libelle  : (facultatif) mots affichés après la durée, « de gainage » par défaut
              Une seule partie par joueur : la position et les erreurs sont gardées dans le navigateur, fermer la
              fenêtre ou recharger la page ne remet rien à zéro. Si tu changes la position (FEN), les anciennes
              parties enregistrées sont ignorées.
   - geo    : (facultatif) le géoguesseur, 100 % gratuit (aucune clé, aucune carte bancaire) : le joueur est déposé
              dans une photo de rue Panoramax (le « Street View » libre : https://panoramax.xyz), peut passer d’une
              photo à l’autre avec les flèches comme dans GeoGuessr, puis pose un repère sur une carte du monde
              OpenStreetMap pour dire où il est. Chaque kilomètre d’écart ajoute des secondes d’exercice. Exemple :
                geo: { picture: "identifiant-de-la-photo", temps: 300, base: 0, secondesParKm: 1,
                       libelle: "de jumping jacks", lieu: "Lens, la place de la République" }
              ici : 5 minutes pour répondre, base 0 s, +1 s de jumping jacks par km d’écart.
              · picture  : l’identifiant de la photo de départ. Sur https://panoramax.xyz, navigue jusqu’au lieu,
                           clique sur une photo : l’adresse de la page contient son identifiant (une suite du type
                           xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx, après « pic= » ou « picture= »). Copie-le ici.
                           La couverture de Panoramax est bien moins dense que celle de Google : choisis un lieu où il
                           y a plusieurs photos (la France est très bien couverte) et vérifie que les flèches marchent.
              · sequence : (facultatif) l’identifiant de la séquence de la photo, si l’adresse en contient un
              · lat, lng : (facultatif) les coordonnées du vrai lieu. Sans elles, la position est lue sur Panoramax
                           à partir de la photo (sur Google Maps : clic droit sur le lieu pour copier ses coordonnées).
              · temps    : le temps pour répondre, en secondes (300 par défaut = 5 minutes)
              · base     : les secondes de départ, même avec une réponse parfaite (0 par défaut)
              · secondesParKm : les secondes ajoutées par kilomètre d’écart (1 par défaut)
              · kmSansReponse : l’écart compté si le temps est écoulé sans repère posé (1000 par défaut)
              · libelle  : (facultatif) les mots après la durée, « de jumping jacks » par défaut
              · lieu     : (facultatif) le nom du lieu, affiché avec le résultat
              · endpoint : (facultatif) un autre serveur Panoramax (« https://api.panoramax.xyz/api » par défaut)
              Le chrono part quand le joueur clique sur « Commencer » et continue même si la fenêtre est fermée.
              Une seule partie par joueur : elle est gardée dans le navigateur. La légende de la photo est masquée et
              aucune carte n’est affichée près de la photo, mais on se fie à l’honnêteté de chacun !
              Il faut une connexion : la carte (Leaflet / OpenStreetMap) et la visionneuse sont chargées en ligne.
   - videos : (facultatif) les vidéos YouTube des participants, affichées sous le texte
              quand la case est ouverte. Exemple :
                videos: [
                  { nom: "Matthys", lien: "https://www.youtube.com/watch?v=XXXXXXXXXXX" },
                  { nom: "Lilian",  lien: "https://youtu.be/XXXXXXXXXXX?t=90" }
                ]
              Les liens watch?v=, youtu.be, shorts et embed marchent. Le début (t=90 ou t=1m30s)
              est pris en compte. Si « nom » est celui d’un participant de la liste plus haut,
              sa photo de profil s’affiche à côté.
   Les cases sans contenu afficheront « Contenu à venir ».
   ========================================================= */

const JOURS = {
   1:  { titre: "L’échauffement (5 points)",
        texte: "Ho ! Ho ! Ho ! Bienvenue dans ce calendrier de l’avent pour tous mes petits sportifs, l’hiver commence et le froid toque à la porte, donc quoi de mieux pour se réchauffer que de s’échauffer ! Je vous propose donc une petite séance d’étirements pour ce premier jour et pour bien préparer le mois qui arrive !\n\n" +
               "Le Chat-Vache (60 sec)\n" +
               "Position de l’enfant (60 sec)\n" +
               "Le pont fessier (60 sec)\n" +
               "Torsion spinale allongée (2*40)\n" +
               "Chevalier servant avec va et vient (2x60 sec)\n" +
               "Pince debout (60 sec)\n" +
               "Étirement des bras en allant chercher le plus haut possible (60 sec)\n\n" +
               "Rechercher sur Google si vous ne connaissez pas l’exo",
              videos: [
                  { nom: "Martin", lien: "https://youtu.be/wIId9kDVUhA" },
                  { nom: "Lilian",  lien: "https://www.youtube.com/watch?v=2FlFZMjuh-M" }
                ] },
   2:  { titre: "Encore dé pompes ! (10 points)",         
        texte: "Bien le bonjour mes petits lutins musclés ! Aujourd'hui je vous propose un petit jeu, ça vous tente ? Les règles sont simples, vous devez lancer 6 fois ce dé à 6 faces et effectuez le résultat en pompes, que la chance soit avec vous !\n\n" +
               "(Pour toutes plaintes concernant votre résultat veuillez les présenter au [SAV](https://www.youtube.com/watch?v=6y9OCEs-9Bo))",
        de: { lancers: 6, probas: [5, 6, 7, 13, 14, 15], unite: "pompes", uniteSingulier: "pompe" } },
  3:  { titre: "Face aux squats ! (5 points)",
        texte: "On m'a dit que vous aviez aimé la case d'hier, eh bien c'est reparti ! Tu pars avec 10 squats. Choisis Pile ou Face : si tu as tort, ton nombre double, et tu rejoues jusqu’à ce que tu aies juste !\n\n" +
               "Le nombre affiché quand tu gagnes, c’est le nombre de squats à faire. (on triche pas Mathias)",
        piece: { base: 10, probas: [1, 1], unite: "squats", uniteSingulier: "squat" },
        videos: [
                  { nom: "Lilian",  lien: "https://www.youtube.com/shorts/u2YbttbPgFc" },
                  { nom: "Martin", lien: "https://drive.google.com/file/d/118n8dxY14fbh4h3g4_V_n3HbfQk0xxkL/view?usp=sharing" }                  
                ] },
  4:  { titre: "À la bonne heure ! (10 points)",
        texte: "Bon, je pense qu'il est grand temps de mettre la chance de côté, et en parlant de temps, voici un chrono ! Votre objectif : 5 secondes pile. Tu le vois pendant la première seconde, puis il disparaît. Appuie sur STOP quand tu penses être à 5 secondes pile !\n\n" +
               "Tu pars avec 1 minute de gainage, et chaque centième de seconde d’écart t’ajoute 2 secondes. Planche sur les genoux autorisée si besoin.",
        chrono: { cible: 5, visible: 1, base: 60, ecart: 0.01, penalite: 2, libelle: "de gainage" },
        videos: [
                  { nom: "Tinmar", lien: "https://www.youtube.com/watch?v=fSV2XqLWovo" }
                ] },
  5:  { titre: "Fin du game (10 points)",         
        texte: "C'est le week-end, c'est l'heure de souffrir, l'épreuve du jour et un circuit intense travaillant tout le corps\n\n" +
               "Échauffement : \n\n"+
               "  - cercles des poignets \n"+
               "  - cercles des coudes ( contracter biceps ) \n"+
               "  - cercles des épaules \n"+
               "  - petit twist ( augmenter profondeur et vitesses progressivement ) \n"+
               "  - petit squats le plus bas possible \n\n"+
               "L'heure de souffrir : \n 2 tour de ce circuit \n"+
               "40s d'efforts 20s de repos entre chaque exos \n 2 minutes entre chaque circuits \n\n"+
               "- burpees \n"+
               "- planche côté à côté \n"+
               "- montée de genoux \n"+
               "- planche ouvert / fermé \n"+
               "- fentes alternées ( en sautant si possible ) \n"+
               "- cosaque \n"+
               "- jumping jack \n"+
               "- pompes \n"+
               "- squats (sautés si possible ) \n"+
               "- planche inversée \n\n"+
               "Une vidéo arrive en début d'aprem midi sur ce circuit",
          videos: [
                  { nom: "Exemple", lien: "https://www.youtube.com/watch?v=FJ0_FMItz0k" }                  
                ]
   },
  6:  { titre: "Retour au source",   
        texte: "Qu'est-ce que serait ce groupe sport sans la course ? Rien Et c'est pourquoi aujourd'hui je vous propose un défi on ne peut plus simple : 5 km à faire dans un temps imparti !\n\n" +
               "5 km en moins de 45 min = 15 points\n" +
               "5 km en moins de 40 min = 18 points\n" +
               "5 km en moins de 35 min = 20 points\n\n" +
               " Et pour ce défi nous souhaitons une preuve, un screen de votre strava, bonne course à tous !"},
    7:  { titre: "Bonneteau des martyrs (10 pts)",
      texte: "Nouvelle semaine, nouveau jeu ! Cette semaine on relève doucement le niveau avec des Burpees, les règles sont simples, vous commencez avec 15 burpees et vous allez devoir trouver où est la balle parmi les 3 gobelets, si vous vous trompez alors +5 burpees, et c'est comme ça jusqu'à ce que vous ayez gagné !\n\n",
      gobelets: { base: 15, ajout: 5, melanges: 15, vitesse: 200, unite: "burpees", uniteSingulier: "burpee" } },
    8:  { titre: "Le juste loyer (5 pts)",
      texte: "Estime le loyer mensuel de cet appartement à partir des photos. Chaque euro d’écart ajoute une seconde de jumping jack.\n\n C'est un appartement non meublé de 2 pièces, 29m², situé à lens, dans le centre ville au 2ème étage sans acenseur et avec un système de chauffage électrique. \n\n",
      justePrix: {
        prix: 520, // à compléter avec le loyer exact en euros
        photos: ["images/appartement-1.jpg","images/appartement-2.jpg", "images/appartement-4.jpg", "images/appartement-5.jpg", "images/appartement-6.jpg"], // ajoute ici les chemins des photos, ex. "images/appartement-1.jpg"
        secondesBase: 90,
        secondesParEuro: 1,
        unite: "secondes de jumping jacks",
        uniteSingulier: "seconde de jumping jack"
      } },
  9:  { titre: "Santa dino ! (10 pts)",
        texte: "Aujourd'hui on rend honneur à un classique des petits jeux, le dino Google ! Tu pars avec 5km de course et ton but c'est de faire courir un max le dino (il s'appelle Bob), 1 point vaut 1 mètre et à la fin on soustrait la distance avec tes points !\n\n" +
               " Saute par-dessus les sapins avec Espace ou la flèche du haut, et baisse-toi avec la flèche du bas quand un oiseau arrive. Sur téléphone, utilise les boutons sous le jeu.\n\n" +
               "Trois essais, le troisième est définitif, alors concentre-toi !",
        dino: { base: 5, unite: "km", uniteSingulier: "km", points: 1, retrait: 1, retraitUnite: "m", minimum: 0, essais: 3, vitesse: 1, oiseaux: true, libelle: "de course" } },
  10: { titre: "Le tonneau des neiges ! (5 pts)",
        texte: "Suite à certaines plaintes, on va revenir sur plus simple (et sans bug) pour aujourd'hui ! Un tonneau est en chute libre au-dessus de la tête de notre bonhomme de neige. Votre but : l’arrêter le plus près possible de la ligne rouge, sans te faire écraser ! (Toute ressemblance avec des mini-jeux existants ne saurait être que fortuite.)\n\n" +
               "Tu pars avec 1min30 planche commando, et chaque centimètre d’écart t’ajoute 1s. Si le tonneau t’écrase, ça compte comme 100 cm d’écart. Tu as 3 essais et seul ton meilleur essai est retenu.",
        tonneau: { base: 90, unite: "secondes planche commando", uniteSingulier: "planche commando", ecart: 1, penalite: 1, ecrase: 100, essais: 3, vitesse: 1, inertie: 0.6, libelle: "" } },
  11: { titre: "La pêche aux canards ! (10 points)",
        texte: "Direction la fête foraine, mes petits sportifs ! Sept canards flottent tranquillement sur le bassin et chacun cache un exercice : 2 faciles, 2 moyens, 2 difficiles et 1 extrême. Impossible de savoir lequel est lequel, c'est le hasard qui décide !\n\n" +
               "Tu en pêches 3 et ils forment ton programme du jour, à faire dans l'ordre où tu les as pêchés. Alors, tu tentes ta chance ?",
        canards: {
          aPecher: 3,
          niveaux: [
            { nom: "Facile",    couleur: "#43b581", exos: ["20 fentes alternées", "25 jumping jack"] },
            { nom: "Moyen",     couleur: "#f5a524", exos: ["15 pompes archer", "50 squats"] },
            { nom: "Difficile", couleur: "#e5484d", exos: ["50 russian twist ", "Hollow Hold 1minute "] },
            { nom: "Extrême",   couleur: "#9b5de5", exos: ["5 pistols squats"] }
          ],
          titre: "Ton programme",
          consigne: "Enchaîne tes 3 exercices dans l'ordre, avec 30 secondes de pause entre chacun"
        } },
  12: { 
    titre: "Défi du 400m (5 points)",
    texte: "Pas de bla bla, pas de chi chi, 400m en moins d'une minute"
  },
  13: { titre: "A l'eau les sportifs",   texte: "Cette semaine défi de natation \n\n500m = 15 points\n750m = 18 points\n1000m = 20 points \n\n Et pour les gens sans piscine fixe, 5km de course à pied \n\n40min = 15 points\n37min = 18 points\n34min = 20 points" },
  14: { titre: "Un Motus musclé ! (10 points)",
        texte: "Bienvenue dans le Motus du calendrier, mes petits sportifs ! Comme dans la célèbre émission, ton but est de deviner le mot caché, et je me demande bien ça peut être quoi dans ce calendrier du groupe SPORT (<-indice pas du tout subtil) et en plus c'est Noël avant l'heure, on t'offre la première !\n\n" +
               "Tu pars avec 100 secondes de russian twist. Tu as autant d'essais que tu veux, mais chaque essai raté t'en ajoute 15 de plus ! Alors réfléchis bien avant de valider...\n\n",
        tusmo: {
          mot: "Aquaponey",
          mode: "tusmo",
          base: 100,
          penalite: 15,
          unite: "secondes de russian twist",
          uniteSingulier: "seconde de russian twist",
          description: "Des petits poneys dans l'eau.",
          image: "images/aquaponey.png"
        } },
  15: { titre: "Pedantix sportif ! (5 points)",
        texte: "Devine la page Wikipédia ! Propose des mots pour les révéler dans l’extrait, puis trouve le titre de la page. Chaque proposition ajoute une squat.\n\n",             
        pedantix: {
          page: "Lancer de nain", // remplace par le titre de la page Wikipédia que tu choisis
          base: 0,
          penalite: 1,
          unite: "squats",
          uniteSingulier: "squat"
        } },
  16: { titre: "Le sudoku sportif ! (10 points)",
        texte: "Un peu de logique aujourd'hui avec un sudoku, mes petits sportifs ! Remplis la grille pour que chaque ligne, chaque colonne et chaque carré de 3×3 contiennent tous les chiffres de 1 à 9, sans doublon.\n\n" +
               "Tu pars avec 10 pompes, et chaque erreur t'en ajoute 4 ! Les bons chiffres sont verrouillés, les mauvais s'affichent en rouge : efface-les et réessaie (mais l'erreur, elle, est déjà comptée...). Astuce : le mode Notes (le crayon) te permet de noter les chiffres possibles dans une case sans prendre de risque.\n\n Si le sudoku est trop difficile (la honte pour des futurs ingérieurs), tu peux juste faire 30 burpees.\n\n",
        sudoku: {
          grille: [
            "..69.....",
            "..18..3..",
            "..5..461.",
            "2..7..4..",
            "3....9..7",
            ".......96",
            "8..4..1..",
            ".........",
            "..3.5.7.."
          ],
          base: 10,
          penalite: 4,
          unite: "pompes",
          uniteSingulier: "pompe"
        } },
  17: { titre: "Échec et mat ! (10 points)",
        texte: "Aujourd'hui on sort l'échiquier, alors sera tu capable de trouver l'échec et mat sur ce problème ou restera tu un 300 elo comme matthys !\n\n" +
               "Tu pars avec 1 minute de gainage, et chaque mauvais coup t'ajoute 30 secondes. Un coup refusé est remis en place, mais l'erreur, elle, est déjà comptée... Touche une pièce, puis la case où l'envoyer. Planche sur les genoux autorisée si besoin.",
        echecs: { fen: "4r2k/3r1pRp/1pQpp3/8/7B/4P1b1/PPP2PPP/1K3N2 w - -", matEn: 3, base: 90, penalite: 30, libelle: "de gainage" } },
  18: { titre: "Journée de repos",    texte: "Aujourd'hui pause bien mériter" },
  19: { titre: "Le géosportif de wish ! (5 points)",
        texte: "Aujourd'hui, le groupe sport part en voyage ! On te dépose quelque part dans une photo de rue : avance avec les flèches, tourne la vue, observe les panneaux, les voitures, la végétation, et pose un repère sur la carte à l'endroit où tu penses être.\n\n" +
               "Tu as 5 minutes pour répondre. Tu pars avec 0 seconde de jumping jacks, et chaque 10 kilomètre d'écart t'ajoute 1 seconde (si vous êtes pas aveugle normalement ça va mais au cas max 10 minutes de jumping jack, je suis pas un bourreau 🤭) ! Pas de réponse à temps ? On compte 6 000 km d'écart. Le chrono part dès que tu cliques sur « Commencer » et ne s'arrête plus, même si tu fermes la fenêtre.",
               geo: { picture: "e21f75d9-54df-4b16-867a-607498b2f2e9", lat: 22.998147, lng: 120.207495, temps: 300, base: 0, secondesParKm: 0.1, kmSansReponse: 6000, libelle: "de jumping jacks", lieu: "Tainan, Taïwan" } },  22: { titre: "La chaise",          texte: "Dos contre un mur, cuisses fléchies.\nDébutant : 20 secondes, à mi-hauteur.\nIntermédiaire : 45 secondes, cuisses à l’horizontale." },
  20: { titre: "Un Motus musclé ! (10 points)",
        texte: "Bienvenue dans le Motus du calendrier, mes petits sportifs ! Comme dans la célèbre émission, ton but est de deviner le mot caché, et je me demande bien ça peut être quoi dans ce calendrier du groupe SPORT (<-indice pas du tout subtil) et en plus c'est Noël avant l'heure, on t'offre la première !\n\n" +
                       "Tu pars avec 100 secondes de russian twist. Tu as autant d'essais que tu veux, mais chaque essai raté t'en ajoute 15 de plus ! Alors réfléchis bien avant de valider...\n\n",
        tusmo: {
                  mot: "Quidditch",
                  mode: "tusmo",
                  base: 30,
                  penalite: 15,
                  unite: "secondes de russian twist",
                  uniteSingulier: "seconde de russian twist",
                  description: "Des soriciers (parfois des moldus) qui jouent au ballon sur des balais.",
                  image: "images/quidditch.jpeg"
                } },
  21: { titre: "COURIR (10 points)",         texte: "5km" },
  22: { titre: "Backyard",         texte: "14h45 au pont du groupe sport pour les fous voulant relever le défi de tinmar" },
  23: { titre: "Le dos solide",      texte: "Allongé sur le ventre, relève le buste et les bras.\nDébutant : 8 répétitions.\nIntermédiaire : 12 répétitions, avec 2 secondes de pause en haut." },
  24: { titre: "Veille de Noël",     texte: "Petite sortie avant le réveillon : 20 minutes de marche, ou 10 minutes de mouvements doux si tu es pris par les préparatifs." },
  25: { titre: "Jour de Noël",       texte: "Rien d’obligatoire : une balade après le repas ou 10 minutes de mobilité, si l’envie est là." },
  26: { titre: "Le circuit",         texte: "Enchaîne 10 squats, 5 pompes (sur les genoux si besoin) et 20 secondes de planche.\nDébutant : 1 tour.\nIntermédiaire : 3 tours." },
  27: { titre: "Défi de Tisma n°3",   texte: "Décris ici le troisième défi de Tisma." },
  28: { titre: "Récupération",       texte: "Une vraie nuit complète, des étirements légers et un grand verre d’eau. Le repos fait partie de l’entraînement." },
  29: { titre: "Le bilan",           texte: "Refais l’exercice du mois qui t’a le plus plu : as-tu progressé ? Note ton résultat quelque part." },
  30: { titre: "Le défi des 100",    texte: "Cent répétitions d’un exercice de ton choix (squats, fentes, montées de genoux…), réparties dans la journée. Débutant : 50 suffisent." },
  31: { titre: "Dernier jour",       texte: "Finis l’année en mouvement : 20 minutes de marche ou de mobilité. Puis choisis un objectif sportif pour l’année prochaine." }
};
