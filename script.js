(function () {
  "use strict";

  var MOIS_DECEMBRE = 11; // décembre pour l’objet Date (janvier = 0)
  var CLE_STOCKAGE = "avent-sport-" + CONFIG.annee;
  var LISTE = typeof PARTICIPANTS !== "undefined" ? PARTICIPANTS : [];

  var grille = document.getElementById("grille");
  var fiche = document.getElementById("fiche");
  var statut = document.getElementById("statut");
  var derniereCase = null;

  document.getElementById("titre").textContent = CONFIG.titre;
  document.getElementById("sous-titre").textContent = CONFIG.sousTitre;
  document.getElementById("pied").textContent = CONFIG.piedDePage || "";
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

  function estEpreuve(jour) {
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
      var item = document.createElement("li");
      var bouton = document.createElement("button");

      if (epreuve) item.className = "epreuve";
      bouton.type = "button";
      bouton.className = epreuve ? "casier casier--epreuve" : "casier";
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

  /* ---------- Fiche d’une case ---------- */
  function ouvrirFiche(jour) {
    var contenu = JOURS[jour] || {};
    var epreuve = estEpreuve(jour);
    var media = document.getElementById("fiche-media");
    var zoneLien = document.getElementById("fiche-lien");

    fiche.classList.toggle("fiche--epreuve", epreuve);

    document.getElementById("fiche-jour").textContent = epreuve
      ? CONFIG.nomEpreuve + " · " + libelleDate(jour)
      : libelleDate(jour);
    document.getElementById("fiche-titre").textContent = contenu.titre || "Contenu à venir";
    document.getElementById("fiche-texte").textContent =
      contenu.texte || "Cette case n’a pas encore de contenu.";

    media.textContent = "";
    var imageFiche = contenu.image || (epreuve ? CONFIG.imageEpreuve : "");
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
    document.getElementById("fiche-videos").textContent = ""; // arrête une vidéo en cours
    afficher();
    // le tableau est redessiné : on rend le focus à la case qu’on vient de fermer
    if (derniereCase !== null) {
      var bouton = grille.querySelector('.casier[data-jour="' + derniereCase + '"]');
      if (bouton) bouton.focus({ preventScroll: true });
    }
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
