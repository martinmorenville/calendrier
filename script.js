(function () {
  "use strict";

  var MOIS_DECEMBRE = 11; // décembre pour l’objet Date (janvier = 0)
  var CLE_STOCKAGE = "avent-sport-" + CONFIG.annee;
  var LISTE = typeof PARTICIPANTS !== "undefined" ? PARTICIPANTS : [];

  var grille = document.getElementById("grille");
  var fiche = document.getElementById("fiche");
  var statut = document.getElementById("statut");
  var derniereCase = null;
  var gobeletsEnCours = null; // arrête les animations du jeu des gobelets (si on ferme la fenêtre)
  var chronoEnCours = null; // arrête le chrono de la fenêtre ouverte (si on la ferme en plein jeu)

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
    liste.textContent = "";

    if (!LISTE.length) {
      bloc.hidden = true;
      return;
    }

    var tries = LISTE.slice().sort(function (a, b) {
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
    afficherVideos(contenu);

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
    if (chronoEnCours) chronoEnCours(); // fermer la fenêtre pendant le chrono = l’arrêter
    if (gobeletsEnCours) gobeletsEnCours(); // et couper les animations des gobelets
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
  afficherParticipants();
  afficher();
})();
