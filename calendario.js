// calendario.js - FILE CONDIVISO da familiare.html e anziano.html (promemoria, sveglie, visite).
// Si include DOPO comune.js:  <script src="calendario.js"></script>
//
// I dati restano in localStorage["promemoria"], con lo stesso contratto di prima
// (id, titolo, tipo, data, ora, ripeti, giorni, fine, note, conferma, autore, creatoIl, modificatoIl, fatti)
// più questi campi nuovi, tutti facoltativi:
//   tipo:    anche "sveglia" (oltre a medicina, visita, pasto, acqua, attivita, altro)
//   luogo:   "" oppure dove si svolge la visita
//   origine: "famiglia" (creato da Luca) | "google" (importato da un file .ics)
//   suonati: { "AAAA-MM-GG": "ISO" }  quando la sveglia è comparsa sul telefono di Maria
// Lo stato di un evento NON si salva: si calcola per ogni giorno con statoDiOggi().

var FiloCal = (function () {
  var CHIAVE = "promemoria";
  var MINUTI_CONFERMA = 10;   // dopo 10 minuti senza «Fatto» l'evento è "non confermato"
  var canale = ("BroadcastChannel" in window) ? new BroadcastChannel("filo") : null;

  // ---------- date e ore (sempre ora LOCALE, mai UTC) ----------
  function due(n) { return (n < 10 ? "0" : "") + n; }
  function dataStr(d) { return d.getFullYear() + "-" + due(d.getMonth() + 1) + "-" + due(d.getDate()); }
  function oggiStr() { return dataStr(new Date()); }
  function daStr(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function oraStr(d) { return due(d.getHours()) + ":" + due(d.getMinutes()); }
  function minuti(ora) { var p = ora.split(":"); return (+p[0]) * 60 + (+p[1]); }

  // ---------- lettura / scrittura ----------
  function leggiEventi() {
    try {
      var lista = JSON.parse(localStorage.getItem(CHIAVE) || "[]");
      return Array.isArray(lista) ? lista : [];
    } catch (e) { return []; }
  }

  // Salva e avvisa subito le altre schede (BroadcastChannel; l'evento "storage" arriva comunque)
  function scriviEventi(lista) {
    localStorage.setItem(CHIAVE, JSON.stringify(lista));
    if (canale) canale.postMessage("aggiornato");
  }

  // Cambia UN evento rileggendo tutto: così non si perdono modifiche fatte nell'altra pagina
  function modifica(id, cambia) {
    var lista = leggiEventi();
    lista.forEach(function (p) { if (p.id === id) cambia(p); });
    scriviEventi(lista);
  }

  // fn viene chiamata quando un'altra scheda cambia i dati
  function quandoCambia(fn) {
    window.addEventListener("storage", fn);
    if (canale) canale.addEventListener("message", fn);
  }

  // ---------- regole ----------
  // L'evento vale nel giorno g ("AAAA-MM-GG")?
  function vale(p, g) {
    if (g < p.data) return false;
    if (p.fine && g > p.fine) return false;
    if (p.ripeti === "mai") return g === p.data;
    if (p.ripeti === "ogni-giorno") return true;
    if (p.ripeti === "settimana") return (p.giorni || []).indexOf(daStr(g).getDay()) !== -1;
    return false;
  }

  // Stato di oggi: "programmato" | "suonato" | "in_attesa" | "confermato" | "non_confermato" | "passato"
  function statoDiOggi(p, adesso) {
    adesso = adesso || new Date();
    var g = dataStr(adesso);
    if (p.fatti && p.fatti[g]) return { stato: "confermato", alle: p.fatti[g] };

    var ritardo = adesso.getHours() * 60 + adesso.getMinutes() - minuti(p.ora);
    if (ritardo < 0) return { stato: "programmato" };
    if (!p.conferma) return { stato: "passato" };
    if (ritardo >= MINUTI_CONFERMA) return { stato: "non_confermato" };
    return { stato: (p.suonati && p.suonati[g]) ? "suonato" : "in_attesa" };
  }

  // =========================================================
  // GOOGLE CALENDAR, SENZA LOGIN (passo 3): link precompilato, file .ics in uscita e in entrata
  // =========================================================
  var GIORNI_ICS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];   // 0 = domenica, come getDay()
  var DURATA = 30;                                              // minuti: durata dell'evento sul calendario

  // "2026-12-02", "09:00" (+ minuti) -> "20261202T090000" (ora locale, come la legge Google)
  function dataOraIcs(data, ora, piuMinuti) {
    var d = daStr(data), p = ora.split(":");
    d.setHours(+p[0], +p[1] + (piuMinuti || 0), 0, 0);
    return d.getFullYear() + due(d.getMonth() + 1) + due(d.getDate()) + "T" + due(d.getHours()) + due(d.getMinutes()) + "00";
  }

  // Ripetizione in formato calendario (vale sia per il link sia per il file .ics)
  function rrule(p) {
    var freq;
    if (p.ripeti === "ogni-giorno") freq = "DAILY";
    else if (p.ripeti === "settimana") freq = "WEEKLY;BYDAY=" + (p.giorni || []).map(function (n) { return GIORNI_ICS[n]; }).join(",");
    else return "";
    return "RRULE:FREQ=" + freq + (p.fine ? ";UNTIL=" + p.fine.replace(/-/g, "") + "T235959" : "");
  }

  // Apre Google Calendar con l'evento già compilato: basta premere "Salva"
  function linkGoogle(p) {
    var parti = [
      "action=TEMPLATE",
      "text=" + encodeURIComponent(p.titolo),
      "dates=" + dataOraIcs(p.data, p.ora) + "/" + dataOraIcs(p.data, p.ora, DURATA),
      "details=" + encodeURIComponent("Promemoria creato con Vicino")   // le note di Luca NON escono dall'app
    ];
    if (p.luogo) parti.push("location=" + encodeURIComponent(p.luogo));
    if (rrule(p)) parti.push("recur=" + encodeURIComponent(rrule(p)));
    return "https://calendar.google.com/calendar/render?" + parti.join("&");
  }

  function testoIcs(t) {
    return String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  }

  // shortcut: le righe lunghe non vengono spezzate a 75 caratteri; Google e Apple le leggono lo stesso
  function creaIcs(lista) {
    var timbro = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    var righe = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Vicino//Calendario//IT", "CALSCALE:GREGORIAN"];
    lista.forEach(function (p) {
      righe.push("BEGIN:VEVENT", "UID:" + p.id + "@vicino", "DTSTAMP:" + timbro,
                 "DTSTART:" + dataOraIcs(p.data, p.ora), "DTEND:" + dataOraIcs(p.data, p.ora, DURATA),
                 "SUMMARY:" + testoIcs(p.titolo));
      if (p.luogo) righe.push("LOCATION:" + testoIcs(p.luogo));
      if (rrule(p)) righe.push(rrule(p));
      righe.push("END:VEVENT");
    });
    righe.push("END:VCALENDAR");
    return righe.join("\r\n") + "\r\n";
  }

  function scaricaIcs(lista, nomeFile) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([creaIcs(lista)], { type: "text/calendar;charset=utf-8" }));
    a.download = nomeFile || "calendario-vicino.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function valoreIcs(v) { return v.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim(); }

  // "20261203T103000", "20261205T150000Z" (UTC) o "20261203" (tutto il giorno) -> { data, ora } locali
  function dataDaIcs(v) {
    var m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{2}(Z)?)?/);
    if (!m) return {};
    if (!m[4]) return { data: m[1] + "-" + m[2] + "-" + m[3], ora: "09:00" };   // tutto il giorno: avviso alle 9
    var d = m[6] ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]))
                 : new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]);              // con TZID: ora italiana
    return { data: dataStr(d), ora: oraStr(d) };
  }

  // Legge un .ics (es. esportato da Google Calendar). Tiene SOLO titolo, data, ora e luogo:
  // DESCRIPTION, note e allegati vengono ignorati, così nell'app non entrano informazioni cliniche.
  function leggiIcs(testo) {
    var righe = testo.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);   // riunisce le righe spezzate
    var visite = [], ev = null;
    righe.forEach(function (riga) {
      if (riga === "BEGIN:VEVENT") { ev = {}; return; }
      if (riga === "END:VEVENT") { if (ev && ev.titolo && ev.data) visite.push(ev); ev = null; return; }
      var i = riga.indexOf(":");
      if (!ev || i < 0) return;
      var chiave = riga.slice(0, i).split(";")[0].toUpperCase(), valore = riga.slice(i + 1);
      if (chiave === "SUMMARY") ev.titolo = valoreIcs(valore).slice(0, 80);
      if (chiave === "LOCATION") ev.luogo = valoreIcs(valore).slice(0, 80);
      if (chiave === "DTSTART") Object.assign(ev, dataDaIcs(valore));
    });
    return visite;
  }

  // Aggiunge le visite del file come tipo "visita", origine "google". Le doppie vengono saltate.
  function importaIcs(testo) {
    var trovate = leggiIcs(testo), lista = leggiEventi(), adesso = new Date().toISOString(), aggiunte = 0;
    trovate.forEach(function (v) {
      var id = "g-" + v.data + "-" + v.ora + "-" + v.titolo.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 30);
      if (lista.some(function (p) { return p.id === id; })) return;
      lista.push({
        id: id, titolo: v.titolo, tipo: "visita", data: v.data, ora: v.ora, ripeti: "mai", giorni: [], fine: "",
        note: "", conferma: true, luogo: v.luogo || "", origine: "google", autore: "Google Calendar",
        creatoIl: adesso, modificatoIl: adesso, fatti: {}, suonati: {}
      });
      aggiunte++;
    });
    if (aggiunte) scriviEventi(lista);
    return { trovate: trovate.length, aggiunte: aggiunte };
  }

  // =========================================================
  // STAMPA DELLA SETTIMANA (passo 4): un foglio A4 verticale, da lunedì a domenica
  // =========================================================
  var ICONE_STAMPA = { sveglia: "⏰", visita: "🩺" };   // tutti gli altri tipi sono promemoria: 📌

  // Solo in stampa si vede il foglio; tutto il resto della pagina sparisce. Bianco e nero, testo grande.
  var STILE_STAMPA =
    "#filo-stampa{display:none}" +
    "@media print{" +
      "@page{size:A4 portrait;margin:10mm}" +
      "body{background:#fff!important}" +
      "body>*:not(#filo-stampa){display:none!important}" +
      "#filo-stampa{display:block;color:#000;background:#fff;font-family:system-ui,sans-serif;line-height:1.15}" +
      "#filo-stampa h1{font-size:26pt;margin:0}" +
      "#filo-stampa .sotto{font-size:14pt;margin:0 0 4pt}" +
      "#filo-stampa .giorno{border-top:1.5pt solid #000;padding:2pt 0 3pt;break-inside:avoid}" +
      "#filo-stampa h2{font-size:22pt;margin:0}" +
      "#filo-stampa .evento{font-size:18pt;margin:0}" +
      "#filo-stampa .luogo{font-size:14pt}" +
      "#filo-stampa .fondo{border-top:1.5pt solid #000;margin:4pt 0 0;padding-top:4pt;font-size:16pt}" +
    "}";

  function esc(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
                    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function maiuscola(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  function stampaSettimana(nome, tutore) {
    if (!document.getElementById("filo-stile-stampa")) {
      var stile = document.createElement("style");
      stile.id = "filo-stile-stampa";
      stile.textContent = STILE_STAMPA;
      document.head.appendChild(stile);
    }
    var foglio = document.getElementById("filo-stampa");
    if (!foglio) {
      foglio = document.createElement("div");
      foglio.id = "filo-stampa";
      document.body.appendChild(foglio);
    }

    var lunedi = new Date();
    lunedi.setHours(0, 0, 0, 0);
    lunedi.setDate(lunedi.getDate() - (lunedi.getDay() + 6) % 7);   // getDay(): 0 = domenica
    var eventi = leggiEventi(), giorni = [];

    for (var i = 0; i < 7; i++) {
      var d = new Date(lunedi);
      d.setDate(lunedi.getDate() + i);
      var g = dataStr(d);
      var delGiorno = eventi
        .filter(function (p) { return vale(p, g); })
        .sort(function (a, b) { return a.ora < b.ora ? -1 : 1; });
      giorni.push('<div class="giorno"><h2>' + maiuscola(d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })) + "</h2>" +
        (delGiorno.length ? delGiorno.map(function (p) {
          return '<p class="evento">' + (ICONE_STAMPA[p.tipo] || "📌") + " <b>" + esc(p.ora) + "</b> " + esc(p.titolo) +
                 (p.luogo ? ' <span class="luogo">· ' + esc(p.luogo) + "</span>" : "") + "</p>";
        }).join("") : '<p class="evento">—</p>') +
        "</div>");
    }

    var domenica = new Date(lunedi);
    domenica.setDate(lunedi.getDate() + 6);
    foglio.innerHTML =
      "<h1>La settimana di " + esc(nome) + "</h1>" +
      '<p class="sotto">Dal ' + lunedi.toLocaleDateString("it-IT", { day: "numeric", month: "long" }) +
        " al " + domenica.toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" }) +
        " &nbsp;·&nbsp; ⏰ sveglia &nbsp;📌 promemoria &nbsp;🩺 visita</p>" +
      giorni.join("") +
      '<p class="fondo">Per qualsiasi dubbio chiama ' + esc(tutore) + ": ____________________ · Emergenze: <b>112</b></p>";

    window.print();
  }

  return {
    MINUTI_CONFERMA: MINUTI_CONFERMA,
    stampaSettimana: stampaSettimana,
    linkGoogle: linkGoogle, creaIcs: creaIcs, scaricaIcs: scaricaIcs, leggiIcs: leggiIcs, importaIcs: importaIcs,
    dataStr: dataStr, oggiStr: oggiStr, daStr: daStr, oraStr: oraStr, minuti: minuti,
    leggiEventi: leggiEventi, scriviEventi: scriviEventi, modifica: modifica, quandoCambia: quandoCambia,
    vale: vale, statoDiOggi: statoDiOggi
  };
})();
