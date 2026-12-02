// vicino.js - FILE CONDIVISO da anziano.html e familiare.html.
// Una sola fonte per: chi usa l'app (profilo e username), i parametri misurati e le regole della sveglia.
// Così le due app mostrano sempre gli stessi nomi, gli stessi username e gli stessi parametri.
// Si include DOPO comune.js:  <script src="vicino.js"></script>

var Vicino = (function () {
  // =========================================================
  // 1. PROFILO E ACCOUNT (localStorage["profilo_paziente"]) - dati INVENTATI per la demo
  // =========================================================
  // "account" contiene gli username: sono gli stessi nelle due app perché stanno in un posto solo.
  var PROFILO_PREDEFINITO = {
    esempio: true,
    nome: "Maria", cognome: "Rossi", dataNascita: "1944-03-15", telefono: "",
    gruppo: "A+", allergie: "Penicillina", condizioni: "Pressione alta",
    farmaci: "Come da prescrizione del medico curante", note: "Vive da sola. Usa il bastone fuori casa.",
    // il numero di Luca arriva da privato.js (solo su questo computer, mai su GitHub)
    contatti: [{ nome: "Luca", relazione: "Figlio", telefono: (window.VICINO_PRIVATO || {}).telefonoFamiliare || "" }],
    medico: { nome: "", telefono: "" },
    centro: { nome: "Centro medico di quartiere", telefono: "" },
    account: { paziente: "maria.rossi", familiare: "luca.rossi", codice: "VCN-4821" }
  };

  function copia(o) { return JSON.parse(JSON.stringify(o)); }

  function leggiProfilo() {
    var base = copia(PROFILO_PREDEFINITO);
    var p = null;
    try { p = JSON.parse(localStorage.getItem("profilo_paziente")); } catch (e) { p = null; }
    if (!p || typeof p !== "object" || Array.isArray(p)) return base;
    var r = Object.assign(base, p);
    r.medico = Object.assign({}, PROFILO_PREDEFINITO.medico, p.medico || {});
    r.centro = Object.assign({}, PROFILO_PREDEFINITO.centro, p.centro || {});
    r.account = Object.assign({}, PROFILO_PREDEFINITO.account, p.account || {});
    r.contatti = Array.isArray(p.contatti) ? p.contatti : base.contatti;
    return r;
  }

  function salvaProfilo(p) {
    p.esempio = false;
    p.aggiornatoIl = new Date().toISOString();
    localStorage.setItem("profilo_paziente", JSON.stringify(p));
  }

  // Chi è chi, letto sempre dal profilo condiviso. Il familiare è il primo contatto di emergenza.
  function persone() {
    var p = leggiProfilo(), c = p.contatti[0] || {};
    return {
      paziente:  { nome: p.nome || "Maria", username: p.account.paziente },
      familiare: { nome: c.nome || "Luca", relazione: c.relazione || "Familiare", username: p.account.familiare },
      codice: p.account.codice
    };
  }
  function handle(username) { return "@" + username; }

  // =========================================================
  // 2. PARAMETRI: stessi nomi, unità, icone e stati nelle due app
  // (le soglie restano in comune.js, che non si modifica)
  // =========================================================
  var PARAMETRI = [
    { chiave: "glicemia",  titolo: "Glicemia",      unita: "mg/dL",             icona: "i-goccia",    serie: ["glicemia"] },
    { chiave: "battito",   titolo: "Battito",       unita: "battiti al minuto", icona: "i-cuore",     serie: ["battito"] },
    { chiave: "pressione", titolo: "Pressione",     unita: "mmHg",              icona: "i-pressione", serie: ["sistolica", "diastolica"], etichette: ["Massima", "Minima"] },
    { chiave: "passi",     titolo: "Passi di oggi", unita: "passi",             icona: "i-passi",     serie: ["passi"] }
  ];
  // "Nei limiti" e non "normale": l'app confronta con i limiti del medico, non fa diagnosi
  var TESTI_STATO = { ok: "Nei limiti", attenzione: "Attenzione", critico: "Critico" };

  // =========================================================
  // 3. SVEGLIA E PROMEMORIA (localStorage["promemoria"])
  // Campo in più, facoltativo: suonati = { "AAAA-MM-GG": "ISO" } quando la sveglia è suonata da Maria
  // =========================================================
  var MINUTI_CONFERMA = 30;   // come nel modulo di Luca: "avvisami se non lo fa entro 30 minuti"

  function due(n) { return (n < 10 ? "0" : "") + n; }
  function dataStr(d) { return d.getFullYear() + "-" + due(d.getMonth() + 1) + "-" + due(d.getDate()); }
  function minuti(ora) { var p = ora.split(":"); return (+p[0]) * 60 + (+p[1]); }

  function leggiPromemoria() {
    try { var l = JSON.parse(localStorage.getItem("promemoria") || "[]"); return Array.isArray(l) ? l : []; }
    catch (e) { return []; }
  }
  // Cambia UN promemoria rileggendo tutto, così non si perdono modifiche fatte nell'altra app
  function modificaPromemoria(id, cambia) {
    var lista = leggiPromemoria();
    lista.forEach(function (p) { if (p.id === id) cambia(p); });
    localStorage.setItem("promemoria", JSON.stringify(lista));
  }

  // Stato di oggi: "programmato" | "suonando" | "in_attesa" | "confermato" | "non_confermato" | "passato"
  function statoDiOggi(p, adesso) {
    adesso = adesso || new Date();
    var g = dataStr(adesso);
    if (p.fatti && p.fatti[g]) return { stato: "confermato", alle: p.fatti[g] };
    var ritardo = adesso.getHours() * 60 + adesso.getMinutes() - minuti(p.ora);
    if (ritardo < 0) return { stato: "programmato" };
    if (!p.conferma) return { stato: "passato" };
    if (ritardo >= MINUTI_CONFERMA) return { stato: "non_confermato" };
    return { stato: (p.suonati && p.suonati[g]) ? "suonando" : "in_attesa" };
  }

  return {
    PROFILO_PREDEFINITO: PROFILO_PREDEFINITO, leggiProfilo: leggiProfilo, salvaProfilo: salvaProfilo,
    persone: persone, handle: handle,
    PARAMETRI: PARAMETRI, TESTI_STATO: TESTI_STATO,
    MINUTI_CONFERMA: MINUTI_CONFERMA, dataStr: dataStr, minuti: minuti,
    leggiPromemoria: leggiPromemoria, modificaPromemoria: modificaPromemoria, statoDiOggi: statoDiOggi
  };
})();
