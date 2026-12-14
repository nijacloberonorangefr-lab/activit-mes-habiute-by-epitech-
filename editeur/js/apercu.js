/* L'aperçu « téléphone » : exécute App.js (déjà traduit par Babel dans l'éditeur)
 * avec React et react-native-web, et fournit les modules Expo que l'atelier
 * utilise, avec les mêmes noms et les mêmes fonctions que sur un vrai téléphone :
 *
 *   @react-native-async-storage/async-storage  → localStorage (préfixe app-mobile-donnees:)
 *   expo-camera   (CameraView, useCameraPermissions) → la webcam, ou une caméra simulée
 *   expo-sensors  (Accelerometer)               → l'accéléromètre de l'appareil, ou le simulateur
 *   expo-location (requestForegroundPermissionsAsync, getCurrentPositionAsync) → le simulateur
 *   react-native Vibration                      → le téléphone dessiné tremble
 *
 * Chargé dans l'iframe de l'aperçu (même origine que l'éditeur). Il prévient
 * l'éditeur de ce que fait l'app (window.parent.AppMobileApercu.event) pour les
 * vérifications de chaque étape. Rien n'est demandé à internet.
 */
(function () {
  "use strict";
  var R = window.RNW, React = R.React, RN = R.RN, h = React.createElement;
  var host = (function () { try { return window.parent.AppMobileApercu || null; } catch (e) { return null; } })();
  function emit(name, data) { if (host) host.event(name, data); }
  function sim() { return (host && host.sim) || { position: { latitude: 43.6119, longitude: 3.8772 }, shakeUntil: 0, tilt: { x: 0, y: 0 } }; }

  /* ---------- AsyncStorage ---------- */
  var PFX = "app-mobile-donnees:";
  function wait(v) { return new Promise(function (r) { setTimeout(function () { r(v); }, 5); }); }
  var AsyncStorage = {
    getItem: function (k) {
      var v = localStorage.getItem(PFX + k);
      emit("storage.get", { key: k }); if (v !== null) emit("storage.found", { key: k });
      return wait(v);
    },
    setItem: function (k, v) {
      if (typeof v !== "string") return Promise.reject(new Error("AsyncStorage.setItem attend du texte. Transforme ta valeur avec JSON.stringify(...)."));
      localStorage.setItem(PFX + k, v); emit("storage.set", { key: k });
      return wait(undefined);
    },
    removeItem: function (k) { localStorage.removeItem(PFX + k); return wait(undefined); },
    getAllKeys: function () {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(PFX) === 0) keys.push(k.slice(PFX.length)); }
      return wait(keys);
    },
    clear: function () { return AsyncStorage.getAllKeys().then(function (ks) { ks.forEach(function (k) { localStorage.removeItem(PFX + k); }); }); }
  };

  /* ---------- expo-camera ---------- */
  var PERM_KEY = "app-mobile-permissions";
  function perms() { try { return JSON.parse(localStorage.getItem(PERM_KEY)) || {}; } catch (e) { return {}; } }
  function setPerm(name) { var p = perms(); p[name] = true; localStorage.setItem(PERM_KEY, JSON.stringify(p)); }
  function camPermission() {
    var g = !!perms().camera;
    return { granted: g, status: g ? "granted" : "undetermined", canAskAgain: true, expires: "never" };
  }
  function useCameraPermissions() {
    var st = React.useState(null), p = st[0], setP = st[1];
    React.useEffect(function () { var t = setTimeout(function () { setP(camPermission()); }, 30); return function () { clearTimeout(t); }; }, []);
    var ask = React.useCallback(function () {
      emit("camera.permission");
      // Sur un téléphone, le système affiche sa fenêtre « Autoriser ». Ici, c'est le navigateur qui
      // demande la webcam ; sans webcam, la caméra est simulée.
      return askWebcam().then(function () { setPerm("camera"); var np = camPermission(); setP(np); return np; });
    }, []);
    return [p, ask];
  }
  var stream = null;
  function askWebcam() {
    if (stream) return Promise.resolve(stream);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(null);
    return navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false })
      .then(function (s) { stream = s; return s; }, function () { return null; });
  }
  function drawSimulated(ctx, w, hgt, t) {
    var g = ctx.createLinearGradient(0, 0, w, hgt);
    g.addColorStop(0, "hsl(" + (t / 40 % 360) + ",70%,55%)"); g.addColorStop(1, "hsl(" + ((t / 40 + 120) % 360) + ",70%,35%)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, hgt);
    ctx.font = Math.round(w / 4) + "px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(["💧", "📚", "🚶", "⭐", "💪"][Math.floor(t / 1500) % 5], w / 2, hgt / 2 - 10);
    ctx.font = "bold " + Math.round(w / 18) + "px sans-serif"; ctx.fillStyle = "white";
    ctx.fillText("Caméra simulée (pas de webcam)", w / 2, hgt - 30);
  }
  var CameraView = React.forwardRef(function CameraView(props, ref) {
    var videoRef = React.useRef(null), canvasRef = React.useRef(null);
    var st = React.useState(!!stream), live = st[0], setLive = st[1];
    React.useEffect(function () {
      emit("camera.view");
      var stop = false, raf = 0;
      askWebcam().then(function (s) {
        if (stop) return;
        if (s && videoRef.current) { videoRef.current.srcObject = s; videoRef.current.play().catch(function () {}); setLive(true); }
        else {
          setLive(false);
          (function loop() { var c = canvasRef.current; if (c) drawSimulated(c.getContext("2d"), c.width, c.height, Date.now()); raf = requestAnimationFrame(loop); })();
        }
      });
      return function () { stop = true; cancelAnimationFrame(raf); };
    }, []);
    React.useImperativeHandle(ref, function () {
      return {
        takePictureAsync: function () {
          emit("camera.take");
          var c = document.createElement("canvas"); c.width = 480; c.height = 480;
          var ctx = c.getContext("2d"), v = videoRef.current;
          if (live && v && v.videoWidth) {
            var side = Math.min(v.videoWidth, v.videoHeight);
            ctx.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, 480, 480);
          } else drawSimulated(ctx, 480, 480, Date.now());
          return wait({ uri: c.toDataURL("image/jpeg", 0.7), width: 480, height: 480 });
        }
      };
    }, [live]);
    var fill = { position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover" };
    return h(RN.View, { style: [{ overflow: "hidden", backgroundColor: "black" }, props.style] },
      h("video", { ref: videoRef, muted: true, playsInline: true, autoPlay: true, style: Object.assign({}, fill, { display: live ? "block" : "none" }) }),
      h("canvas", { ref: canvasRef, width: 360, height: 640, style: Object.assign({}, fill, { display: live ? "none" : "block" }) }),
      props.children);
  });
  var ExpoCamera = { CameraView: CameraView, useCameraPermissions: useCameraPermissions,
    Camera: { requestCameraPermissionsAsync: function () { emit("camera.permission"); return askWebcam().then(function () { setPerm("camera"); return camPermission(); }); } } };

  /* ---------- expo-sensors : l'accéléromètre ---------- */
  var listeners = [], interval = 100, timer = null, device = null;
  window.addEventListener("devicemotion", function (e) {
    var a = e.accelerationIncludingGravity;
    if (a && a.x !== null) device = { x: -a.x / 9.81, y: -a.y / 9.81, z: -a.z / 9.81 };
  });
  function reading() {
    var s = sim();
    if (Date.now() < s.shakeUntil) {
      var r = function () { return (Math.random() * 2 - 1) * 2.5; };
      return { x: r(), y: r(), z: 1 + r(), timestamp: Date.now() / 1000 };
    }
    if (device) return Object.assign({ timestamp: Date.now() / 1000 }, device);
    var n = function () { return (Math.random() - 0.5) * 0.02; };
    return { x: s.tilt.x + n(), y: s.tilt.y + n(), z: Math.sqrt(Math.max(0, 1 - s.tilt.x * s.tilt.x - s.tilt.y * s.tilt.y)) + n(), timestamp: Date.now() / 1000 };
  }
  function restart() {
    clearInterval(timer); timer = null;
    if (!listeners.length) return;
    timer = setInterval(function () {
      var m = reading();
      listeners.slice().forEach(function (cb) { try { cb(m); } catch (e) { report(e); } });
    }, interval);
  }
  var Accelerometer = {
    addListener: function (cb) {
      if (typeof cb !== "function") throw new Error("Accelerometer.addListener attend une fonction, par exemple (mesure) => { ... }");
      listeners.push(cb); emit("accel.listen"); restart();
      return { remove: function () { listeners = listeners.filter(function (x) { return x !== cb; }); restart(); } };
    },
    removeAllListeners: function () { listeners = []; restart(); },
    setUpdateInterval: function (ms) { interval = Math.max(16, ms | 0); restart(); },
    isAvailableAsync: function () { return wait(true); },
    requestPermissionsAsync: function () { return wait({ status: "granted", granted: true }); }
  };

  /* ---------- expo-location ---------- */
  var Location = {
    Accuracy: { Lowest: 1, Low: 2, Balanced: 3, High: 4, Highest: 5, BestForNavigation: 6 },
    requestForegroundPermissionsAsync: function () { emit("location.permission"); setPerm("location"); return wait({ status: "granted", granted: true, canAskAgain: true }); },
    getForegroundPermissionsAsync: function () { var g = !!perms().location; return wait({ status: g ? "granted" : "undetermined", granted: g }); },
    getCurrentPositionAsync: function () {
      emit("location.get");
      if (!perms().location) return Promise.reject(new Error("Permission de localisation non accordée : appelle d'abord Location.requestForegroundPermissionsAsync()."));
      var p = sim().position;
      return wait({ coords: { latitude: p.latitude, longitude: p.longitude, accuracy: 15, altitude: null, heading: null, speed: null }, timestamp: Date.now() });
    },
    getLastKnownPositionAsync: function () {
      if (!perms().location) return Promise.reject(new Error("Permission de localisation non accordée : appelle d'abord Location.requestForegroundPermissionsAsync()."));
      var p = sim().position;
      return wait({ coords: { latitude: p.latitude, longitude: p.longitude, accuracy: 15, altitude: null, heading: null, speed: null }, timestamp: Date.now() });
    }
  };

  /* ---------- react-native : Alert, que react-native-web laisse vide, et Vibration ---------- */
  // Vibration : le téléphone dessiné tremble (l'éditeur s'en charge) ; sur un vrai
  // téléphone, c'est le moteur de vibration.
  var Vibration = {
    vibrate: function (motif) {
      emit("vibrate", { motif: motif });
      try { if (navigator.vibrate) navigator.vibrate(motif === undefined ? 400 : motif); } catch (e) { /* pas de vibreur */ }
    },
    cancel: function () { try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) { /* idem */ } }
  };
  var RNx = Object.assign({}, RN, {
    Vibration: Vibration,
    Alert: { alert: function (titre, message, boutons) {
      window.alert([titre, message].filter(Boolean).join("\n\n"));
      var b = (boutons || []).filter(function (x) { return x.style !== "cancel"; })[0];
      if (b && b.onPress) b.onPress();
    } }
  });

  var MODULES = {
    "react": React,
    "react-native": RNx,
    "@react-native-async-storage/async-storage": { __esModule: true, default: AsyncStorage },
    "expo-camera": ExpoCamera,
    "expo-sensors": { Accelerometer: Accelerometer },
    "expo-location": Location,
    "expo-status-bar": { StatusBar: function () { return null; } }
  };
  function req(name) {
    if (MODULES[name]) return MODULES[name];
    throw new Error("Le module « " + name + " » n'existe pas dans l'aperçu. Modules disponibles : " + Object.keys(MODULES).join(", ") + ".");
  }

  /* ---------- L'écran rouge des erreurs, comme dans Expo ---------- */
  function lineOf(e) {
    var m = /App\.js:(\d+)/.exec((e && e.stack) || "");
    return m ? parseInt(m[1], 10) : 0;
  }
  function report(e) {
    var msg = window.AM_ERREURS.execution((e && e.message) || String(e)), line = lineOf(e);
    if (host) host.error(msg, line);
    redbox(msg, line);
  }
  function redbox(msg, line) {
    var box = document.getElementById("redbox");
    box.innerHTML = "";
    var t = document.createElement("b"); t.textContent = "Erreur" + (line ? " · App.js, ligne " + line : ""); box.appendChild(t);
    var p = document.createElement("pre"); p.textContent = msg; box.appendChild(p);
    var a = document.createElement("small"); a.textContent = "Corrige ton code : l'app se relance toute seule."; box.appendChild(a);
    box.hidden = false;
  }
  window.addEventListener("error", function (e) { report(e.error || e.message); });
  window.addEventListener("unhandledrejection", function (e) { report(e.reason); });
  var log = console.log;
  console.log = function () { if (host) host.log([].map.call(arguments, function (a) { return typeof a === "object" ? safeJson(a) : String(a); }).join(" ")); log.apply(console, arguments); };
  function safeJson(a) { try { return JSON.stringify(a); } catch (e) { return String(a); } }

  class Barriere extends React.Component {
    constructor(p) { super(p); this.state = { err: null }; }
    static getDerivedStateFromError(err) { return { err: err }; }
    componentDidCatch(err) { report(err); }
    render() { return this.state.err ? null : this.props.children; }
  }

  /* ---------- Lancer App.js ---------- */
  window.AppMobileLancer = function (code) {
    var module = { exports: {} };
    try {
      var factory = (0, eval)("(function (require, module, exports, React) {" + code + "\n})\n//# sourceURL=App.js");
      factory(req, module, module.exports, React);
    } catch (e) { report(e); return; }
    var App = module.exports.default;
    if (typeof App !== "function") { report(new Error("App.js doit se terminer par un composant exporté : export default function App() { ... }")); return; }
    R.ReactDOMClient.createRoot(document.getElementById("root")).render(h(Barriere, null, h(App)));
    if (host) host.started();
  };
})();
