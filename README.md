# Vicino

**Prototipo dimostrativo** realizzato durante l'hackathon *Long Life Hack* (2 dicembre 2026).
Vicino **non è un dispositivo medico**, non fa diagnosi e non sostituisce il medico. Tutti i dati sono simulati.

## Team

Team Vicino:

Emanuele  Calaprice
Valerio Faraglia 
Tommaso Massari

## Descrizione

Vicino accompagna una persona anziana che vive da sola e coinvolge la sua famiglia.

- **App della persona anziana** (`anziano.html`): testo grande, lettura vocale, i propri valori, i promemoria con il pulsante «Fatto», un pulsante SOS e le chiamate a familiare, medico di base e 112.
- **App del familiare** (`familiare.html`): riepilogo dei parametri, andamenti, avvisi e gestione dei promemoria.
- **Pagina del centro medico** (`ente.html`): riceve gli avvisi critici e le richieste di aiuto e li prende in carico.

Un sensore (simulato) misura glicemia, battito, pressione e passi.
Se un valore esce dai limiti impostati dal medico, parte un avviso al familiare. Se il valore è critico, l'avviso arriva anche al centro medico.

**Challenge affrontate:**

- **1 · Welfare & Comunità:** seguire nel tempo chi vive da solo e coinvolgere i familiari come alleati.
- **3 · Prevenzione:** aiutare a seguire le terapie prescritte con costanza grazie ai promemoria, motivare a muoversi.
- **2 · Cura connessa (in parte):** il centro medico prende in carico gli avvisi critici.

## Impatto

Fonte: ISTAT, previsioni base 1/1/2025. Gli over 65 che vivono da soli passeranno da 4,6 a 6,6 milioni dal 2025 al 2050.

Vicino vuole:

- ridurre il tempo tra un valore preoccupante e una telefonata di un familiare;
- aiutare a seguire con regolarità le terapie già prescritte;
- rendere facile, anche per chi ha poca dimestichezza con il digitale, chiedere aiuto.

## Cosa Vicino non fa

- Non fa diagnosi: confronta i valori con limiti che, in un uso reale, imposta il medico curante. Nel prototipo sono valori dimostrativi.
- Non suggerisce, non calcola e non modifica farmaci, dosi o cure. I promemoria riportano solo la terapia prescritta.
- Non usa dati reali: Maria, Luca e tutti i valori sono inventati.

## Tecnologia

- **Pagine:** HTML, CSS e JavaScript in singoli file, senza framework né build.
- **Comunicazione tra le pagine:** `localStorage` del browser, tramite le funzioni condivise di `comune.js`. Funziona con le pagine aperte nello stesso browser e nella stessa cartella. Per un uso reale servirebbe un server sicuro.
- **Chiavi usate:**
  - `misure`, `alert`, `visti_familiare`, `promemoria`;
  - `profilo_paziente`;
  - `impostazioni_familiare`, `impostazioni_anziano`.
- **Grafici:** Chart.js 4.4.1 da CDN (licenza MIT, vedi `THIRD_PARTY_NOTICES.md`).
- **Grafica:** icone e logo sono SVG originali del team, senza marchi di terzi.

## Come provarlo

Metti tutti i file nella stessa cartella e avvia:

```bash
python -m http.server 8000
```

Poi, nello stesso browser e in due schede diverse, apri:

- http://localhost:8000/familiare.html
- http://localhost:8000/anziano.html

Per simulare le misure usa i pannelli demo («Strumenti demo» nel familiare, link «demo» nell'app di Maria).

## Licenza

- **Codice:** [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0), testo completo in `LICENSE`.
- **Documentazione, testi e grafica:** [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.it).
- **Componenti di terzi:** restano soggetti alle proprie licenze, vedi `THIRD_PARTY_NOTICES.md`.
