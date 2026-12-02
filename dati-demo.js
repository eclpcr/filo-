// dati-demo.js - DATI DI ESEMPIO per la demo (tutti INVENTATI, nessun dato sanitario reale).
// Al primo avvio riempie il browser con: profilo di Maria (82 anni), 30 giorni di misure,
// avvisi, promemoria, terapie (senza nomi di farmaci) e visite mediche prenotate.
// Si include DOPO vicino.js (e dopo privato.js, se c'è):  <script src="dati-demo.js"></script>
// Per ricaricarli: pulsante "Ricarica dati di esempio" negli strumenti demo.

var DatiDemo = (function () {
  var VERSIONE = "2026-12-demo-1";

  // Numeri casuali ma sempre uguali a ogni caricamento (così la demo è ripetibile)
  function casuale(seme) {
    var s = seme;
    return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
  }
  function due(n) { return (n < 10 ? "0" : "") + n; }
  function giornoTra(n) { var d = new Date(); d.setDate(d.getDate() + n); return Vicino.dataStr(d); }

  // ---------- Profilo: Maria Rossi, 82 anni (persona inventata) ----------
  function profilo() {
    var privato = window.VICINO_PRIVATO || {};
    return {
      esempio: true,
      nome: "Maria", cognome: "Rossi", dataNascita: "1944-03-15", telefono: "",
      gruppo: "A+", allergie: "Penicillina",
      condizioni: "Pressione alta. Glicemia da controllare ogni giorno, come indicato dal medico.",
      farmaci: "Come da prescrizione del medico curante (vedi il foglio della terapia sul frigorifero)",
      note: "Vive da sola al secondo piano, senza ascensore. Usa il bastone fuori casa. La vicina Anna ha una copia delle chiavi.",
      contatti: [
        { nome: "Luca", relazione: "Figlio", telefono: privato.telefonoFamiliare || "" },
        { nome: "Anna", relazione: "Vicina di casa", telefono: "" }
      ],
      medico: { nome: "Dott.ssa Elena Bianchi (medico di famiglia, nome inventato)", telefono: "" },
      centro: { nome: "Casa della Comunità di quartiere", telefono: "" },
      account: { paziente: "maria.rossi", familiare: "luca.rossi", codice: "VCN-4821" }
    };
  }

  // ---------- 30 giorni di misure: 4 al giorno (mattino a digiuno, pranzo, pomeriggio, sera) ----------
  // Valori plausibili per una persona di 82 anni con pressione alta, con qualche valore fuori dai limiti.
  function misure(adesso) {
    var r = casuale(82), lista = [];
    var ORARI = [[7, 40], [12, 50], [17, 30], [21, 15]];
    var QUOTA_PASSI = [0.4, 0.62, 0.85, 1];   // i passi del giorno crescono durante la giornata
    for (var g = 29; g >= 0; g--) {
      var giorno = new Date(adesso);
      giorno.setHours(0, 0, 0, 0);
      giorno.setDate(giorno.getDate() - g);
      var passeggiata = [1, 3, 5].indexOf(giorno.getDay()) !== -1;   // lun, mer, ven con la vicina Anna
      var passiGiorno = 2800 + r() * 1800 + (passeggiata ? 1500 : 0);
      ORARI.forEach(function (o, i) {
        var t = new Date(giorno);
        t.setHours(o[0], o[1] + Math.round(r() * 15), 0, 0);
        if (t > adesso) return;
        var glicemia = i === 0 ? 96 + r() * 30 : 122 + r() * 48;   // a digiuno più bassa, dopo i pasti più alta
        if (r() < 0.06) glicemia += 28;                             // ogni tanto un picco dopo pranzo
        var sistolica = 126 + r() * 20 + (i === 0 ? 6 : 0);         // al mattino un po' più alta
        if (r() < 0.07) sistolica += 14;
        lista.push({
          glicemia: Math.round(glicemia),
          battito: Math.round(63 + r() * 17),
          sistolica: Math.round(sistolica),
          diastolica: Math.round(71 + r() * 15),
          passi: Math.round(passiGiorno * QUOTA_PASSI[i]),
          timestamp: t.toISOString(),
          fonte: "smartwatch (battito, passi) + sensore simulato (glicemia, pressione)"
        });
      });
    }
    return lista;
  }

  // Avvisi come li creerebbe comune.js, ma con id unici (salvaMisura in un ciclo darebbe id doppi)
  function avvisi(lista) {
    var out = [];
    lista.forEach(function (m, k) {
      PARAMETRI.forEach(function (p) {
        var livello = statoValore(p, m[p]);
        if (livello === "ok") return;
        var s = SOGLIE[p];
        out.push({
          id: "demo-" + k + "-" + p, timestamp: m.timestamp, parametro: p, valore: m[p], livello: livello,
          messaggio: s.nome + ": " + m[p] + " " + s.unita + (s.min !== null && m[p] < s.min ? " (sotto la soglia)" : " (sopra la soglia)"),
          destinatari: livello === "critico" ? ["familiare", "ente"] : ["familiare"],
          gestito: livello === "critico"
        });
      });
    });
    return out;
  }

  function valeIl(p, g) {
    if (g < p.data) return false;
    if (p.ripeti === "ogni-giorno") return true;
    if (p.ripeti === "settimana") { var q = g.split("-"); return p.giorni.indexOf(new Date(+q[0], q[1] - 1, +q[2]).getDay()) !== -1; }
    return g === p.data;
  }

  // ---------- Promemoria, terapie (testo libero, mai nomi di farmaci) e visite prenotate ----------
  function promemoria(adesso) {
    var iso = adesso.toISOString(), oggi = Vicino.dataStr(adesso), inizio = giornoTra(-30);
    var ora = due(adesso.getHours()) + ":" + due(adesso.getMinutes());
    function p(id, titolo, tipo, orario, extra) {
      return Object.assign({
        id: "demo-" + id, titolo: titolo, tipo: tipo, data: inizio, ora: orario, ripeti: "ogni-giorno", giorni: [], fine: "",
        note: "", conferma: true, autore: "Luca", origine: "famiglia", creatoIl: iso, modificatoIl: iso, fatti: {}, suonati: {}
      }, extra || {});
    }
    var lista = [
      p("misura", "Misura glicemia e pressione", "altro", "07:45", { note: "Prima di colazione, seduta e tranquilla" }),
      p("sveglia", "Buongiorno! Apri le persiane", "sveglia", "08:00"),
      p("terapia-mattino", "Terapia del mattino come indicato dal medico", "medicina", "08:30", { note: "Dopo colazione" }),
      p("passeggiata", "Passeggiata con la vicina Anna", "attivita", "10:00", { ripeti: "settimana", giorni: [1, 3, 5], note: "Giro del parco, con il bastone" }),
      p("acqua-mattina", "Bere un bicchiere d'acqua", "acqua", "11:00"),
      p("pranzo", "Pranzo", "pasto", "12:30", { conferma: false }),
      p("acqua-pomeriggio", "Bere un bicchiere d'acqua", "acqua", "16:00"),
      p("terapia-sera", "Terapia della sera come indicato dal medico", "medicina", "20:30", { note: "Dopo cena" }),
      // Visite mediche prenotate (inventate)
      p("visita-mmg", "Visita dal medico di famiglia", "visita", "10:30", { ripeti: "mai", data: giornoTra(2), note: "Studio della dott.ssa Bianchi. Portare il quaderno della pressione." }),
      p("prelievo", "Prelievo del sangue", "visita", "08:15", { ripeti: "mai", data: giornoTra(7), note: "Casa della Comunità. Andare a digiuno, con la tessera sanitaria." }),
      p("cardiologo", "Visita cardiologica di controllo", "visita", "11:15", { ripeti: "mai", data: giornoTra(13), note: "Portare l'elettrocardiogramma dell'anno scorso." }),
      p("oculista", "Controllo della vista", "visita", "16:00", { ripeti: "mai", data: giornoTra(20), note: "Portare gli occhiali da lettura." }),
      p("diabetologo", "Visita per il controllo della glicemia", "visita", "09:30", { ripeti: "mai", data: giornoTra(34), note: "Portare il diario della glicemia." })
    ];

    // Ultimi 7 giorni: quasi tutto confermato (qualche dimenticanza, come succede davvero)
    var r = casuale(7);
    for (var g = 7; g >= 0; g--) {
      var giorno = giornoTra(-g);
      lista.forEach(function (x) {
        if (!x.conferma || x.ripeti === "mai" || !valeIl(x, giorno)) return;
        if (giorno === oggi && x.ora >= ora) return;                    // oggi: solo quelli già passati
        if (giorno === oggi && x.id === "demo-acqua-mattina") return;    // oggi uno non confermato, per la demo
        if (r() < 0.1) return;                                           // una dimenticanza ogni tanto
        var t = new Date(giorno + "T" + x.ora + ":00");
        x.suonati[giorno] = t.toISOString();
        t.setMinutes(t.getMinutes() + 2 + Math.round(r() * 9));
        x.fatti[giorno] = t.toISOString();
      });
    }
    return lista;
  }

  // ---------- Carica tutto nel browser ----------
  function carica() {
    var adesso = new Date();
    var m = misure(adesso), a = avvisi(m);
    var ieri = Date.now() - 24 * 3600 * 1000;
    localStorage.setItem("profilo_paziente", JSON.stringify(profilo()));
    localStorage.setItem("misure", JSON.stringify(m));
    localStorage.setItem("alert", JSON.stringify(a));
    // gli avvisi più vecchi di un giorno risultano già visti da Luca
    localStorage.setItem("visti_familiare", JSON.stringify(a.filter(function (x) { return new Date(x.timestamp).getTime() < ieri; }).map(function (x) { return x.id; })));
    localStorage.setItem("promemoria", JSON.stringify(promemoria(adesso)));
    localStorage.setItem("demo_caricata", VERSIONE);
  }

  // Al primo avvio (o con una versione nuova dei dati) li carica da solo
  if (localStorage.getItem("demo_caricata") !== VERSIONE) carica();

  return { carica: carica, VERSIONE: VERSIONE };
})();
