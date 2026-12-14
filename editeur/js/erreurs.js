/* Les erreurs de code, dites en français simple.
 *
 * Babel (syntaxe) et le navigateur (exécution) parlent anglais et supposent qu'on
 * sait déjà coder. Ici, les fautes classiques d'un débutant : ce qui manque, et où
 * regarder. Une erreur inconnue garde son texte d'origine.
 *
 * Chargé par l'éditeur et par l'aperçu (window.AM_ERREURS), et par les tests Node.
 */
(function (root) {
  // Babel : [motif, explication].
  var SYNTAXE = [
    [/Unterminated string/i, "un guillemet \" n'est pas fermé. Un texte s'écrit entre deux guillemets : \"comme ça\"."],
    [/Expected corresponding JSX closing tag for <([\w.]*)>/i, function (m) { return "la balise <" + m[1] + "> n'est pas fermée. Il manque </" + m[1] + "> à la fin."; }],
    [/Unterminated JSX contents/i, "une balise n'est pas fermée. Chaque <Text> a besoin de son </Text>, chaque <View> de son </View>."],
    [/Unterminated regular expression|Unexpected token.*JSX|Unterminated comment/i, "une balise ou un commentaire est mal fermé. Vérifie les < > et les /."],
    [/Adjacent JSX elements/i, "deux balises se suivent toutes seules. Mets-les dans une même boîte : <View> ... </View>."],
    [/JSX value should be either an expression or a quoted/i, "après style=, il faut des accolades : style={stylesCarte.emoji}."],
    [/Unexpected token, expected ","/i, "il manque une virgule, une parenthèse ) ou une accolade }, sur cette ligne ou juste avant."],
    [/Unexpected token, expected "(.+?)"/i, function (m) { return "il manque " + m[1] + " sur cette ligne ou juste avant."; }],
    [/Missing semicolon/i, "il y a un mot ou un signe en trop, ou il manque des guillemets autour d'un texte."],
    [/Identifier '(.+?)' has already been declared/i, function (m) { return "« " + m[1] + " » existe déjà. Garde un seul des deux."; }],
    [/Unexpected token/i, "un signe n'est pas à sa place. Vérifie que chaque ( { [ ouvert est refermé, et qu'il n'y en a pas en trop."]
  ];
  // Le navigateur : pendant que l'app tourne.
  var EXECUTION = [
    [/^(?:ReferenceError: )?_+ is not defined/, "il reste un trou ____ à remplir."],
    [/^(?:ReferenceError: )?(.+?) is not defined/, function (m) { return "« " + m[1] + " » n'existe pas. Vérifie l'orthographe et les majuscules. Si c'est un texte, mets-le entre guillemets."; }],
    [/Cannot read propert(?:y|ies) of (undefined|null) \(reading '(.+?)'\)/, function (m) { return "impossible de lire « ." + m[2] + " » : ce qui est juste avant le point est vide (" + m[1] + "). Vérifie son nom."; }],
    [/(.+?) is not a function/, function (m) { return "« " + m[1] + " » n'est pas une fonction. Vérifie son nom."; }],
    [/Assignment to constant variable/, "une valeur créée avec const ne peut pas changer. Utilise let."],
    [/Objects are not valid as a React child|Minified React error #31/, "tu affiches un objet entier. Choisis une de ses valeurs, par exemple {habitude.nom}."]
  ];
  function dire(table, texte) {
    for (var i = 0; i < table.length; i++) {
      var m = table[i][0].exec(texte);
      if (m) return typeof table[i][1] === "function" ? table[i][1](m) : table[i][1];
    }
    return null;
  }
  var api = {
    syntaxe: function (t) { return dire(SYNTAXE, String(t)) || String(t); },
    execution: function (t) { return dire(EXECUTION, String(t)) || String(t); }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.AM_ERREURS = api;
})(this);
