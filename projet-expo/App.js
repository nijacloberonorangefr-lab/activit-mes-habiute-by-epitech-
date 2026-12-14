// Mes Habitudes : ton application mobile, en React Native (Expo).
// Tu complètes les zones « >>> ÉTAPE n » ... « <<< ÉTAPE n » (le tronc commun),
// puis, si tu veux, les zones « >>> BONUS ... » (les features, au choix).
// Le reste est déjà écrit : tu n'as pas besoin de le lire pour avancer.
import React, { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, Pressable, ScrollView, Image, StyleSheet, Vibration } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Accelerometer } from "expo-sensors";
import * as Location from "expo-location";

// ---------- Les jours ----------
// Un jour s'écrit comme ceci : "2026-12-12" (année-mois-jour).
function versJour(date) {
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, "0");
  const jour = String(date.getDate()).padStart(2, "0");
  return annee + "-" + mois + "-" + jour;
}
function aujourdhui() {
  return versJour(new Date());
}
// jourAvant("2026-12-12") vaut "2026-12-11".
function jourAvant(jour) {
  const date = new Date(jour + "T12:00:00");
  date.setDate(date.getDate() - 1);
  return versJour(date);
}

// >>> BONUS couleurs : les couleurs de ton app (🟢 facile)
const MON_THEME = {
  fond: "#f1f0fb",
  carte: "red",
  accent: "#6c5ce7",
  texte: "#2d3436",
};
// <<< BONUS couleurs

// =====================================================================
//  LE TRONC COMMUN : les étapes 1 à 5
// =====================================================================

// >>> ÉTAPE 1 : l'en-tête de ton app
function Entete() {
  return (
    <View style={stylesEntete.boite}>
      <Text style={stylesEntete.titre}>hi !</Text>
      <Text style={stylesEntete.sousTitre}>app by sknx</Text>
    </View>
  );
}

const stylesEntete = StyleSheet.create({
  boite: { backgroundColor: "#6c5ce7", paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20 },
  titre: { color: "white", fontSize: 28, fontWeight: "bold" },
  sousTitre: { color: "white", fontSize: 16, marginTop: 4 },
});
// <<< ÉTAPE 1

// >>> ÉTAPE 2 : tes habitudes
const MES_HABITUDES = [
  { nom: "Boire de l'eau", emoji: "💧" },
  { nom: "Lire 10 pages", emoji: "📚" },
  { nom: "sortir aller toucher de 6l'herbe ", emoji: "🚶" },
  { nom: "Réviser", emoji: "📕" }
];
// <<< ÉTAPE 2

// >>> ÉTAPE 3 : la carte d'une habitude
// habitude : une habitude de ta liste, avec son nom et son emoji
// faite    : true si elle est faite aujourd'hui, sinon false
function CarteHabitude({ habitude, faite, onPress, onLongPress, }) {
  return (
    <Pressable style={stylesCarte.carte} onPress={onPress} onLongPress={onLongPress} > 
      {}
      <Text style={stylesCarte.nom}>{habitude.emoji}{habitude.nom}</Text>
      <Text style={stylesCarte.case}>{faite ? "✅" :"⬜"}</Text>
      {}
    </Pressable>
  );
}

const stylesCarte = StyleSheet.create({
  carte: { flexDirection: "row", alignItems: "center", backgroundColor: MON_THEME.carte, padding: 14, borderRadius: 12 },
  emoji: { fontSize: 24, marginRight: 10 },
  nom: { flex: 1, fontSize: 16, color: MON_THEME.texte },
  case: { fontSize: 22 },
});
// <<< ÉTAPE 3

// >>> ÉTAPE 4 : cocher et décocher
// Trois fonctions déjà écrites, à utiliser :
//   estFaite(habitude, jour)     répond true ou false
//   ajouterJour(habitude, jour)  donne l'habitude cochée
//   enleverJour(habitude, jour)  donne l'habitude décochée
function basculer(habitude, jour) {
if(estFaite(habitude, jour)){
  return enleverJour(habitude, jour);
  }else  {
  return ajouterJour(habitude, jour);
}
}
// <<< ÉTAPE 4

