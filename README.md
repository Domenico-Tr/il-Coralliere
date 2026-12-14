# Il Coralliere — sito vetrina

Sito statico per il brand di gioielli **Il Coralliere**: corallo rosso del Mediterraneo, zaffiri, smeraldi, oro e argento.
Funziona su GitHub Pages senza server e senza fasi di build.

## Cosa contiene

| Sezione | Cosa fa |
|---|---|
| **Apertura** | Fondale animato: colonie di corallo che crescono, polipi bianchi che si aprono (e si ritirano quando la torcia passa vicino), neve marina, raggi di luce e una torcia da sub che segue il cursore. |
| **Collezioni** | Gioielli divisi per categoria (anelli, collane, orecchini, bracciali, ciondoli, spille) con filtro per materiale. Un clic apre il visore a schermo intero, dove si sfogliano i gioielli con frecce, miniature, tastiera (← →) o con il dito. |
| **La storia** | Chi è il Coralliere, le cinque fasi di lavorazione (scorrono in orizzontale su schermi larghi) e le tappe, con un ramo di corallo che cresce mentre scorri. |
| **Su misura** | Configuratore in 5 passaggi con anteprima del gioiello che cambia dal vivo. All'invio crea una scheda PDF e la manda per email al laboratorio, con allegato. Chi invia può scaricare la propria copia. |
| **Contatti** | Email, telefono, WhatsApp, indirizzo, orari e social. |

## Struttura

```
index.html
css/style.css
js/config.js      ← email per le richieste, contatti, social
js/data.js        ← catalogo, storia, fasi, tappe (tutti i testi)
js/art.js         ← disegni SVG dei gioielli (usati finché non ci sono foto)
js/fondale.js     ← animazione dell'apertura
js/main.js        ← collezioni, visore, storia, contatti, animazioni
js/su-misura.js   ← configuratore, PDF, invio email
assets/fonts/     ← Bodoni Moda e Jost (ospitati in locale)
assets/vendor/    ← GSAP, ScrollTrigger, Flip, Lenis, jsPDF
assets/img/gioielli/  ← qui vanno le foto dei gioielli
```

## Pubblicazione su GitHub Pages

1. Carica tutto il contenuto della cartella nella radice del repository (deve esserci `index.html` in cima).
2. Su GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, scegli `main` e la cartella `/ (root)`, poi **Save**.
3. Dopo un minuto il sito è online all'indirizzo `https://NOMEUTENTE.github.io/NOMEREPOSITORY/`.

Per provarlo sul computer prima di pubblicarlo serve un piccolo server locale (aprendo `index.html` con doppio clic alcuni browser bloccano il PDF):

```bash
python3 -m http.server 8000
# poi apri http://localhost:8000
```

## Ricevere le richieste su misura via email (con il PDF)

L'invio usa [FormSubmit](https://formsubmit.co), gratuito e senza registrazione, che accetta allegati fino a 10 MB.

1. In `js/config.js` scrivi l'email del laboratorio in `emailRichieste`.
2. Pubblica il sito e invia una richiesta di prova dal sito pubblicato.
3. FormSubmit manda un'email di attivazione a quell'indirizzo: conferma il link.
4. Da quel momento ogni richiesta arriva con la scheda PDF allegata e i dati anche nel corpo dell'email. "Rispondi" scrive direttamente al cliente.

Facoltativo: dopo l'attivazione FormSubmit indica un codice alias; incollalo in `aliasFormSubmit` per non mostrare l'email nel codice del sito.

Finché `emailRichieste` è vuoto il configuratore funziona in **modalità dimostrativa**: crea e scarica il PDF ma non invia nulla.

## Aggiornare i contenuti

- **Gioielli**: in `js/data.js`, nell'elenco `gioielli`. Ogni gioiello ha nome, categoria, materiali, descrizione, dettagli, prezzo (vuoto = "Prezzo su richiesta"), `pezzoUnico` e `foto`.
- **Foto vere**: carica le immagini in `assets/img/gioielli/` (formato verticale 4:5, es. 1200 × 1500 px) e scrivi il percorso in `foto`, ad esempio `foto: "assets/img/gioielli/scoglio.jpg"`. Con più foto: `foto: ["...-1.jpg", "...-2.jpg"]`, e nel visore compaiono i pallini per passare dall'una all'altra. Senza foto si vede il disegno generato.
- **Ritratto**: in `storia.foto` (es. `assets/img/coralliere.jpg`).
- **Storia, fasi e tappe**: sempre in `js/data.js`.
- **Contatti e social**: in `js/config.js`.

> Tutti i testi, le date, l'indirizzo e i contatti attuali sono **di esempio**: vanno sostituiti con quelli veri. Anche l'informativa privacy è un testo di esempio da far verificare.

## Accessibilità e prestazioni

- Navigazione completa da tastiera, focus visibile, visore e finestre con gestione del focus.
- Con "riduci movimento" attivo nel sistema operativo le animazioni si fermano e il fondale resta statico.
- L'animazione dell'apertura si mette in pausa quando non è visibile; jsPDF (420 KB) viene caricato solo quando qualcuno invia una richiesta.
- Font e librerie sono ospitati nel sito: nessuna chiamata a Google Fonts o a CDN esterni.

## Licenze

GSAP (incluso ScrollTrigger e Flip) è gratuito anche per uso commerciale secondo la licenza standard di GreenSock. Lenis e jsPDF sono distribuiti con licenza MIT. Bodoni Moda e Jost sono font con licenza SIL Open Font License.
