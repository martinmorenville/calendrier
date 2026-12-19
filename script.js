(function () {
  "use strict";

  var MOIS_DECEMBRE = 11; // décembre pour l’objet Date (janvier = 0)
  var CLE_STOCKAGE = "avent-sport-" + CONFIG.annee;
  var LISTE = typeof PARTICIPANTS !== "undefined" ? PARTICIPANTS : [];
  var CATEGORIES_SPECIALES = typeof CATEGORIES_HORS_CLASSEMENT !== "undefined"
    ? CATEGORIES_HORS_CLASSEMENT
    : [];

  var grille = document.getElementById("grille");
  var fiche = document.getElementById("fiche");
  var statut = document.getElementById("statut");
  var derniereCase = null;
  var gobeletsEnCours = null; // arrête les animations du jeu des gobelets (si on ferme la fenêtre)
  var chronoEnCours = null; // arrête le chrono de la fenêtre ouverte (si on la ferme en plein jeu)
  var dinoEnCours = null; // arrête la partie de dino (si on ferme la fenêtre en pleine course)
  var tonneauEnCours = null; // arrête la partie de tonneau (si on ferme la fenêtre en pleine partie)
  var canardsEnCours = null; // arrête l’animation de la pêche aux canards (si on ferme la fenêtre)
  var tusmoEnCours = null; // retire l’écoute du clavier du mot mystère (si on ferme la fenêtre)
  var pedantixEnCours = null; // annule le chargement de Wikipédia si on ferme la fenêtre
  var sudokuEnCours = null; // retire l’écoute du clavier du sudoku (si on ferme la fenêtre)
  var echecsEnCours = null; // coupe les minuteurs du problème d’échecs (si on ferme la fenêtre)
  var geoEnCours = null; // coupe l’affichage du chrono du géoguesseur (si on ferme la fenêtre)

  document.getElementById("titre").textContent = CONFIG.titre;
  document.getElementById("sous-titre").textContent = CONFIG.sousTitre;
  document.getElementById("pied").textContent = CONFIG.piedDePage || "";
  document.getElementById("titre-regles").textContent = CONFIG.reglesTitre || "Règles";
  document.getElementById("texte-regles").textContent = CONFIG.reglesTexte || "";
  document.title = CONFIG.titre;

  /* ---------- Date du jour ----------
     Pour tester toi-même : ajoute ?test=15 à l’adresse du site
     (ex. https://pseudo.github.io/avent/?test=15) pour simuler le 15 décembre. */
  var params = new URLSearchParams(window.location.search);
  var jourTest = parseInt(params.get("test"), 10);
  var modeTest = !isNaN(jourTest) && jourTest >= 1 && jourTest <= 31;

  function maintenant() {
    return modeTest
      ? new Date(CONFIG.annee, MOIS_DECEMBRE, jourTest, 12, 0, 0)
      : new Date();
  }

  function debutDeJournee(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function dateOuverture(jour) {
    return new Date(CONFIG.annee, MOIS_DECEMBRE, jour);
  }

  // Défis de Tisma : une liste de jours précise (si un jour est aussi une épreuve de Tinmar, Tisma l’emporte)
  function estTisma(jour) {
    return (CONFIG.tismaJours || []).indexOf(jour) !== -1;
  }

  function estEpreuve(jour) {
    if (estTisma(jour)) return false;
    var pas = CONFIG.epreuveTousLes;
    if (!(pas > 0)) return false;
    var debut = CONFIG.epreuveDebut || pas;
    return jour >= debut && (jour - debut) % pas === 0;
  }

  function joursAvantOuverture(jour) {
    var diff = dateOuverture(jour) - debutDeJournee(maintenant());
    return Math.round(diff / 86400000);
  }

  // Une case est verrouillée tant que sa date n’est pas arrivée,
  // sauf si son numéro figure dans CONFIG.deverrouilles.
  function estVerrouille(jour) {
    var libres = CONFIG.deverrouilles || [];
    if (libres.indexOf(jour) !== -1) return false;
    return joursAvantOuverture(jour) > 0;
  }

  /* ---------- Cases déjà ouvertes (mémorisées dans le navigateur) ---------- */
  function lireVus() {
    try {
      return JSON.parse(localStorage.getItem(CLE_STOCKAGE)) || [];
    } catch (e) {
      return [];
    }
  }

  function enregistrerVu(jour) {
    var vus = lireVus();
    if (vus.indexOf(jour) === -1) {
      vus.push(jour);
      try {
        localStorage.setItem(CLE_STOCKAGE, JSON.stringify(vus));
      } catch (e) { /* stockage indisponible : on ignore */ }
    }
  }

  /* ---------- État d’une case ---------- */
  function etatDe(jour, vus) {
    var restant = joursAvantOuverture(jour);
    var verrouille = estVerrouille(jour);
    if (estTisma(jour)) return verrouille ? "tisma-verrouille" : "tisma";
    if (estEpreuve(jour)) return verrouille ? "epreuve-verrouillee" : "epreuve";
    if (verrouille) return "verrouille";
    if (vus.indexOf(jour) !== -1) return "ouvert";
    return restant === 0 ? "aujourdhui" : "disponible";
  }

  var NS_SVG = "http://www.w3.org/2000/svg";

  function creerCadenas() {
    var svg = document.createElementNS(NS_SVG, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("class", "casier-cadenas");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(NS_SVG, "path");
    path.setAttribute(
      "d",
      "M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 1 1 6 0v3H9z"
    );
    svg.appendChild(path);
    return svg;
  }

  function libelleDate(jour) {
    return jour === 1 ? "1er décembre" : jour + " décembre";
  }

  function phraseDelai(restant) {
    return restant === 1 ? "demain" : "dans " + restant + " jours";
  }

  /* ---------- Calendrier : cases du mois précédent / suivant (grisées) ---------- */
  function creerHorsMois(numero) {
    var item = document.createElement("li");
    item.className = "hors-mois";
    item.setAttribute("aria-hidden", "true");
    var chiffre = document.createElement("span");
    chiffre.textContent = numero;
    item.appendChild(chiffre);
    return item;
  }

  function afficher() {
    var vus = lireVus();
    grille.textContent = "";

    // la semaine commence le lundi : décalage = nombre de cases vides avant le 1er
    var decalage = (new Date(CONFIG.annee, MOIS_DECEMBRE, 1).getDay() + 6) % 7;
    var finNovembre = new Date(CONFIG.annee, MOIS_DECEMBRE, 0).getDate();
    var joursDuMois = new Date(CONFIG.annee, MOIS_DECEMBRE + 1, 0).getDate();

    for (var k = decalage; k >= 1; k--) {
      grille.appendChild(creerHorsMois(finNovembre - k + 1));
    }

    for (var jour = 1; jour <= CONFIG.nbJours; jour++) {
      var etat = etatDe(jour, vus);
      var epreuve = estEpreuve(jour);
      var tisma = estTisma(jour);
      var item = document.createElement("li");
      var bouton = document.createElement("button");

      if (epreuve) item.className = "epreuve";
      else if (tisma) item.className = "tisma";
      bouton.type = "button";
      bouton.className = epreuve ? "casier casier--epreuve" : (tisma ? "casier casier--tisma" : "casier");
      bouton.dataset.jour = jour;
      bouton.dataset.etat = etat;
      bouton.dataset.vu = vus.indexOf(jour) !== -1 ? "oui" : "non";

      var num = document.createElement("span");
      num.className = epreuve ? "epreuve-num" : "casier-num";
      num.textContent = jour;
      bouton.appendChild(num);

      if (epreuve) {
        bouton.style.setProperty("--image-epreuve", 'url("' + CONFIG.imageEpreuve + '")');
        var etiquette = document.createElement("span");
        etiquette.className = "epreuve-label";
        etiquette.textContent = CONFIG.nomEpreuve;
        bouton.appendChild(etiquette);
        if (etat === "epreuve-verrouillee") {
          bouton.setAttribute("aria-disabled", "true");
          bouton.setAttribute(
            "aria-label",
            CONFIG.nomEpreuve + " du " + libelleDate(jour) + ", verrouillée, ouverture " +
              phraseDelai(joursAvantOuverture(jour))
          );
          bouton.appendChild(creerCadenas());
        } else {
          bouton.setAttribute(
            "aria-label",
            "Ouvrir " + CONFIG.nomEpreuve + " du " + libelleDate(jour)
          );
        }
      } else if (tisma) {
        if (CONFIG.etiquetteTisma) {
          var nomMaillot = document.createElement("span");
          nomMaillot.className = "tisma-nom";
          nomMaillot.textContent = CONFIG.etiquetteTisma;
          bouton.appendChild(nomMaillot);
        }
        if (etat === "tisma-verrouille") {
          bouton.setAttribute("aria-disabled", "true");
          bouton.setAttribute(
            "aria-label",
            (CONFIG.nomTisma || "Défi de Tisma") + " du " + libelleDate(jour) + ", verrouillé, ouverture " +
              phraseDelai(joursAvantOuverture(jour))
          );
          bouton.appendChild(creerCadenas());
        } else {
          bouton.setAttribute(
            "aria-label",
            "Ouvrir " + (CONFIG.nomTisma || "le défi de Tisma") + " du " + libelleDate(jour)
          );
        }
      } else if (etat === "verrouille") {
        bouton.setAttribute("aria-disabled", "true");
        bouton.setAttribute(
          "aria-label",
          "Case du " + libelleDate(jour) + ", verrouillée, ouverture " + phraseDelai(joursAvantOuverture(jour))
        );
        bouton.appendChild(creerCadenas());
      } else {
        bouton.setAttribute("aria-label", "Ouvrir la case du " + libelleDate(jour));
      }

      item.appendChild(bouton);
      grille.appendChild(item);
    }

    // complète la dernière semaine avec les premiers jours du mois suivant
    var reste = (7 - ((decalage + CONFIG.nbJours) % 7)) % 7;
    for (var m = 1; m <= reste; m++) {
      var n = CONFIG.nbJours + m;
      if (n > joursDuMois) n -= joursDuMois;
      grille.appendChild(creerHorsMois(n));
    }

    afficherStatut();
  }

  function afficherStatut() {
    var maintenantDate = maintenant();
    var debut = dateOuverture(1);
    var fin = dateOuverture(CONFIG.nbJours + 1);
    var texte;

    if (maintenantDate < debut) {
      var n = Math.round((debut - debutDeJournee(maintenantDate)) / 86400000);
      texte = "La case 1 s’ouvre le 1er décembre, " + phraseDelai(n) + ".";
    } else if (maintenantDate >= fin) {
      texte = "Toutes les cases sont ouvertes.";
    } else {
      texte = "Aujourd’hui : " + libelleDate(maintenantDate.getDate()) + ".";
    }

    if (modeTest) texte = "Mode test. " + texte;
    statut.textContent = texte;
  }

  /* ---------- Photos de profil (avec une pastille d’initiale si l’image manque) ---------- */
  function creerAvatar(participant, classe) {
    var conteneur = document.createElement("span");
    conteneur.className = classe;
    var initiale = String(participant.nom || "?").trim().charAt(0).toUpperCase();

    function secours() {
      conteneur.classList.add("avatar--vide");
      conteneur.textContent = initiale;
    }

    if (participant.image) {
      var img = document.createElement("img");
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.addEventListener("error", function () {
        img.remove();
        secours();
      });
      img.src = participant.image;
      conteneur.appendChild(img);
    } else {
      secours();
    }
    return conteneur;
  }

  /* ---------- Classement par points ---------- */
  function afficherClassement() {
    var bloc = document.getElementById("bloc-classement");
    var liste = document.getElementById("classement");
    var participantsClassement = LISTE.filter(function (participant) {
      return !CATEGORIES_SPECIALES.some(function (categorie) {
        return categorie.participant === participant.nom && categorie.horsClassement !== false;
      });
    });
    liste.textContent = "";

    if (!participantsClassement.length) {
      bloc.hidden = true;
      return;
    }

    var tries = participantsClassement.slice().sort(function (a, b) {
      return (b.points || 0) - (a.points || 0) || String(a.nom).localeCompare(String(b.nom), "fr");
    });
    var maximum = Math.max(1, tries[0].points || 0);
    var rang = 0;
    var precedent = null;

    tries.forEach(function (participant, index) {
      var points = participant.points || 0;
      if (points !== precedent) {
        rang = index + 1;
        precedent = points;
      }

      var ligne = document.createElement("li");
      ligne.className = "ligne";
      if (points > 0 && rang <= 3) ligne.dataset.podium = rang;
      ligne.style.setProperty("--part", Math.round((points / maximum) * 100) + "%");

      var badge = document.createElement("span");
      badge.className = "rang";
      badge.textContent = rang;

      var nom = document.createElement("span");
      nom.className = "nom";
      nom.textContent = participant.nom;

      var total = document.createElement("span");
      total.className = "points";
      var chiffre = document.createElement("strong");
      chiffre.textContent = points;
      total.appendChild(chiffre);
      total.appendChild(document.createTextNode(" pts"));

      ligne.appendChild(badge);
      ligne.appendChild(creerAvatar(participant, "avatar avatar--petit"));
      ligne.appendChild(nom);
      ligne.appendChild(total);
      liste.appendChild(ligne);
    });
  }

  function afficherCategoriesSpeciales() {
    var conteneur = document.getElementById("categories-speciales");
    conteneur.textContent = "";

    CATEGORIES_SPECIALES.forEach(function (categorie, index) {
      var participant = LISTE.find(function (element) {
        return element.nom === categorie.participant;
      });
      if (!participant) return;

      var section = document.createElement("section");
      section.className = "bloc";
      section.setAttribute("aria-labelledby", "titre-categorie-" + index);

      var titre = document.createElement("h2");
      titre.id = "titre-categorie-" + index;
      titre.textContent = categorie.titre;
      section.appendChild(titre);

      var liste = document.createElement("ul");
      liste.className = "classement";

      var ligne = document.createElement("li");
      ligne.className = "ligne ligne--categorie";
      ligne.style.backgroundColor = categorie.fond || "rgba(255, 255, 255, 0.08)";
      if (categorie.couleurTexte) ligne.style.color = categorie.couleurTexte;

      if (categorie.abreviation) {
        var badge = document.createElement("span");
        badge.className = "rang rang--categorie";
        badge.textContent = categorie.abreviation;
        if (categorie.fondBadge) badge.style.backgroundColor = categorie.fondBadge;
        if (categorie.couleurBadge) badge.style.color = categorie.couleurBadge;
        ligne.appendChild(badge);
      } else {
        ligne.classList.add("ligne--sans-badge");
      }

      ligne.appendChild(creerAvatar(participant, "avatar avatar--petit"));

      var nom = document.createElement("span");
      nom.className = "nom";
      nom.textContent = participant.nom;
      ligne.appendChild(nom);

      liste.appendChild(ligne);
      section.appendChild(liste);
      conteneur.appendChild(section);
    });
  }

  /* ---------- Liste des participants (en bas du site) ---------- */
  function afficherParticipants() {
    var bloc = document.getElementById("bloc-participants");
    var liste = document.getElementById("participants");
    liste.textContent = "";

    if (!LISTE.length) {
      bloc.hidden = true;
      return;
    }

    LISTE.forEach(function (participant) {
      var item = document.createElement("li");
      var nom = document.createElement("span");
      nom.className = "participant-nom";
      nom.textContent = participant.nom;
      item.appendChild(creerAvatar(participant, "avatar avatar--grand"));
      item.appendChild(nom);
      liste.appendChild(item);
    });
  }

  /* ---------- Dé à lancer dans une case ----------
     Réglé dans contenu.js (champ « de » d’un jour) : nombre de lancers, poids de chaque face. */
  var POINTS_DU_DE = { // cases allumées d’une grille 3x3 (numérotées de 1 à 9, ligne par ligne)
    1: [5],
    2: [1, 9],
    3: [1, 5, 9],
    4: [1, 3, 7, 9],
    5: [1, 3, 5, 7, 9],
    6: [1, 3, 4, 6, 7, 9]
  };

  // poids de chaque face : valeurs négatives ou invalides = 0 ; tout à 0 = dé normal
  function poidsDuDe(config) {
    var brut = Array.isArray(config.probas) && config.probas.length ? config.probas : [1, 1, 1, 1, 1, 1];
    var poids = brut.map(function (p) {
      p = Number(p);
      return isFinite(p) && p > 0 ? p : 0;
    });
    if (!poids.some(function (p) { return p > 0; })) {
      poids = poids.map(function () { return 1; });
    }
    return poids;
  }

  // tirage au sort pondéré : renvoie un numéro de face (1, 2, 3…)
  function tirerFace(poids) {
    var total = poids.reduce(function (a, b) { return a + b; }, 0);
    var reste = Math.random() * total;
    for (var i = 0; i < poids.length; i++) {
      reste -= poids[i];
      if (reste < 0) return i + 1;
    }
    for (var j = poids.length - 1; j >= 0; j--) {
      if (poids[j] > 0) return j + 1; // sécurité (arrondis)
    }
    return 1;
  }

  function cleDe(jour) {
    return CLE_STOCKAGE + "-de-" + jour;
  }

  function lireListe(cle) {
    try {
      var valeurs = JSON.parse(localStorage.getItem(cle));
      return Array.isArray(valeurs) ? valeurs : [];
    } catch (e) {
      return [];
    }
  }

  function ecrireListe(cle, valeurs) {
    try {
      localStorage.setItem(cle, JSON.stringify(valeurs));
    } catch (e) { /* stockage indisponible : le lancer reste valable tant que la fenêtre est ouverte */ }
  }

  function lireLancers(jour) { return lireListe(cleDe(jour)); }
  function ecrireLancers(jour, valeurs) { ecrireListe(cleDe(jour), valeurs); }

  function dessinerFace(element, valeur, nbFaces) {
    element.textContent = "";
    element.setAttribute("aria-label", valeur ? "Dé : " + valeur : "Dé");
    element.classList.toggle("de-face--nombre", nbFaces > 6);

    if (nbFaces > 6) { // un dé à plus de 6 faces affiche un nombre
      var nombre = document.createElement("span");
      nombre.className = "de-nombre";
      nombre.textContent = valeur || "?";
      element.appendChild(nombre);
      return;
    }

    var allumes = POINTS_DU_DE[valeur] || [];
    for (var c = 1; c <= 9; c++) {
      var point = document.createElement("span");
      point.className = allumes.indexOf(c) !== -1 ? "pip pip--on" : "pip";
      element.appendChild(point);
    }
  }

  function afficherDe(jour, contenu) {
    var zone = document.getElementById("fiche-de");
    zone.textContent = "";
    var config = contenu.de;
    zone.hidden = !config;
    if (!config) return;

    var poids = poidsDuDe(config);
    var nbFaces = poids.length;
    var maxLancers = parseInt(config.lancers, 10) > 0 ? parseInt(config.lancers, 10) : 1;

    // mot affiché après un nombre : « pompes », ou « pompe » pour 1 si uniteSingulier est renseigné
    function uniteDe(nombre) {
      var mot = nombre === 1 && config.uniteSingulier ? config.uniteSingulier : config.unite;
      return mot ? " " + mot : "";
    }
    var sansAnimation = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var enCours = false;

    // résultats déjà obtenus (gardés dans le navigateur : fermer la fenêtre ne permet pas de relancer)
    var lancers = lireLancers(jour)
      .filter(function (n) { return Number.isInteger(n) && n >= 1 && n <= nbFaces; })
      .slice(0, maxLancers);

    var face = document.createElement("div");
    face.className = "de-face";
    face.setAttribute("role", "img");

    var bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "de-bouton";

    var annonce = document.createElement("p");
    annonce.className = "de-annonce";
    annonce.setAttribute("role", "status");

    var historique = document.createElement("ol");
    historique.className = "de-historique";

    var total = document.createElement("p");
    total.className = "de-total";

    function faceAffichee() {
      if (lancers.length) return lancers[lancers.length - 1];
      return nbFaces <= 6 ? nbFaces : null;
    }

    function mettreAJour() {
      historique.textContent = "";
      lancers.forEach(function (valeur, index) {
        var ligne = document.createElement("li");
        ligne.appendChild(document.createTextNode("Lancer " + (index + 1) + " : "));
        var chiffre = document.createElement("strong");
        chiffre.textContent = valeur;
        ligne.appendChild(chiffre);
        if (uniteDe(valeur)) ligne.appendChild(document.createTextNode(uniteDe(valeur)));
        historique.appendChild(ligne);
      });

      var termine = lancers.length >= maxLancers;
      bouton.disabled = termine;
      bouton.textContent = termine
        ? "Lancers terminés"
        : (lancers.length ? "Relancer le dé" : "Lancer le dé") + " (" + (lancers.length + 1) + "/" + maxLancers + ")";

      var somme = lancers.reduce(function (a, b) { return a + b; }, 0);
      total.textContent = termine ? "Total : " + somme + uniteDe(somme) : "";
    }

    bouton.addEventListener("click", function () {
      if (enCours || lancers.length >= maxLancers) return;

      var valeur = tirerFace(poids);
      lancers.push(valeur);
      ecrireLancers(jour, lancers); // enregistré tout de suite : fermer la fenêtre n’annule pas le lancer
      enCours = true;
      bouton.disabled = true;
      bouton.textContent = "Le dé roule…";
      annonce.textContent = "";

      function fin() {
        enCours = false;
        dessinerFace(face, valeur, nbFaces);
        annonce.textContent = "Lancer " + lancers.length + " : " + valeur + uniteDe(valeur) + " !";
        mettreAJour();
      }

      if (sansAnimation) {
        fin();
        return;
      }

      face.classList.add("de-face--lance");
      var images = 0;
      var minuteur = setInterval(function () {
        images++;
        // faces au hasard pendant que le dé roule (affichage seulement, le résultat est déjà tiré)
        dessinerFace(face, 1 + Math.floor(Math.random() * nbFaces), nbFaces);
        if (images >= 8) {
          clearInterval(minuteur);
          face.classList.remove("de-face--lance");
          fin();
        }
      }, 90);
    });

    dessinerFace(face, faceAffichee(), nbFaces);
    mettreAJour();

    zone.appendChild(face);
    zone.appendChild(bouton);
    zone.appendChild(annonce);
    zone.appendChild(historique);
    zone.appendChild(total);

    // en mode test (?test=…), un lien permet de remettre le dé à zéro
    if (modeTest) {
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre le dé à zéro (mode test)";
      remise.addEventListener("click", function () {
        if (enCours) return;
        lancers.length = 0;
        ecrireLancers(jour, lancers);
        annonce.textContent = "";
        dessinerFace(face, faceAffichee(), nbFaces);
        mettreAJour();
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Pile ou face « double ou rien » dans une case ----------
     Règle : on part d’un nombre de base. Le joueur parie Pile ou Face ; s’il se trompe, le nombre
     double (ou est multiplié par « facteur »), et il rejoue jusqu’à ce qu’il ait juste.
     Réglé dans contenu.js (champ « piece » d’un jour) : base, facteur, probas [pile, face]. */
  var NOMS_PIECE = ["Pile", "Face"];

  function afficherPiece(jour, contenu) {
    var zone = document.getElementById("fiche-piece");
    zone.textContent = "";
    var config = contenu.piece;
    zone.hidden = !config;
    if (!config) return;

    // poids [pile, face] du tirage : une pièce a toujours 2 faces
    var brut = (Array.isArray(config.probas) ? config.probas : [1, 1]).slice(0, 2);
    while (brut.length < 2) brut.push(0);
    var poids = poidsDuDe({ probas: brut });

    var base = Number(config.base);
    if (!(base > 0)) base = 1;
    var facteur = Number(config.facteur);
    if (!(facteur > 1)) facteur = 2;
    var ajout = Number(config.ajout); // « ajout » : on ajoute ce nombre à chaque erreur au lieu de multiplier
    if (!(ajout > 0)) ajout = 0;
    var sansAnimation = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var cle = CLE_STOCKAGE + "-piece-" + jour;
    var enCours = false;

    // « squats », ou « squat » pour 1 si uniteSingulier est renseigné
    function quantite(nombre) {
      var mot = nombre === 1 && config.uniteSingulier ? config.uniteSingulier : config.unite;
      return nombre.toLocaleString("fr-FR") + (mot ? " " + mot : "");
    }

    // essais déjà joués : [pari, résultat] avec 1 = pile, 2 = face (gardés dans le navigateur)
    var essais = [];
    lireListe(cle).some(function (e) {
      var valide = Array.isArray(e) && e.length === 2 &&
        (e[0] === 1 || e[0] === 2) && (e[1] === 1 || e[1] === 2);
      if (!valide) return false;
      essais.push(e);
      return e[0] === e[1]; // la partie s’arrête au premier pari juste
    });

    function gagne() {
      var dernier = essais[essais.length - 1];
      return !!dernier && dernier[0] === dernier[1];
    }

    function enjeu() {
      var erreurs = essais.filter(function (e) { return e[0] !== e[1]; }).length;
      return ajout > 0
        ? Math.round(base + ajout * erreurs)
        : Math.round(base * Math.pow(facteur, erreurs));
    }

    var piece = document.createElement("div");
    piece.className = "piece";
    piece.setAttribute("role", "img");

    var montant = document.createElement("p");
    montant.className = "piece-enjeu";

    var question = document.createElement("p");
    question.className = "piece-question";
    question.textContent = "Pile ou face ?";

    var choix = document.createElement("div");
    choix.className = "piece-choix";
    choix.setAttribute("role", "group");
    choix.setAttribute("aria-label", "Pile ou face ?");
    var boutons = NOMS_PIECE.map(function (nom, index) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "de-bouton";
      b.textContent = nom;
      b.addEventListener("click", function () { jouer(index + 1); });
      choix.appendChild(b);
      return b;
    });

    var annonce = document.createElement("p");
    annonce.className = "de-annonce";
    annonce.setAttribute("role", "status");

    var historique = document.createElement("ol");
    historique.className = "de-historique";

    function dessinerPiece(numero) {
      piece.textContent = numero ? NOMS_PIECE[numero - 1] : "?";
      piece.setAttribute("aria-label", numero ? "Pièce : " + NOMS_PIECE[numero - 1] : "Pièce");
    }

    function mettreAJour() {
      historique.textContent = "";
      essais.forEach(function (e, index) {
        var ligne = document.createElement("li");
        ligne.appendChild(document.createTextNode("Essai " + (index + 1) + " : tu as dit "));
        var pari = document.createElement("strong");
        pari.textContent = NOMS_PIECE[e[0] - 1];
        ligne.appendChild(pari);
        ligne.appendChild(document.createTextNode(", c’était "));
        var tirage = document.createElement("strong");
        tirage.textContent = NOMS_PIECE[e[1] - 1];
        ligne.appendChild(tirage);
        ligne.appendChild(document.createTextNode(e[0] === e[1] ? " : gagné !" : " : raté"));
        historique.appendChild(ligne);
      });

      var termine = gagne();
      montant.textContent = (termine ? "À faire : " : "En jeu : ") + quantite(enjeu());
      montant.classList.toggle("piece-enjeu--final", termine);
      question.hidden = termine;
      choix.hidden = termine;
      boutons.forEach(function (b) { b.disabled = enCours; });
    }

    function jouer(pari) {
      if (enCours || gagne()) return;

      var resultat = tirerFace(poids); // 1 = pile, 2 = face
      essais.push([pari, resultat]);
      ecrireListe(cle, essais); // enregistré tout de suite : fermer la fenêtre n’annule pas l’essai
      enCours = true;
      boutons.forEach(function (b) { b.disabled = true; });
      annonce.textContent = "La pièce tourne…";

      function fin() {
        enCours = false;
        dessinerPiece(resultat);
        var nom = NOMS_PIECE[resultat - 1];
        if (pari === resultat) {
          annonce.textContent = "Gagné ! C’était " + nom + ". Tu fais " + quantite(enjeu()) + " !";
        } else {
          annonce.textContent = "Raté, c’était " + nom + ". " +
            (ajout > 0 ? "On ajoute " + ajout.toLocaleString("fr-FR") : (facteur === 2 ? "Ça double" : "Ça fait ×" + facteur)) +
            " : " + quantite(enjeu()) + ".";
        }
        mettreAJour();
      }

      if (sansAnimation) {
        fin();
        return;
      }

      piece.classList.add("piece--lance");
      var images = 0;
      var minuteur = setInterval(function () {
        images++;
        dessinerPiece(1 + (images % 2)); // pile / face en alternance pendant que la pièce tourne
        if (images >= 8) {
          clearInterval(minuteur);
          piece.classList.remove("piece--lance");
          fin();
        }
      }, 90);
    }

    dessinerPiece(essais.length ? essais[essais.length - 1][1] : null);
    mettreAJour();

    zone.appendChild(piece);
    zone.appendChild(montant);
    zone.appendChild(question);
    zone.appendChild(choix);
    zone.appendChild(annonce);
    zone.appendChild(historique);

    // en mode test (?test=…), un lien permet de recommencer la partie
    if (modeTest) {
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre la pièce à zéro (mode test)";
      remise.addEventListener("click", function () {
        if (enCours) return;
        essais.length = 0;
        ecrireListe(cle, essais);
        annonce.textContent = "";
        dessinerPiece(null);
        mettreAJour();
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Chrono caché dans une case ----------
     Le chrono est visible un instant puis disparaît ; le joueur appuie sur STOP quand il pense
     avoir atteint la cible. Plus l’écart est grand, plus il a de secondes à ajouter à sa base.
     Réglé dans contenu.js (champ « chrono » d’un jour) : cible, visible, base, penalite, libelle. */
  function afficherChrono(jour, contenu) {
    var zone = document.getElementById("fiche-chrono");
    zone.textContent = "";
    chronoEnCours = null;
    var config = contenu.chrono;
    zone.hidden = !config;
    if (!config) return;

    var cible = Number(config.cible);
    if (!(cible > 0)) cible = 5;
    var visible = Number(config.visible);
    if (!(visible >= 0)) visible = 1;
    var base = Number(config.base);
    if (!(base >= 0)) base = 60;
    // pénalité : « penalite » secondes de gainage ajoutées à chaque palier d’écart complet,
    // un palier valant « ecart » secondes (par défaut : +1 s tous les 0,01 s ; 0,01 s au minimum)
    var penalite = Number(config.penalite);
    if (!(penalite >= 0)) penalite = 1;
    var palierCs = Math.round(Number(config.ecart) * 100); // taille du palier, en centièmes de seconde
    if (!(palierCs >= 1)) palierCs = 1;
    var libelle = config.libelle ? " " + config.libelle : "";
    var cle = CLE_STOCKAGE + "-chrono-" + jour;
    var etat = "pret"; // "pret", "en cours" ou "fini"
    var debut = 0;
    var image = null;

    function virgule(nombre) {
      return nombre.toFixed(2).replace(".", ",");
    }

    // 73 -> « 1 min 13 s »
    function duree(total) {
      var minutes = Math.floor(total / 60);
      var reste = total % 60;
      if (minutes === 0) return reste + " s";
      if (reste === 0) return minutes + " min";
      return minutes + " min " + (reste < 10 ? "0" : "") + reste + " s";
    }

    // instant de l’appui (plus précis que l’heure à laquelle le script le traite)
    function instant(evenement) {
      var maintenant = performance.now();
      var t = evenement && evenement.timeStamp;
      return t > 0 && t <= maintenant + 5 ? t : maintenant;
    }

    var rappel = document.createElement("p");
    rappel.className = "chrono-cible";
    rappel.textContent = "Cible : " + cible.toLocaleString("fr-FR") + (cible > 1 ? " secondes" : " seconde");

    var affichage = document.createElement("div");
    affichage.setAttribute("aria-hidden", "true");

    var bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "de-bouton";

    var annonce = document.createElement("p");
    annonce.className = "de-annonce";
    annonce.setAttribute("role", "status");

    var montant = document.createElement("p");
    montant.className = "piece-enjeu";

    var details = document.createElement("ol");
    details.className = "de-historique";

    function montrer(texte, classe) {
      affichage.className = "chrono-affichage" + (classe ? " " + classe : "");
      affichage.textContent = texte;
      var unite = document.createElement("small");
      unite.textContent = " s";
      affichage.appendChild(unite);
    }

    function remettreAZero() {
      montrer("0,00");
      bouton.hidden = false;
      bouton.textContent = "Démarrer";
      bouton.classList.remove("de-bouton--stop");
      montant.hidden = true;
      montant.classList.remove("piece-enjeu--final");
      details.textContent = "";
      annonce.textContent = "";
    }

    function afficherResultat(ms) {
      // tout se calcule en centièmes de seconde, comme l’affichage : le calcul se vérifie à l’œil
      var centiemes = Math.round(ms / 10);
      var cibleCs = Math.round(cible * 100);
      var ecartCs = Math.abs(centiemes - cibleCs);
      var temps = centiemes / 100;
      var ecart = ecartCs / 100;
      var paliers = Math.floor(ecartCs / palierCs);
      var supplement = Math.round(paliers * penalite);
      var total = Math.round(base) + supplement;
      var sens = ecartCs === 0 ? "pile dans le mille !" : (centiemes < cibleCs ? "trop tôt" : "trop tard");
      var palierTexte = palierCs === 1 ? "centième de seconde" : (palierCs / 100).toLocaleString("fr-FR") + " s";

      montrer(virgule(temps), "chrono-affichage--fini");
      bouton.hidden = true;
      montant.hidden = false;
      montant.textContent = "À faire : " + duree(total) + libelle;
      montant.classList.add("piece-enjeu--final");

      details.textContent = "";
      [
        "Ton temps : " + virgule(temps) + " s",
        "Écart : " + virgule(ecart) + " s (" + sens + ")",
        "Calcul : " + duree(Math.round(base)) + " + " + duree(supplement) + " (" +
          penalite.toLocaleString("fr-FR") + " s par " + palierTexte + " d’écart)"
      ].forEach(function (texte) {
        var ligne = document.createElement("li");
        ligne.textContent = texte;
        details.appendChild(ligne);
      });
      return virgule(temps);
    }

    // le chrono s’affiche pendant « visible » secondes, puis disparaît
    function boucle() {
      var ecoule = Math.max(0, (performance.now() - debut) / 1000);
      if (ecoule < visible) {
        montrer(virgule(ecoule));
        image = requestAnimationFrame(boucle);
      } else {
        montrer("?,??", "chrono-affichage--cache");
        annonce.textContent = "Le chrono a disparu : appuie sur STOP au bon moment !";
        image = null;
      }
    }

    function demarrer(evenement) {
      etat = "en cours";
      debut = instant(evenement);
      bouton.textContent = "STOP";
      bouton.classList.add("de-bouton--stop");
      annonce.textContent = "Chrono lancé : il va disparaître…";
      chronoEnCours = function () { arreter(null); };
      boucle();
    }

    function arreter(evenement) {
      if (etat !== "en cours") return;
      var fin = evenement ? instant(evenement) : performance.now();
      etat = "fini";
      chronoEnCours = null;
      if (image) cancelAnimationFrame(image);
      var ms = Math.max(0, Math.round(fin - debut));
      ecrireListe(cle, [ms]); // enregistré tout de suite : fermer la fenêtre ne permet pas de rejouer
      var temps = afficherResultat(ms);
      annonce.textContent = "Stop ! Tu t’es arrêté à " + temps + " s (cible : " + cible.toLocaleString("fr-FR") + " s).";
    }

    // démarrage au clic ; arrêt dès l’appui (souris, doigt ou clavier), pas au relâchement
    bouton.addEventListener("click", function (evenement) {
      if (etat === "pret") demarrer(evenement);
    });
    bouton.addEventListener("pointerdown", function (evenement) {
      if (etat !== "en cours") return;
      evenement.preventDefault();
      arreter(evenement);
    });
    bouton.addEventListener("keydown", function (evenement) {
      if (etat !== "en cours" || evenement.repeat) return;
      if (evenement.key === " " || evenement.key === "Enter") {
        evenement.preventDefault();
        arreter(evenement);
      }
    });

    remettreAZero();
    var sauve = lireListe(cle).filter(function (n) {
      return typeof n === "number" && isFinite(n) && n >= 0;
    });
    if (sauve.length) {
      etat = "fini";
      afficherResultat(sauve[0]); // partie déjà jouée : on affiche le résultat, sans rejouer
    }

    zone.appendChild(rappel);
    zone.appendChild(affichage);
    zone.appendChild(bouton);
    zone.appendChild(annonce);
    zone.appendChild(montant);
    zone.appendChild(details);

    // en mode test (?test=…), un lien permet de rejouer
    if (modeTest) {
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre le chrono à zéro (mode test)";
      remise.addEventListener("click", function () {
        if (etat === "en cours") return;
        ecrireListe(cle, []);
        etat = "pret";
        remettreAZero();
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Jeu des gobelets ----------
     Une balle cachée sous l’un des 3 gobelets, qui sont mélangés sous les yeux du joueur : il doit
     retrouver la balle. Chaque raté double (ou multiplie par « facteur ») le nombre de départ, et il
     rejoue jusqu’à la trouver. Réglé dans contenu.js (champ « gobelets » d’un jour) :
     base, facteur, melanges, vitesse, unite. */
  function afficherGobelets(jour, contenu) {
    var zone = document.getElementById("fiche-gobelets");
    zone.textContent = "";
    if (gobeletsEnCours) gobeletsEnCours();
    gobeletsEnCours = null;
    var config = contenu.gobelets;
    zone.hidden = !config;
    if (!config) return;

    var base = Number(config.base);
    if (!(base > 0)) base = 1;
    var facteur = Number(config.facteur);
    if (!(facteur > 1)) facteur = 2;
    // « ajout » : à chaque raté on AJOUTE ce nombre (au lieu de multiplier par « facteur »)
    var ajout = Number(config.ajout);
    if (!(ajout > 0)) ajout = 0;
    var melanges = Math.round(Number(config.melanges));
    if (!(melanges >= 1)) melanges = 7;
    var vitesse = Number(config.vitesse);
    if (!(vitesse >= 150)) vitesse = 450;
    var sansAnimation = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (sansAnimation) vitesse = Math.max(vitesse, 700); // sans glissement, plus de temps pour suivre
    var cle = CLE_STOCKAGE + "-gobelets-" + jour;

    var minuteurs = [];
    var slots = [0, 1, 2]; // slots[i] = emplacement du gobelet i (0 = à gauche)
    var balle = 0;         // numéro du gobelet qui cache la balle
    var phase = "repos";   // "repos", "melange", "choix" ou "fini"

    // « burpees », ou « burpee » pour 1 si uniteSingulier est renseigné
    function quantite(nombre) {
      var mot = nombre === 1 && config.uniteSingulier ? config.uniteSingulier : config.unite;
      return nombre.toLocaleString("fr-FR") + (mot ? " " + mot : "");
    }

    // essais déjà joués : 0 = raté, 1 = balle trouvée (gardés dans le navigateur)
    var essais = [];
    lireListe(cle).some(function (v) {
      if (v !== 0 && v !== 1) return false;
      essais.push(v);
      return v === 1; // la partie s’arrête dès que la balle est trouvée
    });

    function gagne() {
      return essais.length > 0 && essais[essais.length - 1] === 1;
    }

    function enjeu() {
      var rates = essais.filter(function (v) { return v === 0; }).length;
      return ajout > 0
        ? Math.round(base + ajout * rates)
        : Math.round(base * Math.pow(facteur, rates));
    }

    function attendre(ms, fonction) {
      minuteurs.push(setTimeout(fonction, ms));
    }

    function arreter() {
      minuteurs.forEach(clearTimeout);
      minuteurs = [];
    }
    gobeletsEnCours = arreter;

    var montant = document.createElement("p");
    montant.className = "piece-enjeu";

    var plateau = document.createElement("div");
    plateau.className = "gobelets";
    plateau.setAttribute("role", "group");
    plateau.setAttribute("aria-label", "Les trois gobelets");
    plateau.style.setProperty("--duree", sansAnimation ? "0ms" : Math.round(vitesse * 0.85) + "ms");

    var gobelets = [0, 1, 2].map(function (i) {
      var g = document.createElement("button");
      g.type = "button";
      g.className = "gobelet";
      g.disabled = true;
      var ballon = document.createElement("span");
      ballon.className = "balle";
      var verre = document.createElement("span");
      verre.className = "verre";
      verre.setAttribute("aria-hidden", "true");
      g.appendChild(ballon);
      g.appendChild(verre);
      g.addEventListener("click", function () { choisir(i); });
      plateau.appendChild(g);
      return g;
    });

    var annonce = document.createElement("p");
    annonce.className = "de-annonce";
    annonce.setAttribute("role", "status");

    var bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "de-bouton";
    bouton.addEventListener("click", manche);

    var historique = document.createElement("ol");
    historique.className = "de-historique";

    function placer() {
      gobelets.forEach(function (g, i) {
        g.style.setProperty("--slot", slots[i]);
        g.setAttribute("aria-label", "Gobelet " + (slots[i] + 1) + " sur 3");
      });
    }

    function mettreAJour() {
      var termine = gagne();
      montant.textContent = (termine ? "À faire : " : "En jeu : ") + quantite(enjeu());
      montant.classList.toggle("piece-enjeu--final", termine);

      historique.textContent = "";
      essais.forEach(function (v, index) {
        var ligne = document.createElement("li");
        ligne.textContent = "Essai " + (index + 1) + " : " + (v ? "balle trouvée !" : "raté");
        historique.appendChild(ligne);
      });

      bouton.hidden = termine || phase === "melange" || phase === "choix";
      bouton.textContent = essais.length ? "Rejouer" : "Commencer";
    }

    // une manche : on montre la balle, on couvre, on mélange, puis le joueur choisit
    function manche() {
      if (gagne() || phase === "melange" || phase === "choix") return;
      arreter();
      phase = "melange";
      balle = Math.floor(Math.random() * 3);
      gobelets.forEach(function (g, i) {
        g.disabled = true;
        g.classList.remove("gobelet--leve", "gobelet--rate");
        g.classList.toggle("gobelet--avec-balle", i === balle);
      });
      annonce.textContent = "Regarde bien où est la balle…";
      mettreAJour();
      attendre(250, function () { gobelets[balle].classList.add("gobelet--leve"); });
      attendre(1500, function () { gobelets[balle].classList.remove("gobelet--leve"); });
      attendre(2100, function () { melanger(0); });
    }

    // un échange : deux gobelets changent de place, l’un passe devant et l’autre derrière
    function melanger(k) {
      if (k >= melanges) {
        attendre(Math.round(vitesse * 0.6), ouvrirChoix);
        return;
      }
      var a = Math.floor(Math.random() * 3);
      var b = (a + 1 + Math.floor(Math.random() * 2)) % 3; // un autre emplacement que a
      var ga = slots.indexOf(a);
      var gb = slots.indexOf(b);
      slots[ga] = b;
      slots[gb] = a;
      gobelets[ga].classList.add("gobelet--devant");
      gobelets[gb].classList.add("gobelet--derriere");
      placer();
      attendre(vitesse, function () {
        gobelets[ga].classList.remove("gobelet--devant");
        gobelets[gb].classList.remove("gobelet--derriere");
        melanger(k + 1);
      });
    }

    function ouvrirChoix() {
      phase = "choix";
      // l’ordre dans la page suit l’ordre visuel (gauche -> droite) : utile au clavier
      [0, 1, 2]
        .sort(function (x, y) { return slots[x] - slots[y]; })
        .forEach(function (i) { plateau.appendChild(gobelets[i]); });
      gobelets.forEach(function (g) { g.disabled = false; });
      annonce.textContent = "Où est la balle ? Clique sur un gobelet.";
      mettreAJour();
    }

    function choisir(i) {
      if (phase !== "choix") return;
      var trouve = i === balle;
      phase = trouve ? "fini" : "repos";
      essais.push(trouve ? 1 : 0);
      ecrireListe(cle, essais); // enregistré tout de suite : fermer la fenêtre n’annule pas l’essai
      gobelets.forEach(function (g) { g.disabled = true; });
      gobelets[i].classList.add("gobelet--leve");
      if (trouve) {
        annonce.textContent = "Trouvé ! Tu fais " + quantite(enjeu()) + " !";
      } else {
        gobelets[i].classList.add("gobelet--rate");
        attendre(700, function () { gobelets[balle].classList.add("gobelet--leve"); }); // on montre où elle était
        annonce.textContent = "Raté, la balle était sous un autre gobelet. " +
          (ajout > 0 ? "On ajoute " + ajout.toLocaleString("fr-FR") : (facteur === 2 ? "Ça double" : "Ça fait ×" + facteur)) +
          " : " + quantite(enjeu()) + ".";
      }
      mettreAJour();
    }

    placer();
    if (gagne()) {
      phase = "fini";
      annonce.textContent = "Balle trouvée ! Tu fais " + quantite(enjeu()) + ".";
    }
    mettreAJour();

    zone.appendChild(montant);
    zone.appendChild(plateau);
    zone.appendChild(annonce);
    zone.appendChild(bouton);
    zone.appendChild(historique);

    // en mode test (?test=…), un lien permet de recommencer la partie
    if (modeTest) {
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre les gobelets à zéro (mode test)";
      remise.addEventListener("click", function () {
        if (phase === "melange") return;
        arreter();
        essais.length = 0;
        ecrireListe(cle, essais);
        slots = [0, 1, 2];
        placer();
        phase = "repos";
        annonce.textContent = "";
        gobelets.forEach(function (g) {
          g.disabled = true;
          g.classList.remove("gobelet--leve", "gobelet--rate", "gobelet--avec-balle");
        });
        mettreAJour();
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Jeu du juste loyer ----------
     Le joueur estime le loyer mensuel d’après les photos. Chaque euro d’écart ajoute
     le nombre de secondes configuré dans contenu.js. */
  function afficherJustePrix(jour, contenu) {
    var zone = document.getElementById("fiche-juste-prix");
    zone.textContent = "";
    zone.hidden = true;

    var config = contenu.justePrix;
    if (!config || config.prix === null || config.prix === undefined || config.prix === "") return;

    var prix = Number(config.prix);
    var photos = Array.isArray(config.photos) ? config.photos.filter(function (photo) {
      return typeof photo === "string" && photo.trim();
    }) : [];
    if (!isFinite(prix) || prix < 0 || !photos.length) return;
    prix = Math.round(prix);

    var secondesParEuro = Number(config.secondesParEuro);
    if (!(secondesParEuro >= 0)) secondesParEuro = 1;
    var secondesBase = Number(config.secondesBase);
    if (!(secondesBase >= 0)) secondesBase = 0;
    var unite = config.unite || "secondes de sport";
    var uniteSingulier = config.uniteSingulier || unite;
    var cle = CLE_STOCKAGE + "-juste-prix-" + jour;

    var galerie = document.createElement("div");
    galerie.className = "juste-prix-photos";
    photos.forEach(function (photo, index) {
      var image = document.createElement("img");
      image.src = photo;
      image.alt = "Photo " + (index + 1) + " de l’appartement";
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", function () { image.remove(); });
      galerie.appendChild(image);
    });

    var aide = document.createElement("p");
    aide.className = "chrono-cible";
    aide.textContent = "Tu pars avec " + secondesBase.toLocaleString("fr-FR") + " " +
      (secondesBase === 1 ? uniteSingulier : unite) + ". Chaque euro d’écart ajoute " +
      secondesParEuro.toLocaleString("fr-FR") + " " +
      (secondesParEuro === 1 ? uniteSingulier : unite) + ".";

    var formulaire = document.createElement("form");
    formulaire.className = "juste-prix-formulaire";

    var etiquette = document.createElement("label");
    etiquette.htmlFor = "juste-prix-estimation-" + jour;
    etiquette.textContent = "À ton avis, quel est le loyer mensuel ?";

    var saisie = document.createElement("input");
    saisie.id = etiquette.htmlFor;
    saisie.type = "number";
    saisie.min = "0";
    saisie.step = "1";
    saisie.inputMode = "numeric";
    saisie.required = true;
    saisie.setAttribute("aria-label", "Estimation du loyer en euros");

    var valider = document.createElement("button");
    valider.type = "submit";
    valider.className = "de-bouton";
    valider.textContent = "Valider mon estimation";

    var annonce = document.createElement("p");
    annonce.className = "de-annonce";
    annonce.setAttribute("role", "status");

    var resultat = document.createElement("p");
    resultat.className = "juste-prix-resultat";
    resultat.setAttribute("role", "status");

    var montant = document.createElement("p");
    montant.className = "piece-enjeu piece-enjeu--final";

    function formaterEuros(nombre) {
      return nombre.toLocaleString("fr-FR") + " €";
    }

    function afficherResultat(estimation) {
      var ecart = Math.abs(estimation - prix);
      var secondes = secondesBase + Math.round(ecart * secondesParEuro);
      saisie.disabled = true;
      valider.disabled = true;
      formulaire.hidden = true;
      annonce.textContent = ecart === 0
        ? "Bravo, tu as trouvé le juste prix !"
        : "Écart avec le juste prix : " + formaterEuros(ecart) + ".";
      resultat.textContent = "Loyer réel : " + formaterEuros(prix) +
        " · Ton estimation : " + formaterEuros(estimation);
      montant.textContent = "À faire : " + secondes.toLocaleString("fr-FR") + " " +
        (secondes === 1 ? uniteSingulier : unite);
      resultat.hidden = false;
      montant.hidden = false;
    }

    formulaire.appendChild(etiquette);
    formulaire.appendChild(saisie);
    formulaire.appendChild(valider);

    formulaire.addEventListener("submit", function (evenement) {
      evenement.preventDefault();
      if (formulaire.dataset.valide === "oui") return;
      if (saisie.value === "") return;
      var estimation = Number(saisie.value);
      if (!isFinite(estimation) || estimation < 0) return;
      formulaire.dataset.valide = "oui";
      ecrireListe(cle, [estimation]);
      afficherResultat(estimation);
    });

    zone.appendChild(galerie);
    zone.appendChild(aide);
    zone.appendChild(formulaire);
    zone.appendChild(annonce);
    zone.appendChild(resultat);
    zone.appendChild(montant);
    zone.hidden = false;

    var essaisSauves = lireListe(cle).filter(function (estimation) {
      return typeof estimation === "number" && isFinite(estimation) && estimation >= 0;
    });
    if (essaisSauves.length) afficherResultat(essaisSauves[0]);

    if (modeTest) {
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Réinitialiser le juste loyer (mode test)";
      remise.addEventListener("click", function () {
        ecrireListe(cle, []);
        delete formulaire.dataset.valide;
        saisie.value = "";
        saisie.disabled = false;
        valider.disabled = false;
        formulaire.hidden = false;
        annonce.textContent = "";
        resultat.hidden = true;
        montant.hidden = true;
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Mini-jeu du dino ----------
     Le jeu du dinosaure de Google : on saute par-dessus les sapins et on se baisse sous les
     oiseaux. Chaque point du score retire une distance (ou une quantité) au nombre de départ.
     Réglé dans contenu.js (champ « dino » d’un jour) : base, unite, points, retrait,
     retraitUnite, minimum, essais, vitesse, oiseaux, libelle. */
  var FACTEURS_UNITES = { // « grande>petite » : combien de petites unités dans une grande
    "km>m": 1000, "m>cm": 100, "km>cm": 100000, "m>mm": 1000, "cm>mm": 10,
    "h>min": 60, "min>s": 60, "h>s": 3600, "kg>g": 1000, "l>ml": 1000
  };

  // combien de « petite » dans une « grande » (1 si les unités sont identiques ou inconnues)
  function facteurUnites(grande, petite) {
    grande = String(grande || "").trim().toLowerCase();
    petite = String(petite || "").trim().toLowerCase();
    if (!grande || !petite || grande === petite) return 1;
    if (FACTEURS_UNITES[grande + ">" + petite]) return FACTEURS_UNITES[grande + ">" + petite];
    if (FACTEURS_UNITES[petite + ">" + grande]) return 1 / FACTEURS_UNITES[petite + ">" + grande];
    return 1;
  }

  // dessins en pixels : « # » = pixel plein, « . » = vide
  var DINO_HAUT = [
    ".......########",
    ".......##.#####",
    ".......########",
    ".......########",
    ".......#####...",
    "#......#######.",
    "#.....#####.#..",
    "##...########..",
    "###.##########.",
    ".#############.",
    ".#############.",
    "..###########..",
    "...#########...",
    "....#######...."
  ];
  var DINO_JAMBES = {
    debout: [".....##..##....", ".....#....#....", ".....##...##..."],
    a:      [".....##..##....", ".....#.........", ".....##........"],
    b:      [".....##..##....", ".........#.....", ".........##...."]
  };
  var DINO_BAISSE_HAUT = [
    "..............########",
    "..............##.#####",
    "..............########",
    "#.............#####...",
    "##...........#######..",
    "###.#############.....",
    ".####################.",
    "..##################..",
    "...################..."
  ];
  var DINO_BAISSE_JAMBES = {
    a: [".....##......##.....", ".....##............."],
    b: [".....##......##.....", ".............##....."]
  };

  function afficherDino(jour, contenu) {
    var zone = document.getElementById("fiche-dino");
    zone.textContent = "";
    if (dinoEnCours) dinoEnCours();
    dinoEnCours = null;
    var config = contenu.dino;
    zone.hidden = !config;
    if (!config) return;

    /* --- réglages (valeurs par défaut si le champ est absent ou invalide) --- */
    var base = Number(config.base);
    if (!(base > 0)) base = 10;
    var unite = config.unite || "";
    var uniteSingulier = config.uniteSingulier || unite;
    var points = Math.round(Number(config.points));
    if (!(points >= 1)) points = 1;
    var retrait = Number(config.retrait);
    if (!(retrait > 0)) retrait = 1;
    var retraitUnite = config.retraitUnite || unite;
    var minimum = Number(config.minimum);
    if (!(minimum >= 0)) minimum = 0;
    var essaisMax = Math.round(Number(config.essais));
    if (!(essaisMax >= 1)) essaisMax = 1;
    var multiplicateur = Number(config.vitesse);
    if (!(multiplicateur > 0)) multiplicateur = 1;
    multiplicateur = Math.min(2, Math.max(0.5, multiplicateur));
    var oiseaux = config.oiseaux !== false;
    var libelle = config.libelle ? " " + config.libelle : "";
    var cle = CLE_STOCKAGE + "-dino-" + jour;

    // le retrait est exprimé dans « retraitUnite » (ex. 1 m) ; on le convertit dans l’unité de base (ex. km)
    var retraitEnBase = retrait / facteurUnites(unite, retraitUnite);
    var decimales = Math.min(6, Math.max(2, Math.ceil(-Math.log10(retraitEnBase) - 1e-9)));

    // le formateur est créé une seule fois : toLocaleString en recrée un à chaque appel (lent sur téléphone)
    var formatNombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: decimales });
    function nombre(n) {
      return formatNombre.format(n);
    }

    // « 10 km », ou « 1 km » si uniteSingulier est renseigné
    function quantite(n) {
      var mot = n === 1 ? uniteSingulier : unite;
      return nombre(n) + (mot ? " " + mot : "");
    }

    function paliers(score) { return Math.floor(score / points); }

    function restantPour(score) {
      var reste = Math.round((base - paliers(score) * retraitEnBase) * 1e6) / 1e6;
      return Math.max(minimum, reste);
    }

    function motPoints(n) { return n > 1 ? " points" : " point"; }

    /* --- constantes du jeu (pixels et secondes) --- */
    var L = 480, H = 160, SOL = 130, PX = 3;
    var DINO_X = 40, DINO_W = 15 * PX, DINO_H = 17 * PX;
    var BAISSE_W = 22 * PX, BAISSE_H = 12 * PX;
    var GRAVITE = 2400, SAUT = 560;
    var V_DEPART = 270 * multiplicateur, V_MAX = 600 * multiplicateur, ACCELERATION = 7 * multiplicateur;
    var RYTHME = 0.045; // points gagnés par pixel parcouru

    var style = getComputedStyle(document.documentElement);
    function couleur(nom, defaut) {
      return (style.getPropertyValue(nom) || "").trim() || defaut;
    }
    var C = {
      nuit: couleur("--nuit", "#0b1d3a"),
      glace: couleur("--glace-fond", "#1c3f6e"),
      neige: couleur("--neige", "#eef4fa"),
      rouge: couleur("--rouge", "#c8202f"),
      sapin: couleur("--sapin-clair", "#3fae7a"),
      or: couleur("--or", "#ffcc4d"),
      argent: couleur("--argent", "#cfd9e3")
    };

    var sansAnimation = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // scores déjà obtenus (gardés dans le navigateur : fermer la fenêtre ne permet pas de rejouer)
    var scores = lireListe(cle)
      .filter(function (n) { return Number.isInteger(n) && n >= 0; })
      .slice(0, essaisMax);

    var partie = null;      // partie en cours (ou la dernière jouée)
    var image = null;       // requestAnimationFrame en cours
    var dernierTemps = 0;
    var flocons = [];
    var bosses = [];
    var ecouteurs = false;
    var i;
    for (i = 0; i < 26; i++) {
      flocons.push({ x: Math.random() * L, y: Math.random() * SOL, r: 0.8 + Math.random() * 1.6, v: 8 + Math.random() * 14 });
    }
    for (i = 0; i < 14; i++) {
      bosses.push({ x: Math.random() * L, y: 8 + Math.random() * 14, w: 3 + Math.random() * 10 });
    }

    /* --- éléments de la fenêtre --- */
    var rappel = document.createElement("p");
    rappel.className = "chrono-cible";
    rappel.textContent = "Tu pars avec " + quantite(base) + libelle + ". " +
      (points === 1 ? "Chaque point" : "Chaque tranche de " + points.toLocaleString("fr-FR") + " points") +
      " te retire " + retrait.toLocaleString("fr-FR") + (retraitUnite ? " " + retraitUnite : "") + "." +
      (essaisMax > 1 ? " Tu as " + essaisMax + " essais : seul ton meilleur score compte." : "");

    var canvas = document.createElement("canvas");
    canvas.className = "dino-canvas";
    var ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = L * ratio;
    canvas.height = H * ratio;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Jeu du dinosaure : saute par-dessus les sapins");
    var ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    // décor fixe (ciel, lune, sol) dessiné une seule fois, puis recopié à chaque image
    var decor = document.createElement("canvas");
    decor.width = L * ratio;
    decor.height = H * ratio;
    var dctx = decor.getContext("2d");
    dctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    var fond = dctx.createLinearGradient(0, 0, 0, SOL);
    fond.addColorStop(0, C.nuit);
    fond.addColorStop(1, C.glace);
    dctx.fillStyle = fond;
    dctx.fillRect(0, 0, L, H);
    dctx.fillStyle = C.argent;
    dctx.beginPath();
    dctx.arc(L - 70, 44, 13, 0, Math.PI * 2);
    dctx.fill();
    dctx.fillStyle = C.neige;
    dctx.fillRect(0, SOL, L, H - SOL);
    dctx.fillStyle = C.argent;
    dctx.fillRect(0, SOL, L, 2);

    var aide = document.createElement("p");
    aide.className = "dino-aide";
    aide.textContent = oiseaux
      ? "Espace ou ↑ : sauter · ↓ : se baisser (sous les oiseaux)"
      : "Espace ou ↑ : sauter";

    var commandes = document.createElement("div");
    commandes.className = "dino-commandes";
    commandes.hidden = true;
    var boutonSaut = document.createElement("button");
    boutonSaut.type = "button";
    boutonSaut.className = "de-bouton dino-touche";
    boutonSaut.textContent = "Sauter";
    var boutonBas = document.createElement("button");
    boutonBas.type = "button";
    boutonBas.className = "de-bouton dino-touche";
    boutonBas.textContent = "Se baisser";
    boutonBas.hidden = !oiseaux;
    commandes.appendChild(boutonSaut);
    commandes.appendChild(boutonBas);

    var bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "de-bouton";

    var annonce = document.createElement("p");
    annonce.className = "de-annonce";
    annonce.setAttribute("role", "status");

    var montant = document.createElement("p");
    montant.className = "piece-enjeu";

    var details = document.createElement("ol");
    details.className = "de-historique";

    /* --- dessin --- */
    function dessinerPixels(lignes, x, y, couleurPixels) {
      ctx.fillStyle = couleurPixels;
      for (var r = 0; r < lignes.length; r++) {
        var ligne = lignes[r];
        var debut = -1;
        for (var c = 0; c <= ligne.length; c++) {
          var plein = c < ligne.length && ligne.charAt(c) === "#";
          if (plein && debut < 0) debut = c;
          if (!plein && debut >= 0) {
            ctx.fillRect(x + debut * PX, y + r * PX, (c - debut) * PX, PX);
            debut = -1;
          }
        }
      }
    }

    function dessinerDino(p) {
      var enBaisse = p.baisse && p.hauteur === 0;
      var enAir = p.hauteur > 0;
      var pas = Math.floor(p.chrono / 0.1) % 2 === 0 ? "a" : "b";
      if (!p.vivant || p.inactif) pas = "debout";
      if (enBaisse) {
        var yb = SOL - BAISSE_H;
        dessinerPixels(DINO_BAISSE_HAUT, DINO_X, yb, C.rouge);
        dessinerPixels(DINO_BAISSE_JAMBES[pas === "debout" ? "a" : pas], DINO_X, yb + 9 * PX, C.rouge);
      } else {
        var y = SOL - DINO_H - p.hauteur;
        dessinerPixels(DINO_HAUT, DINO_X, y, C.rouge);
        dessinerPixels(DINO_JAMBES[enAir ? "debout" : pas], DINO_X, y + 14 * PX, C.rouge);
      }
    }

    function dessinerSapin(x, w, h) {
      var haut = SOL - h;
      var tronc = 6;
      ctx.fillStyle = "#6b4a2b";
      ctx.fillRect(x + w / 2 - 2, SOL - tronc, 4, tronc);
      ctx.fillStyle = C.sapin;
      var feuillage = h - tronc;
      for (var k = 0; k < 3; k++) {
        var yHaut = haut + k * feuillage * 0.27;
        var yBas = yHaut + feuillage * 0.46;
        var demi = (w / 2) * (0.55 + 0.225 * k);
        ctx.beginPath();
        ctx.moveTo(x + w / 2, yHaut);
        ctx.lineTo(x + w / 2 + demi, yBas);
        ctx.lineTo(x + w / 2 - demi, yBas);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = C.neige; // un peu de neige sur la cime
      ctx.beginPath();
      ctx.moveTo(x + w / 2, haut);
      ctx.lineTo(x + w / 2 + 3, haut + 6);
      ctx.lineTo(x + w / 2 - 3, haut + 6);
      ctx.closePath();
      ctx.fill();
    }

    function dessinerOiseau(o, chrono) {
      var haut = Math.floor(chrono / 0.15) % 2 === 0;
      ctx.fillStyle = C.argent;
      ctx.fillRect(o.x + 6, o.y + 5, 24, 8);      // corps
      ctx.fillRect(o.x + 28, o.y + 2, 8, 8);      // tête
      ctx.fillRect(o.x, o.y + 7, 8, 3);           // queue
      ctx.fillStyle = C.or;
      ctx.beginPath();                              // bec
      ctx.moveTo(o.x + 36, o.y + 4);
      ctx.lineTo(o.x + 42, o.y + 6);
      ctx.lineTo(o.x + 36, o.y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = C.neige;                      // aile
      ctx.beginPath();
      if (haut) {
        ctx.moveTo(o.x + 10, o.y + 5);
        ctx.lineTo(o.x + 24, o.y + 5);
        ctx.lineTo(o.x + 16, o.y - 8);
      } else {
        ctx.moveTo(o.x + 10, o.y + 13);
        ctx.lineTo(o.x + 24, o.y + 13);
        ctx.lineTo(o.x + 16, o.y + 24);
      }
      ctx.closePath();
      ctx.fill();
    }

    function rempli(n, longueur) {
      var texte = String(n);
      while (texte.length < longueur) texte = "0" + texte;
      return texte;
    }

    var POLICE_HUD = "italic 800 24px 'Barlow Condensed', 'Arial Narrow', sans-serif";
    var POLICE_TITRE = "italic 800 46px 'Barlow Condensed', 'Arial Narrow', sans-serif";
    var POLICE_SOUS_TITRE = "italic 800 26px 'Barlow Condensed', 'Arial Narrow', sans-serif";

    function dessiner() {
      var p = partie;
      var k;
      ctx.drawImage(decor, 0, 0, L, H);

      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      for (k = 0; k < flocons.length; k++) {
        var f = flocons[k];
        ctx.fillRect(f.x, f.y, f.r * 1.6, f.r * 1.6);
      }

      ctx.fillStyle = C.argent;
      for (k = 0; k < bosses.length; k++) {
        var b = bosses[k];
        ctx.fillRect((((b.x - p.sol) % L) + L) % L, SOL + b.y, b.w, 2);
      }

      for (k = 0; k < p.obstacles.length; k++) {
        var o = p.obstacles[k];
        if (o.type === "oiseau") {
          dessinerOiseau(o, p.chrono);
        } else {
          for (var s = 0; s < o.n; s++) dessinerSapin(o.x + s * (o.tw + 2), o.tw, o.h);
        }
      }

      dessinerDino(p);

      // les textes ne sont recalculés que quand le score change
      if (p.hudScore !== p.score) {
        p.hudScore = p.score;
        p.hudTexteScore = "SCORE " + rempli(p.score, 5);
        p.hudTexteReste = "RESTE " + nombre(restantPour(p.score)) + (unite ? " " + unite : "");
      }
      ctx.font = POLICE_HUD;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "right";
      ctx.fillStyle = C.or;
      ctx.fillText(p.hudTexteScore, L - 14, 28);
      ctx.textAlign = "left";
      ctx.fillStyle = C.neige;
      ctx.fillText(p.hudTexteReste, 14, 28);

      if (!p.vivant) {
        ctx.fillStyle = "rgba(11, 29, 58, 0.55)";
        ctx.fillRect(0, 0, L, H);
        ctx.textAlign = "center";
        ctx.fillStyle = C.neige;
        ctx.font = POLICE_TITRE;
        ctx.fillText("PERDU !", L / 2, 80);
        ctx.fillStyle = C.or;
        ctx.font = POLICE_SOUS_TITRE;
        ctx.fillText("Score : " + p.score, L / 2, 112);
      } else if (p.inactif) {
        ctx.textAlign = "center";
        ctx.fillStyle = C.neige;
        ctx.font = POLICE_SOUS_TITRE;
        ctx.fillText("Appuie sur Démarrer", L / 2, 84);
      }
    }

    /* --- logique --- */
    function nouvellePartie(inactif) {
      return {
        vivant: true, inactif: !!inactif, chrono: 0, distance: 0, score: 0, vitesse: V_DEPART,
        hauteur: 0, vy: 0, baisse: false, obstacles: [], reste: 320, sol: 0,
        hudScore: -1, hudTexteScore: "", hudTexteReste: ""
      };
    }

    function creerObstacle(p) {
      if (oiseaux && p.score >= 150 && Math.random() < 0.3) {
        var niveaux = [SOL - 24, SOL - 52, SOL - 78]; // bas (sauter), milieu (se baisser ou sauter), haut (passer dessous)
        return { type: "oiseau", x: L + 10, y: niveaux[Math.floor(Math.random() * 3)], w: 38, h: 18 };
      }
      var grand = Math.random() < 0.4;
      var n = 1 + (Math.random() < 0.3 ? 1 : 0) + (!grand && p.score > 300 && Math.random() < 0.25 ? 1 : 0);
      var tw = grand ? 26 : 20;
      return { type: "sapin", x: L + 10, n: n, tw: tw, w: n * tw + (n - 1) * 2, h: grand ? 46 : 36 };
    }

    function touche(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    function boiteDino(p) {
      if (p.baisse && p.hauteur === 0) {
        return { x: DINO_X + 4, y: SOL - BAISSE_H + 4, w: BAISSE_W - 8, h: BAISSE_H - 6 };
      }
      return { x: DINO_X + 6, y: SOL - DINO_H - p.hauteur + 4, w: DINO_W - 12, h: DINO_H - 8 };
    }

    function boiteObstacle(o) {
      if (o.type === "oiseau") return { x: o.x + 4, y: o.y + 3, w: o.w - 8, h: o.h - 6 };
      return { x: o.x + 3, y: SOL - o.h + 4, w: o.w - 6, h: o.h - 4 };
    }

    function mettreAJourJeu(dt) {
      var p = partie;
      p.chrono += dt;
      p.vitesse = Math.min(V_MAX, V_DEPART + ACCELERATION * p.chrono);
      var dx = p.vitesse * dt;
      p.distance += dx;
      p.sol += dx;
      p.score = Math.floor(p.distance * RYTHME);

      if (p.hauteur > 0 || p.vy > 0) { // en l’air (vy > 0 : on monte)
        p.vy -= (p.baisse ? GRAVITE * 2.6 : GRAVITE) * dt; // ↓ en l’air : on retombe plus vite
        p.hauteur += p.vy * dt;
        if (p.hauteur <= 0) { p.hauteur = 0; p.vy = 0; }
      }

      var n;
      for (n = 0; n < flocons.length; n++) {
        var fl = flocons[n];
        fl.x -= dx * 0.08;
        fl.y += fl.v * dt;
        if (fl.x < -3) fl.x = L + 3;
        if (fl.y > SOL) { fl.y = -3; fl.x = Math.random() * L; }
      }

      for (n = 0; n < p.obstacles.length; n++) p.obstacles[n].x -= dx;
      // les obstacles sont rangés dans l’ordre : seul le premier peut sortir de l’écran
      while (p.obstacles.length && p.obstacles[0].x + p.obstacles[0].w < -20) p.obstacles.shift();

      p.reste -= dx;
      if (p.reste <= 0) {
        var o = creerObstacle(p);
        p.obstacles.push(o);
        var ecartMini = p.vitesse * 0.6 + 150;
        p.reste = o.w + ecartMini * (1 + Math.random() * 0.9);
      }

      var moi = boiteDino(p);
      for (var k = 0; k < p.obstacles.length; k++) {
        if (touche(moi, boiteObstacle(p.obstacles[k]))) { terminer(); return; }
      }
    }

    function boucle(temps) {
      if (!partie || !partie.vivant) return;
      var dt = Math.min(0.05, Math.max(0, (temps - dernierTemps) / 1000));
      dernierTemps = temps;
      mettreAJourJeu(dt);
      dessiner();
      if (partie.vivant) image = requestAnimationFrame(boucle);
    }

    function sauter() {
      if (!partie || !partie.vivant || partie.hauteur > 0 || partie.vy > 0) return;
      partie.vy = SAUT;
    }

    function baisser(oui) {
      if (partie && partie.vivant) partie.baisse = oui && oiseaux;
    }

    function surClavier(evenement) {
      var touchePressee = evenement.key;
      if (touchePressee === " " || touchePressee === "ArrowUp") {
        evenement.preventDefault();
        if (!evenement.repeat) sauter();
      } else if (touchePressee === "ArrowDown") {
        evenement.preventDefault();
        baisser(true);
      }
    }

    function surRelache(evenement) {
      if (evenement.key === "ArrowDown") baisser(false);
    }

    function brancher(oui) {
      if (oui && !ecouteurs) {
        document.addEventListener("keydown", surClavier);
        document.addEventListener("keyup", surRelache);
      } else if (!oui && ecouteurs) {
        document.removeEventListener("keydown", surClavier);
        document.removeEventListener("keyup", surRelache);
      }
      ecouteurs = oui;
    }

    function meilleur() {
      return scores.reduce(function (a, b) { return Math.max(a, b); }, 0);
    }

    function mettreAJour() {
      var enJeu = !!partie && partie.vivant && !partie.inactif;
      var termine = scores.length >= essaisMax;

      commandes.hidden = !enJeu;
      bouton.hidden = enJeu || termine;
      bouton.textContent = scores.length
        ? "Rejouer (" + (scores.length + 1) + "/" + essaisMax + ")"
        : "Démarrer";
      aide.hidden = termine;

      details.textContent = "";
      montant.hidden = !scores.length;
      if (!scores.length) return;

      var best = meilleur();
      var restant = restantPour(best);
      var reduction = paliers(best) * retrait;
      var lignes = [];
      if (scores.length > 1) {
        lignes.push("Scores : " + scores.join(" · "));
      }
      lignes.push("Meilleur score : " + best + motPoints(best));
      lignes.push("Calcul : " + quantite(base) + " − " + nombre(reduction) +
        (retraitUnite ? " " + retraitUnite : "") + " = " + quantite(restant) +
        (restant === minimum && base - paliers(best) * retraitEnBase < minimum ? " (minimum atteint)" : ""));
      lignes.forEach(function (texte) {
        var ligne = document.createElement("li");
        ligne.textContent = texte;
        details.appendChild(ligne);
      });

      montant.textContent = (termine ? "À faire : " : "Pour l’instant : ") + quantite(restant) + libelle;
      montant.classList.toggle("piece-enjeu--final", termine);
    }

    function terminer() {
      if (!partie || !partie.vivant) return;
      partie.vivant = false;
      partie.baisse = false;
      if (image) cancelAnimationFrame(image);
      image = null;
      brancher(false);
      dinoEnCours = null;
      scores.push(partie.score);
      ecrireListe(cle, scores); // enregistré tout de suite : fermer la fenêtre ne permet pas de rejouer
      dessiner();
      annonce.textContent = "Perdu ! Score : " + partie.score + motPoints(partie.score) +
        ". Il te reste " + quantite(restantPour(partie.score)) + libelle + ".";
      mettreAJour();
    }

    function demarrer() {
      if (scores.length >= essaisMax || (partie && partie.vivant && !partie.inactif)) return;
      partie = nouvellePartie(false);
      annonce.textContent = "C’est parti !";
      dinoEnCours = terminer; // fermer la fenêtre en pleine course = fin de partie (le score est gardé)
      brancher(true);
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      mettreAJour();
      dernierTemps = performance.now();
      dessiner();
      image = requestAnimationFrame(boucle);
    }

    bouton.addEventListener("click", demarrer);

    // un appui long sur téléphone ouvre un menu (copier, enregistrer l’image…) et fige le jeu
    [canvas, boutonSaut, boutonBas].forEach(function (element) {
      element.addEventListener("contextmenu", function (evenement) { evenement.preventDefault(); });
    });

    // appui sur l’écran de jeu = saut ; boutons tactiles pour sauter et se baisser
    canvas.addEventListener("pointerdown", function (evenement) {
      if (!partie || !partie.vivant || partie.inactif) return;
      evenement.preventDefault();
      sauter();
    });
    boutonSaut.addEventListener("pointerdown", function (evenement) {
      evenement.preventDefault();
      sauter();
    });
    boutonBas.addEventListener("pointerdown", function (evenement) {
      evenement.preventDefault();
      baisser(true);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (nom) {
      boutonBas.addEventListener(nom, function () { baisser(false); });
    });

    partie = nouvellePartie(true);
    if (scores.length) {
      partie.vivant = false;
      partie.score = scores[scores.length - 1];
      partie.inactif = false;
    }
    dessiner();
    mettreAJour();
    if (scores.length >= essaisMax) {
      annonce.textContent = "Partie jouée. Meilleur score : " + meilleur() + motPoints(meilleur()) + ".";
    }

    zone.appendChild(rappel);
    zone.appendChild(canvas);
    zone.appendChild(aide);
    zone.appendChild(commandes);
    zone.appendChild(bouton);
    zone.appendChild(annonce);
    zone.appendChild(montant);
    zone.appendChild(details);

    // en mode test (?test=…), un lien permet de rejouer
    if (modeTest) {
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre le dino à zéro (mode test)";
      remise.addEventListener("click", function () {
        if (partie && partie.vivant && !partie.inactif) return;
        scores.length = 0;
        ecrireListe(cle, scores);
        annonce.textContent = "";
        partie = nouvellePartie(true);
        dessiner();
        mettreAJour();
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Mini-jeu du tonneau (épreuve du tonneau de Wii Party) ----------
     Un tonneau est en chute libre au-dessus de la tête du bonhomme de neige (ligne rouge).
     On appuie (écran, clic ou Espace) pour déclencher le frein : le but est de l’arrêter le plus
     près possible de la ligne rouge, sans se faire écraser. L’écart est mesuré en centimètres
     (0 cm = parfait) et ajoute des répétitions au nombre de départ.
     Réglé dans contenu.js (champ « tonneau » d’un jour) : base, unite, ecart, penalite, ecrase,
     essais, vitesse, inertie, libelle. Tout est calculé à partir de l’heure réelle : si le téléphone rame,
     le tonneau tombe quand même à la bonne vitesse. */
  function afficherTonneau(jour, contenu) {
    var zone = document.getElementById("fiche-tonneau");
    zone.textContent = "";
    if (tonneauEnCours) tonneauEnCours();
    tonneauEnCours = null;
    var config = contenu.tonneau;
    zone.hidden = !config;
    if (!config) return;

    /* --- réglages (valeurs par défaut si le champ est absent ou invalide) --- */
    var base = Number(config.base);
    if (!(base >= 0)) base = 10;
    var unite = config.unite || "";
    var uniteSingulier = config.uniteSingulier || unite;
    var ecart = Number(config.ecart);
    if (!(ecart > 0)) ecart = 1;
    var penalite = Number(config.penalite);
    if (!(penalite >= 0)) penalite = 1;
    var ecrase = Number(config.ecrase);
    if (!(ecrase >= 0)) ecrase = 30;
    var essaisMax = Math.round(Number(config.essais));
    if (!(essaisMax >= 1)) essaisMax = 3;
    var multiplicateur = Number(config.vitesse);
    if (!(multiplicateur > 0)) multiplicateur = 1;
    multiplicateur = Math.min(2, Math.max(0.5, multiplicateur));
    var inertie = Number(config.inertie);
    var sansInertie = config.inertie !== undefined && inertie === 0;
    if (!sansInertie) {
      if (!(inertie > 0)) inertie = 1;
      inertie = Math.min(3, Math.max(0.3, inertie));
    } else {
      inertie = 1;
    }
    var libelle = config.libelle ? " " + config.libelle : "";
    var cle = CLE_STOCKAGE + "-tonneau-chute-" + jour;

    var formatNombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
    var formatCm = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    function nombre(n) { return formatNombre.format(n); }
    function quantite(n) {
      var mot = n === 1 ? uniteSingulier : unite;
      return nombre(n) + (mot ? " " + mot : "");
    }

    // un essai est enregistré en cm (un seul chiffre après la virgule) ; -1 = écrasé
    function cmCompte(score) { return score < 0 ? ecrase : score; }
    function resultatPour(score) {
      return base + Math.floor(cmCompte(score) / ecart + 1e-9) * penalite;
    }
    function texteScore(score) { return score < 0 ? "écrasé" : formatCm.format(score) + " cm"; }

    /* --- constantes du jeu (pixels et secondes) --- */
    var L = 360, H = 440;
    var YL = 350;                 // la ligne rouge (le haut de la tête du bonhomme)
    var SOL = 426;
    var PXCM = 2.5;               // 1 cm = 2,5 px
    var TON_W = 60, TON_H = 68;   // taille du tonneau
    var G0 = 520 * multiplicateur * multiplicateur;   // gravité (px/s²)
    var FREIN = 1500 * multiplicateur * multiplicateur / inertie; // force du frein (px/s²) : plus l’inertie est grande, plus le tonneau est lourd à arrêter

    var style = getComputedStyle(document.documentElement);
    function couleur(nom, defaut) {
      return (style.getPropertyValue(nom) || "").trim() || defaut;
    }
    var C = {
      nuit: couleur("--nuit", "#0b1d3a"),
      glace: couleur("--glace-fond", "#1c3f6e"),
      neige: couleur("--neige", "#eef4fa"),
      rouge: couleur("--rouge", "#c8202f"),
      sapin: couleur("--sapin-clair", "#3fae7a"),
      or: couleur("--or", "#ffcc4d"),
      argent: couleur("--argent", "#cfd9e3")
    };
    var ROUGE_LIGNE = "#ff3b47";

    var scores = lireListe(cle)
      .filter(function (n) { return isFinite(n) && (n === -1 || n >= 0); })
      .slice(0, essaisMax);

    var partie = null;
    var image = null;
    var dernierImage = 0;
    var ciblePointerDown = null;
    var ecouteurs = false;
    var flocons = [];
    var i;
    for (i = 0; i < 24; i++) {
      flocons.push({ x: Math.random() * L, y: Math.random() * SOL, r: 1 + Math.random() * 1.4, v: 10 + Math.random() * 16 });
    }

    /* --- éléments de la fenêtre --- */
    var rappel = document.createElement("p");
    rappel.className = "chrono-cible";
    var canvas = document.createElement("canvas");
    canvas.className = "dino-canvas tonneau-canvas";
    var ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = L * ratio;
    canvas.height = H * ratio;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Jeu du tonneau : appuie pour freiner le tonneau le plus près possible de la ligne rouge");
    var ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    // un canvas caché, dessiné une seule fois (décor, tonneau, bonhomme)
    function creerCanvas(largeur, hauteur, dessin) {
      var c = document.createElement("canvas");
      c.width = largeur * ratio;
      c.height = hauteur * ratio;
      var g = c.getContext("2d");
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      dessin(g);
      return c;
    }

    var decor = creerCanvas(L, H, function (g) {
      var fond = g.createLinearGradient(0, 0, 0, SOL);
      fond.addColorStop(0, C.nuit);
      fond.addColorStop(1, C.glace);
      g.fillStyle = fond;
      g.fillRect(0, 0, L, H);
      g.fillStyle = "rgba(255, 255, 255, 0.55)"; // étoiles
      var k;
      for (k = 0; k < 36; k++) g.fillRect(Math.random() * (L - 40), Math.random() * (YL - 80), 1.5, 1.5);
      g.fillStyle = C.argent; // lune
      g.beginPath();
      g.arc(60, 150, 12, 0, Math.PI * 2);
      g.fill();
      var neige = g.createLinearGradient(0, SOL, 0, H); // sol enneigé
      neige.addColorStop(0, "#dbe6f1");
      neige.addColorStop(1, "#bcccdd");
      g.fillStyle = neige;
      g.fillRect(0, SOL - 2, L, H - SOL + 2);

      // règle graduée (un trait tous les 10 cm, depuis la ligne rouge)
      g.strokeStyle = "rgba(238, 244, 250, 0.55)";
      g.fillStyle = "rgba(238, 244, 250, 0.75)";
      g.lineWidth = 1.5;
      g.font = "700 11px 'Barlow Condensed', 'Arial Narrow', sans-serif";
      g.textAlign = "right";
      g.textBaseline = "middle";
      for (k = 1; YL - k * 10 * PXCM > 6; k++) {
        var y = YL - k * 10 * PXCM;
        var grand = k % 5 === 0;
        g.beginPath();
        g.moveTo(L, y);
        g.lineTo(L - (grand ? 16 : 8), y);
        g.stroke();
        if (grand) g.fillText(k * 10 + " cm", L - 20, y);
      }

      // la ligne rouge
      g.shadowColor = ROUGE_LIGNE;
      g.shadowBlur = 8;
      g.fillStyle = ROUGE_LIGNE;
      g.fillRect(0, YL - 1.5, L, 3);
      g.shadowBlur = 0;
      g.fillStyle = ROUGE_LIGNE;
      g.font = "800 12px 'Barlow Condensed', 'Arial Narrow', sans-serif";
      g.fillText("0 cm", L - 6, YL + 10);
    });

    var spriteTonneau = creerCanvas(TON_W, TON_H, function (g) {
      function corps() {
        g.beginPath();
        g.moveTo(8, 3);
        g.lineTo(TON_W - 8, 3);
        g.bezierCurveTo(TON_W + 2, 22, TON_W + 2, TON_H - 22, TON_W - 8, TON_H - 2);
        g.lineTo(8, TON_H - 2);
        g.bezierCurveTo(-2, TON_H - 22, -2, 22, 8, 3);
        g.closePath();
      }
      g.save();
      corps();
      g.clip();
      g.fillStyle = "#a0682f";
      g.fillRect(0, 0, TON_W, TON_H);
      g.strokeStyle = "#7a4a1f"; // lattes de bois
      g.lineWidth = 1.5;
      for (var k = 1; k < 5; k++) {
        g.beginPath();
        g.moveTo((TON_W / 5) * k, 0);
        g.lineTo((TON_W / 5) * k, TON_H);
        g.stroke();
      }
      g.fillStyle = "rgba(255, 255, 255, 0.16)"; // reflet
      g.fillRect(10, 0, 9, TON_H);
      g.fillStyle = C.argent; // cerclages métalliques
      g.fillRect(0, 13, TON_W, 6);
      g.fillRect(0, TON_H / 2 - 3, TON_W, 6);
      g.fillRect(0, TON_H - 19, TON_W, 6);
      g.restore();
      corps();
      g.strokeStyle = "#3a2410";
      g.lineWidth = 2.5;
      g.stroke();
      g.fillStyle = "#8a5a2b"; // dessus du tonneau
      g.beginPath();
      g.ellipse(TON_W / 2, 4, TON_W / 2 - 9, 4.5, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });

    var spriteBonhomme = creerCanvas(55, 80, function (g) {
      g.scale(1.25, 1.25);
      g.fillStyle = C.neige;
      g.strokeStyle = C.argent;
      g.lineWidth = 1.5;
      g.beginPath(); g.arc(22, 48, 15, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(22, 26, 11, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = "#6b4a2b";
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(8, 46); g.lineTo(0, 38); g.moveTo(36, 46); g.lineTo(44, 38); g.stroke();
      g.fillStyle = C.rouge;
      g.beginPath(); g.moveTo(11, 21); g.lineTo(33, 21); g.lineTo(29, 5); g.closePath(); g.fill();
      g.fillStyle = C.neige;
      g.fillRect(10, 19, 24, 4);
      g.beginPath(); g.arc(29, 5, 3.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = C.rouge;
      g.fillRect(10, 35, 24, 5);
      g.fillRect(28, 38, 5, 13);
      g.fillStyle = "#1c2230";
      g.beginPath(); g.arc(18, 26, 1.5, 0, Math.PI * 2); g.arc(26, 26, 1.5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(20, 47, 1.7, 0, Math.PI * 2); g.arc(20, 54, 1.7, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#f08a24";
      g.beginPath(); g.moveTo(22, 28); g.lineTo(32, 30.5); g.lineTo(22, 32); g.closePath(); g.fill();
    });

    var aide = document.createElement("p");
    aide.className = "dino-aide";
    aide.textContent = "Quand le tonneau tombe, touche l’écran, clique ou appuie sur Espace pour freiner. Un seul frein par essai !";

    var commandes = document.createElement("div");
    commandes.className = "dino-commandes tonneau-commandes";
    commandes.hidden = true;
    var boutonFrein = document.createElement("button");
    boutonFrein.type = "button";
    boutonFrein.className = "de-bouton dino-touche";
    boutonFrein.textContent = "Freiner !";
    commandes.appendChild(boutonFrein);

    var bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "de-bouton";

    var annonce = document.createElement("p");
    annonce.className = "de-annonce";
    annonce.setAttribute("role", "status");

    var montant = document.createElement("p");
    montant.className = "piece-enjeu";

    var details = document.createElement("ol");
    details.className = "de-historique";

    /* --- la physique (tout est calculé à partir du temps écoulé, pas des images) --- */
    // position du bas du tonneau, t secondes après le lâcher
    function positionBas(p, t) {
      if (t <= 0) return p.y0;
      if (p.tb === null || t < p.tb) return p.y0 + 0.5 * p.g * t * t;
      var tau = Math.min(t - p.tb, p.ts);
      return p.yb + p.vb * tau - 0.5 * FREIN * tau * tau;
    }

    function vitesseTonneau(p, t) {
      if (t <= 0) return 0;
      if (p.tb === null || t < p.tb) return p.g * t;
      if (sansInertie) return 0;
      return Math.max(0, p.vb - FREIN * (t - p.tb));
    }

    function nouvellePartie(inactif) {
      var p = {
        inactif: !!inactif, phase: "attente", fin: false, resultat: null, tFin: 0,
        y0: 100 + Math.random() * 40,                   // hauteur de départ (change à chaque essai)
        g: G0 * (0.85 + Math.random() * 0.35),          // vitesse de chute (change à chaque essai)
        tb: null, yb: 0, vb: 0, ts: 0, tHit: 0, yFin: 0, ecrase: false,
        debut: performance.now(), T0: 0, msg: "", msgDebut: 0
      };
      p.T0 = p.debut + (1100 + Math.random() * 1200); // le tonneau est lâché au bout de 1 à 2 s
      p.tHit = Math.sqrt(2 * (YL - p.y0) / p.g);      // impact si on ne freine pas
      return p;
    }

    // l’appui sur « freiner », à l’instant réel où il a eu lieu
    function freiner(horodatage) {
      var p = partie;
      if (!p || p.inactif || p.fin) return;
      var maintenant = performance.now();
      if (!(horodatage > 0 && Math.abs(maintenant - horodatage) < 150)) horodatage = maintenant;
      var tb = (horodatage - p.T0) / 1000;
      if (p.tb !== null) return;
      if (tb <= 0) {
        p.msg = "Attends la chute !";
        p.msgDebut = maintenant;
        return;
      }
      if (tb >= p.tHit) return;
      p.tb = tb;
      p.vb = p.g * tb;
      p.yb = p.y0 + 0.5 * p.g * tb * tb;
      p.ts = sansInertie ? 0 : p.vb / FREIN;
      p.yFin = sansInertie ? p.yb : p.yb + (p.vb * p.vb) / (2 * FREIN);
      if (p.yFin > YL + 0.02) {
        p.ecrase = true;
        var disc = p.vb * p.vb - 2 * FREIN * (YL - p.yb);
        p.tHit = tb + (p.vb - Math.sqrt(Math.max(0, disc))) / FREIN;
      }
    }

    // vérifie si l’essai est fini (appelé à chaque image)
    function verifierFin(p, t, maintenant) {
      if (p.fin) return;
      if (p.tb === null) {
        if (t >= p.tHit) finir(p, -1, maintenant);
      } else if (p.ecrase) {
        if (t >= p.tHit) finir(p, -1, maintenant);
      } else if (t >= p.tb + p.ts) {
        var cm = Math.max(0, (YL - p.yFin) / PXCM);
        finir(p, Math.round(cm * 10) / 10, maintenant);
      }
    }

    /* --- dessin --- */
    var POLICE_HUD = "italic 800 22px 'Barlow Condensed', 'Arial Narrow', sans-serif";
    var POLICE_TITRE = "italic 800 44px 'Barlow Condensed', 'Arial Narrow', sans-serif";
    var POLICE_SOUS_TITRE = "italic 800 24px 'Barlow Condensed', 'Arial Narrow', sans-serif";

    function dessinerBonhomme(sy) {
      ctx.save();
      ctx.translate(L / 2, YL + 76);
      ctx.scale(1 + (1 - sy) * 0.5, sy);
      ctx.drawImage(spriteBonhomme, -27.5, -80, 55, 80);
      ctx.restore();
    }

    function dessiner(maintenant, dt) {
      var p = partie;
      var t = (maintenant - p.T0) / 1000;
      var k;
      var bas = p.inactif ? p.y0 : Math.min(YL, positionBas(p, t));
      var ecraseVisible = p.fin && p.resultat < 0;
      var secoue = ecraseVisible && maintenant - p.tFin < 450;

      ctx.save();
      if (secoue) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      ctx.drawImage(decor, 0, 0, L, H);

      ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
      for (k = 0; k < flocons.length; k++) {
        var f = flocons[k];
        f.y += f.v * dt;
        if (f.y > SOL) { f.y = -3; f.x = Math.random() * L; }
        ctx.fillRect(f.x, f.y, f.r * 1.6, f.r * 1.6);
      }

      // corde (tant que le tonneau est suspendu) ou traînées de vitesse (pendant la chute)
      var vit = p.inactif ? 0 : vitesseTonneau(p, t);
      if (t <= 0) {
        ctx.strokeStyle = "#cdb98a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(L / 2, 0);
        ctx.lineTo(L / 2, bas - TON_H + 3);
        ctx.stroke();
      } else if (vit > 120 && !p.fin) {
        ctx.fillStyle = "rgba(238, 244, 250, 0.18)";
        var longueur = Math.min(90, vit * 0.12);
        ctx.fillRect(L / 2 - 20, bas - TON_H - longueur, 3, longueur);
        ctx.fillRect(L / 2, bas - TON_H - longueur * 1.2, 3, longueur * 1.2);
        ctx.fillRect(L / 2 + 20, bas - TON_H - longueur, 3, longueur);
      }

      dessinerBonhomme(ecraseVisible ? 0.55 : 1);
      ctx.drawImage(spriteTonneau, L / 2 - TON_W / 2, bas - TON_H, TON_W, TON_H);

      if (ecraseVisible) { // étoiles de l’impact
        ctx.fillStyle = C.or;
        for (k = 0; k < 6; k++) {
          var a = (k / 6) * Math.PI * 2 + (maintenant - p.tFin) / 300;
          ctx.fillRect(L / 2 + Math.cos(a) * 48 - 3, YL - 10 + Math.sin(a) * 18 - 3, 6, 6);
        }
      }

      // mesure de l’écart (trait entre le bas du tonneau et la ligne rouge)
      if (p.fin && p.resultat >= 0 && p.yFin < YL - 3) {
        var x = L / 2 - TON_W / 2 - 14;
        ctx.strokeStyle = C.or;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, p.yFin); ctx.lineTo(x, YL);
        ctx.moveTo(x - 6, p.yFin); ctx.lineTo(x + 6, p.yFin);
        ctx.moveTo(x - 6, YL); ctx.lineTo(x + 6, YL);
        ctx.stroke();
      }

      if (p.msg && maintenant - p.msgDebut < 900) {
        ctx.font = POLICE_SOUS_TITRE;
        ctx.textAlign = "center";
        ctx.fillStyle = C.neige;
        ctx.fillText(p.msg, L / 2, 215);
      }
      ctx.restore();

      ctx.font = POLICE_HUD;
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "left";
      ctx.fillStyle = C.or;
      ctx.fillText("ESSAI " + Math.min(essaisMax, scores.length + (p.fin || p.inactif ? 0 : 1)) + "/" + essaisMax, 14, 28);
      if (scores.length) {
        ctx.fillStyle = C.neige;
        ctx.fillText("MEILLEUR " + texteScore(meilleur()), 14, 52);
      }

      if (p.fin) {
        ctx.fillStyle = "rgba(11, 29, 58, 0.5)";
        ctx.fillRect(0, 96, L, 96);
        ctx.textAlign = "center";
        ctx.font = POLICE_TITRE;
        if (p.resultat < 0) {
          ctx.fillStyle = "#ff7b7b";
          ctx.fillText("ÉCRASÉ !", L / 2, 146);
          ctx.fillStyle = C.neige;
          ctx.font = POLICE_SOUS_TITRE;
          ctx.fillText("Compté : " + nombre(ecrase) + " cm", L / 2, 178);
        } else {
          ctx.fillStyle = p.resultat < 0.05 ? "#7ee2a8" : C.or;
          ctx.fillText(p.resultat < 0.05 ? "PARFAIT !" : formatCm.format(p.resultat) + " cm", L / 2, 146);
          ctx.fillStyle = C.neige;
          ctx.font = POLICE_SOUS_TITRE;
          ctx.fillText(p.resultat < 0.05 ? "0,0 cm d’écart" : "d’écart avec la ligne rouge", L / 2, 178);
        }
      } else if (p.inactif) {
        ctx.textAlign = "center";
        ctx.fillStyle = C.neige;
        ctx.font = POLICE_SOUS_TITRE;
        ctx.fillText("Appuie sur Démarrer", L / 2, 215);
      } else if (t < 0 && !p.msg) {
        ctx.textAlign = "center";
        ctx.fillStyle = C.neige;
        ctx.font = POLICE_TITRE;
        ctx.fillText("PRÊT ?", L / 2, 215);
      }
    }

    /* --- déroulement --- */
    function boucle() {
      if (!partie || partie.inactif) return;
      var maintenant = performance.now();
      var dt = Math.min(0.05, Math.max(0, (maintenant - dernierImage) / 1000));
      dernierImage = maintenant;
      var t = (maintenant - partie.T0) / 1000;
      verifierFin(partie, t, maintenant);
      dessiner(maintenant, dt);
      // on continue un instant après la fin pour jouer l’animation de l’impact
      if (!partie.fin || maintenant - partie.tFin < 1100) image = requestAnimationFrame(boucle);
      else image = null;
    }

    function meilleur() {
      var best = scores[0];
      scores.forEach(function (s) { if (cmCompte(s) < cmCompte(best)) best = s; });
      return best;
    }

    function mettreAJour() {
      var enJeu = !!partie && !partie.inactif && !partie.fin;
      var termine = scores.length >= essaisMax;

      commandes.hidden = !enJeu;
      bouton.hidden = enJeu || termine;
      bouton.textContent = scores.length
        ? "Rejouer (" + (scores.length + 1) + "/" + essaisMax + ")"
        : "Démarrer";
      aide.hidden = termine;

      details.textContent = "";
      montant.hidden = !scores.length;
      if (!scores.length) return;

      var best = meilleur();
      var total = resultatPour(best);
      var paliers = Math.floor(cmCompte(best) / ecart + 1e-9);
      var lignes = [];
      if (scores.length > 1) lignes.push("Essais : " + scores.map(texteScore).join(" · "));
      lignes.push("Meilleur essai : " + (best < 0 ? "écrasé (" + nombre(ecrase) + " cm comptés)" : formatCm.format(best) + " d’écart"));
      lignes.push("Calcul : " + nombre(base) + " + " + nombre(paliers) + " × " + nombre(penalite) + " = " + quantite(total));
      lignes.forEach(function (texte) {
        var ligne = document.createElement("li");
        ligne.textContent = texte;
        details.appendChild(ligne);
      });

      montant.textContent = (termine ? "À faire : " : "Pour l’instant : ") + quantite(total) + libelle;
      montant.classList.toggle("piece-enjeu--final", termine);
    }

    // résultat : cm d’écart, ou -1 si écrasé. Enregistré tout de suite.
    function finir(p, resultat, maintenant) {
      if (p.fin) return;
      p.fin = true;
      p.resultat = resultat;
      p.tFin = maintenant || performance.now();
      brancher(false);
      tonneauEnCours = null;
      scores.push(resultat);
      ecrireListe(cle, scores);
      annonce.textContent = resultat < 0
        ? "Écrasé ! Compté : " + nombre(ecrase) + " cm. Il te reste " + quantite(resultatPour(resultat)) + libelle + " avec cet essai."
        : "Écart : " + formatCm.format(resultat) + " cm. Il te reste " + quantite(resultatPour(resultat)) + libelle + " avec cet essai.";
      mettreAJour();
    }

    // fermer la fenêtre en cours d’essai = essai perdu (compté comme écrasé)
    function abandonner() {
      if (partie && !partie.inactif && !partie.fin) {
        if (image) cancelAnimationFrame(image);
        image = null;
        finir(partie, -1, performance.now());
      }
    }

    function surClavier(evenement) {
      if (evenement.key === " " || evenement.key === "ArrowDown" || evenement.key === "ArrowUp") {
        evenement.preventDefault();
        if (!evenement.repeat) freiner(evenement.timeStamp);
      }
    }

    function brancher(oui) {
      if (oui && !ecouteurs) document.addEventListener("keydown", surClavier);
      else if (!oui && ecouteurs) document.removeEventListener("keydown", surClavier);
      ecouteurs = oui;
    }

    function demarrer() {
      if (scores.length >= essaisMax || (partie && !partie.inactif && !partie.fin)) return;
      if (image) cancelAnimationFrame(image);
      partie = nouvellePartie(false);
      annonce.textContent = "C’est parti !";
      tonneauEnCours = abandonner;
      brancher(true);
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      mettreAJour();
      canvas.scrollIntoView({ block: "center" }); // pour voir tout le tonneau sur téléphone
      dernierImage = performance.now();
      dessiner(dernierImage, 0);
      image = requestAnimationFrame(boucle);
    }

    zone.addEventListener("pointerdown", function (evenement) {
      ciblePointerDown = evenement.target;
    }, true);
    bouton.addEventListener("click", function (evenement) {
      if (evenement.detail > 0 && ciblePointerDown !== bouton) {
        ciblePointerDown = null;
        evenement.preventDefault();
        evenement.stopPropagation();
        return;
      }
      ciblePointerDown = null;
      demarrer();
    });

    // un appui long sur téléphone ouvre un menu (copier, enregistrer l’image…) et fige le jeu
    [canvas, boutonFrein].forEach(function (element) {
      element.addEventListener("contextmenu", function (evenement) { evenement.preventDefault(); });
    });
    canvas.addEventListener("pointerdown", function (evenement) {
      if (!partie || partie.inactif || partie.fin) return;
      evenement.preventDefault();
      freiner(evenement.timeStamp);
    });
    boutonFrein.addEventListener("pointerdown", function (evenement) {
      evenement.preventDefault();
      freiner(evenement.timeStamp);
    });

    // écran de départ (ou résultat du dernier essai si la page est rechargée)
    partie = nouvellePartie(true);
    dessiner(performance.now(), 0);
    mettreAJour();
    if (scores.length >= essaisMax) {
      annonce.textContent = "Épreuve jouée. Meilleur essai : " + texteScore(meilleur()) + ".";
    }

    zone.appendChild(rappel);
    zone.appendChild(canvas);
    zone.appendChild(aide);
    zone.appendChild(commandes);
    zone.appendChild(bouton);
    zone.appendChild(annonce);
    zone.appendChild(montant);
    zone.appendChild(details);

    if (modeTest) {
      window.__tonneauEtat = function () { return partie; }; // sert aux tests automatiques
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre le tonneau à zéro (mode test)";
      remise.addEventListener("click", function () {
        if (partie && !partie.inactif && !partie.fin) return;
        scores.length = 0;
        ecrireListe(cle, scores);
        annonce.textContent = "";
        partie = nouvellePartie(true);
        dessiner(performance.now(), 0);
        mettreAJour();
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Mini-jeu de la pêche aux canards ----------
     Comme à la fête foraine : des canards flottent sur le bassin, on en pêche quelques-uns et chacun
     cache un exercice. Les exercices pêchés forment le programme à faire.
     C’est un jeu de chance : tous les canards se ressemblent, rien ne permet de deviner ce qu’il y a
     dessous. Réglé dans contenu.js (champ « canards » d’un jour) : aPecher, niveaux (nom, couleur,
     exos, canards), vitesse, titre, consigne. L’état de la partie est gardé dans le navigateur (le
     tirage reste le même si on ferme la fenêtre ou si on recharge la page). */
  function afficherCanards(jour, contenu) {
    var zone = document.getElementById("fiche-canards");
    zone.textContent = "";
    if (canardsEnCours) canardsEnCours();
    canardsEnCours = null;
    var config = contenu.canards;
    zone.hidden = !config;
    if (!config) return;

    /* --- réglages (valeurs par défaut si le champ est absent ou invalide) --- */
    var COULEURS_DEFAUT = ["#43b581", "#f5a524", "#e5484d", "#9b5de5", "#3b82f6", "#ec4899"];
    var niveaux = (Array.isArray(config.niveaux) ? config.niveaux : []).map(function (niv, k) {
      niv = niv || {};
      var exos = Array.isArray(niv.exos)
        ? niv.exos.map(function (e) { return String(e).trim(); }).filter(function (e) { return e !== ""; })
        : [];
      var nb = Math.round(Number(niv.canards));
      if (niv.canards === undefined || niv.canards === null || !(nb >= 0)) nb = exos.length; // 1 exo = 1 canard
      if (nb > 0 && !exos.length) exos = ["Exercice à définir"];
      return {
        nom: niv.nom ? String(niv.nom) : "Niveau " + (k + 1),
        couleur: niv.couleur ? String(niv.couleur) : COULEURS_DEFAUT[k % COULEURS_DEFAUT.length],
        exos: exos,
        nb: Math.min(40, nb)
      };
    });
    var total = niveaux.reduce(function (somme, niv) { return somme + niv.nb; }, 0);
    total = Math.min(40, total);
    if (!total) {
      var vide = document.createElement("p");
      vide.className = "dino-aide";
      vide.textContent = "Aucun canard n’est prévu pour cette case.";
      zone.appendChild(vide);
      return;
    }
    var aPecher = Math.round(Number(config.aPecher));
    if (!(aPecher >= 1)) aPecher = 3;
    aPecher = Math.min(aPecher, total);
    var vitesse = Number(config.vitesse);
    if (!(vitesse > 0)) vitesse = 1;
    vitesse = Math.min(3, Math.max(0.3, vitesse));
    var titreProgramme = config.titre ? String(config.titre) : "Ton programme";
    var consigne = config.consigne ? String(config.consigne) : "";
    var cle = CLE_STOCKAGE + "-canards-" + jour;

    /* --- le tirage : quel exercice se cache sous quel canard (fixé par une « graine » gardée en mémoire) --- */
    function generateur(graine) { // petit générateur aléatoire reproductible
      var a = graine >>> 0;
      return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        var t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function melanger(liste, alea) {
      for (var k = liste.length - 1; k > 0; k--) {
        var j = Math.floor(alea() * (k + 1));
        var tmp = liste[k]; liste[k] = liste[j]; liste[j] = tmp;
      }
      return liste;
    }

    var sauvegarde = lireListe(cle).filter(function (n) { return Number.isInteger(n) && n >= 0; });
    var graine = sauvegarde.length && sauvegarde[0] > 0 ? sauvegarde[0] : 1 + Math.floor(Math.random() * 2147483646);
    var picks = [];
    sauvegarde.slice(1).forEach(function (idx) {
      if (idx < total && picks.indexOf(idx) < 0 && picks.length < aPecher) picks.push(idx);
    });

    var alea = generateur(graine);
    var contenus = [];
    niveaux.forEach(function (niv, k) {
      var pool = melanger(niv.exos.slice(), alea);
      for (var j = 0; j < niv.nb && contenus.length < total; j++) {
        contenus.push({ niveau: k, exo: pool[j % pool.length] });
      }
    });
    melanger(contenus, alea);
    contenus.forEach(function (c) { c.chapeau = Math.floor(alea() * 3); });

    function enregistrer() {
      try { ecrireListe(cle, [graine].concat(picks)); } catch (e) { /* stockage indisponible */ }
    }

    /* --- constantes du jeu --- */
    var L = 360, H = 316;
    var WX = 14, WY = 94, WW = 332, WH = 176;          // le bassin
    var CX = 180, CY = 190, RX = 128, RY = 48;          // la boucle suivie par les canards
    var BARRE_Y = 66;                                    // la barre d’où descend la ligne
    var Y_SOULEVE = 104;                                 // hauteur où le canard est soulevé
    var RAYON_TOUCHE = 34;
    var OMEGA = 0.38 * vitesse;                          // vitesse de rotation (rad/s)
    var D_DESCENTE = 0.35, D_LEVER = 0.5, D_VOYAGE = 0.55;
    var D_TOTAL = D_DESCENTE + D_LEVER + D_VOYAGE;

    var style = getComputedStyle(document.documentElement);
    function couleur(nom, defaut) {
      return (style.getPropertyValue(nom) || "").trim() || defaut;
    }
    var C = {
      nuit: couleur("--nuit", "#0b1d3a"),
      glace: couleur("--glace-fond", "#1c3f6e"),
      neige: couleur("--neige", "#eef4fa"),
      rouge: couleur("--rouge", "#c8202f"),
      or: couleur("--or", "#ffcc4d"),
      argent: couleur("--argent", "#cfd9e3")
    };

    // texte clair ou foncé selon la couleur du fond (pour rester lisible)
    function texteSur(fond) {
      var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(fond);
      if (!m) return "#0b1d3a";
      var h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1];
      var lum = (0.299 * parseInt(h.substr(0, 2), 16) + 0.587 * parseInt(h.substr(2, 2), 16) + 0.114 * parseInt(h.substr(4, 2), 16)) / 255;
      return lum > 0.62 ? "#0b1d3a" : "#ffffff";
    }

    /* --- éléments de la fenêtre --- */
    var aide = document.createElement("p");
    aide.className = "dino-aide";
    aide.textContent = "Touche un canard pour le pêcher : il cache un exercice. Tu en pêches " + aPecher +
      " sur " + total + " et ils forment ton programme.";

    var legende = document.createElement("ul");
    legende.className = "peche-legende";
    niveaux.forEach(function (niv) {
      if (!niv.nb) return;
      var item = document.createElement("li");
      var pastille = document.createElement("span");
      pastille.className = "peche-pastille";
      pastille.style.background = niv.couleur;
      pastille.setAttribute("aria-hidden", "true");
      item.appendChild(pastille);
      item.appendChild(document.createTextNode(niv.nb + " × " + niv.nom));
      legende.appendChild(item);
    });

    var canvas = document.createElement("canvas");
    canvas.className = "dino-canvas peche-canvas";
    var ratio = Math.min(1.5, window.devicePixelRatio || 1); // 1,5 suffit pour ce jeu et allège le dessin sur téléphone
    canvas.width = Math.round(L * ratio);
    canvas.height = Math.round(H * ratio);
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "Bassin aux canards : touche un canard pour le pêcher");
    var ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    function creerCanvas(largeur, hauteur, dessin) {
      var c = document.createElement("canvas");
      c.width = Math.round(largeur * ratio);
      c.height = Math.round(hauteur * ratio);
      var g = c.getContext("2d");
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      dessin(g);
      return c;
    }

    /* --- dessins préparés une seule fois --- */
    var TUILE = 60; // largeur d’un motif de vagues
    function creerVagues(decalage, alpha) {
      return creerCanvas(WW + TUILE, WH, function (g) {
        g.strokeStyle = "rgba(255, 255, 255, " + alpha + ")";
        g.lineWidth = 2;
        g.lineCap = "round";
        for (var rang = 0; rang * 26 + 14 < WH; rang++) {
          for (var col = -1; col * TUILE < WW + TUILE; col++) {
            var x = col * TUILE + ((rang * 23 + decalage) % TUILE);
            var y = rang * 26 + 14;
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo(x + 7, y - 6, x + 14, y);
            g.quadraticCurveTo(x + 21, y + 6, x + 28, y);
            g.stroke();
          }
        }
      });
    }
    var vaguesA = creerVagues(0, 0.22);      // vagues qui glissent
    var vaguesFixes = creerVagues(31, 0.14); // vagues immobiles, dessinées dans le décor

    function creerDecor() {
      return creerCanvas(L, H, function (g) {
        var fond = g.createLinearGradient(0, 0, 0, H);
        fond.addColorStop(0, C.nuit);
        fond.addColorStop(1, C.glace);
        g.fillStyle = fond;
        g.fillRect(0, 0, L, H);
        var eau = g.createLinearGradient(0, WY, 0, WY + WH); // l’eau du bassin
        eau.addColorStop(0, "#3d8fd1");
        eau.addColorStop(1, "#1b5a96");
        g.fillStyle = eau;
        g.fillRect(WX, WY, WW, WH);
        g.drawImage(vaguesFixes, 0, 0, WW * ratio, WH * ratio, WX, WY, WW, WH);
        var k;
        for (k = 0; k < 12; k++) { // les stores rayés
          g.fillStyle = k % 2 ? "#f4f0e6" : "#d93a46";
          g.fillRect(k * 30, 0, 30, 44);
          g.beginPath();
          g.arc(k * 30 + 15, 44, 15, 0, Math.PI);
          g.fill();
        }
        g.fillStyle = "#fff5dc"; // la pancarte
        g.strokeStyle = "#7a4a1f";
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(52, 14); g.lineTo(308, 14); g.lineTo(308, 42); g.lineTo(52, 42); g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = "#7a2230";
        g.font = "italic 800 22px 'Barlow Condensed', 'Arial Narrow', sans-serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("PÊCHE AUX CANARDS", L / 2, 29);
        g.fillStyle = "#6b4a2b"; // la barre où est accrochée la ligne
        g.fillRect(0, BARRE_Y - 3, L, 6);
        var ampoules = ["#ffcc4d", "#ff6b6b", "#7ee2a8", "#7cc4ff"];
        for (k = 0; k < 15; k++) {
          g.fillStyle = ampoules[k % ampoules.length];
          g.beginPath();
          g.arc(12 + k * 24.5, BARRE_Y + 7, 3.2, 0, Math.PI * 2);
          g.fill();
        }
      });
    }
    var decor = creerDecor();
    if (document.fonts && document.fonts.ready) { // redessine la pancarte quand la police est chargée
      document.fonts.ready.then(function () { decor = creerDecor(); });
    }

    var ZONES_AVANT = [[4, 84, 352, 10], [4, 94, 10, 176], [346, 94, 10, 176], [0, 270, L, H - 270]];
    var avant = creerCanvas(L, H, function (g) { // bord du bassin et comptoir, par-dessus l’eau
      g.fillStyle = "#8a5a2b";
      g.fillRect(4, 84, 352, 10);
      g.fillRect(4, 84, 10, 196);
      g.fillRect(346, 84, 10, 196);
      g.fillStyle = C.neige;
      g.fillRect(4, 84, 352, 3);
      var bois = g.createLinearGradient(0, 270, 0, H);
      bois.addColorStop(0, "#a0682f");
      bois.addColorStop(1, "#6b4423");
      g.fillStyle = bois;
      g.fillRect(0, 270, L, H - 270);
      g.fillStyle = "#4f3620";
      g.fillRect(0, 270, L, 3);
      g.fillStyle = "rgba(0, 0, 0, 0.18)";
      for (var k = 1; k < 4; k++) g.fillRect(0, 270 + k * 11, L, 1.5);
    });

    var spritesCanard = [0, 1, 2].map(function (variante) {
      return creerCanvas(44, 48, function (g) {
        g.fillStyle = "#ffd23f";
        g.strokeStyle = "#d89c00";
        g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(3, 24); g.lineTo(10, 28); g.lineTo(8, 33); g.closePath(); g.fill(); g.stroke(); // queue
        g.beginPath(); g.ellipse(20, 35, 17, 11, 0, 0, Math.PI * 2); g.fill(); g.stroke();                        // corps
        g.beginPath(); g.arc(29, 21, 10, 0, Math.PI * 2); g.fill(); g.stroke();                                   // tête
        g.fillStyle = "#f08a24";                                                                                  // bec
        g.beginPath(); g.moveTo(37, 20); g.lineTo(44, 23); g.lineTo(37, 26); g.closePath(); g.fill();
        g.fillStyle = "#1c2230";                                                                                  // œil
        g.beginPath(); g.arc(31, 19, 1.7, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#d89c00";                                                                                // aile
        g.lineWidth = 2;
        g.beginPath(); g.arc(18, 35, 8, Math.PI * 1.1, Math.PI * 1.95); g.stroke();
        if (variante === 1) { // bonnet de Noël
          g.fillStyle = C.rouge;
          g.beginPath(); g.moveTo(21, 15); g.lineTo(37, 15); g.lineTo(34, 3); g.closePath(); g.fill();
          g.fillStyle = C.neige;
          g.fillRect(20, 13, 18, 4);
          g.beginPath(); g.arc(34, 3, 3, 0, Math.PI * 2); g.fill();
        } else if (variante === 2) { // écharpe
          g.fillStyle = "#3fae7a";
          g.fillRect(21, 27, 15, 5);
          g.fillRect(21, 30, 5, 9);
        }
      });
    });

    /* --- les canards --- */
    var nbCanards = contenus.length;
    var positionsDepart = melanger(contenus.map(function (c, i) { return i; }), Math.random); // l’ordre visible change à chaque ouverture
    var canards = contenus.map(function (c, i) {
      return {
        id: i, niveau: c.niveau, exo: c.exo, chapeau: c.chapeau,
        a0: ((positionsDepart[i] + (Math.random() - 0.5) * 0.4) / nbCanards) * Math.PI * 2,
        dr: (Math.random() - 0.5) * 24,
        ph: Math.random() * Math.PI * 2,
        x: 0, y: 0, dir: 1, rot: 0,
        pris: picks.indexOf(i) >= 0
      };
    });
    var libres = [];
    function recalculerLibres() {
      libres = canards.filter(function (c) { return !c.pris; });
    }
    recalculerLibres();

    function positionner(c, t) {
      var a = c.a0 + OMEGA * t;
      var sin = Math.sin(a);
      c.x = CX + (RX + c.dr) * Math.cos(a);
      c.y = CY + (RY + c.dr * 0.45) * sin + Math.sin(t * 2 + c.ph) * 2;
      c.dir = sin < 0 ? 1 : -1;   // en haut du bassin ils vont vers la droite, en bas vers la gauche
      c.rot = Math.sin(t * 1.6 + c.ph) * 0.06;
    }

    function parProfondeur(a, b) { return a.y - b.y; }

    /* --- les emplacements du panier --- */
    var pas = Math.min(64, 250 / aPecher);
    var rayonEmplacement = Math.min(17, pas * 0.42);
    var emplacements = [];
    var k;
    for (k = 0; k < aPecher; k++) {
      emplacements.push({ x: L / 2 + (k - (aPecher - 1) / 2) * pas, y: 294, canard: k < picks.length ? picks[k] : -1 });
    }

    /* --- la liste « ton programme » (sous le jeu) --- */
    var titre = document.createElement("h3");
    titre.className = "peche-titre";
    titre.textContent = titreProgramme;

    var liste = document.createElement("ol");
    liste.className = "peche-liste";
    var tickets = [];
    function remplirTicket(rang, idx, nouveau) {
      var li = tickets[rang];
      var c = contenus[idx];
      var niv = niveaux[c.niveau];
      li.textContent = "";
      li.className = "peche-ticket" + (nouveau ? " peche-ticket--nouveau" : "");
      li.style.setProperty("--couleur", niv.couleur);
      var badge = document.createElement("span");
      badge.className = "peche-badge";
      badge.style.color = texteSur(niv.couleur);
      badge.textContent = niv.nom;
      var texte = document.createElement("span");
      texte.className = "peche-ticket-texte";
      texte.textContent = c.exo;
      li.appendChild(badge);
      li.appendChild(texte);
    }
    function ticketVide(rang) {
      var li = tickets[rang];
      li.textContent = "Canard n°" + (rang + 1) + " : à pêcher…";
      li.className = "peche-ticket peche-ticket--vide";
      li.style.removeProperty("--couleur");
    }
    for (k = 0; k < aPecher; k++) {
      var li = document.createElement("li");
      tickets.push(li);
      liste.appendChild(li);
      if (k < picks.length) remplirTicket(k, picks[k], false); else ticketVide(k);
    }

    var annonce = document.createElement("p");
    annonce.className = "de-annonce";
    annonce.setAttribute("role", "status");

    var montant = document.createElement("p");
    montant.className = "piece-enjeu piece-enjeu--final";

    var texteConsigne = document.createElement("p");
    texteConsigne.className = "de-annonce";
    texteConsigne.textContent = consigne;

    var boutonHasard = document.createElement("button");
    boutonHasard.type = "button";
    boutonHasard.className = "de-bouton";
    boutonHasard.textContent = "Pêcher un canard au hasard";

    /* --- état de la partie --- */
    var anim = null;       // pêche en cours : { canard, rang, debut, x0, y0 }
    var bulle = null;      // texte qui apparaît sur le panier : { texte, couleur, x, y, debut }
    var ondes = [];        // ronds dans l’eau quand on touche à côté
    var termine = picks.length >= aPecher;
    var debut = performance.now();
    var image = null;

    function mettreAJourInterface() {
      var fini = picks.length >= aPecher && !anim;
      boutonHasard.hidden = picks.length >= aPecher;
      boutonHasard.disabled = !!anim;
      montant.hidden = !fini;
      montant.textContent = "Ton programme est prêt !";
      texteConsigne.hidden = !fini || !consigne;
      aide.hidden = picks.length >= aPecher;
      termine = fini;
    }
    mettreAJourInterface();

    function ease(u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
    function lerp(a, b, u) { return a + (b - a) * u; }

    function pecher(canard) {
      if (anim || picks.length >= aPecher || canard.pris) return;
      var maintenant = performance.now();
      canard.pris = true;
      picks.push(canard.id);
      enregistrer(); // enregistré tout de suite : fermer la fenêtre ou recharger ne permet pas de recommencer
      var rang = picks.length - 1;
      emplacements[rang].canard = -1;
      anim = { canard: canard, rang: rang, debut: maintenant, x0: canard.x, y0: canard.y };
      recalculerLibres();
      annonce.textContent = "Pêche en cours…";
      mettreAJourInterface();
    }

    function finirPeche(maintenant) {
      var a = anim;
      anim = null;
      var c = a.canard;
      var niv = niveaux[c.niveau];
      emplacements[a.rang].canard = c.id;
      remplirTicket(a.rang, c.id, true);
      var em = emplacements[a.rang];
      var texteBulle = niv.nom.toUpperCase() + " !";
      ctx.font = POLICE;
      var demi = ctx.measureText(texteBulle).width / 2 + 8; // le texte reste entièrement dans le cadre
      bulle = { texte: texteBulle, couleur: niv.couleur, x: Math.min(L - demi, Math.max(demi, em.x)), y: em.y - 26, debut: maintenant };
      annonce.textContent = "Canard n°" + (a.rang + 1) + " pêché : " + niv.nom + ", " + c.exo + ".";
      mettreAJourInterface();
    }

    /* --- dessin --- */
    var POLICE = "italic 800 26px 'Barlow Condensed', 'Arial Narrow', sans-serif";

    function dessinerCanard(c, x, y, dir, rot, echelle) {
      ctx.save();
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      ctx.scale(dir * echelle, echelle);
      ctx.drawImage(spritesCanard[c.chapeau], -22, -40, 44, 48);
      ctx.restore();
    }

    function dessiner(t, maintenant) {
      var i, c, u;
      ctx.drawImage(decor, 0, 0, L, H);

      // vagues qui glissent (les autres sont déjà dans le décor)
      ctx.drawImage(vaguesA, Math.floor(((t * 12) % TUILE) * ratio), 0, Math.round(WW * ratio), Math.round(WH * ratio), WX, WY, WW, WH);

      for (i = ondes.length - 1; i >= 0; i--) { // ronds dans l’eau
        u = (maintenant - ondes[i].debut) / 700;
        if (u >= 1) { ondes.splice(i, 1); continue; }
        ctx.strokeStyle = "rgba(255, 255, 255, " + (0.7 * (1 - u)) + ")";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(ondes[i].x, ondes[i].y, 6 + u * 22, 3 + u * 11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (i = 0; i < libres.length; i++) positionner(libres[i], t);
      libres.sort(parProfondeur);
      for (i = 0; i < libres.length; i++) {
        c = libres[i];
        ctx.fillStyle = "rgba(0, 30, 60, 0.22)";
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + 6, 17, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        dessinerCanard(c, c.x, c.y, c.dir, c.rot, 1);
      }

      for (i = 0; i < ZONES_AVANT.length; i++) { // bord du bassin et comptoir (seulement ces zones)
        var z = ZONES_AVANT[i];
        ctx.drawImage(avant, z[0] * ratio, z[1] * ratio, z[2] * ratio, z[3] * ratio, z[0], z[1], z[2], z[3]);
      }

      // le canard en train d’être pêché (devant le bord du bassin)
      if (anim) {
        var ecoule = (maintenant - anim.debut) / 1000;
        var x, y, echelle = 1, rot = 0, alphaLigne = 1, bout;
        var em = emplacements[anim.rang];
        if (ecoule < D_DESCENTE) {                      // la ligne descend jusqu’au canard
          u = ease(ecoule / D_DESCENTE);
          x = anim.x0; y = anim.y0;
          bout = lerp(BARRE_Y, y - 36, u);
        } else if (ecoule < D_DESCENTE + D_LEVER) {     // le canard est soulevé hors de l’eau
          u = ease((ecoule - D_DESCENTE) / D_LEVER);
          x = anim.x0 + Math.sin(u * Math.PI * 2) * 3;
          y = lerp(anim.y0, Y_SOULEVE, u);
          rot = Math.sin(ecoule * 14) * 0.1 * (1 - u * 0.4);
          bout = y - 36;
        } else {                                        // il part dans le panier
          u = ease(Math.min(1, (ecoule - D_DESCENTE - D_LEVER) / D_VOYAGE));
          x = lerp(anim.x0, em.x, u);
          y = lerp(Y_SOULEVE, em.y + 8, u);
          echelle = lerp(1, 0.55, u);
          alphaLigne = 1 - u;
          rot = Math.sin(u * Math.PI) * 0.25;
          bout = y - 36 * echelle;
        }
        if (alphaLigne > 0.02) {
          ctx.globalAlpha = alphaLigne;
          ctx.strokeStyle = "#e9dcb3";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(anim.x0, BARRE_Y);
          ctx.lineTo(x, bout);
          ctx.stroke();
          ctx.strokeStyle = "#c9c9d2"; // l’hameçon
          ctx.beginPath();
          ctx.arc(x, bout + 4, 4.5, Math.PI * 1.25, Math.PI * 2.4);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        dessinerCanard(anim.canard, x, y, anim.canard.dir, rot, echelle);
      }

      // les emplacements du panier
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (i = 0; i < emplacements.length; i++) {
        var e = emplacements[i];
        if (e.canard >= 0) {
          var ca = canards[e.canard];
          ctx.fillStyle = niveaux[ca.niveau].couleur;
          ctx.beginPath();
          ctx.arc(e.x, e.y, rayonEmplacement, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#fff5dc";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          var taille = rayonEmplacement * 1.7;
          ctx.drawImage(spritesCanard[ca.chapeau], e.x - taille / 2, e.y - taille * 0.62, taille, taille * 1.09);
        } else {
          ctx.strokeStyle = "rgba(255, 245, 220, 0.8)";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(e.x, e.y, rayonEmplacement, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "rgba(255, 245, 220, 0.85)";
          ctx.font = "800 15px 'Barlow Condensed', 'Arial Narrow', sans-serif";
          ctx.fillText(String(i + 1), e.x, e.y + 1);
        }
      }

      if (bulle) { // le nom du niveau s’affiche et s’envole
        u = (maintenant - bulle.debut) / 1100;
        if (u >= 1) {
          bulle = null;
        } else {
          ctx.globalAlpha = Math.min(1, 2.2 * (1 - u));
          ctx.font = POLICE;
          ctx.lineWidth = 5;
          ctx.strokeStyle = "rgba(11, 29, 58, 0.9)";
          ctx.strokeText(bulle.texte, bulle.x, bulle.y - u * 34);
          ctx.fillStyle = bulle.couleur;
          ctx.fillText(bulle.texte, bulle.x, bulle.y - u * 34);
          ctx.globalAlpha = 1;
        }
      }
    }

    var derniereImage = 0;
    function boucle() {
      var maintenant = performance.now();
      image = requestAnimationFrame(boucle);
      if (maintenant - derniereImage < 30) return; // 30 images par seconde suffisent : les canards avancent doucement
      derniereImage = maintenant;
      if (anim && maintenant - anim.debut >= D_TOTAL * 1000) finirPeche(maintenant);
      dessiner((maintenant - debut) / 1000, maintenant);
    }

    function arreter() {
      if (image) cancelAnimationFrame(image);
      image = null;
    }

    /* --- commandes : un « click » (pas un simple contact) pour ne rien pêcher en faisant défiler la fenêtre --- */
    canvas.addEventListener("click", function (evenement) {
      if (anim || picks.length >= aPecher) return;
      var cadre = canvas.getBoundingClientRect();
      var x = (evenement.clientX - cadre.left) * (L / cadre.width);
      var y = (evenement.clientY - cadre.top) * (H / cadre.height);
      var t = (performance.now() - debut) / 1000;
      var meilleur = null, dMin = RAYON_TOUCHE * RAYON_TOUCHE;
      for (var j = 0; j < libres.length; j++) {
        positionner(libres[j], t);
        var dx = x - libres[j].x, dy = y - (libres[j].y - 14);
        var d = dx * dx + dy * dy;
        if (d < dMin) { dMin = d; meilleur = libres[j]; }
      }
      if (meilleur) {
        pecher(meilleur);
      } else if (x > WX && x < WX + WW && y > WY && y < WY + WH) {
        if (ondes.length < 4) ondes.push({ x: x, y: y, debut: performance.now() }); // plouf, rien dessous
      }
    });

    canvas.addEventListener("contextmenu", function (evenement) { evenement.preventDefault(); });

    boutonHasard.addEventListener("click", function () {
      if (anim || !libres.length) return;
      var t = (performance.now() - debut) / 1000;
      var choix = libres[Math.floor(Math.random() * libres.length)];
      positionner(choix, t);
      pecher(choix);
    });

    zone.appendChild(aide);
    zone.appendChild(canvas);
    zone.appendChild(legende);
    zone.appendChild(boutonHasard);
    zone.appendChild(annonce);
    zone.appendChild(montant);
    zone.appendChild(titre);
    zone.appendChild(liste);
    zone.appendChild(texteConsigne);

    canardsEnCours = arreter; // la fenêtre se ferme : on arrête l’animation (la partie, elle, est déjà enregistrée)
    dessiner(0, performance.now());
    image = requestAnimationFrame(boucle);

    if (modeTest) {
      window.__peche = { // sert aux tests automatiques
        canards: canards, contenus: contenus, niveaux: niveaux,
        picks: function () { return picks.slice(); },
        position: function (i) { positionner(canards[i], (performance.now() - debut) / 1000); return { x: canards[i].x, y: canards[i].y }; }
      };
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre la pêche à zéro (mode test)";
      remise.addEventListener("click", function () {
        arreter();
        try { localStorage.removeItem(cle); } catch (e) { /* stockage indisponible */ }
        afficherCanards(jour, contenu);
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Mini-jeu du mot mystère (Tusmo / Wordle) ----------
     Il faut deviner un mot : après chaque essai, les lettres bien placées passent en vert, celles qui
     sont dans le mot mais mal placées en jaune. Les essais sont illimités, mais chaque essai raté
     ajoute une pénalité (ex. 15 secondes de russian twist). Quand le mot est trouvé, une petite fiche
     (description + image) s’affiche.
     Réglé dans contenu.js (champ « tusmo » d’un jour) : mot, mode, base, penalite, unite,
     uniteSingulier, description, image, dictionnaire. La partie est gardée dans le navigateur : fermer
     la fenêtre ou recharger la page ne permet pas de repartir de zéro. */
  function afficherTusmo(jour, contenu) {
    var zone = document.getElementById("fiche-tusmo");
    zone.textContent = "";
    if (tusmoEnCours) tusmoEnCours();
    tusmoEnCours = null;
    var config = contenu.tusmo;
    zone.hidden = !config;
    if (!config) return;

    // « Traîneau » -> « TRAINEAU » : sans accent, sans espace ni tiret, en majuscules
    function normaliser(texte) {
      return String(texte)
        .replace(/[œŒ]/g, "oe").replace(/[æÆ]/g, "ae")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z]/g, "").toUpperCase();
    }

    /* --- réglages (valeurs par défaut si le champ est absent ou invalide) --- */
    var motAffiche = config.mot ? String(config.mot).trim() : "";
    var secret = normaliser(motAffiche);
    if (secret.length < 2) {
      var vide = document.createElement("p");
      vide.className = "dino-aide";
      vide.textContent = "Aucun mot mystère n’est prévu pour cette case.";
      zone.appendChild(vide);
      return;
    }
    var n = secret.length;
    var modeTusmo = String(config.mode || "tusmo").toLowerCase() !== "wordle";
    var base = Number(config.base);
    if (!(base >= 0)) base = 0;
    var penalite = Number(config.penalite);
    if (!(penalite >= 0)) penalite = 15;
    var unite = config.unite !== undefined ? String(config.unite) : "secondes de russian twist";
    var uniteSingulier = config.uniteSingulier !== undefined
      ? String(config.uniteSingulier)
      : (config.unite === undefined ? "seconde de russian twist" : unite);
    var description = config.description ? String(config.description) : "";
    var image = config.image ? String(config.image) : "";
    var dictionnaire = null; // facultatif : si une liste est donnée, les essais qui n’y sont pas sont refusés (sans pénalité)
    if (Array.isArray(config.dictionnaire) && config.dictionnaire.length) {
      dictionnaire = {};
      config.dictionnaire.forEach(function (m) { dictionnaire[normaliser(m)] = true; });
    }
    var cle = CLE_STOCKAGE + "-tusmo-" + jour;

    var formatNombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
    function quantite(nb) {
      var mot = nb === 1 ? uniteSingulier : unite;
      return formatNombre.format(nb) + (mot ? " " + mot : "");
    }
    function pluriel(nb, mot) { return nb + " " + mot + (nb > 1 ? "s" : ""); }

    /* --- l’état de la partie --- */
    var essais = []; // les essais déjà validés (le dernier est le bon si le mot est trouvé)
    lireListe(cle).forEach(function (e) {
      if (essais.indexOf(secret) < 0 && typeof e === "string" && e.length === n && /^[A-Z]+$/.test(e)) essais.push(e);
    });
    var trouve = essais.indexOf(secret) >= 0;
    var courant = "";           // les lettres tapées pour l’essai en cours
    var minuteries = [];
    var ecouteur = false;
    var etatsTouches = {};      // état de chaque lettre du clavier : 3 = bien placée, 2 = mal placée, 1 = absente

    function nbRates() { return essais.length - (trouve ? 1 : 0); }
    function total() { return base + nbRates() * penalite; }
    function premiereLettre() { return modeTusmo ? secret.charAt(0) : ""; }
    courant = premiereLettre();

    // vert / jaune / gris, en gérant bien les lettres en double
    function evaluer(essai) {
      var etats = [], restantes = {}, i;
      for (i = 0; i < n; i++) {
        if (essai.charAt(i) === secret.charAt(i)) etats[i] = "bon";
        else { etats[i] = "absent"; restantes[secret.charAt(i)] = (restantes[secret.charAt(i)] || 0) + 1; }
      }
      for (i = 0; i < n; i++) {
        if (etats[i] !== "bon" && restantes[essai.charAt(i)] > 0) {
          etats[i] = "mal";
          restantes[essai.charAt(i)]--;
        }
      }
      return etats;
    }

    // mode Tusmo : la première lettre et les lettres déjà bien placées sont rappelées dans l’essai suivant
    function indices() {
      var rappel = [], i;
      for (i = 0; i < n; i++) rappel[i] = "";
      if (modeTusmo) rappel[0] = secret.charAt(0);
      essais.forEach(function (essai) {
        var etats = evaluer(essai);
        for (i = 0; i < n; i++) if (etats[i] === "bon") rappel[i] = secret.charAt(i);
      });
      return rappel;
    }

    /* --- éléments de la fenêtre --- */
    var aide = document.createElement("p");
    aide.className = "dino-aide";
    aide.textContent = "Devine le mot de " + n + " lettres. Vert : lettre bien placée. Jaune : lettre présente mais mal placée." +
      (modeTusmo ? " La première lettre est donnée." : "") +
      (base > 0 ? " Tu pars avec " + quantite(base) + "." : "") +
      " Essais illimités, mais chaque essai raté ajoute " + quantite(penalite) + ".";

    var compteur = document.createElement("p");
    compteur.className = "tusmo-compteur";

    var grille = document.createElement("div");
    grille.className = "tusmo-grille";

    var message = document.createElement("p");
    message.className = "tusmo-message";
    message.setAttribute("role", "status");

    var clavier = document.createElement("div");
    clavier.className = "tusmo-clavier";

    var resultat = document.createElement("div");
    resultat.className = "tusmo-resultat";
    resultat.hidden = true;

    var annonce = document.createElement("p"); // lu par les lecteurs d’écran seulement (le reste est déjà affiché)
    annonce.className = "tusmo-sr";
    annonce.setAttribute("role", "status");

    /* --- la grille --- */
    function creerLigne() {
      var el = document.createElement("div");
      el.className = "tusmo-ligne";
      el.style.setProperty("--n", n);
      el.style.setProperty("--ecart", (n >= 11 ? 2 : n >= 9 ? 3 : 5) + "px"); // les mots longs ont des cases plus serrées
      var tuiles = [];
      for (var i = 0; i < n; i++) {
        var t = document.createElement("span");
        t.className = "tusmo-tuile";
        t.setAttribute("aria-hidden", "true");
        el.appendChild(t);
        tuiles.push(t);
      }
      return { el: el, tuiles: tuiles };
    }

    var ligneCourante = null;

    function afficherCourante() {
      if (!ligneCourante) return;
      var rappel = indices();
      var descriptionLigne = "";
      for (var i = 0; i < n; i++) {
        var t = ligneCourante.tuiles[i];
        if (i < courant.length) {
          t.textContent = courant.charAt(i);
          t.className = "tusmo-tuile " + (modeTusmo && i === 0 ? "tusmo-tuile--indice" : "tusmo-tuile--saisie");
        } else if (rappel[i]) {
          t.textContent = rappel[i];
          t.className = "tusmo-tuile tusmo-tuile--indice tusmo-tuile--rappel";
        } else {
          t.textContent = modeTusmo ? "·" : "";
          t.className = "tusmo-tuile tusmo-tuile--vide";
        }
        descriptionLigne += (i < courant.length ? courant.charAt(i) : (rappel[i] || "vide")) + " ";
      }
      ligneCourante.el.setAttribute("aria-label", "Essai en cours : " + descriptionLigne.trim());
    }

    function nouvelleLigneCourante() {
      ligneCourante = creerLigne();
      ligneCourante.el.setAttribute("role", "group");
      grille.appendChild(ligneCourante.el);
      afficherCourante();
      grille.scrollTop = grille.scrollHeight;
    }

    // transforme une ligne en ligne « corrigée » (avec ou sans animation de retournement)
    function reveler(ligne, essai, animer) {
      var etats = evaluer(essai);
      var libelles = { bon: "bien placée", mal: "mal placée", absent: "absente du mot" };
      var resume = [];
      for (var i = 0; i < n; i++) {
        var t = ligne.tuiles[i];
        t.textContent = essai.charAt(i);
        t.className = "tusmo-tuile tusmo-tuile--" + etats[i] + (animer ? " tusmo-tuile--anim" : "");
        t.style.setProperty("--i", i);
        resume.push(essai.charAt(i) + " " + libelles[etats[i]]);
      }
      ligne.el.setAttribute("role", "group");
      ligne.el.setAttribute("aria-label", "Essai : " + resume.join(", "));
    }

    /* --- le clavier à l’écran --- */
    var RANGEES = [
      ["A", "Z", "E", "R", "T", "Y", "U", "I", "O", "P"],
      ["Q", "S", "D", "F", "G", "H", "J", "K", "L", "M"],
      ["ENTREE", "W", "X", "C", "V", "B", "N", "EFFACER"]
    ];
    var touches = {};

    function majTouches() {
      Object.keys(touches).forEach(function (lettre) {
        var etat = etatsTouches[lettre];
        touches[lettre].className = "tusmo-touche" + (etat ? " tusmo-touche--" + (etat === 3 ? "bon" : etat === 2 ? "mal" : "absent") : "");
      });
    }

    function memoriserEtats(essai) {
      var etats = evaluer(essai);
      var valeur = { bon: 3, mal: 2, absent: 1 };
      for (var i = 0; i < n; i++) {
        var lettre = essai.charAt(i);
        if ((etatsTouches[lettre] || 0) < valeur[etats[i]]) etatsTouches[lettre] = valeur[etats[i]];
      }
    }

    RANGEES.forEach(function (rangee) {
      var ligne = document.createElement("div");
      ligne.className = "tusmo-rangee";
      rangee.forEach(function (code) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "tusmo-touche";
        if (code === "ENTREE") {
          b.textContent = "Entrée";
          b.setAttribute("aria-label", "Valider l’essai");
          b.classList.add("tusmo-touche--large");
          b.addEventListener("click", function () { b.blur(); valider(); });
        } else if (code === "EFFACER") {
          b.textContent = "⌫";
          b.setAttribute("aria-label", "Effacer la dernière lettre");
          b.classList.add("tusmo-touche--large");
          b.addEventListener("click", function () { b.blur(); effacer(); });
        } else {
          b.textContent = code;
          touches[code] = b;
          b.addEventListener("click", function () { b.blur(); saisir(code); });
        }
        ligne.appendChild(b);
      });
      clavier.appendChild(ligne);
    });

    /* --- actions --- */
    function dire(texte) { message.textContent = texte || ""; }

    function saisir(lettre) {
      if (trouve || courant.length >= n) return;
      courant += lettre;
      dire("");
      afficherCourante();
    }

    function effacer() {
      if (trouve || courant.length <= premiereLettre().length) return;
      courant = courant.slice(0, -1);
      dire("");
      afficherCourante();
    }

    function secouer(texte) {
      dire(texte);
      if (!ligneCourante) return;
      ligneCourante.el.classList.remove("tusmo-ligne--secoue");
      void ligneCourante.el.offsetWidth; // relance l’animation
      ligneCourante.el.classList.add("tusmo-ligne--secoue");
    }

    function majCompteur() {
      var rates = nbRates();
      compteur.hidden = trouve;
      compteur.textContent = rates === 0
        ? "Aucun essai raté pour l’instant" + (base > 0 ? " : " + quantite(base) + " à faire." : ".")
        : pluriel(rates, "essai") + " raté" + (rates > 1 ? "s" : "") + " : " + quantite(base + rates * penalite) + " à faire pour l’instant.";
    }

    function valider() {
      if (trouve) return;
      if (courant.length < n) { secouer("Il manque des lettres."); return; }
      if (dictionnaire && courant !== secret && !dictionnaire[courant]) {
        secouer("Ce mot n’est pas dans le dictionnaire (aucune pénalité).");
        return;
      }
      var essai = courant;
      essais.push(essai);
      ecrireListe(cle, essais); // enregistré tout de suite : fermer la fenêtre ou recharger ne permet pas d’effacer un essai raté
      dire("");
      reveler(ligneCourante, essai, true);
      var duree = n * 200 + 600;
      memoriserEtats(essai);
      minuteries.push(setTimeout(majTouches, duree)); // les couleurs du clavier arrivent après le retournement des lettres
      trouve = essai === secret;
      if (trouve) {
        terminer(true);
      } else {
        courant = premiereLettre();
        nouvelleLigneCourante();
        annonce.textContent = "Essai raté. " + pluriel(nbRates(), "essai") + " raté" + (nbRates() > 1 ? "s" : "") + " pour l’instant.";
      }
      majCompteur();
    }

    function afficherResultat() {
      resultat.textContent = "";
      var rates = nbRates();
      var montant = document.createElement("p");
      montant.className = "piece-enjeu piece-enjeu--final";
      montant.textContent = total() === 0 ? "Rien à faire : du premier coup !" : "À faire : " + quantite(total());
      resultat.appendChild(montant);

      var details = document.createElement("ol");
      details.className = "de-historique";
      var l1 = document.createElement("li");
      l1.textContent = "Trouvé en " + pluriel(essais.length, "essai") + (rates ? " (" + rates + " raté" + (rates > 1 ? "s" : "") + ")" : "");
      details.appendChild(l1);
      if (rates) {
        var l2 = document.createElement("li");
        l2.textContent = "Calcul : " + formatNombre.format(base) + " + " + rates + " × " + formatNombre.format(penalite) + " = " + quantite(total());
        details.appendChild(l2);
      }
      resultat.appendChild(details);

      var carte = document.createElement("div");
      carte.className = "tusmo-carte";
      if (image) {
        var img = document.createElement("img");
        img.className = "tusmo-carte-image";
        img.src = image;
        img.alt = motAffiche;
        img.loading = "lazy";
        img.addEventListener("error", function () { img.hidden = true; }); // image pas encore ajoutée : on la cache
        carte.appendChild(img);
      }
      var corps = document.createElement("div");
      corps.className = "tusmo-carte-corps";
      var titre = document.createElement("h3");
      titre.className = "tusmo-carte-mot";
      titre.textContent = motAffiche;
      corps.appendChild(titre);
      if (description) {
        var texte = document.createElement("p");
        texte.textContent = description;
        corps.appendChild(texte);
      }
      carte.appendChild(corps);
      resultat.appendChild(carte);
      resultat.hidden = false;
      annonce.textContent = "Bravo ! Le mot était " + motAffiche + ". " + (total() === 0 ? "Rien à faire." : "À faire : " + quantite(total()) + ".");
    }

    function terminer(animer) {
      brancher(false);
      clavier.hidden = true;
      message.hidden = true;
      aide.hidden = true;
      if (ligneCourante && ligneCourante.el.parentNode) ligneCourante.el.parentNode.removeChild(ligneCourante.el);
      ligneCourante = null;
      majCompteur();
      if (animer) {
        minuteries.push(setTimeout(function () {
          afficherResultat();
          resultat.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }, n * 200 + 700));
      } else {
        afficherResultat();
      }
    }

    /* --- le clavier de l’ordinateur --- */
    function surClavier(evenement) {
      if (trouve || evenement.ctrlKey || evenement.metaKey || evenement.altKey) return;
      if (evenement.key === "Enter") {
        evenement.preventDefault();
        if (!evenement.repeat) valider();
      } else if (evenement.key === "Backspace") {
        evenement.preventDefault();
        effacer();
      } else if (evenement.key && evenement.key.length === 1) {
        var lettre = normaliser(evenement.key);
        if (lettre.length === 1) {
          evenement.preventDefault();
          saisir(lettre);
        }
      }
    }

    function brancher(oui) {
      if (oui && !ecouteur) document.addEventListener("keydown", surClavier);
      else if (!oui && ecouteur) document.removeEventListener("keydown", surClavier);
      ecouteur = oui;
    }

    function nettoyer() {
      brancher(false);
      minuteries.forEach(clearTimeout);
      minuteries = [];
    }

    /* --- mise en place (avec les essais déjà enregistrés) --- */
    essais.forEach(function (essai) {
      var ligne = creerLigne();
      reveler(ligne, essai, false);
      grille.appendChild(ligne.el);
      memoriserEtats(essai);
    });
    majTouches();
    majCompteur();

    zone.appendChild(aide);
    zone.appendChild(compteur);
    zone.appendChild(grille);
    zone.appendChild(message);
    zone.appendChild(clavier);
    zone.appendChild(annonce);
    zone.appendChild(resultat);

    if (trouve) {
      terminer(false);
    } else {
      nouvelleLigneCourante();
      brancher(true);
    }
    tusmoEnCours = nettoyer; // la fenêtre se ferme : on retire l’écoute du clavier (la partie est déjà enregistrée)

    if (modeTest) {
      window.__tusmo = { secret: secret, essais: function () { return essais.slice(); } }; // sert aux tests automatiques
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre le mot à zéro (mode test)";
      remise.addEventListener("click", function () {
        nettoyer();
        try { localStorage.removeItem(cle); } catch (e) { /* stockage indisponible */ }
        afficherTusmo(jour, contenu);
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Mini-jeu Pedantix ----------
     Les mots d’un extrait Wikipédia sont cachés jusqu’à ce qu’ils soient proposés. La page et la
     pénalité sont configurées dans contenu.js (champ « pedantix »). */
  function afficherPedantix(jour, contenu) {
    var zone = document.getElementById("fiche-pedantix");
    zone.textContent = "";
    if (pedantixEnCours) pedantixEnCours();
    pedantixEnCours = null;
    var config = contenu.pedantix;
    zone.hidden = !config;
    if (!config) return;

    function normaliser(texte) {
      return String(texte)
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, "");
    }

    var famillesVerbes = {
      avoir: "ai as a avons avez ont avais avait avions aviez avaient eus eut eumes eutes eurent aurai auras aura aurons aurez auront aurais aurait aurions auriez auraient aie aies ait ayons ayez aient eusse eusses eussions eussiez eussent eu eue eus eues ayant",
      etre: "suis es est sommes etes sont etais etait etions etiez etaient fus fut fumes futes furent serai seras sera serons serez seront serais serait serions seriez seraient sois soit soyons soyez soient fusse fusses fussions fussiez fussent ete etant",
      aller: "vais vas va allons allez vont allais allait allions alliez allaient allai allas alla allames allates allerent irai iras ira irons irez iront irais irait irions iriez iraient aille ailles aillent aillez alle allee alles allant",
      faire: "fais fait faisons faites font faisais faisait faisions faisiez faisaient fis fit fimes fites firent ferai feras fera ferons ferez feront ferais ferait ferions feriez feraient fasse fasses fasse fassions fassiez fassent faites faite faits faites faisant"
    };

    function variantesMot(texte) {
      var mot = normaliser(texte);
      var variantes = {};
      variantes[mot] = true;
      var verbeIrregulier = false;

      Object.keys(famillesVerbes).forEach(function (infinitif) {
        var formes = famillesVerbes[infinitif].split(" ").map(normaliser);
        if (mot === infinitif || formes.indexOf(mot) !== -1) {
          verbeIrregulier = true;
          variantes[infinitif] = true;
          formes.forEach(function (forme) { variantes[forme] = true; });
        }
      });

      if (!verbeIrregulier && mot.length > 3 && mot.slice(-2) === "er") {
        var radical = mot.slice(0, -2);
        ("e es ons ez ent ais ait ions iez aient ai as a ames ates erent erai eras era erons erez eront erais erait erions eriez eraient ant ee ees")
          .split(" ").forEach(function (fin) { variantes[radical + fin] = true; });
      }

      return variantes;
    }

    function distanceEdition(a, b, limite) {
      if (Math.abs(a.length - b.length) > limite) return limite + 1;
      var precedent = [];
      for (var j = 0; j <= b.length; j++) precedent[j] = j;
      for (var i = 1; i <= a.length; i++) {
        var courant = [i];
        var minimum = i;
        for (j = 1; j <= b.length; j++) {
          courant[j] = Math.min(
            courant[j - 1] + 1,
            precedent[j] + 1,
            precedent[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)
          );
          if (courant[j] < minimum) minimum = courant[j];
        }
        if (minimum > limite) return limite + 1;
        precedent = courant;
      }
      return precedent[b.length];
    }

    function seuilProximite(a, b) {
      var longueur = Math.max(a.length, b.length);
      return longueur < 4 ? 0 : (longueur >= 8 ? 2 : 1);
    }

    var pageDemandee = config.page ? String(config.page).trim() : "";
    var pageNormalisee = normaliser(pageDemandee);
    var base = Number(config.base);
    if (!isFinite(base) || base < 0) base = 0;
    var penalite = Number(config.penalite);
    if (!isFinite(penalite) || penalite < 0) penalite = 1;
    var unite = config.unite !== undefined ? String(config.unite) : "pompes";
    var uniteSingulier = config.uniteSingulier !== undefined ? String(config.uniteSingulier) : "pompe";
    var formatNombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
    var cle = CLE_STOCKAGE + "-pedantix-" + jour + "-" + pageNormalisee;
    var essais = lireListe(cle).filter(function (e) {
      return typeof e === "string" && normaliser(e);
    });
    var trouve = false;
    var mots = [];
    var motsTitre = [];
    var titrePage = "";

    function titreTrouveAvec(propositions) {
      if (!titrePage || !motsTitre.length) return false;
      var proposes = {};
      propositions.forEach(function (proposition) {
        proposes[normaliser(proposition)] = true;
      });
      return proposes[normaliser(titrePage)] ||
        motsTitre.every(function (mot) { return proposes[mot]; });
    }
    var boutonReessayer = null;

    function quantite(nombre) {
      var mot = nombre === 1 ? uniteSingulier : unite;
      return formatNombre.format(nombre) + (mot ? " " + mot : "");
    }

    var aide = document.createElement("p");
    aide.className = "dino-aide";
    aide.textContent = "Propose un mot de l’extrait pour le révéler. Les conjugaisons courantes d’« avoir », « être », « aller », « faire » et des verbes réguliers en -er sont révélées ensemble. " +
      "Une orthographe proche colore l’emplacement en orange et y affiche ta proposition. Tu peux aussi proposer directement le titre de la page. " +
      "Tu pars avec " + quantite(base) + " ; chaque proposition ajoute " + quantite(penalite) + ".";

    var compteur = document.createElement("p");
    compteur.className = "pedantix-compteur";
    compteur.setAttribute("role", "status");

    var statutJeu = document.createElement("p");
    statutJeu.className = "pedantix-message";
    statutJeu.setAttribute("role", "status");

    var form = document.createElement("form");
    form.className = "pedantix-form";
    var champ = document.createElement("input");
    champ.type = "text";
    champ.id = "pedantix-saisie";
    champ.autocomplete = "off";
    champ.maxLength = 100;
    champ.setAttribute("aria-label", "Mot ou titre de la page à proposer");
    champ.placeholder = "Un mot ou le titre de la page";
    var bouton = document.createElement("button");
    bouton.type = "submit";
    bouton.textContent = "Proposer";
    form.appendChild(champ);
    form.appendChild(bouton);

    var listeEssais = document.createElement("ul");
    listeEssais.className = "pedantix-essais";
    var articleTitre = document.createElement("h3");
    articleTitre.className = "pedantix-article-titre";
    articleTitre.textContent = "Extrait Wikipédia";
    var article = document.createElement("div");
    article.className = "pedantix-article";
    article.setAttribute("role", "region");
    article.setAttribute("aria-label", "Extrait Wikipédia avec des mots masqués");
    article.hidden = true;
    var resultat = document.createElement("div");
    resultat.className = "pedantix-resultat";
    resultat.hidden = true;

    zone.appendChild(aide);
    zone.appendChild(compteur);
    zone.appendChild(statutJeu);
    zone.appendChild(form);
    zone.appendChild(listeEssais);
    zone.appendChild(articleTitre);
    zone.appendChild(article);
    zone.appendChild(resultat);

    function mettreAJourCompteur() {
      var nombre = base + essais.length * penalite;
      compteur.textContent = essais.length === 0
        ? "0 proposition : " + quantite(base) + " à faire."
        : essais.length + " proposition" + (essais.length > 1 ? "s" : "") +
          " : " + quantite(nombre) + " à faire.";
    }

    function mettreAJourArticle() {
      var proposes = {};
      essais.forEach(function (essai) {
        Object.keys(variantesMot(essai)).forEach(function (variante) { proposes[variante] = true; });
      });
      mots.forEach(function (mot) {
        var visible = trouve || proposes[mot.normalise];
        var proche = "";
        var meilleureDistance = Infinity;
        if (!visible) {
          essais.forEach(function (essai) {
            var proposition = normaliser(essai);
            var seuil = seuilProximite(proposition, mot.normalise);
            if (!seuil) return;
            var distance = distanceEdition(proposition, mot.normalise, seuil);
            if (distance > 0 && distance <= seuil && distance < meilleureDistance) {
              proche = essai;
              meilleureDistance = distance;
            }
          });
        }
        mot.element.textContent = proche || mot.texte;
        mot.element.classList.toggle("pedantix-mot--cache", !visible);
        mot.element.classList.toggle("pedantix-mot--proche", !visible && !!proche);
        mot.element.setAttribute(
          "aria-label",
          visible ? mot.texte : (proche ? "mot proche de " + proche : "mot masqué")
        );
      });
    }

    function mettreAJourEssais() {
      listeEssais.textContent = "";
      essais.forEach(function (essai, index) {
        var normalise = normaliser(essai);
        var variantes = variantesMot(essai);
        var occurrences = mots.filter(function (mot) { return !!variantes[mot.normalise]; }).length;
        var ligne = document.createElement("li");
        ligne.textContent = essai + " — " + (titreTrouveAvec(essais.slice(0, index + 1))
          ? "page trouvée"
          : occurrences
            ? occurrences + " occurrence" + (occurrences > 1 ? "s" : "") + " révélée" + (occurrences > 1 ? "s" : "")
            : "aucun mot révélé");
        listeEssais.appendChild(ligne);
      });
    }

    function afficherVictoire() {
      form.hidden = true;
      resultat.textContent = "";
      var message = document.createElement("p");
      message.className = "piece-enjeu piece-enjeu--final";
      message.textContent = "Bravo, tu as trouvé « " + titrePage + " » ! À faire : " +
        quantite(base + essais.length * penalite) + ".";
      var lien = document.createElement("a");
      lien.href = "https://fr.wikipedia.org/wiki/" + encodeURIComponent(titrePage.replace(/ /g, "_"));
      lien.target = "_blank";
      lien.rel = "noopener noreferrer";
      lien.textContent = "Voir la page sur Wikipédia";
      resultat.appendChild(message);
      resultat.appendChild(lien);
      resultat.hidden = false;
      articleTitre.textContent = titrePage;
    }

    function rendreExtrait(texte) {
      article.textContent = "";
      mots = [];
      var morceaux = texte.match(/[\p{L}\p{M}\p{N}]+(?:['’\-][\p{L}\p{M}\p{N}]+)*|[^\p{L}\p{M}\p{N}]+/gu) || [];
      morceaux.forEach(function (morceau) {
        if (/^[\p{L}\p{M}\p{N}]/u.test(morceau)) {
          var element = document.createElement("span");
          element.className = "pedantix-mot";
          article.appendChild(element);
          mots.push({ texte: morceau, normalise: normaliser(morceau), element: element });
        } else {
          article.appendChild(document.createTextNode(morceau));
        }
      });
      article.hidden = false;
      mettreAJourArticle();
      mettreAJourEssais();
      mettreAJourCompteur();
      if (trouve) afficherVictoire();
    }

    function chargerArticle() {
      if (!pageDemandee) {
        statutJeu.textContent = "Configure le titre de la page Wikipédia dans contenu.js avant de lancer ce jeu.";
        return;
      }
      statutJeu.textContent = "Chargement de l’extrait Wikipédia…";
      bouton.disabled = true;
      var url = "https://fr.wikipedia.org/w/api.php?" + new URLSearchParams({
        action: "query",
        prop: "extracts",
        explaintext: "1",
        exchars: "6000",
        titles: pageDemandee,
        format: "json",
        origin: "*"
      }).toString();
      fetch(url, { signal: controle.signal })
        .then(function (reponse) {
          if (!reponse.ok) throw new Error("réponse HTTP " + reponse.status);
          return reponse.json();
        })
        .then(function (donnees) {
          var pages = donnees.query && donnees.query.pages;
          var page = pages && pages[Object.keys(pages)[0]];
          if (!page || page.missing !== undefined) throw new Error("page introuvable");
          titrePage = page.title;
          var extrait = String(page.extract || "").trim();
          if (!extrait) throw new Error("aucun extrait disponible");
          var motsTitreVus = {};
          motsTitre = (titrePage.match(/[\p{L}\p{M}\p{N}]+(?:['’\-][\p{L}\p{M}\p{N}]+)*/gu) || [])
            .map(normaliser)
            .filter(function (mot) {
              if (!mot || motsTitreVus[mot]) return false;
              motsTitreVus[mot] = true;
              return true;
            });
          trouve = titreTrouveAvec(essais);
          statutJeu.textContent = "";
          bouton.disabled = false;
          if (boutonReessayer && boutonReessayer.parentNode) boutonReessayer.parentNode.removeChild(boutonReessayer);
          boutonReessayer = null;
          rendreExtrait(extrait);
          if (modeTest) {
            window.__pedantix = {
              page: titrePage,
              essais: function () { return essais.slice(); }
            };
          }
        })
        .catch(function (erreur) {
          if (controle.signal.aborted) return;
          statutJeu.textContent = "Impossible de charger cette page Wikipédia (" + erreur.message +
            "). Vérifie le titre et ta connexion, puis réessaie.";
          bouton.disabled = false;
          if (!boutonReessayer) {
            boutonReessayer = document.createElement("button");
            boutonReessayer.type = "button";
            boutonReessayer.className = "pedantix-reessayer";
            boutonReessayer.textContent = "Réessayer";
            boutonReessayer.addEventListener("click", chargerArticle);
            form.appendChild(boutonReessayer);
          }
        });
    }

    form.addEventListener("submit", function (evenement) {
      evenement.preventDefault();
      if (trouve) return;
      if (!titrePage) {
        statutJeu.textContent = "Attends le chargement de l’extrait avant de proposer un mot.";
        return;
      }
      var proposition = champ.value.trim();
      var normalisee = normaliser(proposition);
      if (!normalisee) {
        statutJeu.textContent = "Écris un mot ou un titre avant de proposer.";
        champ.focus();
        return;
      }
      if (essais.some(function (e) { return normaliser(e) === normalisee; })) {
        statutJeu.textContent = "Tu as déjà proposé ce mot.";
        champ.select();
        return;
      }
      essais.push(proposition);
      ecrireListe(cle, essais);
      trouve = titreTrouveAvec(essais);
      champ.value = "";
      statutJeu.textContent = "";
      mettreAJourArticle();
      mettreAJourEssais();
      mettreAJourCompteur();
      if (trouve) afficherVictoire();
      champ.focus();
    });

    mettreAJourCompteur();
    var controle = new AbortController();
    pedantixEnCours = function () { controle.abort(); };
    chargerArticle();

    if (modeTest) {
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre Pedantix à zéro (mode test)";
      remise.addEventListener("click", function () {
        controle.abort();
        try { localStorage.removeItem(cle); } catch (e) { /* stockage indisponible */ }
        afficherPedantix(jour, contenu);
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Mini-jeu du sudoku ----------
     Une grille de sudoku à remplir : chaque ligne, chaque colonne et chaque carré de 3×3 doivent
     contenir une seule fois les chiffres de 1 à 9. Chaque chiffre posé est vérifié tout de suite :
     un mauvais chiffre apparaît en rouge et compte comme une erreur (qui ajoute une pénalité). Les
     bons chiffres sont verrouillés. Quand la grille est complète, la pénalité totale s’affiche.
     Réglé dans contenu.js (champ « sudoku » d’un jour) : grille, base, penalite, unite,
     uniteSingulier. La grille doit avoir UNE SEULE solution. La partie est gardée dans le navigateur :
     fermer la fenêtre ou recharger la page ne remet pas les erreurs à zéro. */
  function afficherSudoku(jour, contenu) {
    var zone = document.getElementById("fiche-sudoku");
    zone.textContent = "";
    if (sudokuEnCours) sudokuEnCours();
    sudokuEnCours = null;
    var config = contenu.sudoku;
    zone.hidden = !config;
    if (!config) return;

    function messageErreur(texte) {
      var p = document.createElement("p");
      p.className = "dino-aide";
      p.textContent = texte;
      zone.appendChild(p);
    }

    /* --- la grille de départ : 9 lignes de 9 caractères (chiffres, « . » ou « 0 » pour une case vide) --- */
    var source = Array.isArray(config.grille) ? config.grille.join("") : String(config.grille || "");
    var caracteres = source.replace(/[\s|,;]/g, "").split("");
    if (caracteres.length !== 81) {
      messageErreur("La grille du sudoku doit contenir 81 cases (9 lignes de 9). Il y en a " + caracteres.length + ".");
      return;
    }
    var depart = caracteres.map(function (c) { return /[1-9]/.test(c) ? Number(c) : 0; });
    var signature = (function () { // sert à ignorer une ancienne partie si la grille est changée
      var h = 5381;
      for (var k = 0; k < 81; k++) h = ((h << 5) + h + depart[k]) | 0;
      return h >>> 0;
    })();

    /* --- le solveur : trouve la solution (et vérifie qu’elle est unique) --- */
    function resoudre(grille) {
      var cases = grille.slice();
      var lignes = [], colonnes = [], carres = [], i;
      for (i = 0; i < 9; i++) { lignes[i] = 0; colonnes[i] = 0; carres[i] = 0; }
      function carre(idx) { return Math.floor(idx / 27) * 3 + Math.floor((idx % 9) / 3); }
      for (i = 0; i < 81; i++) {
        if (!cases[i]) continue;
        var bit = 1 << cases[i];
        var r = Math.floor(i / 9), c = i % 9, q = carre(i);
        if ((lignes[r] & bit) || (colonnes[c] & bit) || (carres[q] & bit)) return { solution: null, nb: 0 };
        lignes[r] |= bit; colonnes[c] |= bit; carres[q] |= bit;
      }
      var nb = 0, solution = null;
      function chercher() {
        if (nb >= 2) return;
        var meilleure = -1, meilleursCandidats = 0, minimum = 10;
        for (var j = 0; j < 81; j++) {
          if (cases[j]) continue;
          var candidats = ~(lignes[Math.floor(j / 9)] | colonnes[j % 9] | carres[carre(j)]) & 0x3FE;
          var compte = 0;
          for (var v = 1; v <= 9; v++) if (candidats & (1 << v)) compte++;
          if (compte === 0) return;
          if (compte < minimum) { minimum = compte; meilleure = j; meilleursCandidats = candidats; }
        }
        if (meilleure < 0) {
          nb++;
          if (nb === 1) solution = cases.slice();
          return;
        }
        var rr = Math.floor(meilleure / 9), cc = meilleure % 9, qq = carre(meilleure);
        for (var w = 1; w <= 9; w++) {
          if (!(meilleursCandidats & (1 << w))) continue;
          var b = 1 << w;
          cases[meilleure] = w; lignes[rr] |= b; colonnes[cc] |= b; carres[qq] |= b;
          chercher();
          cases[meilleure] = 0; lignes[rr] &= ~b; colonnes[cc] &= ~b; carres[qq] &= ~b;
        }
      }
      chercher();
      return { solution: solution, nb: nb };
    }

    var resolution = resoudre(depart);
    if (!resolution.solution) {
      messageErreur("Cette grille de sudoku n’a pas de solution : vérifie les chiffres dans contenu.js.");
      return;
    }
    var solution = resolution.solution;
    var solutionUnique = resolution.nb === 1;
    if (!solutionUnique && window.console) console.warn("Sudoku du jour " + jour + " : la grille a plusieurs solutions, les « erreurs » sont comptées par rapport à l’une d’elles.");

    /* --- réglages --- */
    var base = Number(config.base);
    if (!(base >= 0)) base = 10;
    var penalite = Number(config.penalite);
    if (!(penalite >= 0)) penalite = 5;
    var unite = config.unite !== undefined ? String(config.unite) : "pompes";
    var uniteSingulier = config.uniteSingulier !== undefined
      ? String(config.uniteSingulier)
      : (config.unite === undefined ? "pompe" : unite);
    var cle = CLE_STOCKAGE + "-sudoku-" + jour;

    var formatNombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
    function quantite(nb) {
      var mot = nb === 1 ? uniteSingulier : unite;
      return formatNombre.format(nb) + (mot ? " " + mot : "");
    }
    function pluriel(nb, mot) { return nb + " " + mot + (nb > 1 ? "s" : ""); }

    /* --- l’état de la partie --- */
    var valeurs = depart.slice();   // chiffres affichés (indices + chiffres du joueur, justes ou faux)
    var notes = [];                 // petites notes au crayon : une case = un « masque » de bits (bit n = chiffre n)
    var erreurs = 0;
    var i;
    for (i = 0; i < 81; i++) notes[i] = 0;

    var enregistre = lireListe(cle);
    var valide = enregistre.length === 2 + 81 + 81 && enregistre.every(function (x) { return Number.isInteger(x) && x >= 0; }) &&
      enregistre[0] === signature && enregistre[1] < 10000;
    if (valide) {
      erreurs = enregistre[1];
      for (i = 0; i < 81; i++) {
        var v = enregistre[2 + i], masque = enregistre[2 + 81 + i];
        if (!depart[i] && v <= 9) valeurs[i] = v;
        if (!depart[i] && !valeurs[i] && masque < 1024) notes[i] = masque & 0x3FE;
      }
    }

    function fixe(idx) { return depart[idx] !== 0; }
    function juste(idx) { return valeurs[idx] !== 0 && valeurs[idx] === solution[idx]; }
    function faux(idx) { return valeurs[idx] !== 0 && valeurs[idx] !== solution[idx]; }
    function verrouillee(idx) { return fixe(idx) || juste(idx); }
    function fini() {
      for (var k = 0; k < 81; k++) if (valeurs[k] !== solution[k]) return false;
      return true;
    }
    function memeLigne(a, b) { return Math.floor(a / 9) === Math.floor(b / 9); }
    function memeColonne(a, b) { return a % 9 === b % 9; }
    function memeCarre(a, b) {
      return Math.floor(a / 27) === Math.floor(b / 27) && Math.floor((a % 9) / 3) === Math.floor((b % 9) / 3);
    }
    function voisines(a, b) { return a !== b && (memeLigne(a, b) || memeColonne(a, b) || memeCarre(a, b)); }
    function premiereAJouer() {
      for (var k = 0; k < 81; k++) if (!verrouillee(k)) return k;
      return -1;
    }

    var selection = premiereAJouer();
    var modeNotes = false;
    var termine = fini();
    var total = function () { return base + erreurs * penalite; };

    function sauvegarder() {
      var liste = [signature, erreurs];
      var k;
      for (k = 0; k < 81; k++) liste.push(fixe(k) ? 0 : valeurs[k]);
      for (k = 0; k < 81; k++) liste.push(fixe(k) ? 0 : notes[k]);
      ecrireListe(cle, liste); // enregistré tout de suite : fermer la fenêtre ou recharger ne remet pas les erreurs à zéro
    }

    /* --- éléments de la fenêtre --- */
    var aide = document.createElement("p");
    aide.className = "dino-aide";
    aide.textContent = "Touche une case, puis un chiffre. Chaque erreur ajoute " + quantite(penalite) + " (tu pars avec " + quantite(base) + ").";

    var compteur = document.createElement("p");
    compteur.className = "sdk-compteur";

    var plateau = document.createElement("div");
    plateau.className = "sdk-plateau";
    plateau.setAttribute("role", "grid");
    plateau.setAttribute("aria-label", "Grille de sudoku");

    var message = document.createElement("p");
    message.className = "sdk-message";
    message.setAttribute("role", "status");

    var chiffres = document.createElement("div");
    chiffres.className = "sdk-chiffres";
    var outils = document.createElement("div");
    outils.className = "sdk-outils";

    var resultat = document.createElement("div");
    resultat.className = "sdk-resultat";
    resultat.hidden = true;

    var annonce = document.createElement("p"); // lu par les lecteurs d’écran seulement
    annonce.className = "sdk-sr";
    annonce.setAttribute("role", "status");

    /* --- les 81 cases --- */
    var boutonsCases = [];
    for (i = 0; i < 81; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "sdk-case";
      b.dataset.i = i;
      b.setAttribute("role", "gridcell");
      var colonne = i % 9, ligne = Math.floor(i / 9);
      b._base = "sdk-case" + (colonne % 3 === 2 && colonne < 8 ? " sdk-b-droite" : "") + (ligne % 3 === 2 && ligne < 8 ? " sdk-b-bas" : "");
      var chiffre = document.createElement("span");
      chiffre.className = "sdk-val";
      b.appendChild(chiffre);
      b._chiffre = chiffre;
      b._notes = null;       // la grille des notes n’est créée que si on en a besoin
      b._classe = "";
      b._signature = "";
      plateau.appendChild(b);
      boutonsCases.push(b);
    }

    function creerNotes(bouton) {
      var conteneur = document.createElement("span");
      conteneur.className = "sdk-notes";
      conteneur.setAttribute("aria-hidden", "true");
      bouton._petits = [];
      for (var n = 1; n <= 9; n++) {
        var s = document.createElement("span");
        conteneur.appendChild(s);
        bouton._petits[n] = s;
      }
      bouton.appendChild(conteneur);
      bouton._notes = conteneur;
    }

    function rafraichir() {
      var valSel = selection >= 0 ? valeurs[selection] : 0;
      for (var k = 0; k < 81; k++) {
        var bouton = boutonsCases[k];
        var classe = bouton._base;
        if (fixe(k)) classe += " sdk-fixe"; else if (juste(k)) classe += " sdk-joueur"; else if (faux(k)) classe += " sdk-faux";
        if (selection >= 0 && !termine) {
          if (k === selection) classe += " sdk-sel";
          else {
            if (voisines(selection, k)) classe += " sdk-pair";
            if (valSel && valeurs[k] === valSel) classe += " sdk-meme";
          }
        }
        if (classe !== bouton._classe) { bouton.className = classe; bouton._classe = classe; }

        var signatureCase = valeurs[k] + "|" + notes[k] + "|" + (faux(k) ? "f" : "");
        if (signatureCase !== bouton._signature) {
          bouton._signature = signatureCase;
          bouton._chiffre.textContent = valeurs[k] ? valeurs[k] : "";
          if (notes[k] && !valeurs[k]) {
            if (!bouton._notes) creerNotes(bouton);
            for (var n = 1; n <= 9; n++) bouton._petits[n].textContent = notes[k] & (1 << n) ? n : "";
            bouton._notes.hidden = false;
          } else if (bouton._notes) {
            bouton._notes.hidden = true;
          }
          var position = "Ligne " + (Math.floor(k / 9) + 1) + ", colonne " + (k % 9 + 1) + " : ";
          var etat = valeurs[k] ? valeurs[k] + (faux(k) ? ", faux" : "") : "vide";
          if (!valeurs[k] && notes[k]) {
            var liste = [];
            for (var m = 1; m <= 9; m++) if (notes[k] & (1 << m)) liste.push(m);
            etat = "vide, notes " + liste.join(" ");
          }
          bouton.setAttribute("aria-label", position + etat);
        }
      }
      majChiffres();
    }

    /* --- le pavé de chiffres --- */
    var boutonsChiffres = [];
    for (var d = 1; d <= 9; d++) {
      (function (valeur) {
        var bc = document.createElement("button");
        bc.type = "button";
        bc.className = "sdk-chiffre";
        bc.textContent = valeur;
        bc.setAttribute("aria-label", "Chiffre " + valeur);
        bc.addEventListener("click", function () { bc.blur(); mettre(valeur); });
        chiffres.appendChild(bc);
        boutonsChiffres[valeur] = bc;
      })(d);
    }

    function majChiffres() { // un chiffre dont les 9 exemplaires sont placés est grisé
      for (var v = 1; v <= 9; v++) {
        var compte = 0;
        for (var k = 0; k < 81; k++) if (valeurs[k] === v && solution[k] === v) compte++;
        boutonsChiffres[v].disabled = compte >= 9;
      }
    }

    var boutonNotes = document.createElement("button");
    boutonNotes.type = "button";
    boutonNotes.className = "sdk-outil";
    boutonNotes.setAttribute("aria-pressed", "false");
    var boutonEffacer = document.createElement("button");
    boutonEffacer.type = "button";
    boutonEffacer.className = "sdk-outil";
    boutonEffacer.textContent = "⌫ Effacer";
    outils.appendChild(boutonNotes);
    outils.appendChild(boutonEffacer);

    function majOutils() {
      boutonNotes.textContent = "✎ Notes : " + (modeNotes ? "oui" : "non");
      boutonNotes.setAttribute("aria-pressed", modeNotes ? "true" : "false");
    }

    /* --- actions --- */
    function dire(texte) { message.textContent = texte || ""; }

    function majCompteur() {
      compteur.hidden = termine;
      compteur.textContent = erreurs === 0
        ? "Aucune erreur pour l’instant : " + quantite(base) + " à faire."
        : pluriel(erreurs, "erreur") + " : " + quantite(total()) + " à faire pour l’instant.";
    }

    function selectionner(idx) {
      if (termine || idx < 0 || idx > 80) return;
      selection = idx;
      dire("");
      rafraichir();
    }

    function deplacer(dLigne, dColonne) {
      if (termine) return;
      if (selection < 0) { selectionner(0); return; }
      var ligne = Math.min(8, Math.max(0, Math.floor(selection / 9) + dLigne));
      var colonne = Math.min(8, Math.max(0, selection % 9 + dColonne));
      selectionner(ligne * 9 + colonne);
    }

    function mettre(v) {
      if (termine || selection < 0) return;
      var idx = selection;
      if (verrouillee(idx)) { dire("Cette case est déjà remplie."); return; }
      if (modeNotes) {
        if (valeurs[idx]) { dire("Efface d’abord le chiffre de cette case pour y mettre des notes."); return; }
        notes[idx] ^= (1 << v);
        dire("");
        sauvegarder();
        rafraichir();
        return;
      }
      if (valeurs[idx] === v) return; // même mauvais chiffre : rien ne change
      valeurs[idx] = v;
      notes[idx] = 0;
      if (v === solution[idx]) {
        for (var k = 0; k < 81; k++) if (voisines(idx, k)) notes[k] &= ~(1 << v); // on retire ce chiffre des notes voisines
        dire("");
        annonce.textContent = "Bon chiffre.";
      } else {
        erreurs++;
        dire("Ce n’est pas le bon chiffre : + " + quantite(penalite) + ".");
        annonce.textContent = "Erreur. " + pluriel(erreurs, "erreur") + ".";
      }
      sauvegarder();
      majCompteur();
      if (fini()) { terminer(); } else { rafraichir(); }
    }

    function effacer() {
      if (termine || selection < 0) return;
      var idx = selection;
      if (verrouillee(idx)) { dire("Un chiffre juste ne s’efface pas."); return; }
      if (!valeurs[idx] && !notes[idx]) return;
      valeurs[idx] = 0;
      notes[idx] = 0;
      dire("");
      sauvegarder();
      rafraichir();
    }

    function basculerNotes() {
      modeNotes = !modeNotes;
      majOutils();
    }

    function afficherResultat() {
      resultat.textContent = "";
      var montant = document.createElement("p");
      montant.className = "piece-enjeu piece-enjeu--final";
      montant.textContent = "À faire : " + quantite(total());
      resultat.appendChild(montant);
      var details = document.createElement("ol");
      details.className = "de-historique";
      var l1 = document.createElement("li");
      l1.textContent = erreurs === 0 ? "Grille terminée sans la moindre erreur !" : "Grille terminée avec " + pluriel(erreurs, "erreur") + ".";
      details.appendChild(l1);
      if (erreurs) {
        var l2 = document.createElement("li");
        l2.textContent = "Calcul : " + formatNombre.format(base) + " + " + erreurs + " × " + formatNombre.format(penalite) + " = " + quantite(total());
        details.appendChild(l2);
      }
      resultat.appendChild(details);
      resultat.hidden = false;
      annonce.textContent = "Bravo, la grille est terminée ! À faire : " + quantite(total()) + ".";
    }

    function terminer() {
      termine = true;
      brancher(false);
      chiffres.hidden = true;
      outils.hidden = true;
      message.hidden = true;
      aide.hidden = true;
      majCompteur();
      rafraichir();
      afficherResultat();
    }

    /* --- commandes --- */
    plateau.addEventListener("click", function (evenement) {
      var cible = evenement.target.closest ? evenement.target.closest(".sdk-case") : null;
      if (cible) selectionner(Number(cible.dataset.i));
    });
    boutonNotes.addEventListener("click", function () { boutonNotes.blur(); basculerNotes(); });
    boutonEffacer.addEventListener("click", function () { boutonEffacer.blur(); effacer(); });

    var ecouteur = false;
    function surClavier(evenement) {
      if (termine || evenement.ctrlKey || evenement.metaKey || evenement.altKey) return;
      var touche = evenement.key;
      if (/^[1-9]$/.test(touche)) { evenement.preventDefault(); mettre(Number(touche)); }
      else if (touche === "Backspace" || touche === "Delete" || touche === "0") { evenement.preventDefault(); effacer(); }
      else if (touche === "ArrowUp") { evenement.preventDefault(); deplacer(-1, 0); }
      else if (touche === "ArrowDown") { evenement.preventDefault(); deplacer(1, 0); }
      else if (touche === "ArrowLeft") { evenement.preventDefault(); deplacer(0, -1); }
      else if (touche === "ArrowRight") { evenement.preventDefault(); deplacer(0, 1); }
      else if (touche === "n" || touche === "N") { evenement.preventDefault(); basculerNotes(); }
    }

    function brancher(oui) {
      if (oui && !ecouteur) document.addEventListener("keydown", surClavier);
      else if (!oui && ecouteur) document.removeEventListener("keydown", surClavier);
      ecouteur = oui;
    }

    /* --- mise en place --- */
    zone.appendChild(aide);
    zone.appendChild(compteur);
    zone.appendChild(plateau);
    zone.appendChild(message);
    zone.appendChild(chiffres);
    zone.appendChild(outils);
    zone.appendChild(annonce);
    zone.appendChild(resultat);

    majOutils();
    majCompteur();
    rafraichir();
    if (termine) {
      terminer();
    } else {
      brancher(true);
    }
    sudokuEnCours = function () { brancher(false); }; // la fenêtre se ferme : on retire l’écoute du clavier (la partie est déjà enregistrée)

    if (modeTest) {
      window.__sudoku = { // sert aux tests automatiques
        solution: solution, unique: solutionUnique,
        valeurs: function () { return valeurs.slice(); },
        erreurs: function () { return erreurs; }
      };
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre le sudoku à zéro (mode test)";
      remise.addEventListener("click", function () {
        brancher(false);
        try { localStorage.removeItem(cle); } catch (e) { /* stockage indisponible */ }
        afficherSudoku(jour, contenu);
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Mini-jeu : le problème d’échecs ----------
     Une position d’échecs, un mat forcé à trouver en N coups. Le joueur joue le camp qui a le trait
     (touche une pièce, puis sa case d’arrivée) ; l’ordinateur répond tout seul avec la meilleure défense.
     Chaque coup qui ne mène pas au mat forcé est refusé, remis en place, et ajoute une pénalité.
     Tout coup qui gagne autant (ou plus vite) est accepté : il n’y a pas qu’une seule solution « officielle ».
     Réglé dans contenu.js (champ « echecs » d’un jour) : fen, matEn, base, penalite, libelle.
     La partie est gardée dans le navigateur : fermer la fenêtre ou recharger la page ne remet ni la
     position ni les erreurs à zéro. */
  var Echecs = (function () {
    var CAVALIER = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    var ROI = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
    var DIAG = [[-1,-1],[-1,1],[1,-1],[1,1]];
    var DROIT = [[-1,0],[1,0],[0,-1],[0,1]];

    function couleur(p) { return p === "" ? "" : (p === p.toUpperCase() ? "w" : "b"); }
    function caseNom(i) { return "abcdefgh".charAt(i & 7) + (8 - (i >> 3)); }
    function caseIndex(nom) { return (8 - Number(nom.charAt(1))) * 8 + "abcdefgh".indexOf(nom.charAt(0)); }
    function autre(c) { return c === "w" ? "b" : "w"; }

    function depuisFEN(fen) {
      var parts = fen.trim().split(/\s+/);
      var b = [], i, c;
      parts[0].split("/").forEach(function (ligne) {
        for (i = 0; i < ligne.length; i++) {
          c = ligne.charAt(i);
          if (/[1-8]/.test(c)) { for (var k = 0; k < Number(c); k++) b.push(""); } else b.push(c);
        }
      });
      if (b.length !== 64 || b.indexOf("K") < 0 || b.indexOf("k") < 0) throw new Error("FEN invalide");
      return { b: b, t: parts[1] === "b" ? "b" : "w", c: parts[2] && parts[2] !== "-" ? parts[2] : "",
               ep: parts[3] && parts[3] !== "-" ? caseIndex(parts[3]) : -1 };
    }

    function attaquee(pos, cible, par) { // la case « cible » est-elle attaquée par la couleur « par » ?
      var b = pos.b, r = cible >> 3, f = cible & 7, k, d, rr, ff, p;
      var pion = par === "w" ? "P" : "p";
      var rp = par === "w" ? r + 1 : r - 1;
      if (rp >= 0 && rp < 8) {
        if (f > 0 && b[rp * 8 + f - 1] === pion) return true;
        if (f < 7 && b[rp * 8 + f + 1] === pion) return true;
      }
      var cav = par === "w" ? "N" : "n", roi = par === "w" ? "K" : "k";
      for (k = 0; k < 8; k++) {
        rr = r + CAVALIER[k][0]; ff = f + CAVALIER[k][1];
        if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 && b[rr * 8 + ff] === cav) return true;
        rr = r + ROI[k][0]; ff = f + ROI[k][1];
        if (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 && b[rr * 8 + ff] === roi) return true;
      }
      var fou = par === "w" ? "B" : "b", tour = par === "w" ? "R" : "r", dame = par === "w" ? "Q" : "q";
      for (d = 0; d < 4; d++) {
        rr = r + DIAG[d][0]; ff = f + DIAG[d][1];
        while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
          p = b[rr * 8 + ff];
          if (p) { if (p === fou || p === dame) return true; break; }
          rr += DIAG[d][0]; ff += DIAG[d][1];
        }
        rr = r + DROIT[d][0]; ff = f + DROIT[d][1];
        while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
          p = b[rr * 8 + ff];
          if (p) { if (p === tour || p === dame) return true; break; }
          rr += DROIT[d][0]; ff += DROIT[d][1];
        }
      }
      return false;
    }

    function roiDe(pos, coul) {
      var r = coul === "w" ? "K" : "k";
      for (var i = 0; i < 64; i++) if (pos.b[i] === r) return i;
      return -1;
    }
    function enEchec(pos, coul) {
      var c = coul || pos.t, k = roiDe(pos, c);
      return k >= 0 && attaquee(pos, k, autre(c));
    }

    function pseudo(pos) {
      var b = pos.b, t = pos.t, coups = [], i, p, r, f, k, rr, ff, d, cible, dir, depart, haut;
      function ajouter(de, a, promo, drap) { coups.push({ de: de, a: a, promo: promo || "", drap: drap || "" }); }
      function pionAvance(de, a) {
        var ra = a >> 3;
        if (ra === 0 || ra === 7) { ["q", "r", "b", "n"].forEach(function (x) { ajouter(de, a, x); }); }
        else ajouter(de, a);
      }
      for (i = 0; i < 64; i++) {
        p = b[i];
        if (!p || couleur(p) !== t) continue;
        r = i >> 3; f = i & 7;
        var type = p.toLowerCase();
        if (type === "p") {
          dir = t === "w" ? -1 : 1; depart = t === "w" ? 6 : 1;
          rr = r + dir;
          if (rr >= 0 && rr < 8 && !b[rr * 8 + f]) {
            pionAvance(i, rr * 8 + f);
            if (r === depart && !b[(r + 2 * dir) * 8 + f]) ajouter(i, (r + 2 * dir) * 8 + f, "", "double");
          }
          for (d = -1; d <= 1; d += 2) {
            ff = f + d;
            if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue;
            cible = rr * 8 + ff;
            if (b[cible] && couleur(b[cible]) !== t) pionAvance(i, cible);
            else if (cible === pos.ep && !b[cible]) ajouter(i, cible, "", "ep");
          }
        } else if (type === "n" || type === "k") {
          var tab = type === "n" ? CAVALIER : ROI;
          for (k = 0; k < 8; k++) {
            rr = r + tab[k][0]; ff = f + tab[k][1];
            if (rr < 0 || rr > 7 || ff < 0 || ff > 7) continue;
            cible = rr * 8 + ff;
            if (!b[cible] || couleur(b[cible]) !== t) ajouter(i, cible);
          }
          if (type === "k") {
            haut = t === "w" ? 7 : 0;
            if (i === haut * 8 + 4 && !attaquee(pos, i, autre(t))) {
              var pc = t === "w" ? "K" : "k", gc = t === "w" ? "Q" : "q", tr = t === "w" ? "R" : "r";
              if (pos.c.indexOf(pc) >= 0 && b[haut * 8 + 7] === tr && !b[haut * 8 + 5] && !b[haut * 8 + 6] &&
                  !attaquee(pos, haut * 8 + 5, autre(t)) && !attaquee(pos, haut * 8 + 6, autre(t))) ajouter(i, haut * 8 + 6, "", "petit");
              if (pos.c.indexOf(gc) >= 0 && b[haut * 8] === tr && !b[haut * 8 + 1] && !b[haut * 8 + 2] && !b[haut * 8 + 3] &&
                  !attaquee(pos, haut * 8 + 3, autre(t)) && !attaquee(pos, haut * 8 + 2, autre(t))) ajouter(i, haut * 8 + 2, "", "grand");
            }
          }
        } else {
          var dirs = type === "b" ? DIAG : (type === "r" ? DROIT : DIAG.concat(DROIT));
          for (d = 0; d < dirs.length; d++) {
            rr = r + dirs[d][0]; ff = f + dirs[d][1];
            while (rr >= 0 && rr < 8 && ff >= 0 && ff < 8) {
              cible = rr * 8 + ff;
              if (b[cible]) { if (couleur(b[cible]) !== t) ajouter(i, cible); break; }
              ajouter(i, cible);
              rr += dirs[d][0]; ff += dirs[d][1];
            }
          }
        }
      }
      return coups;
    }

    function jouerBrut(pos, m) {
      var b = pos.b.slice(), p = b[m.de], t = pos.t, c = pos.c, ep = -1;
      b[m.de] = "";
      if (m.drap === "ep") b[(m.de >> 3) * 8 + (m.a & 7)] = "";
      if (m.drap === "petit") { b[m.a - 1] = b[m.a + 1]; b[m.a + 1] = ""; }
      if (m.drap === "grand") { b[m.a + 1] = b[m.a - 2]; b[m.a - 2] = ""; }
      b[m.a] = m.promo ? (t === "w" ? m.promo.toUpperCase() : m.promo) : p;
      if (m.drap === "double") ep = (m.de + m.a) >> 1;
      if (c) {
        var rm = function (x) { c = c.replace(x, ""); };
        if (p === "K") { rm("K"); rm("Q"); } else if (p === "k") { rm("k"); rm("q"); }
        if (m.de === 63 || m.a === 63) rm("K");
        if (m.de === 56 || m.a === 56) rm("Q");
        if (m.de === 7 || m.a === 7) rm("k");
        if (m.de === 0 || m.a === 0) rm("q");
      }
      return { b: b, t: autre(t), c: c, ep: ep };
    }

    function coupsLegaux(pos) {
      var res = [], liste = pseudo(pos), t = pos.t;
      for (var i = 0; i < liste.length; i++) {
        var suite = jouerBrut(pos, liste[i]);
        if (!enEchec({ b: suite.b, t: t, c: "", ep: -1 }, t)) res.push(liste[i]);
      }
      return res;
    }

    function estMat(pos) { return enEchec(pos) && coupsLegaux(pos).length === 0; }

    function san(pos, m) { // notation algébrique : Cf3, exd5, O-O, Dh5+…  (lettres des pièces en français)
      var p = pos.b[m.de], type = p.toUpperCase(), s = "";
      var lettres = { K: "R", Q: "D", R: "T", B: "F", N: "C" };
      var capture = !!pos.b[m.a] || m.drap === "ep";
      if (m.drap === "petit") s = "O-O";
      else if (m.drap === "grand") s = "O-O-O";
      else {
        if (type !== "P") {
          s += lettres[type];
          var autres = coupsLegaux(pos).filter(function (x) { return x.a === m.a && x.de !== m.de && pos.b[x.de] === p; });
          if (autres.length) {
            var memeCol = autres.some(function (x) { return (x.de & 7) === (m.de & 7); });
            var memeLig = autres.some(function (x) { return (x.de >> 3) === (m.de >> 3); });
            if (!memeCol) s += caseNom(m.de).charAt(0); else if (!memeLig) s += caseNom(m.de).charAt(1); else s += caseNom(m.de);
          }
        } else if (capture) s += caseNom(m.de).charAt(0);
        if (capture) s += "x";
        s += caseNom(m.a);
        if (m.promo) s += "=" + lettres[m.promo.toUpperCase()];
      }
      var suite = jouerBrut(pos, m);
      if (enEchec(suite)) s += coupsLegaux(suite).length ? "+" : "#";
      return s;
    }

    /* Mat en 1 : seuls les coups qui donnent échec sont essayés (beaucoup plus rapide) */
    function matEn1(pos) {
      var liste = pseudo(pos), t = pos.t, adv = autre(t), i, s, kA;
      for (i = 0; i < liste.length; i++) {
        s = jouerBrut(pos, liste[i]);
        kA = roiDe(s, adv);
        if (kA < 0 || !attaquee(s, kA, t)) continue;
        if (enEchec({ b: s.b, t: t, c: "", ep: -1 }, t)) continue;
        if (coupsLegaux(s).length === 0) return true;
      }
      return false;
    }
    /* Le camp qui a le trait peut-il forcer le mat en « n » coups (ou moins) ? */
    function matEn(pos, n) {
      if (n < 1) return false;
      if (n === 1) return matEn1(pos);
      var coups = coupsLegaux(pos);
      for (var i = 0; i < coups.length; i++) if (matApres(pos, coups[i], n)) return true;
      return false;
    }
    /* Après le coup m, le mat est-il forcé en « n » coups (m compris) ? */
    function matApres(pos, m, n) {
      var s = jouerBrut(pos, m), rep = coupsLegaux(s), i;
      if (rep.length === 0) return enEchec(s);
      if (n <= 1) return false;
      for (i = 0; i < rep.length; i++) if (!matEn(jouerBrut(s, rep[i]), n - 1)) return false;
      return true;
    }
    /* La meilleure défense (celle qui retarde le plus le mat) après le coup m, avec n coups de mat annoncés */
    function meilleureDefense(pos, m, n) {
      var s = jouerBrut(pos, m), rep = coupsLegaux(s), i, cible, q;
      if (!rep.length) return null;
      rep.sort(function (x, y) { return (s.b[y.a] ? 1 : 0) - (s.b[x.a] ? 1 : 0); }); // les prises d’abord
      for (cible = n - 1; cible >= 1; cible--) {
        for (i = 0; i < rep.length; i++) {
          q = jouerBrut(s, rep[i]);
          if (cible === 1 || !matEn(q, cible - 1)) return rep[i];
        }
      }
      return rep[0];
    }

    return { depuisFEN: depuisFEN, coupsLegaux: coupsLegaux, jouer: jouerBrut, enEchec: enEchec, estMat: estMat,
             san: san, caseNom: caseNom, couleur: couleur, roiDe: roiDe, matEn: matEn, matApres: matApres,
             meilleureDefense: meilleureDefense };
  })();

  function afficherEchecs(jour, contenu) {
    var zone = document.getElementById("fiche-echecs");
    zone.textContent = "";
    if (echecsEnCours) echecsEnCours();
    echecsEnCours = null;
    var config = contenu.echecs;
    zone.hidden = !config;
    if (!config) return;

    function messageErreur(texte) {
      var p = document.createElement("p");
      p.className = "dino-aide";
      p.textContent = texte;
      zone.appendChild(p);
    }

    /* --- la position de départ --- */
    var depart;
    try { depart = Echecs.depuisFEN(String(config.fen || "")); }
    catch (e) { messageErreur("La position (FEN) du problème d’échecs est invalide : vérifie contenu.js."); return; }
    var nbCoups = Math.round(Number(config.matEn));
    if (!(nbCoups >= 1)) nbCoups = 3;
    if (nbCoups > 4) nbCoups = 4; // au-delà, le calcul serait trop long dans le navigateur
    var cote = depart.t;
    var nomCote = cote === "w" ? "blancs" : "noirs";
    if (Echecs.enEchec(depart, cote === "w" ? "b" : "w") || !Echecs.matEn(depart, nbCoups)) {
      messageErreur("Cette position n’a pas de mat forcé en " + nbCoups + " coups pour les " + nomCote + " : vérifie contenu.js.");
      return;
    }

    /* --- réglages --- */
    var base = Number(config.base);
    if (!(base >= 0)) base = 60;
    var penalite = Number(config.penalite);
    if (!(penalite >= 0)) penalite = 30;
    var libelle = config.libelle !== undefined ? String(config.libelle) : "de gainage";
    var cle = CLE_STOCKAGE + "-echecs-" + jour;
    var signature = (function () { // sert à ignorer une ancienne partie si la position est changée
      var h = 5381, texte = String(config.fen) + "|" + nbCoups;
      for (var k = 0; k < texte.length; k++) h = ((h << 5) + h + texte.charCodeAt(k)) | 0;
      return h >>> 0;
    })();

    function duree(secondes) {
      var s = Math.round(secondes), m = Math.floor(s / 60), r = s % 60;
      if (m === 0) return s + " s";
      return m + " min" + (r ? " " + (r < 10 ? "0" : "") + r + " s" : "");
    }
    function quantite(secondes) { return duree(secondes) + (libelle ? " " + libelle : ""); }
    function pluriel(nb, mot) { return nb + " " + mot + (nb > 1 ? "s" : ""); }

    /* --- l’état de la partie : la liste des coups joués, tous camps confondus --- */
    var PROMOS = ["", "q", "r", "b", "n"];
    function coder(m) { return m.de + m.a * 64 + PROMOS.indexOf(m.promo) * 4096; }
    function trouverCoup(p, code) {
      var de = code % 64, a = Math.floor(code / 64) % 64, promo = PROMOS[Math.floor(code / 4096)] || "";
      var liste = Echecs.coupsLegaux(p);
      for (var k = 0; k < liste.length; k++) if (liste[k].de === de && liste[k].a === a && liste[k].promo === promo) return liste[k];
      return null;
    }

    var pos = depart;
    var historique = [];    // coups (objets) joués depuis le départ
    var sanListe = [];      // leur notation
    var codes = [];         // leur codage (pour la sauvegarde)
    var erreurs = 0;
    var dernier = null;     // le dernier coup joué (pour le surligner)
    var selection = -1;
    var attente = false;    // vrai pendant que l’ordinateur répond
    var termine = false;
    var minuteur = null;
    var minuteurFaux = null;
    var fauxCases = [];

    function jouerCoup(m) {
      sanListe.push(Echecs.san(pos, m));
      codes.push(coder(m));
      historique.push(m);
      pos = Echecs.jouer(pos, m);
      dernier = m;
    }
    function coupsJoueurs() { // combien de coups le joueur a déjà joués
      return Math.ceil(historique.length / 2);
    }
    function restants() { return nbCoups - coupsJoueurs(); }

    function sauvegarder() {
      ecrireListe(cle, [signature, erreurs].concat(codes));
    }

    var enregistre = lireListe(cle);
    if (enregistre.length >= 2 && enregistre[0] === signature && Number.isInteger(enregistre[1]) && enregistre[1] >= 0 && enregistre[1] < 10000) {
      var rejouable = true;
      for (var i = 2; i < enregistre.length && rejouable; i++) {
        var code = enregistre[i], mm = Number.isInteger(code) && code >= 0 ? trouverCoup(pos, code) : null;
        if (!mm) { rejouable = false; break; }
        jouerCoup(mm);
      }
      if (rejouable) erreurs = enregistre[1];
      else { pos = depart; historique = []; sanListe = []; codes = []; dernier = null; erreurs = 0; }
    }
    termine = Echecs.estMat(pos);

    /* --- éléments de la fenêtre --- */
    var aide = document.createElement("p");
    aide.className = "dino-aide";

    var compteur = document.createElement("p");
    compteur.className = "sdk-compteur";

    var plateau = document.createElement("div");
    plateau.className = "ech-plateau";
    plateau.setAttribute("role", "grid");
    plateau.setAttribute("aria-label", "Échiquier");

    var message = document.createElement("p");
    message.className = "sdk-message";
    message.setAttribute("role", "status");

    var choixPromo = document.createElement("div");
    choixPromo.className = "ech-promo";
    choixPromo.hidden = true;

    var resultat = document.createElement("div");
    resultat.className = "sdk-resultat";
    resultat.hidden = true;

    var annonce = document.createElement("p");
    annonce.className = "sdk-sr";
    annonce.setAttribute("role", "status");

    /* --- les 64 cases (le joueur est toujours en bas) --- */
    var GLYPHES = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
    var NOMS = { k: "roi", q: "dame", r: "tour", b: "fou", n: "cavalier", p: "pion" };
    var boutons = [];
    var retourne = cote === "b";
    for (var v = 0; v < 64; v++) {
      var idx = retourne ? 63 - v : v;
      var bouton = document.createElement("button");
      bouton.type = "button";
      bouton.dataset.i = idx;
      bouton.setAttribute("role", "gridcell");
      var ligne = idx >> 3, colonne = idx & 7;
      bouton._base = "ech-case " + ((ligne + colonne) % 2 === 0 ? "ech-claire" : "ech-sombre");
      if (v >= 56) bouton.dataset.col = "abcdefgh".charAt(colonne);
      if (v % 8 === 0) bouton.dataset.lig = String(8 - ligne);
      var piece = document.createElement("span");
      piece.className = "ech-piece";
      bouton.appendChild(piece);
      bouton._piece = piece;
      bouton._classe = "";
      bouton._signature = "";
      plateau.appendChild(bouton);
      boutons[idx] = bouton;
    }

    function coupsDepuis(idx) {
      return Echecs.coupsLegaux(pos).filter(function (m) { return m.de === idx; });
    }

    function rafraichir() {
      var legaux = (!termine && !attente && selection >= 0) ? coupsDepuis(selection) : [];
      var cibles = {};
      legaux.forEach(function (m) { cibles[m.a] = true; });
      var roiEnEchec = Echecs.enEchec(pos) ? Echecs.roiDe(pos, pos.t) : -1;
      for (var k = 0; k < 64; k++) {
        var b = boutons[k], p = pos.b[k];
        var classe = b._base;
        if (dernier && (k === dernier.de || k === dernier.a)) classe += " ech-dernier";
        if (k === selection && !termine) classe += " ech-sel";
        if (cibles[k]) classe += p ? " ech-cible-prise" : " ech-cible";
        if (k === roiEnEchec) classe += " ech-echec";
        if (fauxCases.indexOf(k) !== -1) classe += " ech-faux";
        if (classe !== b._classe) { b.className = classe; b._classe = classe; }
        var sig = p + "|" + (k === roiEnEchec ? "e" : "");
        if (sig !== b._signature) {
          b._signature = sig;
          b._piece.textContent = p ? GLYPHES[p.toLowerCase()] + "\uFE0E" : "";
          b._piece.className = "ech-piece" + (p ? (Echecs.couleur(p) === "w" ? " ech-blanc" : " ech-noir") : "");
          var nom = Echecs.caseNom(k);
          b.setAttribute("aria-label", nom + " : " + (p ? NOMS[p.toLowerCase()] + (Echecs.couleur(p) === "w" ? " blanc" : " noir") : "vide"));
        }
      }
    }

    function dire(texte) { message.textContent = texte || ""; }

    function majCompteur() {
      compteur.hidden = termine;
      var enCours = restants();
      var texte = erreurs === 0
        ? "Aucune erreur pour l’instant : " + quantite(base) + " à faire."
        : pluriel(erreurs, "erreur") + " : " + quantite(base + erreurs * penalite) + " à faire pour l’instant.";
      compteur.textContent = texte;
    }

    function afficherResultat() {
      var total = base + erreurs * penalite;
      resultat.textContent = "";
      var montant = document.createElement("p");
      montant.className = "piece-enjeu piece-enjeu--final";
      montant.textContent = "À faire : " + quantite(total);
      resultat.appendChild(montant);
      var details = document.createElement("ol");
      details.className = "de-historique";
      var l1 = document.createElement("li");
      l1.textContent = erreurs === 0 ? "Mat trouvé sans la moindre erreur !" : "Mat trouvé avec " + pluriel(erreurs, "erreur") + ".";
      details.appendChild(l1);
      if (erreurs) {
        var l2 = document.createElement("li");
        l2.textContent = "Calcul : " + base + " s + " + erreurs + " × " + penalite + " s = " + total + " s (" + duree(total) + ").";
        details.appendChild(l2);
      }
      var l3 = document.createElement("li");
      var partie = [], num = 1, trait = cote;
      for (var q = 0; q < sanListe.length; q++) {
        if (trait === "w") partie.push(num + ". " + sanListe[q]);
        else { partie.push((q === 0 ? num + "… " : "") + sanListe[q]); num++; }
        trait = trait === "w" ? "b" : "w";
      }
      partie = partie.join(" ");
      l3.textContent = "La partie : " + partie;
      details.appendChild(l3);
      resultat.appendChild(details);
      resultat.hidden = false;
      annonce.textContent = "Échec et mat ! À faire : " + quantite(total) + ".";
    }

    function terminer() {
      termine = true;
      attente = false;
      selection = -1;
      choixPromo.hidden = true;
      message.hidden = true;
      aide.hidden = true;
      majCompteur();
      rafraichir();
      afficherResultat();
    }

    function repondreOrdinateur() { // l’ordinateur joue la meilleure défense
      attente = false;
      if (termine) return;
      var dernierJoue = historique[historique.length - 1];
      var avant = historique.length >= 1 ? positionAvant(historique.length - 1) : depart;
      var rep = Echecs.meilleureDefense(avant, dernierJoue, restants() + 1);
      if (!rep) { return; }
      jouerCoup(rep);
      sauvegarder();
      if (Echecs.estMat(pos)) { terminer(); return; }
      majCompteur();
      rafraichir();
    }

    function positionAvant(nb) { // la position après les nb premiers coups
      var p = depart;
      for (var k = 0; k < nb; k++) p = Echecs.jouer(p, historique[k]);
      return p;
    }

    function planifierReponse(delai) {
      attente = true;
      rafraichir();
      minuteur = setTimeout(function () { minuteur = null; repondreOrdinateur(); }, delai);
    }

    function coupFaux(m) {
      erreurs++;
      sauvegarder();
      majCompteur();
      selection = -1;
      fauxCases = [m.de, m.a];
      dire("Ce n’est pas le bon coup : + " + quantite(penalite) + ".");
      annonce.textContent = "Mauvais coup. " + pluriel(erreurs, "erreur") + ".";
      plateau.classList.remove("ech-secoue");
      void plateau.offsetWidth; // relance l’animation
      plateau.classList.add("ech-secoue");
      rafraichir();
      if (minuteurFaux) clearTimeout(minuteurFaux);
      minuteurFaux = setTimeout(function () { minuteurFaux = null; fauxCases = []; rafraichir(); }, 900);
    }

    function tenter(m) {
      if (termine || attente) return;
      choixPromo.hidden = true;
      var k = restants();
      if (!Echecs.matApres(pos, m, k)) { coupFaux(m); return; }
      dire("");
      selection = -1;
      jouerCoup(m);
      sauvegarder();
      if (Echecs.estMat(pos)) { terminer(); return; }
      majCompteur();
      planifierReponse(550);
    }

    function cliquer(idx) {
      if (termine || attente) return;
      var p = pos.b[idx];
      var legaux = selection >= 0 ? coupsDepuis(selection).filter(function (m) { return m.a === idx; }) : [];
      if (legaux.length) {
        if (legaux.length > 1) { // promotion : on demande la pièce
          proposerPromotion(legaux);
          return;
        }
        tenter(legaux[0]);
        return;
      }
      choixPromo.hidden = true;
      if (p && Echecs.couleur(p) === pos.t) { selection = idx === selection ? -1 : idx; dire(""); }
      else selection = -1;
      rafraichir();
    }

    function proposerPromotion(legaux) {
      choixPromo.textContent = "";
      var titre = document.createElement("span");
      titre.textContent = "Promouvoir en :";
      choixPromo.appendChild(titre);
      var noms = { q: "Dame", r: "Tour", b: "Fou", n: "Cavalier" };
      legaux.forEach(function (m) {
        var bp = document.createElement("button");
        bp.type = "button";
        bp.className = "sdk-outil";
        bp.textContent = noms[m.promo];
        bp.addEventListener("click", function () { bp.blur(); tenter(m); });
        choixPromo.appendChild(bp);
      });
      choixPromo.hidden = false;
    }

    plateau.addEventListener("click", function (evenement) {
      var cible = evenement.target.closest ? evenement.target.closest(".ech-case") : null;
      if (cible) cliquer(Number(cible.dataset.i));
    });

    /* --- mise en place --- */
    zone.appendChild(aide);
    zone.appendChild(compteur);
    zone.appendChild(plateau);
    zone.appendChild(message);
    zone.appendChild(choixPromo);
    zone.appendChild(annonce);
    zone.appendChild(resultat);

    majCompteur();
    rafraichir();
    if (termine) terminer();
    else if (pos.t !== cote) planifierReponse(300); // une partie reprise juste après le coup du joueur

    echecsEnCours = function () { // la fenêtre se ferme : on coupe les minuteurs (la partie est déjà enregistrée)
      if (minuteur) { clearTimeout(minuteur); minuteur = null; }
      if (minuteurFaux) { clearTimeout(minuteurFaux); minuteurFaux = null; }
    };

    if (modeTest) {
      window.__echecs = { // sert aux tests automatiques
        erreurs: function () { return erreurs; },
        coups: function () { return sanListe.slice(); },
        termine: function () { return termine; }
      };
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre les échecs à zéro (mode test)";
      remise.addEventListener("click", function () {
        echecsEnCours();
        try { localStorage.removeItem(cle); } catch (e) { /* stockage indisponible */ }
        afficherEchecs(jour, contenu);
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Mini-jeu du géoguesseur (100 % gratuit, sans clé) ----------
     Le joueur est déposé dans une photo de rue Panoramax (le « Street View » libre, sans carte affichée).
     Il peut passer d’une photo à l’autre avec les flèches, tourner la vue et zoomer, puis il pose un repère
     sur une carte du monde OpenStreetMap (Leaflet) pour dire où il pense être. Il a un temps limité
     (5 minutes par défaut). L’écart, en kilomètres, entre son repère et le vrai lieu ajoute des secondes
     d’exercice (1 s par km par défaut).
     Réglé dans contenu.js (champ « geo » d’un jour) : picture, lat/lng, temps, base, secondesParKm, etc.
     Le chrono part au clic sur « Commencer » et continue même si on ferme la fenêtre : l’heure de départ est
     gardée dans le navigateur. À la fin du temps, le dernier repère posé est validé automatiquement. */
  var GEO_LEAFLET = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet";
  var GEO_PANORAMAX = "https://cdn.jsdelivr.net/npm/@panoramax/web-viewer@4.3.1/build/";
  var geoOutils = null;       // le chargement de Leaflet et de la visionneuse Panoramax (une seule fois)

  function chargerScript(url) {
    return new Promise(function (resolve, reject) {
      var balise = document.createElement("script");
      balise.src = url;
      balise.async = true;
      balise.onload = function () { resolve(); };
      balise.onerror = function () { reject(new Error(url)); };
      document.head.appendChild(balise);
    });
  }
  function chargerStyle(url) {
    var lien = document.createElement("link");
    lien.rel = "stylesheet";
    lien.href = url;
    document.head.appendChild(lien);
  }
  function chargerOutilsGeo() {
    if (geoOutils) return geoOutils;
    var attente = function (ms) { return new Promise(function (_, rejeter) { setTimeout(function () { rejeter(new Error("délai")); }, ms); }); };
    geoOutils = Promise.resolve()
      .then(function () {
        if (window.L && window.L.map) return;
        chargerStyle(GEO_LEAFLET + ".min.css");
        return chargerScript(GEO_LEAFLET + ".min.js");
      })
      .then(function () {
        if (window.customElements.get("pnx-photo-viewer")) return;
        chargerStyle(GEO_PANORAMAX + "photoviewer.css");
        return chargerScript(GEO_PANORAMAX + "photoviewer.js").catch(function () { // version complète en secours
          chargerStyle(GEO_PANORAMAX + "index.css");
          return chargerScript(GEO_PANORAMAX + "index.js");
        });
      })
      .then(function () {
        return Promise.race([window.customElements.whenDefined("pnx-photo-viewer"), attente(15000)]);
      });
    geoOutils.catch(function () { geoOutils = null; }); // on pourra réessayer
    return geoOutils;
  }

  function distanceKm(lat1, lng1, lat2, lng2) { // distance « à vol d’oiseau » (formule de haversine)
    var rad = Math.PI / 180, dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
    var a = Math.pow(Math.sin(dLat / 2), 2) +
      Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.pow(Math.sin(dLng / 2), 2);
    return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function afficherGeo(jour, contenu) {
    var zone = document.getElementById("fiche-geo");
    zone.textContent = "";
    if (geoEnCours) geoEnCours();
    geoEnCours = null;
    var config = contenu.geo;
    zone.hidden = !config;
    if (!config) return;

    function messageErreur(texte) {
      var p = document.createElement("p");
      p.className = "dino-aide";
      p.textContent = texte;
      zone.appendChild(p);
    }

    /* --- réglages --- */
    var photo = String(config.picture || "").trim();
    if (!photo) {
      messageErreur("Il manque l’identifiant de la photo Panoramax : renseigne picture dans le champ geo de contenu.js.");
      return;
    }
    var sequence = String(config.sequence || "").trim();
    var endpoint = String(config.endpoint || "https://api.panoramax.xyz/api").replace(/\/+$/, "");
    var coords = null; // le vrai lieu : donné dans contenu.js (lat, lng) ou lu sur Panoramax
    if (config.lat !== undefined && config.lng !== undefined) {
      var lat0 = Number(config.lat), lng0 = Number(config.lng);
      if (!isFinite(lat0) || !isFinite(lng0) || Math.abs(lat0) > 90 || Math.abs(lng0) > 180) {
        messageErreur("Les coordonnées du géoguesseur sont invalides : vérifie lat et lng dans contenu.js.");
        return;
      }
      coords = { lat: lat0, lng: lng0 };
    }
    var tempsMax = Number(config.temps);
    if (!(tempsMax > 0)) tempsMax = 300;
    var base = Number(config.base);
    if (!(base >= 0)) base = 0;
    var secondesParKm = Number(config.secondesParKm);
    if (!(secondesParKm >= 0)) secondesParKm = 1;
    var kmSansReponse = Number(config.kmSansReponse);
    if (!(kmSansReponse >= 0)) kmSansReponse = 1000;
    var libelle = config.libelle !== undefined ? String(config.libelle) : "de jumping jacks";
    var nomLieu = config.lieu ? String(config.lieu) : "";
    var cle = CLE_STOCKAGE + "-geo-" + jour;
    var signature = (function () { // sert à ignorer une ancienne partie si la photo est changée
      var h = 5381, texte = photo + "|" + (coords ? coords.lat + "," + coords.lng : "");
      for (var k = 0; k < texte.length; k++) h = ((h << 5) + h + texte.charCodeAt(k)) | 0;
      return h >>> 0;
    })();

    var formatKm = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
    function duree(secondes) {
      var s = Math.round(secondes), m = Math.floor(s / 60), r = s % 60;
      if (m === 0) return s + " s";
      return m + " min" + (r ? " " + (r < 10 ? "0" : "") + r + " s" : "");
    }
    function quantite(secondes) { return duree(secondes) + (libelle ? " " + libelle : ""); }
    function horloge(secondes) {
      var s = Math.max(0, Math.ceil(secondes)), m = Math.floor(s / 60), r = s % 60;
      return m + ":" + (r < 10 ? "0" : "") + r;
    }

    /* --- l’état de la partie, gardé dans le navigateur --- */
    var debut = 0;        // heure de départ (0 = pas commencé)
    var devineLat = null, devineLng = null;
    var fini = false;
    var km = 0;
    var enregistre = lireListe(cle);
    if (enregistre.length === 6 && enregistre[0] === signature && Number.isFinite(enregistre[1]) && enregistre[1] >= 0) {
      debut = enregistre[1];
      if (Number.isFinite(enregistre[2]) && Number.isFinite(enregistre[3])) { devineLat = enregistre[2]; devineLng = enregistre[3]; }
      fini = enregistre[4] === 1;
      km = Number.isFinite(enregistre[5]) && enregistre[5] >= 0 ? enregistre[5] : 0;
    }
    function sauvegarder() {
      ecrireListe(cle, [signature, debut, devineLat, devineLng, fini ? 1 : 0, km]);
    }
    function tempsRestant() { return Math.max(0, tempsMax - (Date.now() - debut) / 1000); }
    function total() { return Math.round(base + km * secondesParKm); }

    /* --- le vrai lieu : donné, ou lu sur Panoramax à partir de l’identifiant de la photo --- */
    var promesseCoords = null;
    function obtenirCoords() {
      if (coords) return Promise.resolve(coords);
      if (!promesseCoords) {
        promesseCoords = fetch(endpoint + "/search?ids=" + encodeURIComponent(photo))
          .then(function (r) { return r.json(); })
          .then(function (d) {
            var f = d && d.features && d.features[0];
            var c = f && f.geometry && f.geometry.coordinates;
            if (!c || !isFinite(c[0]) || !isFinite(c[1])) throw new Error("position introuvable");
            coords = { lat: Number(c[1]), lng: Number(c[0]) };
            return coords;
          });
        promesseCoords.catch(function () { promesseCoords = null; });
      }
      return promesseCoords;
    }

    /* --- éléments de la fenêtre --- */
    var aide = document.createElement("p");
    aide.className = "dino-aide";
    aide.textContent = "Tu es déposé quelque part dans une photo de rue. Passe d’une photo à l’autre avec les flèches pour avancer, " +
      "tourne la vue et cherche des indices (panneaux, langue, végétation, voitures…), puis pose un repère sur la carte à l’endroit où " +
      "tu penses être. Tu as " + duree(tempsMax) + ". Chaque kilomètre d’écart ajoute " + formatKm.format(secondesParKm) + " s " +
      libelle + " (tu pars avec " + quantite(base) + "). Le chrono continue même si tu fermes la fenêtre !";

    var boutonDebut = document.createElement("button");
    boutonDebut.type = "button";
    boutonDebut.className = "sdk-outil geo-grand";
    boutonDebut.textContent = "Commencer (le chrono démarre tout de suite)";

    var jeu = document.createElement("div");
    jeu.className = "geo-jeu";
    jeu.hidden = true;

    var barre = document.createElement("div");
    barre.className = "geo-barre";
    var compteur = document.createElement("p");
    compteur.className = "sdk-compteur geo-compteur";
    compteur.setAttribute("role", "timer");
    var boutonRetour = document.createElement("button");
    boutonRetour.type = "button";
    boutonRetour.className = "sdk-outil geo-petit";
    boutonRetour.textContent = "↺ Retour au départ";
    barre.appendChild(compteur);
    barre.appendChild(boutonRetour);

    var etat = document.createElement("p");
    etat.className = "dino-aide";
    etat.textContent = "Chargement de la photo et de la carte…";

    var divPano = document.createElement("div");
    divPano.className = "geo-pano";
    var divCarte = document.createElement("div");
    divCarte.className = "geo-carte";
    var consigneCarte = document.createElement("p");
    consigneCarte.className = "geo-consigne";
    consigneCarte.textContent = "Ta réponse : touche la carte pour poser (ou déplacer) ton repère.";

    var boutonValider = document.createElement("button");
    boutonValider.type = "button";
    boutonValider.className = "sdk-outil geo-grand";
    boutonValider.textContent = "Valider ma réponse";
    boutonValider.disabled = true;

    var resultat = document.createElement("div");
    resultat.className = "sdk-resultat";
    resultat.hidden = true;

    jeu.appendChild(barre);
    jeu.appendChild(etat);
    jeu.appendChild(divPano);
    jeu.appendChild(consigneCarte);
    jeu.appendChild(divCarte);
    jeu.appendChild(boutonValider);

    zone.appendChild(aide);
    zone.appendChild(boutonDebut);
    zone.appendChild(jeu);
    zone.appendChild(resultat);

    /* --- le chrono --- */
    var minuteur = null;
    var enFin = false;
    function arreterChrono() { if (minuteur) { clearInterval(minuteur); minuteur = null; } }
    function tic() {
      var reste = tempsRestant();
      compteur.textContent = "Temps restant : " + horloge(reste);
      compteur.classList.toggle("geo-urgent", reste <= 30);
      if (reste <= 0) terminer();
    }

    /* --- la photo de rue et la carte --- */
    var carte = null, repere = null;

    function creerVue() { // (re)crée la visionneuse : c’est aussi le « retour au départ »
      divPano.textContent = "";
      var vue = document.createElement("pnx-photo-viewer");
      vue.setAttribute("endpoint", endpoint);
      vue.setAttribute("picture", photo);
      if (sequence) vue.setAttribute("sequence", sequence);
      vue.setAttribute("widgets", "false"); // pas de légende : elle pourrait donner des indices (auteur, date…)
      vue.style.width = "100%";
      vue.style.height = "100%";
      divPano.appendChild(vue);
    }

    function poserRepere(laLat, laLng, sauver) {
      if (fini || !carte) return;
      var L = window.L;
      devineLat = laLat; devineLng = laLng;
      if (!repere) {
        repere = L.marker([laLat, laLng], { draggable: true, title: "Ma réponse" }).addTo(carte);
        repere.on("dragend", function () {
          var p = repere.getLatLng().wrap();
          poserRepere(p.lat, p.lng, true);
        });
      } else {
        repere.setLatLng([laLat, laLng]);
      }
      boutonValider.disabled = false;
      if (sauver) sauvegarder();
    }

    function creerCarte(div, options) {
      var L = window.L;
      var c = L.map(div, options || { worldCopyJump: true, minZoom: 2, zoomSnap: 0.5 });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: "© <a href=\"https://www.openstreetmap.org/copyright\" target=\"_blank\" rel=\"noopener noreferrer\">OpenStreetMap</a>"
      }).addTo(c);
      return c;
    }

    function initialiser() {
      if (fini) return;
      etat.hidden = true;
      creerVue();
      carte = creerCarte(divCarte);
      carte.setView([25, 10], 2);
      carte.on("click", function (e) {
        var p = e.latlng.wrap();
        poserRepere(p.lat, p.lng, true);
      });
      setTimeout(function () { if (carte) carte.invalidateSize(); }, 50);
      if (devineLat !== null) poserRepere(devineLat, devineLng, false); // partie reprise : on remet le repère
    }

    function charger() {
      obtenirCoords().catch(function () { // pas de position : on prévient tout de suite
        etat.hidden = false;
        etat.textContent = "Impossible de lire la position de la photo sur Panoramax (connexion ? identifiant ?). " +
          "Vérifie picture dans contenu.js, ou renseigne lat et lng.";
      });
      chargerOutilsGeo().then(initialiser).catch(function () {
        etat.hidden = false;
        etat.textContent = "Impossible de charger la carte ou les photos (connexion ?). Recharge la page : le chrono, lui, continue.";
      });
    }

    /* --- la fin de la partie --- */
    function terminer() {
      if (fini || enFin) return;
      enFin = true;
      arreterChrono();
      obtenirCoords().then(function (c) {
        fini = true;
        km = devineLat === null ? kmSansReponse : distanceKm(c.lat, c.lng, devineLat, devineLng);
        sauvegarder();
        afficherResultat();
      }).catch(function () {
        enFin = false;
        jeu.hidden = false;
        etat.hidden = false;
        etat.textContent = "Le temps est écoulé, mais la position de la photo est introuvable (connexion ?). Recharge la page pour voir ton résultat.";
      });
    }

    function afficherResultat() {
      aide.hidden = true;
      boutonDebut.hidden = true;
      jeu.hidden = true;
      divPano.textContent = ""; // on retire la visionneuse
      resultat.textContent = "";
      var montant = document.createElement("p");
      montant.className = "piece-enjeu piece-enjeu--final";
      montant.textContent = "À faire : " + quantite(total());
      resultat.appendChild(montant);

      var details = document.createElement("ol");
      details.className = "de-historique";
      var l1 = document.createElement("li");
      l1.textContent = devineLat === null
        ? "Pas de réponse à temps : " + formatKm.format(kmSansReponse) + " km comptés."
        : "Ton repère était à " + formatKm.format(km) + " km du vrai lieu.";
      details.appendChild(l1);
      var l2 = document.createElement("li");
      l2.textContent = "Calcul : " + formatKm.format(base) + " s + " + formatKm.format(km) + " km × " + formatKm.format(secondesParKm) +
        " s = " + total() + " s (" + duree(total()) + ").";
      details.appendChild(l2);
      if (nomLieu) {
        var l3 = document.createElement("li");
        l3.textContent = "Le lieu mystère : " + nomLieu + ".";
        details.appendChild(l3);
      }
      resultat.appendChild(details);
      resultat.hidden = false;

      // la carte de la réponse : le vrai lieu (en vert), ton repère et le trait entre les deux
      Promise.all([chargerOutilsGeo(), obtenirCoords()]).then(function (r) {
        var L = window.L, vrai = [r[1].lat, r[1].lng];
        var div = document.createElement("div");
        div.className = "geo-carte geo-carte--resultat";
        resultat.appendChild(div);
        var c = creerCarte(div);
        c.setView(vrai, 5);
        L.circleMarker(vrai, { radius: 10, color: "#15503a", weight: 3, fillColor: "#3fae7a", fillOpacity: 1 })
          .addTo(c).bindTooltip("Le vrai lieu", { permanent: true, direction: "top" });
        if (devineLat !== null) {
          var guess = [devineLat, devineLng];
          L.marker(guess, { title: "Ta réponse" }).addTo(c);
          L.polyline([vrai, guess], { color: "#c8202f", weight: 3, dashArray: "6 6" }).addTo(c);
          c.fitBounds(L.latLngBounds([vrai, guess]), { padding: [40, 40] });
        }
        setTimeout(function () { c.invalidateSize(); }, 50);
      }).catch(function () { /* pas de carte : le résultat en texte suffit */ });
    }

    /* --- démarrage --- */
    function jouer() {
      aide.hidden = true;
      boutonDebut.hidden = true;
      jeu.hidden = false;
      tic();
      if (fini || enFin) return;
      minuteur = setInterval(tic, 250);
      charger();
    }

    boutonDebut.addEventListener("click", function () {
      if (debut || fini) return;
      debut = Date.now();
      sauvegarder();
      jouer();
    });
    boutonRetour.addEventListener("click", function () {
      boutonRetour.blur();
      if (!fini && carte) creerVue();
    });
    boutonValider.addEventListener("click", function () {
      boutonValider.blur();
      if (devineLat !== null) terminer();
    });

    geoEnCours = function () { // la fenêtre se ferme : on coupe l’affichage du chrono (l’heure de départ, elle, est gardée)
      arreterChrono();
    };

    if (fini) {
      afficherResultat();
    } else if (debut) {
      if (tempsRestant() <= 0) { jeu.hidden = false; aide.hidden = true; boutonDebut.hidden = true; terminer(); }
      else jouer();
    }

    if (modeTest) {
      window.__geo = { // sert aux tests automatiques
        etat: function () { return { debut: debut, devine: [devineLat, devineLng], fini: fini, km: km, total: total(), vrai: coords }; }
      };
      var remise = document.createElement("button");
      remise.type = "button";
      remise.className = "de-reset";
      remise.textContent = "Remettre le géoguesseur à zéro (mode test)";
      remise.addEventListener("click", function () {
        geoEnCours();
        try { localStorage.removeItem(cle); } catch (e) { /* stockage indisponible */ }
        afficherGeo(jour, contenu);
      });
      zone.appendChild(remise);
    }
  }

  /* ---------- Vidéos YouTube des participants ---------- */
  function trouverParticipant(nom) {
    var cle = String(nom || "").trim().toLowerCase();
    for (var i = 0; i < LISTE.length; i++) {
      if (String(LISTE[i].nom).trim().toLowerCase() === cle) return LISTE[i];
    }
    return null;
  }

  // "90", "90s", "1m30s", "1h2m3s" -> nombre de secondes
  function lireDebut(valeur) {
    if (!valeur) return 0;
    if (/^\d+$/.test(valeur)) return parseInt(valeur, 10);
    var m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(valeur);
    if (!m) return 0;
    return (parseInt(m[1] || 0, 10) * 3600) + (parseInt(m[2] || 0, 10) * 60) + parseInt(m[3] || 0, 10);
  }

  // Reconnaît youtu.be/…, youtube.com/watch?v=…, /shorts/…, /embed/…, /live/…
  function infoYoutube(lien) {
    try {
      var u = new URL(lien);
      var hote = u.hostname.replace(/^(www|m)\./, "");
      var id = null;
      if (hote === "youtu.be") {
        id = u.pathname.slice(1).split("/")[0];
      } else if (hote === "youtube.com" || hote === "youtube-nocookie.com") {
        if (u.pathname === "/watch") {
          id = u.searchParams.get("v");
        } else {
          var m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?]+)/);
          if (m) id = m[1];
        }
      }
      if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
        return { id: id, debut: lireDebut(u.searchParams.get("t") || u.searchParams.get("start")) };
      }
    } catch (e) { /* lien invalide */ }
    return null;
  }

  function creerVideo(entree) {
    var donnees = typeof entree === "string" ? { lien: entree } : (entree || {});
    var lien = String(donnees.lien || "");
    var info = infoYoutube(lien);
    var figure = document.createElement("figure");
    figure.className = "video";

    if (donnees.nom) {
      var legende = document.createElement("figcaption");
      legende.className = "video-legende";
      legende.appendChild(
        creerAvatar(trouverParticipant(donnees.nom) || { nom: donnees.nom }, "avatar avatar--mini")
      );
      var auteur = document.createElement("span");
      auteur.textContent = donnees.nom;
      legende.appendChild(auteur);
      figure.appendChild(legende);
    }

    // lien qui n’est pas une vidéo YouTube reconnue : simple lien (seulement http/https)
    if (!info) {
      if (!/^https?:\/\//i.test(lien)) return null;
      var simple = document.createElement("a");
      simple.className = "video-lien";
      simple.href = lien;
      simple.target = "_blank";
      simple.rel = "noopener noreferrer";
      simple.textContent = "Voir la vidéo";
      figure.appendChild(simple);
      return figure;
    }

    var cadre = document.createElement("div");
    cadre.className = "video-cadre";

    // la vignette ne charge YouTube qu’au clic (page plus légère, moins de pistage)
    var lecteur = document.createElement("button");
    lecteur.type = "button";
    lecteur.className = "video-lecteur";
    lecteur.style.backgroundImage = 'url("https://i.ytimg.com/vi/' + info.id + '/hqdefault.jpg")';
    lecteur.setAttribute(
      "aria-label",
      "Lire la vidéo" + (donnees.nom ? " de " + donnees.nom : "")
    );
    lecteur.addEventListener("click", function () {
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + info.id +
        "?autoplay=1&rel=0" + (info.debut ? "&start=" + info.debut : "");
      iframe.title = "Vidéo" + (donnees.nom ? " de " + donnees.nom : "");
      iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      cadre.textContent = "";
      cadre.appendChild(iframe);
      iframe.focus();
    });
    cadre.appendChild(lecteur);
    figure.appendChild(cadre);

    var ouvrir = document.createElement("a");
    ouvrir.className = "video-lien";
    ouvrir.href = "https://www.youtube.com/watch?v=" + info.id + (info.debut ? "&t=" + info.debut + "s" : "");
    ouvrir.target = "_blank";
    ouvrir.rel = "noopener noreferrer";
    ouvrir.textContent = "Ouvrir sur YouTube";
    figure.appendChild(ouvrir);

    return figure;
  }

  function afficherVideos(contenu) {
    var zone = document.getElementById("fiche-videos");
    zone.textContent = "";

    var figures = (contenu.videos || []).map(creerVideo).filter(Boolean);
    zone.hidden = figures.length === 0;
    if (!figures.length) return;

    var titre = document.createElement("h3");
    titre.textContent = figures.length > 1 ? "Les vidéos" : "La vidéo";
    zone.appendChild(titre);
    figures.forEach(function (figure) { zone.appendChild(figure); });
  }

  /* ---------- Texte d’une case : liens cliquables ----------
     Dans contenu.js, un mot devient un lien s’il est écrit [mot](adresse).
     Adresses acceptées : https://…, http://… ou une image du dossier (images/…).
     Tout le reste est affiché comme du texte simple (jamais interprété comme du code). */
  function remplirTexte(element, texte) {
    element.textContent = "";
    var motif = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;
    var position = 0;
    var trouve;

    while ((trouve = motif.exec(texte)) !== null) {
      var adresse = trouve[2];
      if (!/^(https?:\/\/|\.\/|images\/)/i.test(adresse)) continue; // adresse refusée : reste du texte

      element.appendChild(document.createTextNode(texte.slice(position, trouve.index)));
      var lien = document.createElement("a");
      lien.className = "lien-texte";
      lien.href = adresse;
      lien.target = "_blank";
      lien.rel = "noopener noreferrer";
      lien.textContent = trouve[1];
      element.appendChild(lien);
      position = trouve.index + trouve[0].length;
    }

    element.appendChild(document.createTextNode(texte.slice(position)));
  }

  /* ---------- Fiche d’une case ---------- */
  function ouvrirFiche(jour) {
    var contenu = JOURS[jour] || {};
    var epreuve = estEpreuve(jour);
    var tisma = estTisma(jour);
    var media = document.getElementById("fiche-media");
    var zoneLien = document.getElementById("fiche-lien");

    fiche.classList.toggle("fiche--epreuve", epreuve);
    fiche.classList.toggle("fiche--tisma", tisma);

    document.getElementById("fiche-jour").textContent = epreuve
      ? CONFIG.nomEpreuve + " · " + libelleDate(jour)
      : tisma
        ? (CONFIG.nomTisma || "Défi de Tisma") + " · " + libelleDate(jour)
        : libelleDate(jour);
    document.getElementById("fiche-titre").textContent = contenu.titre || "Contenu à venir";
    remplirTexte(
      document.getElementById("fiche-texte"),
      contenu.texte || "Cette case n’a pas encore de contenu."
    );

    media.textContent = "";
    var imageFiche = contenu.image || (epreuve ? CONFIG.imageEpreuve : (tisma ? CONFIG.imageTisma : "")) || "";
    if (imageFiche) {
      var img = document.createElement("img");
      img.src = imageFiche;
      img.alt = contenu.titre || "";
      media.appendChild(img);
    }

    zoneLien.textContent = "";
    zoneLien.className = "fiche-lien";
    if (contenu.lien) {
      var a = document.createElement("a");
      a.href = contenu.lien;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = contenu.lienTexte || "En savoir plus";
      zoneLien.appendChild(a);
    }

    afficherDe(jour, contenu);
    afficherPiece(jour, contenu);
    afficherChrono(jour, contenu);
    afficherGobelets(jour, contenu);
    afficherJustePrix(jour, contenu);
    afficherDino(jour, contenu);
    afficherTonneau(jour, contenu);
    afficherCanards(jour, contenu);
    afficherTusmo(jour, contenu);
    afficherPedantix(jour, contenu);
    afficherSudoku(jour, contenu);
    afficherEchecs(jour, contenu);
    afficherGeo(jour, contenu);
    afficherVideos(contenu);

    document.documentElement.classList.add("fiche-ouverte"); // met le décor en pause (voir style.css)
    fiche.showModal();
  }

  function refuserOuverture(bouton, jour) {
    var restant = joursAvantOuverture(jour);
    statut.textContent =
      "La case du " + libelleDate(jour) + " s’ouvre " + phraseDelai(restant) + ".";
    bouton.classList.remove("secoue");
    void bouton.offsetWidth; // relance l’animation
    bouton.classList.add("secoue");
  }

  grille.addEventListener("click", function (evenement) {
    var bouton = evenement.target.closest(".casier");
    if (!bouton) return;

    var jour = parseInt(bouton.dataset.jour, 10);

    // Contrôle refait au moment du clic, pas seulement à l’affichage
    if (estVerrouille(jour)) {
      refuserOuverture(bouton, jour);
      return;
    }

    derniereCase = jour;
    enregistrerVu(jour);
    ouvrirFiche(jour);
  });

  function fermerFiche() {
    if (fiche.open) fiche.close();
  }

  fiche.addEventListener("close", function () {
    document.documentElement.classList.remove("fiche-ouverte");
    if (chronoEnCours) chronoEnCours(); // fermer la fenêtre pendant le chrono = l’arrêter
    if (gobeletsEnCours) gobeletsEnCours(); // et couper les animations des gobelets
    if (dinoEnCours) dinoEnCours(); // et terminer la partie de dino (le score est gardé)
    if (tonneauEnCours) tonneauEnCours(); // et terminer la partie de tonneau (le score est gardé)
    if (canardsEnCours) canardsEnCours(); // et arrêter l’animation de la pêche aux canards
    if (tusmoEnCours) tusmoEnCours(); // et retirer l’écoute du clavier du mot mystère
    if (pedantixEnCours) pedantixEnCours(); // et annuler le chargement de Wikipédia
    if (sudokuEnCours) sudokuEnCours(); // et retirer l’écoute du clavier du sudoku
    if (echecsEnCours) echecsEnCours(); // et couper les minuteurs du problème d’échecs
    if (geoEnCours) geoEnCours(); // et le chrono du géoguesseur (la partie, elle, continue)
    document.getElementById("fiche-videos").textContent = ""; // arrête une vidéo en cours
    afficher();
    // le tableau est redessiné : on rend le focus à la case qu’on vient de fermer
    if (derniereCase !== null) {
      var bouton = grille.querySelector('.casier[data-jour="' + derniereCase + '"]');
      if (bouton) bouton.focus({ preventScroll: true });
    }
  });

  // fermer l’onglet pendant que le chrono tourne l’arrête aussi
  window.addEventListener("pagehide", function () {
    if (chronoEnCours) chronoEnCours();
    if (dinoEnCours) dinoEnCours();
    if (tonneauEnCours) tonneauEnCours();
    if (canardsEnCours) canardsEnCours();
    if (tusmoEnCours) tusmoEnCours();
    if (pedantixEnCours) pedantixEnCours();
    if (sudokuEnCours) sudokuEnCours();
    if (echecsEnCours) echecsEnCours();
    if (geoEnCours) geoEnCours();
  });

  document.getElementById("fiche-fermer").addEventListener("click", fermerFiche);

  // un clic sur le fond sombre ferme la fiche
  fiche.addEventListener("click", function (evenement) {
    if (evenement.target === fiche) fermerFiche();
  });

  /* ---------- Neige ---------- */
  function lancerNeige() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var canvas = document.getElementById("neige");
    var ctx = canvas.getContext("2d");
    var largeur, hauteur, flocons = [];

    function dimensionner() {
      var ratio = window.devicePixelRatio || 1;
      largeur = window.innerWidth;
      hauteur = window.innerHeight;
      canvas.width = largeur * ratio;
      canvas.height = hauteur * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      var nombre = Math.min(110, Math.floor(largeur / 11));
      while (flocons.length < nombre) {
        flocons.push({
          x: Math.random() * largeur,
          y: Math.random() * hauteur,
          r: 1 + Math.random() * 2.4,
          v: 0.4 + Math.random() * 1,
          p: Math.random() * Math.PI * 2
        });
      }
      flocons.length = nombre;
    }

    function dessiner() {
      if (document.documentElement.classList.contains("fiche-ouverte")) {
        requestAnimationFrame(dessiner); // une fenêtre est ouverte : la neige est cachée, on ne la redessine pas
        return;
      }
      ctx.clearRect(0, 0, largeur, hauteur);
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      for (var i = 0; i < flocons.length; i++) {
        var f = flocons[i];
        f.y += f.v;
        f.p += 0.015;
        f.x += Math.sin(f.p) * 0.4;
        if (f.y > hauteur + 5) { f.y = -5; f.x = Math.random() * largeur; }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(dessiner);
    }

    dimensionner();
    window.addEventListener("resize", dimensionner);
    dessiner();
  }

  lancerNeige();
  afficherClassement();
  afficherCategoriesSpeciales();
  afficherParticipants();
  afficher();
})();