// >>> ÉTAPE 5 : le compteur du jour
// faites : le nombre d'habitudes faites aujourd'hui
// total  : le nombre d'habitudes
function Compteur({ faites, total }) {
  return <Text style={stylesCompteur.texte}>{faites} / {total} aujourd'hui</Text>
}

const stylesCompteur = StyleSheet.create({
  texte: { fontSize: 20, fontWeight: "bold", textAlign: "center", marginBottom: 12, color: MON_THEME.accent },
});
// <<< ÉTAPE 5

// =====================================================================
//  LES FEATURES : au choix, dans l'ordre que tu veux
//  🟢 facile · 🟡 moyen · 🔴 objectif difficile
// =====================================================================

// >>> BONUS vibration : vibrer quand on coche (🟢 facile)
// faite : true si l'habitude vient d'être cochée, false si elle vient d'être décochée
function quandOnCoche(faite) {
  // À COMPLÉTER
}
// <<< BONUS vibration

// >>> BONUS bravo : un message quand tout est coché (🟢 facile)
// faites : le nombre d'habitudes faites aujourd'hui
// total  : le nombre d'habitudes
function Bravo({ faites, total }) {
  // À COMPLÉTER : si faites est égal à total, renvoie un <Text>
  return null;
}

const stylesBravo = StyleSheet.create({
  texte: { fontSize: 24, fontWeight: "bold", textAlign: "center", marginBottom: 12, color: MON_THEME.accent },
});
// <<< BONUS bravo

// >>> BONUS barre : la barre de progression (🟡 moyen)
// faites : le nombre d'habitudes faites aujourd'hui
// total  : le nombre d'habitudes
function Barre({ faites, total }) {
  // À COMPLÉTER : calcule le pourcentage, puis affiche une boîte dans une boîte
  return null;
}

const stylesBarre = StyleSheet.create({
  fond: { height: 14, borderRadius: 7, backgroundColor: "#dcdde1", marginBottom: 14, overflow: "hidden" },
  plein: { height: 14, borderRadius: 7, backgroundColor: MON_THEME.accent },
});
// <<< BONUS barre

// >>> BONUS encouragement : un message au hasard (🟡 moyen)
const MESSAGES = ["Bien joué !", "Continue comme ça !", "Tu gères !"];

// Renvoie un des messages de la liste, au hasard. L'app l'affiche quand tu coches.
function encouragement() {
  // À COMPLÉTER
  return null;
}
// <<< BONUS encouragement

// >>> BONUS supprimer : supprimer une habitude (🟡 moyen)
// Renvoie une NOUVELLE liste, sans l'habitude dont l'id est id.
function supprimer(habitudes, id) {
  // À COMPLÉTER
  return habitudes;
}
// <<< BONUS supprimer

// >>> BONUS ajouter : le formulaire d'ajout (🟡 moyen)
// Passe FORMULAIRE à true pour l'afficher sous la liste.
const FORMULAIRE = false;

// texte           : ce qui est tapé dans le champ
// setTexte("...") : change ce qui est dans le champ
// onAjouter(nom)  : ajoute une habitude qui s'appelle nom
function FormulaireAjout({ onAjouter }) {
  const [texte, setTexte] = useState("");

  // Appelée quand on touche le bouton « Ajouter ».
  function valider() {
    // À COMPLÉTER
    // 1. Si texte est vide, arrête-toi avec return
    // 2. Ajoute l'habitude avec onAjouter
    // 3. Vide le champ avec setTexte
  }

  return (
    <View style={stylesFormulaire.ligne}>
      <TextInput style={stylesFormulaire.champ} placeholder="Nouvelle habitude" value={texte} onChangeText={setTexte} />
      <Pressable style={stylesFormulaire.bouton} onPress={valider}>
        <Text style={stylesFormulaire.texteBouton}>Ajouter</Text>
      </Pressable>
    </View>
  );
}

const stylesFormulaire = StyleSheet.create({
  ligne: { flexDirection: "row", marginTop: 6, marginBottom: 20 },
  champ: { flex: 1, backgroundColor: MON_THEME.carte, color: MON_THEME.texte, borderRadius: 10, paddingHorizontal: 12, height: 44 },
  bouton: { backgroundColor: MON_THEME.accent, borderRadius: 10, paddingHorizontal: 16, justifyContent: "center", marginLeft: 8 },
  texteBouton: { color: "white", fontWeight: "bold" },
});
// <<< BONUS ajouter

