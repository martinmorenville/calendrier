/* =========================================================
   C’EST ICI QUE TU PERSONNALISES TON CALENDRIER
   Tu n’as besoin de toucher qu’à ce fichier.
   ========================================================= */

const CONFIG = {
  annee: 2026,                       // l’année du calendrier
  nbJours: 24,                       // 24 ou 25 cases
  titre: "L’Avent des Champions",    // titre affiché en haut
  sousTitre: "24 maillots, 24 défis. Chaque case s’ouvre à sa date, pas avant.",
  piedDePage: "Joyeuses fêtes et bon sport !"  // message sur la neige, en bas
};

/* Pour chaque jour, tu peux renseigner :
   - titre  : le titre de la case
   - texte  : le message / le défi du jour
   - image  : (facultatif) chemin d’une image, ex. "images/jour1.jpg"
   - lien   : (facultatif) une adresse web
   - lienTexte : (facultatif) le texte du bouton du lien
   Les cases sans contenu afficheront « Contenu à venir ». */

const JOURS = {
  1:  { titre: "L’échauffement",       texte: "Cinq minutes de mobilité, des chevilles aux épaules. Le mois commence en douceur." },
  2:  { titre: "20 squats",            texte: "Vingt squats, dos droit, talons au sol. Chrono en main si tu veux te mesurer à toi-même." },
  3:  { titre: "Le marathon",          texte: "Un marathon mesure 42,195 km. Cette distance a été fixée officiellement en 1921." },
  4:  { titre: "La planche",           texte: "Tiens la planche 30 secondes. Gainage serré, regard vers le sol." },
  5:  { titre: "Le basket",            texte: "Le basket a été inventé en 1891 par James Naismith, avec des paniers à pêches comme cibles." },
  6:  { titre: "Étirements",           texte: "Dix minutes d’étirements doux devant une série, ça compte aussi." },
  7:  { titre: "Marche rapide",        texte: "30 minutes de marche rapide dehors, même sous la pluie." },
  8:  { titre: "10 pompes",            texte: "Dix pompes, ou dix sur les genoux : l’important, c’est la série propre." },
  9:  { titre: "Les JO modernes",      texte: "Les premiers Jeux olympiques modernes ont eu lieu à Athènes en 1896." },
  10: { titre: "Corde à sauter",       texte: "Une minute de corde à sauter, sans corde si tu n’en as pas." },
  11: { titre: "Hydratation",          texte: "Un grand verre d’eau avant l’effort, un autre après." },
  12: { titre: "Esprit d’équipe",      texte: "Propose à quelqu’un une sortie sportive ce week-end." },
  13: { titre: "Les fentes",           texte: "Douze fentes par jambe, lentement, genou stable." },
  14: { titre: "Le Tour de France",    texte: "La première édition du Tour de France date de 1903." },
  15: { titre: "Récupération",         texte: "Le repos fait partie de l’entraînement : vise une vraie nuit complète." },
  16: { titre: "5 burpees",            texte: "Cinq burpees. Oui, déjà." },
  17: { titre: "Les escaliers",        texte: "Prends les escaliers toute la journée, sans exception." },
  18: { titre: "Le rugby",             texte: "Au rugby, un essai vaut 5 points, plus 2 si la transformation passe." },
  19: { titre: "Footing tranquille",   texte: "20 minutes de course à un rythme où tu peux encore parler." },
  20: { titre: "L’équilibre",          texte: "Tiens 30 secondes sur une jambe, puis sur l’autre. Yeux fermés si tu oses." },
  21: { titre: "Jour le plus court",   texte: "C’est le solstice d’hiver : profite de la lumière pour une sortie dehors." },
  22: { titre: "Le défi des 100",      texte: "Cent répétitions de ton exercice préféré, réparties dans la journée." },
  23: { titre: "Le bilan",             texte: "Quel a été ton meilleur moment sportif cette année ? Note-le quelque part." },
  24: { titre: "Le coup d’envoi",      texte: "Dernière case : fixe-toi un objectif sportif pour l’année prochaine." }
};
