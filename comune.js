// comune.js - FILE CONDIVISO DA TUTTE E 3 LE PAGINE. Non modificarlo senza avvisare il team.
// Va nella stessa cartella di anziano.html, familiare.html, ente.html
// Si include con: <script src="comune.js"></script>

// Soglie DIMOSTRATIVE (non mediche): fuori da min/max = "attenzione", fuori da critMin/critMax = "critico"
const SOGLIE = {
  glicemia:   { nome: "Glicemia",          unita: "mg/dL", min: 70,   max: 180,  critMin: 54,   critMax: 250 },
  battito:    { nome: "Battito cardiaco",  unita: "bpm",   min: 50,   max: 110,  critMin: 40,   critMax: 130 },
  sistolica:  { nome: "Pressione massima", unita: "mmHg",  min: 90,   max: 150,  critMin: 80,   critMax: 180 },
  diastolica: { nome: "Pressione minima",  unita: "mmHg",  min: 50,   max: 95,   critMin: 40,   critMax: 110 },
  passi:      { nome: "Passi giornalieri", unita: "passi", min: 1000, max: null, critMin: null, critMax: null }
};

const PARAMETRI = ["glicemia", "battito", "sistolica", "diastolica", "passi"];

// ---- lettura / scrittura nel browser ----
function leggi(chiave) {
  try { return JSON.parse(localStorage.getItem(chiave) || "[]"); } catch (e) { return []; }
}
function scrivi(chiave, valore) {
  localStorage.setItem(chiave, JSON.stringify(valore));
}

// "ok" | "attenzione" | "critico"
function statoValore(parametro, valore) {
  const s = SOGLIE[parametro];
  if (!s || valore === null || valore === undefined) return "ok";
  if ((s.critMin !== null && valore < s.critMin) || (s.critMax !== null && valore > s.critMax)) return "critico";
  if ((s.min !== null && valore < s.min) || (s.max !== null && valore > s.max)) return "attenzione";
  return "ok";
}

// Restituisce la lista di alert generati da una misura
function controllaSoglie(misura) {
  const alert = [];
  PARAMETRI.forEach(function (p) {
    const livello = statoValore(p, misura[p]);
    if (livello !== "ok") {
      const s = SOGLIE[p];
      const direzione = (s.min !== null && misura[p] < s.min) ? "sotto la soglia" : "sopra la soglia";
      alert.push({
        id: Date.now() + "-" + p,
        timestamp: misura.timestamp,
        parametro: p,
        valore: misura[p],
        livello: livello,
        messaggio: s.nome + ": " + misura[p] + " " + s.unita + " (" + direzione + ")",
        destinatari: livello === "critico" ? ["familiare", "ente"] : ["familiare"],
        gestito: false
      });
    }
  });
  return alert;
}

// Salva una misura {glicemia, battito, sistolica, diastolica, passi} e crea gli alert. Restituisce gli alert creati.
function salvaMisura(misura) {
  misura.timestamp = new Date().toISOString();
  const misure = leggi("misure");
  misure.push(misura);
  scrivi("misure", misure);
  const nuovi = controllaSoglie(misura);
  if (nuovi.length > 0) scrivi("alert", leggi("alert").concat(nuovi));
  return nuovi;
}

// Pulsante SOS dell'anziano: alert critico a familiare ed ente
function inviaSOS() {
  const a = {
    id: Date.now() + "-sos",
    timestamp: new Date().toISOString(),
    parametro: "sos",
    valore: null,
    livello: "critico",
    messaggio: "Richiesta di aiuto (SOS) dall'anziano",
    destinatari: ["familiare", "ente"],
    gestito: false
  };
  scrivi("alert", leggi("alert").concat([a]));
  return a;
}

function ultimaMisura() {
  const m = leggi("misure");
  return m.length ? m[m.length - 1] : null;
}

// Alert filtrati per destinatario: "familiare" o "ente"
function alertPer(destinatario) {
  return leggi("alert").filter(function (a) { return a.destinatari.indexOf(destinatario) !== -1; });
}

// L'ente (o il familiare) segna un alert come preso in carico
function segnaGestito(id) {
  scrivi("alert", leggi("alert").map(function (a) {
    if (a.id === id) a.gestito = true;
    return a;
  }));
}

// Per la demo: "normale" | "attenzione" | "critico"
function generaMisuraDemo(tipo) {
  function r(a, b) { return Math.round(a + Math.random() * (b - a)); }
  if (tipo === "critico")    return { glicemia: r(260, 320), battito: r(135, 150), sistolica: r(185, 200), diastolica: r(112, 120), passi: r(100, 400) };
  if (tipo === "attenzione") return { glicemia: r(185, 230), battito: r(112, 125), sistolica: r(152, 170), diastolica: r(96, 105), passi: r(500, 900) };
  return { glicemia: r(90, 140), battito: r(60, 85), sistolica: r(110, 135), diastolica: r(65, 85), passi: r(2500, 6000) };
}

function formattaOra(iso) {
  return new Date(iso).toLocaleString("it-IT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function resetDati() {
  localStorage.removeItem("misure");
  localStorage.removeItem("alert");
}