// >>> BONUS sauvegarder : sauvegarder et charger (🟡 moyen)
// Deux fonctions de la librairie maison, à utiliser :
//   ranger(nom, valeur)   range une valeur dans le téléphone, sous ce nom
//   relire(nom, sinon)    relit la valeur ; s'il n'y a rien, donne « sinon »

// L'app l'appelle à chaque changement.
function sauvegarder(habitudes) {
  // À COMPLÉTER : range les habitudes sous le nom "mes-habitudes"
}

// L'app l'appelle au démarrage.
function charger() {
  // À COMPLÉTER : relis "mes-habitudes" ; sinon, HABITUDES_DE_DEPART
  return HABITUDES_DE_DEPART;
}
// <<< BONUS sauvegarder

// >>> BONUS position : où es-tu ? (🟡 moyen)
// Une fonction de la librairie maison, à utiliser :
//   lirePosition()   demande la permission, puis donne ta position

// L'app l'appelle quand tu coches une habitude.
function maPosition() {
  // À COMPLÉTER : renvoie la réponse de lirePosition()
  return lirePosition();
}

// position.latitude et position.longitude sont deux nombres.
function Lieu({ position }) {
  // À COMPLÉTER : remplace null par un <Text> avec 📍 et les deux nombres
  return <Text>📍 {position.latitude} {position.longitude}</Text>
}

const stylesLieu = StyleSheet.create({
  texte: { fontSize: 16, textAlign: "center", marginTop: 6, marginBottom: 30, color: MON_THEME.texte },
});
// <<< BONUS position

// ---------- 🔴 Les objectifs difficiles ----------

// >>> BONUS emoji : choisir l'emoji d'une nouvelle habitude (🔴 difficile)
const EMOJIS = ["⭐", "💪", "🎸", "🧘", "🥦", "😴"];

// choisi    : l'emoji choisi en ce moment
// onChoisir : la fonction à appeler avec l'emoji touché
function ChoixEmoji({ choisi, onChoisir }) {
  // À COMPLÉTER
  return null;
}
// <<< BONUS emoji

// >>> BONUS serie : la série de jours (🔴 difficile)
// Le nombre de jours d'affilée où l'habitude a été faite, en remontant depuis jour.
// Si elle n'est pas encore faite ce jour-là, on compte à partir de la veille.
function serie(jours, jour) {
jours=0
  while ( jours< 31) {
  jours=jours+1;
 }
   return jours.lengh;
}
// <<< BONUS serie

// >>> BONUS photo : la photo preuve (🔴 difficile)
// Passe PHOTO à true pour afficher le bouton 📷 à côté de chaque habitude.
const PHOTO = false;

// onPhoto(uri) : à appeler avec l'adresse de la photo prise
// onFermer()   : à appeler pour revenir à la liste
function EcranPhoto({ onPhoto, onFermer }) {
  const [permission, demanderPermission] = useCameraPermissions();
  const camera = useRef(null);

  // À COMPLÉTER
  return (
    <View style={stylesPhoto.ecran}>
      <Text style={stylesPhoto.texte}>📷 Ici, bientôt : la caméra</Text>
      <Pressable style={stylesPhoto.bouton} onPress={onFermer}>
        <Text style={stylesPhoto.texteBouton}>Retour</Text>
      </Pressable>
    </View>
  );
}

const stylesPhoto = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: "black", justifyContent: "center" },
  camera: { flex: 1 },
  texte: { color: "white", fontSize: 18, textAlign: "center", margin: 20 },
  bouton: { backgroundColor: "white", borderRadius: 30, padding: 16, margin: 20, alignItems: "center" },
  texteBouton: { fontSize: 18, fontWeight: "bold" },
});
// <<< BONUS photo

// >>> BONUS secouer : secouer le téléphone (🔴 difficile)
// mesure : { x, y, z }, en g (1 g = la pesanteur). Posé sur une table, la force vaut 1.
function estUneSecousse(mesure) {
  // À COMPLÉTER
  return false;
}

