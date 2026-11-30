(function () {
  "use strict";

  var MOIS_DECEMBRE = 11; // décembre pour l’objet Date (janvier = 0)
  var CLE_STOCKAGE = "avent-sport-" + CONFIG.annee;

  var grille = document.getElementById("grille");
  var fiche = document.getElementById("fiche");
  var statut = document.getElementById("statut");

  document.getElementById("titre").textContent = CONFIG.titre;
  document.getElementById("sous-titre").textContent = CONFIG.sousTitre;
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

  /* ---------- Affichage de la grille ---------- */
  function afficher() {
    var vus = lireVus();
    grille.textContent = "";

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

  /* ---------- Fiche d’une case ---------- */
  function ouvrirFiche(jour) {
    var contenu = JOURS[jour] || {};
    var epreuve = estEpreuve(jour);
    fiche.classList.toggle("fiche--epreuve", epreuve);
    var media = document.getElementById("fiche-media");
    var zoneLien = document.getElementById("fiche-lien");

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

    enregistrerVu(jour);
    ouvrirFiche(jour);
  });

  function fermerFiche() {
    if (fiche.open) fiche.close();
  }

  fiche.addEventListener("close", afficher);

  document.getElementById("fiche-fermer").addEventListener("click", fermerFiche);

  // un clic sur le fond sombre ferme la fiche
  fiche.addEventListener("click", function (evenement) {
    if (evenement.target === fiche) fermerFiche();
  });

  /* ---------- Pied de page ---------- */
  document.getElementById("pied").textContent = CONFIG.piedDePage || "";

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

  afficher();
})();
