/* Les étapes de « Mes Habitudes » : la zone de App.js à compléter, les tests des
 * fonctions et les vérifications faites en regardant l'app qui tourne (texte
 * affiché, couleurs, appels aux capteurs et au stockage).
 *
 * Deux sortes d'étapes :
 *   - le tronc commun (level absent) : les étapes 1 à 7, que tout le monde fait ;
 *   - les features (level : facile, moyen, difficile, libre) : un menu au choix.
 * Une zone de App.js est balisée « >>> <mark> » ... « <<< <mark> » : mark vaut
 * « ÉTAPE n » pour le tronc commun, « BONUS <id> » pour une feature.
 *
 * Aucune solution ici : ce fichier est servi aux élèves. Le corrigé vit hors du
 * dépôt, avec le guide encadrant (règle du kit contributeur).
 *
 * Chargé tel quel par le navigateur (window.AM_STEPS) et par les tests Node
 * (module.exports).
 */
(function (root) {
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function has(t, s) { return (t || "").indexOf(s) >= 0; }
  function count(t, s) { return (t || "").split(s).length - 1; }
  // Le nombre de cartes affichées : une case ⬜ ou ✅ par carte (étape 2).
  function cards(t) { return count(t, "⬜") + count(t, "✅"); }

  var J = "2026-12-12", J1 = "2026-12-11", J2 = "2026-12-10", J3 = "2026-12-09";
  var EMOJIS = ["💪", "🎸", "🧘", "🥦", "😴"];

  // Ce que certaines vérifications ont déjà vu passer (le compteur qui change, une
  // carte cochée puis décochée). Remis à zéro quand l'app est relancée : reset().
  var seen;
  function reset() { seen = { compteur: {}, minCards: Infinity, maxCards: 0, minCoches: Infinity, maxCoches: 0, decoche: false, bravo: false, barre: {} }; }
  reset();
  // Suit le nombre de cases ✅ : une carte a-t-elle été cochée, puis décochée ?
  function suivreCoches(t) {
    if (!t) return;
    var n = count(t, "✅");
    if (n < seen.maxCoches) seen.decoche = true;
    seen.minCoches = Math.min(seen.minCoches, n); seen.maxCoches = Math.max(seen.maxCoches, n);
  }
  // Suit le nombre de cartes : la liste a-t-elle grandi ?
  function suivreCartes(t) {
    var n = cards(t); if (!n) return;
    seen.minCards = Math.min(seen.minCards, n); seen.maxCards = Math.max(seen.maxCards, n);
  }
  // Les habitudes que l'élève a écrites à l'étape 2 (c.habitudes : noms et emojis).
  function tous(c, cle) { var l = c.habitudes[cle]; return l.length > 0 && l.every(function (x) { return has(c.text, x); }); }
  var NOMS_DE_DEPART = ["Boire de l'eau", "Lire 10 pages", "Marcher 20 minutes"];

  var LEVELS = {
    facile: { label: "Facile", icon: "🟢" },
    moyen: { label: "Moyen", icon: "🟡" },
    difficile: { label: "Objectif difficile", icon: "🔴" },
    libre: { label: "Libre", icon: "⭐" }
  };

  // kind : code (des fonctions à tester), app (on regarde l'app), phone, stores, free.
  var STEPS = [
    /* ---------------- Le tronc commun ---------------- */
    {
      n: 1, id: "premier-ecran", kind: "app", fn: "Entete", title: "Ton premier écran",
      objective: "Change le titre, le sous-titre et les couleurs de l'en-tête : c'est ton app.",
      checks: [
        ["Le titre n'est plus « Bonjour ! »", function (c) { return c.text && !has(c.text, "Bonjour !"); }],
        ["Le sous-titre n'est plus « Ma première app »", function (c) { return c.text && !has(c.text, "Ma première app"); }],
        ["La couleur de l'en-tête a changé", function (c) { return c.headerColor && c.headerColor !== "rgb(108, 92, 231)"; }]
      ]
    },
    {
      n: 2, id: "habitudes", kind: "app", fn: null, title: "Tes habitudes à toi",
      objective: "Change les habitudes de la liste, puis ajoutes-en une quatrième.",
      checks: [
        ["Au moins une habitude de départ est remplacée par la tienne", function (c) { return c.text && c.habitudes.noms.length > 0 && tous(c, "noms") && NOMS_DE_DEPART.some(function (n) { return !has(c.text, n); }); }],
        ["Ta liste a au moins quatre habitudes", function (c) { return c.habitudes.noms.length >= 4 && tous(c, "noms"); }]
      ]
    },
    {
      n: 3, id: "carte", kind: "app", fn: "CarteHabitude", title: "La carte d'une habitude",
      objective: "Ajoute deux lignes à la carte : l'emoji de l'habitude, et sa case ✅ ou ⬜.",
      checks: [
        ["Chaque carte montre son emoji", function (c) { return tous(c, "emojis"); }],
        ["Chaque carte a sa case ⬜ ou ✅", function (c) { return c.habitudes.noms.length > 0 && cards(c.text) >= c.habitudes.noms.length; }]
      ]
    },
    {
      n: 4, id: "cocher", kind: "app", fn: "basculer", title: "Cocher une habitude",
      objective: "Complète basculer avec un if et un else : toucher une carte la coche, la toucher encore la décoche.",
      checks: [
        ["Toucher une carte la coche ✅", function (c) { suivreCoches(c.text); return seen.maxCoches > seen.minCoches; }],
        ["La toucher encore la décoche ⬜", function (c) { suivreCoches(c.text); return seen.decoche; }]
      ]
    },
    {
      n: 5, id: "compteur", kind: "app", fn: "Compteur", title: "Le compteur du jour",
      objective: "Affiche en haut de la liste combien d'habitudes sont faites aujourd'hui, par exemple « 1 / 4 ».",
      checks: [
        ["Un compteur « nombre / nombre » s'affiche", function (c) { return /\d+\s*\/\s*\d+/.test(c.text); }],
        ["Il change quand tu coches une habitude", function (c) {
          var m = /(\d+)\s*\/\s*\d+/.exec(c.text || ""); if (m) seen.compteur[m[1]] = true;
          return Object.keys(seen.compteur).length >= 2;
        }]
      ]
    },
    {
      n: 6, id: "telephone", kind: "phone", title: "L'app dans ta poche",
      objective: "Fais tourner ton app sur ton téléphone avec Expo Go et Expo Snack."
    },
    {
      n: 7, id: "stores", kind: "stores", title: "Publier sur les stores",
      objective: "Ce qu'il faut pour mettre ton app sur l'App Store et le Play Store : réponds au quiz du sujet."
    },

    /* ---------------- Les features ---------------- */
    {
      id: "couleurs", level: "facile", kind: "app", fn: null, title: "Tes couleurs",
      objective: "Change les couleurs de MON_THEME, tout en haut de App.js : le fond, les cartes, l'accent et le texte.",
      checks: [
        ["Le fond de l'app a changé", function (c) { return c.screenColor && c.screenColor !== "rgb(241, 240, 251)"; }],
        ["Les cartes ne sont plus blanches", function (c) { return c.text && c.colors.length > 0 && c.colors.indexOf("rgb(255, 255, 255)") < 0; }],
        ["La couleur d'accent a changé", function (c) { return c.text && c.accent && c.accent.toLowerCase() !== "#6c5ce7"; }]
      ]
    },
    {
      id: "vibration", level: "facile", kind: "code", fn: "quandOnCoche", title: "Le téléphone vibre",
      objective: "Écris quandOnCoche(faite) : le téléphone vibre quand on coche une habitude, pas quand on la décoche.",
      tests: function (f, env) {
        var q = f.quandOnCoche;
        return [
          ["cocher fait vibrer", function () { env.vibrations.length = 0; q(true); return env.vibrations.length > 0; }, true],
          ["décocher ne fait pas vibrer", function () { env.vibrations.length = 0; q(false); return env.vibrations.length; }, 0]
        ];
      },
      checks: [
        ["Le téléphone vibre quand tu coches (Vibration.vibrate)", function (c) { return c.events["vibrate"] > 0; }]
      ]
    },
    {
      id: "bravo", level: "facile", kind: "app", fn: "Bravo", title: "Bravo !",
      objective: "Affiche « Bravo ! » quand toutes les habitudes sont cochées.",
      checks: [
        ["« Bravo » s'affiche quand tout est coché", function (c) { if (cards(c.text) > 0 && !has(c.text, "⬜") && /bravo/i.test(c.text)) seen.bravo = true; return seen.bravo; }],
        ["Il disparaît quand tu décoches une habitude", function (c) { return seen.bravo && has(c.text, "⬜") && !/bravo/i.test(c.text); }]
      ]
    },
    {
      id: "barre", level: "moyen", kind: "app", fn: "Barre", title: "La barre de progression",
      objective: "Affiche une barre qui se remplit quand tu coches tes habitudes.",
      checks: [
        ["La barre s'affiche (une largeur en %)", function (c) { c.largeurs.forEach(function (l) { seen.barre[l] = true; }); return c.largeurs.length > 0; }],
        ["Elle grandit quand tu coches une habitude", function () { return Object.keys(seen.barre).length >= 2; }]
      ]
    },
    {
      id: "encouragement", level: "moyen", kind: "code", fn: "encouragement", title: "Un message au hasard",
      objective: "Écris encouragement() : elle renvoie un des messages de la liste MESSAGES, au hasard.",
      tests: function (f) {
        function tirages() { var l = []; for (var i = 0; i < 200; i++) l.push(f.encouragement()); return l; }
        return [
          ["elle renvoie un texte", function () { return typeof f.encouragement(); }, "string"],
          ["200 tirages : toujours un texte, jamais « undefined »", function () { return tirages().every(function (m) { return typeof m === "string" && m; }); }, true],
          ["200 tirages : pas toujours le même message", function () { var l = tirages(); return l.some(function (m) { return m !== l[0]; }); }, true]
        ];
      },
      checks: [
        ["Un message apparaît quand tu coches une habitude", function (c) { return c.messages.some(function (m) { return has(c.text, m); }); }]
      ]
    },
    {
      id: "supprimer", level: "moyen", kind: "code", fn: "supprimer", title: "Supprimer une habitude",
      objective: "Écris supprimer(habitudes, id) : rester appuyé sur une habitude la supprime.",
      tests: function (f) {
        var d = f.supprimer;
        function liste() { return [{ id: "a", nom: "A" }, { id: "b", nom: "B" }, { id: "c", nom: "C" }]; }
        function ids(l) { return l && l.map ? l.map(function (x) { return x.id; }) : l; }
        return [
          ["enlever celle du milieu", function () { return ids(d(liste(), "b")); }, ["a", "c"]],
          ["enlever la première", function () { return ids(d(liste(), "a")); }, ["b", "c"]],
          ["un id inconnu ne change rien", function () { return ids(d(liste(), "z")); }, ["a", "b", "c"]],
          ["la liste reçue n'est pas modifiée", function () { var l = liste(); d(l, "b"); return ids(l); }, ["a", "b", "c"]],
          ["c'est une nouvelle liste", function () { var l = liste(); return d(l, "b") !== l; }, true]
        ];
      },
      checks: [
        ["Rester appuyé sur une carte la supprime", function (c) {
          var n = cards(c.text);
          if (n > seen.maxCards) seen.maxCards = n;
          return n > 0 && n < seen.maxCards;
        }]
      ]
    },
    {
      id: "ajouter", level: "moyen", kind: "app", fn: "FormulaireAjout", title: "Ajouter une habitude",
      objective: "Passe FORMULAIRE à true, puis complète valider : le bouton « Ajouter » ajoute l'habitude, puis vide le champ.",
      checks: [
        ["Le formulaire s'affiche", function (c) { return c.inputs > 0 && has(c.text, "Ajouter"); }],
        ["Une nouvelle habitude apparaît dans la liste", function (c) { suivreCartes(c.text); return seen.maxCards > seen.minCards; }],
        ["Le champ est vide après l'ajout", function (c) { return seen.maxCards > seen.minCards && c.inputs > 0 && c.inputEmpty; }]
      ]
    },
    {
      id: "sauvegarder", level: "moyen", kind: "code", fn: "sauvegarder", fns: ["sauvegarder", "charger"], title: "Ne rien oublier",
      objective: "Complète sauvegarder et charger avec ranger et relire : l'app retrouve tes coches quand on la relance.",
      tests: function (f, env) {
        var store = env.store;
        var une = [{ id: "a", nom: "Test", emoji: "⭐", jours: [J] }];
        return [
          ["sauvegarder range les habitudes sous la clé \"mes-habitudes\"", function () {
            store.reset();
            return Promise.resolve(f.sauvegarder(une)).then(function () { var t = store.data["mes-habitudes"]; return t === undefined ? "(rien sous cette clé)" : JSON.parse(t); });
          }, une],
          ["charger relit ce qui a été sauvegardé", function () {
            store.reset(); store.data["mes-habitudes"] = JSON.stringify(une);
            return Promise.resolve(f.charger());
          }, une],
          ["charger, sans rien d'enregistré, renvoie les habitudes de départ", function () {
            store.reset();
            return Promise.resolve(f.charger()).then(function (h) { return Array.isArray(h) && h.length && h.every(function (x) { return /^habitude-/.test(x.id); }) ? "tes habitudes de l'étape 2" : h; });
          }, "tes habitudes de l'étape 2"]
        ];
      },
      checks: [
        ["Tes habitudes sont enregistrées (AsyncStorage.setItem)", function (c) { return c.events["storage.set"] > 0; }],
        ["Après « ↻ Relancer », l'app relit tes habitudes (AsyncStorage.getItem)", function (c) { return c.events["storage.found"] > 0; }]
      ]
    },
    {
      id: "position", level: "moyen", kind: "app", fn: "maPosition", title: "Où es-tu ?",
      objective: "Appelle lirePosition() dans maPosition, puis affiche la latitude et la longitude dans Lieu.",
      checks: [
        ["La permission de localisation est demandée", function (c) { return c.events["location.permission"] > 0; }],
        ["La position est lue (getCurrentPositionAsync)", function (c) { return c.events["location.get"] > 0; }],
        ["Le 📍 s'affiche sous la liste", function (c) { return has(c.text, "📍"); }]
      ]
    },
    {
      id: "emoji", level: "difficile", kind: "app", fn: "ChoixEmoji", title: "Choisis ton emoji",
      objective: "Écris ChoixEmoji : une rangée d'emojis à toucher. La prochaine habitude ajoutée prend l'emoji choisi. À faire après « Ajouter une habitude ».",
      checks: [
        ["Les emojis à choisir s'affichent", function (c) { return EMOJIS.filter(function (e) { return has(c.text, e); }).length >= 4; }],
        ["Une nouvelle habitude a l'emoji que tu as choisi", function (c) { return EMOJIS.some(function (e) {
          // Une fois dans la rangée, plus celles que l'élève a déjà mises dans sa liste (étape 2).
          return count(c.text, e) >= 2 + c.habitudes.emojis.filter(function (x) { return x === e; }).length;
        }); }]
      ]
    },
    {
      id: "serie", level: "difficile", kind: "code", fn: "serie", title: "La série 🔥",
      objective: "Écris serie(jours, jour) : le nombre de jours d'affilée, en remontant depuis aujourd'hui (ou hier).",
      tests: function (f) {
        var s = f.serie;
        return [
          ["aucun jour", function () { return s([], J); }, 0],
          ["seulement aujourd'hui", function () { return s([J], J); }, 1],
          ["aujourd'hui et les deux jours d'avant", function () { return s([J2, J1, J], J); }, 3],
          ["pas encore aujourd'hui, mais hier et avant-hier", function () { return s([J2, J1], J); }, 2],
          ["un trou : aujourd'hui, puis il y a deux jours", function () { return s([J, J2], J); }, 1],
          ["dans le désordre", function () { return s([J1, J3, J, J2], J); }, 4]
        ];
      },
      checks: [
        ["Une série 🔥 s'affiche à côté d'une habitude", function (c) { return has(c.text, "🔥"); }]
      ]
    },
    {
      id: "semaine", level: "difficile", kind: "code", fn: "semaine", title: "La semaine en 7 cases",
      objective: "Écris semaine(jours, jour), qui renvoie 7 true / false, puis LigneSemaine, qui affiche ● ou ○ pour chaque jour.",
      tests: function (f) {
        var s = f.semaine, F = false, T = true;
        return [
          ["aucun jour : 7 cases vides", function () { return s([], J); }, [F, F, F, F, F, F, F]],
          ["seulement aujourd'hui : la dernière case", function () { return s([J], J); }, [F, F, F, F, F, F, T]],
          ["hier et il y a trois jours", function () { return s([J1, J3], J); }, [F, F, F, T, F, T, F]],
          ["un jour trop ancien est ignoré", function () { return s(["2026-12-01", J], J); }, [F, F, F, F, F, F, T]],
          ["à cheval sur deux mois", function () { return s(["2026-11-30"], "2026-12-02"); }, [F, F, F, F, T, F, F]]
        ];
      },
      checks: [
        ["Chaque habitude a ses 7 cases", function (c) { var n = count(c.text, "●") + count(c.text, "○"); return n >= 7 && n % 7 === 0; }],
        ["Les jours faits sont pleins ●", function (c) { return has(c.text, "●"); }]
      ]
    },
    {
      id: "photo", level: "difficile", kind: "app", fn: "EcranPhoto", title: "La photo preuve",
      objective: "Passe PHOTO à true, puis écris EcranPhoto : demande la permission, affiche la caméra, prends la photo et renvoie-la avec onPhoto.",
      checks: [
        ["La permission de la caméra est demandée", function (c) { return c.events["camera.permission"] > 0; }],
        ["La caméra s'affiche", function (c) { return c.events["camera.view"] > 0; }],
        ["Une photo est prise (takePictureAsync)", function (c) { return c.events["camera.take"] > 0; }],
        ["La photo apparaît à côté de l'habitude", function (c) { return c.photos > 0; }]
      ]
    },
    {
      id: "secouer", level: "difficile", kind: "code", fn: "estUneSecousse", title: "Secoue ton téléphone",
      objective: "Écris estUneSecousse(mesure), puis branche l'accéléromètre dans useSecousse : une secousse tire un défi.",
      tests: function (f) {
        var e = f.estUneSecousse;
        return [
          ["posé sur la table { x: 0, y: 0, z: 1 }", function () { return e({ x: 0, y: 0, z: 1 }); }, false],
          ["une forte secousse { x: 2, y: 0, z: 1 }", function () { return e({ x: 2, y: 0, z: 1 }); }, true],
          ["un petit mouvement { x: 1, y: 1, z: 1 }", function () { return e({ x: 1, y: 1, z: 1 }); }, false],
          ["une secousse vers le bas { x: 0, y: 0, z: -2 }", function () { return e({ x: 0, y: 0, z: -2 }); }, true]
        ];
      },
      checks: [
        ["L'accéléromètre est écouté (Accelerometer.addListener)", function (c) { return c.events["accel.listen"] > 0; }],
        ["Une secousse affiche un défi 🎲", function (c) { return has(c.text, "🎲"); }]
      ]
    },
    {
      id: "a-toi", level: "libre", kind: "free", title: "Ton idée à toi",
      objective: "Ajoute une idée à toi : un nouvel écran, un mode sombre, des statistiques… Vue « tout le projet » pour tout voir."
    }
  ];
  // Un numéro pour chaque étape (l'ordre de la liste) et la balise de sa zone.
  STEPS.forEach(function (s, i) {
    s.n = i + 1;
    s.mark = s.level ? "BONUS " + s.id : "ÉTAPE " + s.n;
  });

  /* Lance les tests d'une étape. fns : les fonctions de App.js ; env : le faux
   * AsyncStorage des tests (env.store) et les vibrations demandées (env.vibrations).
   * Renvoie une promesse de { ok, results }. */
  function runTests(step, fns, env) {
    var list;
    try { list = step.tests(fns, env); } catch (e) { return Promise.resolve({ ok: false, error: "missing", message: e.message }); }
    // Un test après l'autre : ceux de « sauvegarder » partagent le même faux stockage.
    var results = [];
    return list.reduce(function (chain, t) {
      return chain.then(function () {
        return new Promise(function (resolve) {
          var timer = setTimeout(function () { resolve({ label: t[0], ok: false, expected: t[2], error: "aucune réponse après 2 secondes (un await oublié ?)" }); }, 2000);
          function done(got, err) { clearTimeout(timer); resolve({ label: t[0], ok: !err && same(got, t[2]), got: got, expected: t[2], error: err }); }
          try {
            var v = t[1]();
            if (v && typeof v.then === "function") v.then(function (g) { done(g); }, function (e) { done(undefined, (e && e.message) || String(e)); });
            else done(v);
          } catch (e) { done(undefined, (e && e.message) || String(e)); }
        }).then(function (r) { results.push(r); });
      });
    }, Promise.resolve()).then(function () {
      return { ok: results.every(function (r) { return r.ok; }), results: results };
    });
  }

  var api = { STEPS: STEPS, LEVELS: LEVELS, runTests: runTests, same: same, reset: reset };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.AM_STEPS = api;
})(this);