// Appelle action() à chaque secousse.
function useSecousse(action) {
  useEffect(() => {
    // À COMPLÉTER
  }, []);
}
// <<< BONUS secouer

// >>> BONUS semaine : la semaine en 7 cases (🔴 difficile)
// Renvoie 7 valeurs true / false : une par jour, des 6 jours avant jour jusqu'à jour.
// true si l'habitude a été faite ce jour-là.
function semaine(jours, jour) {
  // À COMPLÉTER
  return [];
}

// Affiche les 7 cases d'une habitude : ● si c'est fait, ○ sinon.
function LigneSemaine({ jours }) {
  // À COMPLÉTER
  return null;
}
// <<< BONUS semaine

// ---------- Préparer les habitudes ----------
// Déjà écrit. L'app ajoute à chaque habitude de ta liste un id (son numéro) et la
// liste des jours où elle a été faite. Pour l'exemple, la première a été faite hier
// et avant-hier.
const HIER = jourAvant(aujourdhui());
const HABITUDES_DE_DEPART = MES_HABITUDES.map((h, i) => ({
  ...h,
  id: "habitude-" + i,
  jours: i === 0 ? [HIER, jourAvant(HIER)] : [],
}));

// Les trois fonctions de l'étape 4. On ne modifie jamais une habitude : on en
// fabrique une nouvelle, pour que React voie le changement.
function estFaite(habitude, jour) {
  return habitude.jours.includes(jour);
}
function ajouterJour(habitude, jour) {
  return { ...habitude, jours: [...habitude.jours, jour] };
}
function enleverJour(habitude, jour) {
  return { ...habitude, jours: habitude.jours.filter((j) => j !== jour) };
}

// ---------- La librairie maison ----------
// Des fonctions déjà écrites, qui cachent la partie technique. Envie d'un défi ?
// Essaie de refaire une feature sans elles, puis compare.

// Le stockage du téléphone (AsyncStorage) ne range que du texte : JSON.stringify
// transforme la valeur en texte, et JSON.parse fait l'inverse.
async function ranger(nom, valeur) {
  await AsyncStorage.setItem(nom, JSON.stringify(valeur));
}
async function relire(nom, sinon) {
  const texte = await AsyncStorage.getItem(nom);
  return texte === null ? sinon : JSON.parse(texte);
}

// Donne { latitude, longitude }, ou null si la permission est refusée.
// Dans un bâtiment, le GPS peut ne jamais répondre : au bout de 10 secondes, on prend
// la dernière position connue du téléphone. Position coupée dans les réglages : null.
async function lirePosition() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;
    const dixSecondes = new Promise((fini) => setTimeout(() => fini(null), 10000));
    const fiche = (await Promise.race([Location.getCurrentPositionAsync({}), dixSecondes]))
      || (await Location.getLastKnownPositionAsync());
    if (!fiche) return null;
    return { latitude: fiche.coords.latitude, longitude: fiche.coords.longitude };
  } catch (erreur) {
    return null;
  }
}

