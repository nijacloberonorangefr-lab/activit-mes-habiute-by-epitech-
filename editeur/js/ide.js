/* L'éditeur de l'atelier « Mes Habitudes » (application mobile, React Native).
 *
 * Un vrai projet Expo (projet/ : App.js, app.json, package.json, LISEZMOI.txt),
 * édité dans Monaco. À chaque étape, l'éditeur ne montre que la zone de App.js
 * balisée « >>> ÉTAPE n » / « <<< ÉTAPE n ». À droite, un téléphone fait tourner
 * l'app : Babel traduit le JSX, React + react-native-web l'affichent, et
 * js/apercu.js fournit AsyncStorage, la caméra, l'accéléromètre et la position.
 *
 * Le sujet a deux temps : le tronc commun (étapes 1 à 7) et un menu de features
 * au choix, rangées par difficulté (js/steps.js). Une feature a sa zone
 * « >>> BONUS <id> » dans App.js.
 *
 * Pour la plateforme (docs/RUNTIME_PROTOCOL.md) : window.AppMobile.goTo(n | id |
 * nom de l'étape), .current(), .setPlatformMode(on), .focus(), .run(),
 * .storageKeys, .isReady.
 * Aucune requête vers internet : Monaco, Babel et React sont dans lib/.
 *
 * Hors ligne : « ⬇ Emporter » donne aussi l'éditeur complet, à ouvrir chez soi
 * en double-cliquant (file://). Il charge alors js/projet-depart.js
 * (window.AM_TEMPLATES, le projet de départ) et js/mon-projet.js
 * (window.AM_OFFLINE, le travail de l'élève au moment du téléchargement) :
 * fetch() ne marche pas sur file://.
 */
