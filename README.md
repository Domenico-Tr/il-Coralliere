# Il Coralliere — sito vetrina

Sito statico per il brand di gioielli **Il Coralliere**: corallo rosso del Mediterraneo, zaffiri, smeraldi, oro e argento.
Funziona su GitHub Pages senza server e senza fasi di build.

## Come è fatto

Non è una pagina lunga da scorrere: è un'esperienza a **stanze** a tutto schermo, con un unico palcoscenico 3D (three.js) dietro a tutte.

| Stanza | Indirizzo | Cosa succede |
|---|---|---|
| **Soglia** | `#/` | Il nome del laboratorio e un ramo di corallo in 3D che ruota lentamente. |
| **Collezioni** | `#/anelli`, `#/collane`, `#/orecchini`, `#/bracciali`, `#/ciondoli`, `#/spille` | Ogni categoria è una stanza. Il gioiello è in 3D e si trascina per ruotarlo; si sfoglia con le frecce, con i nomi in basso o con i tasti ← →. "Scopri il gioiello" apre la scheda con descrizione e dettagli; "Prossima collezione" porta alla categoria successiva. Ogni gioiello ha il suo indirizzo, ad esempio `#/anelli/scoglio`. |
| **Su misura** | `#/su-misura` | Il configuratore costruisce il gioiello in 3D mentre scegli. All'invio crea un PDF con la foto del modello 3D e lo manda per email al laboratorio. |
| **La bottega** | `#/bottega` | Storia, fasi di lavorazione e tappe, accanto a un ramo di corallo in 3D. |
| **Contatti** | `#/contatti` | Email, telefono, WhatsApp, indirizzo, orari, social. |

**Il menu** apre un indice a tutto schermo: su computer, passando sopra una collezione il suo gioiello appare in anteprima.
**Le transizioni** sono dissolvenze morbide: la stanza sfuma, il gioiello successivo compare con un leggero ingrandimento.

Ogni stanza è impaginata a griglia: il testo e il gioiello 3D hanno ciascuno la propria area, quindi non si sovrappongono a nessuna dimensione dello schermo (verificato da telefono piccolo a schermo grande, anche in orizzontale).

Il tasto "Indietro" del browser funziona, e ogni stanza ha un indirizzo che si può condividere.

## Struttura

```
index.html
css/style.css
js/config.js       ← email per le richieste, contatti, social
js/data.js         ← catalogo, storia, fasi, tappe (tutti i testi)
js/app.js          ← regia: stanze, menu, transizioni, navigazione
js/palco.js        ← palcoscenico 3D (luci, rotazione, foto per il PDF)
js/gioielli3d.js   ← costruzione dei gioielli in 3D
js/misura.js       ← configuratore, PDF ed email
js/art.js          ← disegni SVG di riserva (per i browser senza WebGL)
assets/vendor/     ← three.js, GSAP, jsPDF
assets/fonts/      ← Bodoni Moda e Jost (ospitati in locale)
```

## Pubblicazione su GitHub Pages

1. Carica tutto il contenuto della cartella nella radice del repository (deve esserci `index.html` in cima).
   Se il repository contiene già una versione precedente, cancella prima i vecchi file: le cartelle `css`, `js` e `assets` hanno file diversi.
2. **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, cartella `/ (root)`, **Save**.
3. Dopo un paio di minuti il sito è online su `https://NOMEUTENTE.github.io/NOMEREPOSITORY/`.

Il sito usa moduli JavaScript: per provarlo sul computer serve un piccolo server locale (aprendo `index.html` con doppio clic non parte).

```bash
python3 -m http.server 8000
# poi apri http://localhost:8000
```

## Ricevere le richieste su misura via email (con il PDF)

L'invio usa [FormSubmit](https://formsubmit.co), gratuito, che accetta allegati.

1. In `js/config.js` scrivi l'email del laboratorio in `emailRichieste`.
2. Pubblica il sito e invia una richiesta di prova dal sito pubblicato.
3. FormSubmit manda un'email di attivazione a quell'indirizzo: conferma il link.
4. Da quel momento ogni richiesta arriva con la scheda PDF allegata.

Finché `emailRichieste` è vuoto il configuratore funziona in **modalità dimostrativa**: crea e scarica il PDF ma non invia nulla.

## Aggiornare i gioielli

Ogni gioiello in `js/data.js` ha una "ricetta" nel campo `arte`, da cui nasce il modello 3D:

| Campo | Valori possibili |
|---|---|
| `tipo` | `anello`, `collana`, `orecchini`, `bracciale`, `ciondolo`, `spilla` |
| `stile` | collana: `boule`, `fili`, `pendente` · orecchini: `goccia`, `pietra`, `rametto` · bracciale: `boule`, `rigido` · ciondolo: `cornetto`, `ramo`, `stella`, `pietra` · spilla: `ramo`, `fiore` |
| `taglio` | per gli anelli: `cabochon`, `ovale`, `tondo`, `smeraldo` |
| `pietra` | `corallo`, `corallo-rosa`, `zaffiro`, `smeraldo` |
| `metallo` | `oro-giallo`, `oro-rosa`, `oro-bianco`, `argento` |
| `contorno` | facoltativo: `diamanti`, `corallo`, `zaffiri`, `smeraldi` |

Per aggiungere un gioiello copia un blocco esistente, cambia `id`, nome, testi e ricetta. La categoria decide in quale stanza compare.

**Foto vere**: carica le immagini in `assets/img/gioielli/` e scrivi il percorso nel campo `foto` (anche più foto in elenco). Le foto compaiono nella scheda "Scopri il gioiello", sotto i dettagli; il modello 3D resta sul palcoscenico.

> Tutti i testi, le date, l'indirizzo e i contatti attuali sono **di esempio**: vanno sostituiti con quelli veri. Anche l'informativa privacy è un testo di esempio da far verificare.

## Accessibilità e compatibilità

- Tutto si usa anche da tastiera: frecce per sfogliare, Esc per chiudere menu e schede, focus sempre visibile.
- Con "riduci movimento" attivo le dissolvenze sono istantanee e i gioielli non ruotano da soli.
- Funziona anche dove il browser non permette di cambiare l'indirizzo (anteprime, iframe): in quel caso si naviga normalmente senza aggiornare la barra degli indirizzi.
- Nei browser senza WebGL il palcoscenico mostra le illustrazioni SVG al posto dei modelli 3D.
- Font e librerie sono ospitati nel sito: nessuna chiamata a Google Fonts o a CDN esterni.

## Licenze

three.js e jsPDF: licenza MIT. GSAP: gratuito anche per uso commerciale secondo la licenza standard di GreenSock. Bodoni Moda e Jost: SIL Open Font License.