// ---------- L'application ----------
// Déjà écrite : elle utilise tes fonctions et tes composants.
export default function App() {
  const [habitudes, setHabitudes] = useState(null);
  const [photoPour, setPhotoPour] = useState(null);
  const [hasard, setHasard] = useState(null);
  const [lieu, setLieu] = useState(null);
  const [emojiChoisi, setEmojiChoisi] = useState("⭐");
  const [mot, setMot] = useState(null);
  const derniereSecousse = useRef(0);
  const jour = aujourdhui();

  // Au démarrage, on relit les habitudes enregistrées (feature « Ne rien oublier »).
  useEffect(() => {
    Promise.resolve(charger()).then((h) => setHabitudes(h || HABITUDES_DE_DEPART));
  }, []);

  // À chaque changement, on les enregistre (feature « Ne rien oublier »).
  useEffect(() => {
    if (habitudes) sauvegarder(habitudes);
  }, [habitudes]);

  // Une secousse tire un défi au hasard (feature « secouer »), au plus une fois par seconde.
  useSecousse(() => {
    if (Date.now() - derniereSecousse.current < 1000) return;
    derniereSecousse.current = Date.now();
    setHasard(Math.random());
  });

  if (!habitudes) {
    return <View style={styles.ecran}><Text style={styles.chargement}>Chargement…</Text></View>;
  }

  function cocher(h) {
    const vientDetreFaite = !estFaite(h, jour);
    quandOnCoche(vientDetreFaite);
    setMot(vientDetreFaite ? encouragement() : null);
    setHabitudes((hs) => hs.map((x) => (x.id === h.id ? basculer(x, jour) : x)));
    Promise.resolve(maPosition()).then((p) => { if (p) setLieu(p); });
  }

  function ajouter(nom) {
    setHabitudes((hs) => [...hs, { id: String(Date.now()), nom: nom, emoji: emojiChoisi, jours: [] }]);
  }

  function retirer(id) {
    setHabitudes((hs) => supprimer(hs, id));
  }

  function rangerPhoto(uri) {
    setHabitudes((hs) => hs.map((h) => (h.id === photoPour ? { ...h, photo: uri } : h)));
    setPhotoPour(null);
  }

  if (photoPour) {
    return <EcranPhoto onPhoto={rangerPhoto} onFermer={() => setPhotoPour(null)} />;
  }

  const faites = habitudes.filter((h) => estFaite(h, jour)).length;
  const aFaire = habitudes.filter((h) => !estFaite(h, jour));
  const defi = hasard !== null && aFaire.length > 0 ? aFaire[Math.floor(hasard * aFaire.length)] : null;

  return (
    <View style={styles.ecran}>
      <Entete />
      {/* Sur téléphone : le bouton « Ajouter » marche même clavier ouvert, et l'iPhone
          fait défiler la liste pour que le clavier ne cache pas le champ. */}
      <ScrollView style={styles.liste} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Compteur faites={faites} total={habitudes.length} />
        <Barre faites={faites} total={habitudes.length} />
        <Bravo faites={faites} total={habitudes.length} />
        {mot && <Text style={styles.mot}>{mot}</Text>}
        {defi && <Text style={styles.defi}>🎲 Défi : {defi.emoji} {defi.nom}</Text>}
        {habitudes.map((h) => (
          <View key={h.id} style={styles.bloc}>
            <View style={styles.ligne}>
              <View style={styles.carte}>
                <CarteHabitude habitude={h} faite={estFaite(h, jour)} onPress={() => cocher(h)} onLongPress={() => retirer(h.id)} />
              </View>
              {serie(h.jours, jour) > 0 && <Text style={styles.serie}>🔥 {serie(h.jours, jour)}</Text>}
              {PHOTO && (
                <Pressable style={styles.boutonPhoto} onPress={() => setPhotoPour(h.id)}>
                  {h.photo ? <Image source={{ uri: h.photo }} style={styles.miniature} /> : <Text style={styles.icone}>📷</Text>}
                </Pressable>
              )}
            </View>
            <LigneSemaine jours={h.jours} />
          </View>
        ))}
        <ChoixEmoji choisi={emojiChoisi} onChoisir={setEmojiChoisi} />
        {FORMULAIRE && <FormulaireAjout onAjouter={ajouter} />}
        {lieu && <Lieu position={lieu} />}
      </ScrollView>
    </View>
  );
}






const styles = StyleSheet.create({
  ecran: { flex: 1, backgroundColor: MON_THEME.fond },
  chargement: { marginTop: 80, textAlign: "center", fontSize: 18, color: MON_THEME.texte },
  liste: { flex: 1, padding: 16 },
  defi: { backgroundColor: "#ffeaa7", padding: 12, borderRadius: 10, marginBottom: 12, fontSize: 16, fontWeight: "bold", color: "#2d3436" },
  mot: { textAlign: "center", fontSize: 16, marginBottom: 12, color: MON_THEME.texte },
  bloc: { marginBottom: 10 },
  ligne: { flexDirection: "row", alignItems: "center" },
  carte: { flex: 1 },
  serie: { marginLeft: 8, fontSize: 16, fontWeight: "bold", color: "#e17055" },
  boutonPhoto: { marginLeft: 8, width: 44, height: 44, borderRadius: 22, backgroundColor: MON_THEME.carte, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  icone: { fontSize: 20 },
  miniature: { width: 44, height: 44 },
});