(function () {
  "use strict";
  var C = window.AM_STEPS, STEPS = C.STEPS;
  // v3 : la version débutants. Les zones « ÉTAPE n » n'ont plus le même contenu qu'en v2 :
  // une autre clé, pour ne pas mélanger un ancien projet avec les nouvelles étapes.
  var KEY = "app-mobile-projet-v3";
  var OFFLINE = window.AM_OFFLINE || null;
  var FILES = ["App.js", "app.json", "package.json", "LISEZMOI.txt"];
  var MAIN = "App.js";
  var ZIP_ROOT = "mes-habitudes/";

  var $ = function (s, el) { return (el || document).querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function show(v) { return v === undefined ? "undefined" : JSON.stringify(v); }
  var toastT;
  function toast(t) { var el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { el.hidden = true; }, 3200); }

  /* ---------- État : les fichiers de l'élève, sauvegardés ---------- */
  var S = { files: {}, done: {}, step: 1, mode: "exercice", sim: null };
  try { var raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) { /* stockage indisponible */ }
  // Éditeur hors ligne : le travail emporté arrive avec le zip. Il remplace ce que ce
  // navigateur a gardé seulement si c'est un autre téléchargement (stamp différent).
  if (OFFLINE && OFFLINE.state && S.stamp !== OFFLINE.stamp) {
    S = Object.assign({ files: {}, done: {}, step: 1, mode: "exercice", sim: null }, OFFLINE.state, { stamp: OFFLINE.stamp });
  }
  var saveT;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* idem */ } }, 300); }
  var TEMPLATES = {};

  /* Une nouvelle version du projet atteint l'élève sans effacer son travail :
   * dans App.js, on garde ses zones ÉTAPE et on prend le reste du nouveau fichier ;
   * une zone qu'il n'a pas touchée prend le nouveau code de départ. */
  function mergeZones(mine, fresh, base) {
    var out = fresh.split("\n"), old = mine.split("\n"), bl = base != null ? base.split("\n") : null;
    STEPS
      .map(function (s) { return { o: zoneOf(s, mine), n: zoneOf(s, fresh), b: base != null ? zoneOf(s, base) : null }; })
      .filter(function (z) { return z.o && z.n && z.o.markers && z.n.markers; })
      .filter(function (z) { return !(z.b && z.b.markers && old.slice(z.o.start - 1, z.o.end).join("\n") === bl.slice(z.b.start - 1, z.b.end).join("\n")); })
      .sort(function (a, b) { return b.n.start - a.n.start; })
      .forEach(function (z) { Array.prototype.splice.apply(out, [z.n.start - 1, z.n.end - z.n.start + 1].concat(old.slice(z.o.start - 1, z.o.end))); });
    return out.join("\n");
  }
  function adopt(name, fresh) {
    var mine = S.files[name], base = (S.base || {})[name];
    if (mine == null || mine === fresh || mine === base) return fresh;
    if (name === MAIN) {
      // En mode « tout le projet », l'élève a pu modifier App.js hors des zones : on garde tout.
      var outside = function (t) { return t.replace(/\/\/ >>> (?:[ÉE]TAPE|BONUS)[\s\S]*?\/\/ <<< (?:[ÉE]TAPE \d+|BONUS [\w-]+)/g, ""); };
      if (base != null && outside(mine) !== outside(base)) return mine;
      return mergeZones(mine, fresh, base);
    }
    return mine;
  }
  function loadTemplates() {
    var embedded = window.AM_TEMPLATES || null;
    return Promise.all(FILES.map(function (name) {
      var get = embedded && embedded[name] != null ? Promise.resolve(embedded[name])
        : fetch("projet/" + name, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(name); return r.text(); });
      return get.then(function (t) { TEMPLATES[name] = t; S.files[name] = adopt(name, t); });
    })).then(function () { S.base = Object.assign({}, TEMPLATES); save(); });
  }

  /* ---------- Babel : du JSX au JavaScript que le navigateur comprend ---------- */
  // L'aperçu tourne dans le même onglet que l'éditeur, et l'app se relance toute
  // seule pendant qu'on tape : un `while` pas encore fini (feature « série ») figerait tout,
  // et le code, déjà sauvegardé, figerait aussi la page rechargée. Chaque boucle
  // reçoit donc un compteur qui l'arrête au bout de 1,5 s, avec sa ligne.
  var LIMITE_BOUCLE_MS = 1500;
  function gardeBoucles(babel) {
    var t = babel.types, tpl = babel.template.statement;
    function garder(path) {
      var line = path.node.loc ? path.node.loc.start.line : 0;
      var n = path.scope.generateUidIdentifier("tours"), d = path.scope.generateUidIdentifier("debut");
      var body = path.get("body");
      if (!body.isBlockStatement()) body.replaceWith(t.blockStatement([body.node]));
      path.get("body").unshiftContainer("body", tpl.ast(
        "if (++" + n.name + " % 10000 === 0 && Date.now() - " + d.name + " > " + LIMITE_BOUCLE_MS + ") " +
        "throw new Error(\"Boucle infinie ? La boucle de la ligne " + line + " tourne sans s'arrêter. " +
        "Vérifie qu'à chaque tour elle avance vers sa fin.\");"));
      path.insertBefore(tpl.ast("var " + n.name + " = 0, " + d.name + " = Date.now();"));
    }
    return { visitor: { WhileStatement: garder, DoWhileStatement: garder, ForStatement: garder } };
  }
  function compile(src) {
    // retainLines : la ligne 57 du code traduit est la ligne 57 de App.js, pour les erreurs.
    return Babel.transform(src, {
      filename: "App.js", sourceType: "module", retainLines: true,
      presets: [["react", { runtime: "classic" }]],
      plugins: [gardeBoucles, "transform-modules-commonjs"]
    }).code;
  }

  /* ---------- L'éditeur : Monaco, ou une zone de texte si Monaco manque ---------- */
  var ed = null, models = {}, openName = null, decorations = [], exModel = null, zoneView = null;
  var LANG = { js: "javascript", json: "json", txt: "plaintext" };
  function langOf(name) { return LANG[name.split(".").pop()] || "plaintext"; }
  window.MonacoEnvironment = { getWorkerUrl: function () { return "lib/monaco/vs/base/worker/workerMain.js"; } };

  function startMonaco() {
    return new Promise(function (resolve, reject) {
      if (typeof require === "undefined") { reject(new Error("monaco absent")); return; }
      var timer = setTimeout(function () { reject(new Error("monaco trop long")); }, 15000);
      require.config({ paths: { vs: "lib/monaco/vs" } });
      require(["vs/editor/editor.main"], function () {
        clearTimeout(timer);
        var js = monaco.languages.typescript.javascriptDefaults;
        js.setCompilerOptions({ jsx: monaco.languages.typescript.JsxEmit.React, allowJs: true, allowNonTsExtensions: true, target: monaco.languages.typescript.ScriptTarget.ES2020 });
        // La syntaxe est vérifiée par Babel à chaque frappe, et dite en français (js/erreurs.js).
        js.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: true });
        var editor = monaco.editor.create($("#editor"), {
          theme: "vs-dark", automaticLayout: true, minimap: { enabled: false }, fontSize: 13.5, wordWrap: "on",
          scrollBeyondLastLine: false, tabSize: 2, insertSpaces: true, folding: true, glyphMargin: false,
          // Rien n'apparaît que l'élève n'ait tapé (mêmes réglages que les autres runtimes).
          autoClosingBrackets: "never", autoClosingQuotes: "never", autoClosingComments: "never", autoClosingDelete: "never",
          autoClosingOvertype: "never", autoSurround: "never", quickSuggestions: false, suggestOnTriggerCharacters: false,
          acceptSuggestionOnEnter: "off", acceptSuggestionOnCommitCharacter: false, wordBasedSuggestions: "off",
          snippetSuggestions: "none", tabCompletion: "off", inlineSuggest: { enabled: false }, parameterHints: { enabled: false },
          codeLens: false, lightbulb: { enabled: false }, formatOnType: false, formatOnPaste: false, autoIndent: "keep", dragAndDrop: false
        });
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, function () { runApp(); });
        resolve(monacoWrapper(editor));
      }, function (err) { clearTimeout(timer); reject(err); });
    });
  }

  function monacoWrapper(editor) {
    var markOwner = "babel";
    return {
      kind: "monaco",
      open: function (name) {
        if (!models[name]) {
          models[name] = monaco.editor.createModel(S.files[name], langOf(name), monaco.Uri.parse("file:///" + name));
          models[name].onDidChangeContent(function () { S.files[name] = models[name].getValue(); changed(); });
        }
        if (models[name].getValue() !== S.files[name]) models[name].setValue(S.files[name]);
        editor.updateOptions({ lineNumbers: "on" });
        editor.setModel(models[name]);
      },
      showZone: function (step) {
        var zt = zoneText(step); if (!zt) return false;
        var old = exModel;
        exModel = monaco.editor.createModel(zt.text, "javascript", monaco.Uri.parse("file:///etape-" + step.n + "-" + Date.now() + ".jsx"));
        exModel.onDidChangeContent(function () { spliceZone(step, exModel.getValue()); changed(); });
        decorations = editor.deltaDecorations(decorations, []);
        editor.setModel(exModel);
        if (old) old.dispose();
        var offset = zt.from - 1;
        editor.updateOptions({ lineNumbers: function (n) { return String(n + offset); } });
        var line = Math.min(zt.cursor, exModel.getLineCount());
        editor.setPosition({ lineNumber: line, column: exModel.getLineMaxColumn(line) });
        editor.setScrollLeft(0); editor.revealLine(1);
        return true;
      },
      reset: function (name) { if (models[name]) models[name].setValue(S.files[name]); },
      focus: function () { editor.focus(); },
      goLine: function (line) {
        if (zoneView && line >= zoneView.from && line <= zoneView.to) { line = line - zoneView.from + 1; }
        else if (zoneView) { openFile(MAIN); }
        editor.revealLineInCenter(line); editor.setPosition({ lineNumber: line, column: 1 }); editor.focus();
      },
      // Souligne l'erreur de syntaxe trouvée par Babel (numéro de ligne de App.js).
      mark: function (err) {
        var model = editor.getModel(); if (!model) return;
        monaco.editor.getModels().forEach(function (m) { monaco.editor.setModelMarkers(m, markOwner, []); });
        if (!err) return;
        var line = err.line;
        if (zoneView) line = line - zoneView.from + 1;
        if (line < 1 || line > model.getLineCount()) return;
        monaco.editor.setModelMarkers(model, markOwner, [{ startLineNumber: line, endLineNumber: line, startColumn: 1, endColumn: model.getLineMaxColumn(line), message: err.message, severity: monaco.MarkerSeverity.Error }]);
      },
      highlight: function (start, end, cursorLine) {
        decorations = editor.deltaDecorations(decorations, start ? [{
          range: new monaco.Range(start, 1, end, 1),
          options: { isWholeLine: true, className: "zone-etape", linesDecorationsClassName: "zone-marge" }
        }] : []);
        if (!start) return;
        editor.setPosition({ lineNumber: cursorLine, column: 1 });
        editor.revealLineNearTop(start);
      }
    };
  }

  function textareaWrapper() {
    var ta = document.createElement("textarea"); ta.className = "fallback"; ta.spellcheck = false;
    $("#editor").appendChild(ta);
    var taStep = null;
    ta.addEventListener("input", function () {
      if (taStep) spliceZone(taStep, ta.value); else S.files[openName] = ta.value;
      changed();
    });
    return {
      kind: "textarea",
      open: function (name) { taStep = null; ta.value = S.files[name]; },
      showZone: function (step) { var zt = zoneText(step); if (!zt) return false; taStep = step; ta.value = zt.text; return true; },
      reset: function (name) { ta.value = S.files[name]; },
      focus: function () { ta.focus(); },
      goLine: function () { ta.focus(); },
      mark: function () {},
      highlight: function () {}
    };
  }

  /* ---------- Fichiers ---------- */
  function renderFiles() {
    var box = $("#fileList"); box.innerHTML = "";
    FILES.forEach(function (name) {
      var b = document.createElement("button");
      b.type = "button"; b.className = name === openName && !zoneView ? "open" : "";
      b.innerHTML = esc(name) + (S.files[name] !== TEMPLATES[name] ? '<span class="dot" title="Modifié"></span>' : "");
      b.onclick = function () { openFile(name); };
      box.appendChild(b);
    });
    $("#editorTab").innerHTML = zoneView
      ? "<b>App.js</b> · " + esc(zoneView.label) + ", lignes " + zoneView.from + " à " + zoneView.to + " (le reste du fichier est caché)"
      : "";
    $("#btnResetZone").hidden = !zoneView;
    $("#btnRestore").hidden = !!zoneView || S.mode !== "projet";
  }
  function openFile(name) {
    if (S.mode !== "projet") applyMode("projet");
    zoneView = null; openName = name; ed.open(name); ed.highlight(null); renderFiles();
  }

  function applyMode(m) {
    S.mode = m === "projet" ? "projet" : "exercice"; save();
    document.body.classList.toggle("mode-exercice", S.mode === "exercice");
    $("#btnMode").textContent = S.mode === "projet" ? "🎯 Revenir à l'étape" : "🗂 Voir tout le projet";
  }
  $("#btnMode").onclick = function () { applyMode(S.mode === "projet" ? "exercice" : "projet"); if (ed) focusStep(); };

  var restoreArmed = false;
  $("#btnRestore").onclick = function () {
    var b = $("#btnRestore");
    if (!restoreArmed) { restoreArmed = true; b.textContent = "Sûr ? Clique encore (tes changements de " + openName + " seront perdus)"; setTimeout(function () { restoreArmed = false; b.textContent = "Remettre ce fichier d'origine"; }, 4000); return; }
    restoreArmed = false; b.textContent = "Remettre ce fichier d'origine";
    S.files[openName] = TEMPLATES[openName]; save(); ed.reset(openName); renderFiles(); runApp();
    toast(openName + " remis comme au départ.");
  };

  var resetArmed = false;
  $("#btnResetZone").onclick = function () {
    var b = $("#btnResetZone"), s = stepOf(current);
    if (!resetArmed) { resetArmed = true; b.textContent = "Sûr ? Clique encore"; setTimeout(function () { resetArmed = false; b.textContent = "Remettre le code de départ"; }, 4000); return; }
    resetArmed = false; b.textContent = "Remettre le code de départ";
    var orig = zoneText(s, TEMPLATES[MAIN]);
    if (orig && spliceZone(s, orig.text)) { focusStep(); runApp(); toast("Code de départ remis pour " + labelOf(s) + "."); }
  };

  /* ---------- La zone de chaque étape ---------- */
  // « ÉTAPE 3 » ou « BONUS serie » : la balise de la zone, tolérante sur É/E et les espaces.
  function markRe(step) {
    return step.mark.replace(/^[ÉE]TAPE/, "[ÉE]TAPE").replace(/-/g, "\\-").replace(/ /g, "\\s*") + "(?![\\w-])";
  }
  function zoneOf(step, text) {
    var lines = (text != null ? text : S.files[MAIN] || "").split("\n"), start = 0, end = 0;
    if (!step.mark) return null;
    var open = new RegExp(">>>\\s*" + markRe(step), "i"), close = new RegExp("<<<\\s*" + markRe(step), "i");
    lines.forEach(function (l, i) {
      if (open.test(l)) start = i + 1;
      if (close.test(l)) end = i + 1;
    });
    var markers = !!(start && end > start);
    if (!markers && step.fn) {
      // Marqueurs effacés : on retrouve la fonction et son accolade fermante.
      start = 0;
      lines.forEach(function (l, i) { if (!start && new RegExp("function\\s+" + step.fn + "\\s*\\(").test(l)) start = i + 1; });
      if (start) {
        var depth = 0, seen = false;
        for (var i = start - 1; i < lines.length; i++) {
          for (var j = 0; j < lines[i].length; j++) { var ch = lines[i][j]; if (ch === "{") { depth++; seen = true; } if (ch === "}") depth--; }
          if (seen && depth <= 0) { end = i + 1; break; }
        }
      }
    }
    if (!(start && end >= start)) return null;
    var cursor = start;
    for (var k = start; k <= end; k++) { if (/À COMPLÉTER|A COMPLETER/i.test(lines[k - 1] || "")) { cursor = k; break; } }
    if (cursor === start) cursor = Math.min(end, start + 1);
    return { start: start, end: end, cursor: cursor, markers: markers };
  }
  function innerOf(z) { return z.markers ? { a: z.start + 1, b: z.end - 1 } : { a: z.start, b: z.end }; }
  function zoneText(step, text) {
    var src = text != null ? text : S.files[MAIN], z = zoneOf(step, src); if (!z) return null;
    var r = innerOf(z), lines = src.split("\n");
    return { text: lines.slice(r.a - 1, r.b).join("\n"), from: r.a, to: r.b, cursor: Math.max(1, z.cursor - r.a + 1) };
  }
  function spliceZone(step, inner) {
    var z = zoneOf(step); if (!z) return false;
    var r = innerOf(z), lines = S.files[MAIN].split("\n"), add = inner.split("\n");
    S.files[MAIN] = lines.slice(0, r.a - 1).concat(add, lines.slice(r.b)).join("\n");
    if (zoneView) zoneView.to = r.a + add.length - 1;
    return true;
  }

  /* ---------- Étapes ---------- */
  // Le tronc commun : des boutons numérotés. Les features : un menu, rangé par niveau.
  var LEVELS = C.LEVELS || {};
  var current = 1, platform = false;
  function stepOf(n) { return STEPS[n - 1]; }
  function labelOf(s) { return s.level ? "la feature « " + s.title + " »" : "l'étape " + s.n; }
  function shortOf(s) { return s.level ? (LEVELS[s.level] || {}).icon + " " + s.title : "étape " + s.n; }
  function renderSteps() {
    var nav = $("#steps"); nav.innerHTML = "";
    STEPS.filter(function (s) { return !s.level; }).forEach(function (s) {
      var b = document.createElement("button"); b.type = "button";
      b.className = "step" + (s.n === current ? " now" : "") + (S.done[s.id] ? " done" : "");
      b.textContent = s.n; b.title = "Étape " + s.n + " : " + s.title; b.setAttribute("aria-label", b.title);
      if (s.n === current) b.setAttribute("aria-current", "step");
      b.onclick = function () { goTo(s.n); };
      nav.appendChild(b);
    });
    var cur = stepOf(current), feat = document.createElement("button");
    feat.type = "button"; feat.id = "btnFeatures";
    feat.className = "btn small features" + (cur.level ? " now lvl-" + cur.level : "");
    feat.setAttribute("aria-haspopup", "true");
    feat.textContent = cur.level ? (LEVELS[cur.level] || {}).icon + " " + cur.title + " ▾" : "✨ Features ▾";
    feat.title = "Les features au choix : facile, moyen, difficile";
    feat.onclick = function (e) { e.stopPropagation(); toggleMenu(); };
    nav.appendChild(feat);
    renderMenu();
  }
  function renderMenu() {
    var menu = $("#featureMenu"); if (!menu) return;
    var html = '<p class="menu-intro">Le tronc commun fini, choisis tes features, dans l\'ordre que tu veux.</p>';
    ["facile", "moyen", "difficile", "libre"].forEach(function (lvl) {
      var list = STEPS.filter(function (s) { return s.level === lvl; }); if (!list.length) return;
      html += '<div class="menu-level lvl-' + lvl + '"><b>' + (LEVELS[lvl] || {}).icon + " " + esc((LEVELS[lvl] || {}).label || lvl) + "</b>";
      list.forEach(function (s) {
        html += '<button type="button" data-step="' + s.n + '" class="' + (s.n === current ? "now" : "") + '">' +
          (S.done[s.id] ? "✓ " : "") + esc(s.title) + "</button>";
      });
      html += "</div>";
    });
    menu.innerHTML = html;
    menu.querySelectorAll("button[data-step]").forEach(function (b) { b.onclick = function () { closeMenu(); goTo(parseInt(b.dataset.step, 10)); }; });
  }
  function toggleMenu() { var m = $("#featureMenu"); if (m) m.hidden = !m.hidden; }
  function closeMenu() { var m = $("#featureMenu"); if (m) m.hidden = true; }
  document.addEventListener("click", function (e) { var m = $("#featureMenu"); if (m && !m.hidden && !m.contains(e.target)) closeMenu(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  function focusStep() {
    var s = stepOf(current);
    zoneView = null;
    if (zoneOf(s) && S.mode !== "projet" && ed.showZone(s)) {
      var zt = zoneText(s); zoneView = { n: s.n, label: shortOf(s), from: zt.from, to: zt.to }; openName = MAIN;
      renderFiles(); markSyntax(); return;
    }
    if (!openName || s.fn) openName = MAIN;
    ed.open(openName); renderFiles();
    var z = openName === MAIN ? zoneOf(s) : null;
    if (z) ed.highlight(z.start, z.end, z.cursor); else ed.highlight(null);
    markSyntax();
  }
  function norm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  // n : un numéro (1 à STEPS.length), l'id d'une étape, ou son nom tel que la
  // plateforme l'affiche (« 🟡 La série 🔥 », « Étape 3 : Cocher une habitude »).
  function find(n) {
    if (typeof n === "number" || /^\d+$/.test(String(n))) return stepOf(parseInt(n, 10)) || null;
    var byId = STEPS.filter(function (s) { return s.id === n; })[0]; if (byId) return byId;
    var m = /[ÉE]tape\s*(\d+)/i.exec(String(n)); if (m) return stepOf(parseInt(m[1], 10)) || null;
    var name = norm(n);
    return STEPS.filter(function (s) { return s.level && norm(s.title) && name.indexOf(norm(s.title)) >= 0; })[0] || null;
  }
  function goTo(n) {
    var s = find(n);
    if (!s) return false;
    current = s.n; S.step = s.n; save();
    var head = s.level ? (LEVELS[s.level] || {}).icon + " " + esc((LEVELS[s.level] || {}).label) + " · " + esc(s.title) : "Étape " + s.n + " · " + esc(s.title);
    $("#objective").innerHTML = "<b>" + head + "</b> : " +
      esc(s.objective).replace(/\b(App\.js|AsyncStorage|onAjouter|onPhoto|onLongPress|useSecousse|expo-location|MON_THEME|Expo Go|Expo Snack)\b/g, "<code>$1</code>");
    $("#objective").className = "objective" + (s.level ? " lvl-" + s.level : "");
    $("#tabTests").hidden = s.kind !== "code";
    $("#btnPhone").classList.toggle("attention", s.kind === "phone");
    if (s.kind !== "code" && $("#tabTests").classList.contains("on")) panel("checks");
    renderSteps();
    if (ed) focusStep();
    renderTestsPanel();
    renderChecks(true);
    return true;
  }

  /* ---------- Panneau du bas ---------- */
  function panel(name) {
    document.querySelectorAll(".panel-tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.panel === name); });
    document.querySelectorAll(".panel-body").forEach(function (d) { d.hidden = d.dataset.body !== name; });
    if (name === "checks") renderChecks(true);
  }
  document.querySelectorAll(".panel-tabs button").forEach(function (b) { b.onclick = function () { panel(b.dataset.panel); }; });

  /* Les vérifications : on regarde l'app qui tourne dans le téléphone. */
  var events = {};
  // Ce que l'élève a écrit dans une zone : les textes entre guillemets (sans les
  // commentaires), ou seulement ceux qui suivent une clé (« nom: "..." »).
  function textesDe(id, cle) {
    var z = zoneText(STEPS.filter(function (s) { return s.id === id; })[0]), out = [], m;
    if (!z) return out;
    var re = new RegExp((cle ? cle + "\\s*:\\s*" : "") + "([\"'`])((?:\\\\.|(?!\\1).)*)\\1", "g");
    var src = z.text.replace(/^\s*\/\/.*$/gm, "");
    while ((m = re.exec(src))) { var v = m[2].replace(/\\(.)/g, "$1").trim(); if (v) out.push(v); }
    return out;
  }
  function habitudesEcrites() { return { noms: textesDe("habitudes", "nom"), emojis: textesDe("habitudes", "emoji") }; }
  function context() {
    var c = { text: "", events: events, inputs: 0, inputEmpty: true, photos: 0, headerColor: null, screenColor: null, colors: [], habitudes: habitudesEcrites(), accent: textesDe("couleurs", "accent")[0] || "", messages: textesDe("encouragement"), largeurs: [] };
    try {
      var doc = preview.contentDocument, root = doc && doc.getElementById("root");
      if (!root) return c;
      c.text = root.innerText || "";
      var inputs = root.querySelectorAll("input, textarea");
      c.inputs = inputs.length;
      c.inputEmpty = Array.prototype.every.call(inputs, function (i) { return !i.value; });
      c.photos = Array.prototype.filter.call(root.querySelectorAll("img, [style*='data:image']"), function (el) {
        return /data:image/.test(el.getAttribute("src") || "") || /data:image/.test(el.getAttribute("style") || "");
      }).length;
      var screen = root.firstElementChild, head = screen && screen.firstElementChild;
      if (head) c.headerColor = getComputedStyle(head).backgroundColor;
      if (screen) c.screenColor = getComputedStyle(screen).backgroundColor;
      // Les couleurs de fond de l'app, sauf l'en-tête (étape 1) : pour la feature « couleurs ».
      var seenColors = {};
      Array.prototype.forEach.call(root.querySelectorAll("*"), function (el) {
        if (head && head.contains(el)) return;
        var bg = getComputedStyle(el).backgroundColor;
        if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") seenColors[bg] = true;
      });
      c.colors = Object.keys(seenColors);
      // Les largeurs en % écrites dans un style : pour la feature « barre ».
      Array.prototype.forEach.call(root.querySelectorAll("[style*='width']"), function (el) {
        if (/%$/.test(el.style.width)) c.largeurs.push(el.style.width);
      });
    } catch (e) { /* l'aperçu se recharge */ }
    return c;
  }
  var lastChecks = "";
  function renderChecks(force) {
    var body = $("#checksBody"), s = stepOf(current);
    if (body.hidden && !force) return;
    var html = "";
    if (s.kind === "phone") {
      html = '<p class="note">Clique sur <b>📲 Sur mon téléphone</b>, en haut à droite, et suis les cinq étapes. Quand ton app tourne sur ton téléphone, montre-la à un encadrant.</p>';
    } else if (s.kind === "stores") {
      html = '<p class="note">Cette étape se passe dans le sujet : lis la partie sur les stores et réponds au quiz.</p>';
    } else if (s.kind === "free") {
      html = '<p class="note">Clique sur <b>🗂 Voir tout le projet</b> : tout App.js est à toi. Un mode sombre, un écran de statistiques, des habitudes de départ à toi… Quand ton idée marche, montre-la à un encadrant.</p>';
    } else {
      var c = context(), checks = s.checks || [];
      html = '<p class="note">' + (s.kind === "code" ? "Fais d'abord passer les <b>Tests</b>. Ensuite, utilise ton app dans le téléphone : " : "Complète la zone, puis utilise ton app dans le téléphone : ") +
        "chaque ligne devient verte quand l'app le fait. Quand tout est vert, montre-le à un encadrant.</p>";
      checks.forEach(function (k) {
        var ok = false; try { ok = !!k[1](c); } catch (e) { ok = false; }
        html += '<div class="check ' + (ok ? "ok" : "wait") + '">' + (ok ? "✓ " : "○ ") + esc(k[0]) + "</div>";
      });
      html += hintFor(s);
    }
    if (html !== lastChecks || force) { body.innerHTML = html; lastChecks = html; }
  }
  var HINTS = {
    habitudes: "Une habitude par ligne, entre accolades, avec une virgule à la fin de la ligne.",
    cocher: "Touche une carte dans le téléphone, attends de voir ✅, puis touche-la encore.",
    compteur: "Coche et décoche une habitude : le compteur doit suivre.",
    vibration: "Sur l'ordinateur, le téléphone dessiné tremble quand il vibre. Sur un vrai téléphone, tu le sens !",
    bravo: "Coche toutes tes habitudes, puis décoches-en une.",
    couleurs: "Les couleurs sont dans <code>MON_THEME</code>. Garde un texte lisible sur le fond !",
    ajouter: "Passe <code>FORMULAIRE</code> à <code>true</code> : le formulaire apparaît sous la liste. Tape un nom, puis touche <b>Ajouter</b>.",
    supprimer: "Reste appuyé une seconde sur une carte. Clique sur <b>↻ Relancer l'app</b> pour la faire revenir.",
    sauvegarder: "Pour vérifier : coche une habitude, puis clique sur <b>↻ Relancer l'app</b>. Elle doit rester cochée.",
    emoji: "Touche un emoji, puis ajoute une habitude avec le formulaire (feature « Ajouter une habitude »).",
    position: "La position vient des deux cases 📍 sous le téléphone. Coche une habitude pour la lire.",
    photo: "Passe <code>PHOTO</code> à <code>true</code>, puis touche le 📷 à droite d'une habitude. Pas de webcam ? L'aperçu simule une caméra.",
    secouer: "Sur l'ordinateur, clique sur <b>📳 Secouer</b> sous le téléphone. Sur un vrai téléphone, secoue-le !",
    semaine: "La dernière case est aujourd'hui. Coche une habitude : sa dernière case se remplit."
  };
  function hintFor(s) { return HINTS[s.id] ? '<p class="note">' + HINTS[s.id] + "</p>" : ""; }
  setInterval(function () { renderChecks(false); }, 700);

  function renderTestsPanel(results) {
    var s = stepOf(current), body = $("#testsBody");
    if (s.kind !== "code") { body.innerHTML = ""; return; }
    body.innerHTML = '<p><button class="btn run small" id="btnTests" type="button">▶ Lancer les tests</button></p>' +
      (results || '<p class="note">Les tests appellent ta fonction avec des exemples et comparent sa réponse à celle attendue.</p>');
    $("#btnTests").onclick = runTests;
  }

  /* Les fonctions de App.js, pour les tests : on exécute le fichier avec de faux
   * modules (rien n'est affiché) et on récupère ses fonctions par leur nom. */
  var fakeStore = { data: {}, reset: function () { this.data = {}; } };
  var FakeAsyncStorage = {
    getItem: function (k) { return Promise.resolve(Object.prototype.hasOwnProperty.call(fakeStore.data, k) ? fakeStore.data[k] : null); },
    setItem: function (k, v) {
      if (typeof v !== "string") return Promise.reject(new Error("AsyncStorage.setItem attend du texte. Transforme ta valeur avec JSON.stringify(...)."));
      fakeStore.data[k] = v; return Promise.resolve();
    },
    removeItem: function (k) { delete fakeStore.data[k]; return Promise.resolve(); }
  };
  var testEnv = { store: fakeStore, vibrations: [] };
  var FakeVibration = {
    vibrate: function (p) { testEnv.vibrations.push(p === undefined ? 400 : p); },
    cancel: function () {}
  };
  function functionsOf(src) {
    var names = ["basculer", "sauvegarder", "charger", "serie", "estUneSecousse", "maPosition", "quandOnCoche", "supprimer", "semaine", "encouragement", "jourAvant", "aujourdhui"];
    var expose = "\n;module.__fns = {" + names.map(function (n) { return n + ": typeof " + n + " === \"function\" ? " + n + " : undefined"; }).join(", ") + "};";
    var code = compile(src + expose);
    var R = window.RNW, mods = {
      "react": R.React,
      "react-native": Object.assign({}, R.RN, { Vibration: FakeVibration }),
      "@react-native-async-storage/async-storage": { __esModule: true, default: FakeAsyncStorage },
      "expo-camera": { CameraView: function () { return null; }, useCameraPermissions: function () { return [null, function () {}]; } },
      "expo-sensors": { Accelerometer: { addListener: function () { return { remove: function () {} }; }, setUpdateInterval: function () {} } },
      "expo-location": { requestForegroundPermissionsAsync: function () { return Promise.resolve({ status: "granted" }); }, getCurrentPositionAsync: function () { return Promise.resolve({ coords: { latitude: 0, longitude: 0 } }); }, getLastKnownPositionAsync: function () { return Promise.resolve({ coords: { latitude: 0, longitude: 0 } }); } },
      "expo-status-bar": { StatusBar: function () { return null; } }
    };
    var module = { exports: {} };
    var factory = (0, eval)("(function (require, module, exports, React) {" + code + "\n})\n//# sourceURL=App.js");
    factory(function (n) { if (mods[n]) return mods[n]; throw new Error("module inconnu : " + n); }, module, module.exports, R.React);
    return module.__fns;
  }

  function runTests() {
    var s = stepOf(current); if (s.kind !== "code") return;
    var fns;
    try { fns = functionsOf(S.files[MAIN]); }
    catch (e) {
      renderTestsPanel('<div class="res bad">App.js ne se lance pas : ' + esc(window.AM_ERREURS.execution(window.AM_ERREURS.syntaxe(String(e.message).replace(/^\/?App\.js: /, "").split("\n")[0]))) + "\nRegarde la ligne indiquée : parenthèses, accolades { }, guillemets.</div>");
      panel("tests"); return;
    }
    var need = s.fns || [s.fn];
    var missing = need.filter(function (n) { return typeof fns[n] !== "function"; });
    if (missing.length) {
      renderTestsPanel('<div class="res bad">Je ne trouve pas de fonction nommée ' + missing.join(" ni ") + " dans App.js. Ne change pas son nom.</div>");
      panel("tests"); return;
    }
    $("#btnTests").disabled = true;
    C.runTests(s, fns, testEnv).then(function (r) {
      var html = "", passed = r.results ? r.results.filter(function (t) { return t.ok; }).length : 0;
      if (r.error) html = '<div class="res bad">' + esc(r.message || r.error) + "</div>";
      else {
        if (!r.ok) html += '<div class="res sum">' + passed + " / " + r.results.length + " tests réussis</div>";
        r.results.forEach(function (t) {
          html += '<div class="res ' + (t.ok ? "ok" : "bad") + '">' + (t.ok ? "✓ " : "✗ ") + esc(t.label) +
            (t.ok ? "" : "\n   attendu : " + esc(show(t.expected)) + "\n   obtenu  : " + esc(t.error ? "erreur : " + t.error : show(t.got))) + "</div>";
        });
        if (r.ok) html += '<div class="res ok">Tous les tests passent ! Regarde maintenant l\'onglet « Ce que tu dois voir ».</div>';
      }
      S.done[s.id] = !!r.ok; save(); renderSteps();
      renderTestsPanel(html); panel("tests");
      if (r.ok) runApp();
    });
  }

  /* ---------- Le téléphone : lancer l'app ---------- */
  var preview = $("#preview");
  var base = new URL(".", location.href).href;
  var SIM_DEFAULT = { position: { latitude: 43.6119, longitude: 3.8772 }, tilt: { x: 0, y: 0 } };
  var sim = { position: (S.sim && S.sim.position) || SIM_DEFAULT.position, tilt: SIM_DEFAULT.tilt, shakeUntil: 0 };
  // Ce que l'aperçu appelle (js/apercu.js).
  window.AppMobileApercu = {
    sim: sim,
    event: function (name) {
      events[name] = (events[name] || 0) + 1;
      if (name === "vibrate") { var ph = $(".phone"); ph.classList.remove("vibre"); void ph.offsetWidth; ph.classList.add("vibre"); }
    },
    error: function (msg, line) { addConsole("err", msg, line); },
    log: function (msg) { addConsole("log", msg); },
    started: function () { }
  };

  var lastSyntax = null;
  function markSyntax() { if (ed) ed.mark(lastSyntax); }
  function showStatus(err) {
    var st = $("#status");
    if (!err) { st.hidden = true; return; }
    st.textContent = "⚠ Erreur dans App.js, ligne " + err.line + " : " + err.message + " (l'app garde ta dernière version qui marchait)";
    st.hidden = false;
    st.onclick = function () { ed.goLine(err.line); };
  }
  function syntaxError(e) {
    var line = (e.loc && e.loc.line) || 0;
    var msg = String(e.message || e).replace(/^\/?App\.js: /, "").split("\n")[0].replace(/\s*\(\d+:\d+\)\s*$/, "");
    var err = { line: line, message: window.AM_ERREURS.syntaxe(msg) };
    // Une accolade oubliée n'est vue par Babel que bien plus bas, dans du code que
    // l'élève n'a pas écrit et ne voit pas. Si l'erreur disparaît quand on remet le
    // code de départ dans sa zone, c'est sa zone qui est en cause : on l'y ramène.
    if (zoneView && (line < zoneView.from || line > zoneView.to) && zoneEnCause()) {
      err.line = zoneView.to;
      err.message = "il manque un signe dans ta partie. Vérifie que chaque ( { [ ouvert est refermé, et que chaque balise <Text> a son </Text>.";
    }
    return err;
  }
  function zoneEnCause() {
    var z = zoneOf(stepOf(current)), orig = zoneText(stepOf(current), TEMPLATES[MAIN]);
    if (!z || !orig) return false;
    var r = innerOf(z), lines = S.files[MAIN].split("\n");
    try { compile(lines.slice(0, r.a - 1).concat(orig.text.split("\n"), lines.slice(r.b)).join("\n")); return true; }
    catch (e) { return false; }
  }

  function runApp() {
    var code;
    try { code = compile(S.files[MAIN]); lastSyntax = null; }
    catch (e) {
      lastSyntax = syntaxError(e); showStatus(lastSyntax); markSyntax();
      // Rien ne tourne encore (premier lancement) : l'écran rouge, comme dans Expo.
      if (!preview.srcdoc) preview.srcdoc = '<!doctype html><html><body style="margin:0;background:#c0392b;color:white;font-family:system-ui,sans-serif;padding:40px 16px">' +
        "<b>Erreur de syntaxe · App.js, ligne " + lastSyntax.line + "</b><pre style=\"white-space:pre-wrap\">" + esc(lastSyntax.message) + "</pre></body></html>";
      return false;
    }
    showStatus(null); markSyntax();
    events = {}; if (C.reset) C.reset();
    clearConsole();
    var json = JSON.stringify(code).replace(/</g, "\\u003c");
    preview.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><base href="' + esc(base) + '">' +
      '<style>html,body,#root{height:100%;margin:0}body{font-family:system-ui,-apple-system,Roboto,sans-serif;overflow:hidden}#root{display:flex}#root input,#root textarea{min-width:0}' +
      '#redbox{position:fixed;inset:0;background:#c0392b;color:white;padding:40px 16px 16px;overflow:auto;z-index:9}#redbox pre{white-space:pre-wrap;font-size:13px}#redbox small{opacity:.85}</style></head>' +
      '<body><div id="root"></div><div id="redbox" hidden></div>' +
      '<script src="lib/rn.js"><\/script><script src="js/erreurs.js"><\/script><script src="js/apercu.js"><\/script>' +
      "<script>AppMobileLancer(" + json + ");<\/script></body></html>";
    return true;
  }
  $("#btnRun").onclick = function () { if (runApp()) toast("App relancée."); };

  // L'app se relance toute seule quand le code change et qu'il est correct.
  var runT;
  function changed() {
    save(); renderFiles();
    clearTimeout(runT);
    runT = setTimeout(function () { if (openName === MAIN || zoneView) runApp(); }, 900);
  }

  var errors = 0;
  function clearConsole() { $("#consoleList").innerHTML = ""; errors = 0; $("#consoleCount").hidden = true; }
  function addConsole(type, msg, line) {
    var li = document.createElement("li");
    if (type === "err") { li.className = "err"; errors++; $("#consoleCount").textContent = errors; $("#consoleCount").hidden = false; }
    if (line) {
      var a = document.createElement("span"); a.className = "where"; a.textContent = "App.js:" + line;
      a.onclick = function () { ed.goLine(line); };
      li.appendChild(a);
    }
    li.appendChild(document.createTextNode(msg));
    $("#consoleList").appendChild(li);
  }

  /* ---------- Le simulateur sous le téléphone ---------- */
  $("#simLat").value = sim.position.latitude; $("#simLon").value = sim.position.longitude;
  function readPos() {
    var la = parseFloat($("#simLat").value), lo = parseFloat($("#simLon").value);
    if (isFinite(la) && isFinite(lo)) { sim.position = { latitude: la, longitude: lo }; S.sim = { position: sim.position }; save(); }
  }
  $("#simLat").onchange = readPos; $("#simLon").onchange = readPos;
  $("#simShake").onclick = function () { sim.shakeUntil = Date.now() + 700; };
  var wipeArmed = false;
  $("#simWipe").onclick = function () {
    var b = $("#simWipe");
    if (!wipeArmed) { wipeArmed = true; b.textContent = "Sûr ? Clique encore"; setTimeout(function () { wipeArmed = false; b.textContent = "🗑 Effacer les données de l'app"; }, 4000); return; }
    wipeArmed = false; b.textContent = "🗑 Effacer les données de l'app";
    var drop = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf("app-mobile-donnees:") === 0 || k === "app-mobile-permissions") drop.push(k); }
    drop.forEach(function (k) { localStorage.removeItem(k); });
    runApp(); toast("Données de l'app effacées : elle repart de zéro.");
  };
  function tick() { var d = new Date(); $("#clock").textContent = d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); }
  tick(); setInterval(tick, 10000);

  /* ---------- Sur mon téléphone ---------- */
  $("#btnPhone").onclick = function () { $("#phoneModal").hidden = false; };
  $("#phoneClose").onclick = function () { $("#phoneModal").hidden = true; };
  $("#phoneModal").onclick = function (e) { if (e.target === this) this.hidden = true; };
  $("#btnCopy").onclick = function () {
    var text = S.files[MAIN];
    function done() { toast("App.js copié : colle-le dans Snack (Ctrl+V)."); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("Copie impossible : ouvre App.js en mode « tout le projet » et copie-le à la main."); }
      ta.remove();
    }
  };

  /* ---------- Emporter : l'éditeur complet, ou le projet Expo seul ---------- */
  var enc = new TextEncoder();
  function download(blob, filename) {
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }
  function expoFiles(root) {
    return FILES.map(function (name) { return { name: root + name, data: enc.encode(S.files[name]) }; });
  }
  function zipExpo() {
    download(AMZip.make(expoFiles(ZIP_ROOT)), "mes-habitudes.zip");
    toast("Projet Expo téléchargé : lis LISEZMOI.txt pour le lancer chez toi.");
  }
  // L'éditeur hors ligne : hors-ligne/editeur.zip (préparé au build, scripts/pack-offline.js)
  // + le travail de l'élève : le projet Expo et js/mon-projet.js.
  function zipEditor() {
    var b = $("#btnZipEditor"); b.disabled = true; var label = b.innerHTML; b.textContent = "Préparation…";
    fetch("hors-ligne/editeur.zip", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("hors-ligne/editeur.zip : " + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      var stamp = Date.now().toString(36);
      var state = { files: S.files, done: S.done, step: S.step, mode: S.mode, sim: S.sim };
      var js = "/* Ton travail, emporté le " + new Date().toLocaleString("fr-FR") + ". */\n" +
        "window.AM_OFFLINE = " + JSON.stringify({ stamp: stamp, state: state }).replace(/</g, "\\u003c") + ";\n";
      var extra = expoFiles(ZIP_ROOT + "projet-expo/").concat([{ name: ZIP_ROOT + "editeur/js/mon-projet.js", data: enc.encode(js) }]);
      download(AMZip.extend(buf, extra), "mes-habitudes-editeur.zip");
      $("#zipModal").hidden = true;
      toast("Éditeur téléchargé : dézippe-le, puis double-clique sur OUVRE-MOI.html.");
    }).catch(function (e) {
      console.warn(e);
      toast("L'éditeur complet n'a pas pu être préparé. Prends le projet Expo seul, ou appelle un encadrant.");
    }).then(function () { b.disabled = false; b.innerHTML = label; });
  }
  $("#btnZip").onclick = function () { $("#zipModal").hidden = false; };
  $("#zipClose").onclick = function () { $("#zipModal").hidden = true; };
  $("#zipModal").onclick = function (e) { if (e.target === this) this.hidden = true; };
  $("#btnZipEditor").onclick = zipEditor;
  $("#btnZipExpo").onclick = function () { zipExpo(); $("#zipModal").hidden = true; };
  // L'éditeur hors ligne ne peut pas s'emporter lui-même (pas de fetch sur file://) :
  // il est déjà chez l'élève, on ne propose que le projet Expo.
  if (OFFLINE || location.protocol === "file:") {
    $("#zipEditorRow").hidden = true; document.body.classList.add("offline");
    // Hors ligne, la plateforme n'est plus là : l'énoncé voyage dans le zip (editeur/sujet/).
    var bs = $("#btnSujet"); bs.hidden = false;
    bs.onclick = function () { var s = stepOf(current); window.open("sujet/index.html" + (s ? "#" + s.id : ""), "_blank"); };
  }

  /* ---------- API pour la plateforme ---------- */
  var api = window.AppMobile = {
    storageKey: KEY, storageKeys: [KEY],
    steps: STEPS.map(function (s) { return { n: s.n, id: s.id, title: s.title, level: s.level || null }; }),
    goTo: goTo,
    current: function () { return current; },
    setPlatformMode: function (on) { platform = !!on; document.body.classList.toggle("platform", platform); },
    focus: function () { if (ed) ed.focus(); },
    run: runApp,
    isReady: false
  };

  /* ---------- Démarrage ---------- */
  applyMode(S.mode);
  goTo(S.step || 1) || goTo(1);
  loadTemplates().then(function () {
    return startMonaco().catch(function (e) { console.warn("Monaco indisponible, zone de texte à la place :", e && e.message); return textareaWrapper(); });
  }).then(function (wrapper) {
    ed = wrapper; save();
    focusStep(); renderTestsPanel();
    runApp();
    api.isReady = true;
  }).catch(function () {
    $("#checksBody").innerHTML = '<div class="res bad">Les fichiers du projet n\'ont pas pu se charger. Recharge la page ou appelle un encadrant.</div>';
  });
})();
