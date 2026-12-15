# Il Coralliere — sito vetrina

Sito statico per il brand di gioielli **Il Coralliere**: corallo rosso del Mediterraneo, zaffiri, smeraldi, oro e argento.
Funziona su GitHub Pages, senza server e senza installare nulla. Si apre anche con un doppio clic su `index.html`.

## Com'è fatto

Una sola pagina che si scorre, come un'immersione: lo sfondo passa dal blu del mare profondo al rosa della madreperla e torna al blu.
Un'unica scena 3D accompagna tutta la pagina e il gioiello si sposta da una sezione all'altra.

| Sezione | Cosa succede |
|---|---|
| **Apertura** | Il nome si compone lettera per lettera mentre un ramo di corallo cresce in 3D, con la "neve marina" che fluttua. |
| **Manifesto** | Le parole si accendono una alla volta mentre scorri. |
| **La vetrina** | Categorie a sinistra, gioiello 3D al centro, scheda a destra. Cambiando categoria o gioiello, il pezzo si dissolve in polvere d'oro e corallo e la polvere ricompone il gioiello successivo. Si sfoglia con le frecce, con i nomi in basso o con i tasti ← →; il gioiello si trascina per ruotarlo. |
| **Galleria** | Tutti i gioielli in 3D, ognuno nella sua nicchia ad arco. Su computer, scorrendo la pagina sfilano in orizzontale e passando sopra un gioiello gira più veloce. Su smartphone e tablet è un carosello: si sfoglia con il dito di lato e ogni gioiello si ferma al centro, mentre scorrendo in verticale si scende nella pagina. Toccando un gioiello si apre la sua scheda. |
| **Su misura** | Il configuratore ricompone il gioiello in 3D a ogni scelta. All'invio crea un PDF con la foto del modello e lo manda per email al laboratorio. |
| **La storia** | Un libro in pelle color corallo con il titolo "Il Coralliere". Toccandolo vola al centro, si apre, le pagine si sfogliano e si entra nel racconto. |
| **Contatti** | Email, telefono, WhatsApp, indirizzo, orari, social, con il cornetto di corallo in 3D. |

**Il racconto** è diviso in tre parti (le origini, il mestiere, le tappe) e 14 capitoli. Ogni capitolo ha il suo gioiello in 3D, che si trasforma in quello del capitolo successivo; lo sfondo cambia colore da una parte all'altra. Si avanza con le frecce, con la rotella del mouse, trascinando col dito o toccando un punto del percorso in basso. "Chiudi il libro" (o Esc) richiude il libro e lo riporta al suo posto.

**Il menu** si apre come un sipario circolare. Passando col mouse sopra una voce compare il suo gioiello in 3D (un anello per Anelli, una collana per Collane, il ramo di corallo per La storia...). Su smartphone, dove non si può passare sopra, i gioielli cambiano da soli in ordine casuale.

**Il cambio di sezione** dal menu, dal logo o dai link della barra passa sotto un velo di onde di corallo con il nome della sezione: le onde salgono, la pagina cambia sotto, le onde si ritirano e il gioiello della nuova sezione si materializza.

Testo e gioiello hanno ciascuno il proprio spazio nella griglia, quindi non si sovrappongono a nessuna dimensione dello schermo.

## Struttura

```
index.html
css/style.css
js/config.js       ← email per le richieste, contatti, social
js/data.js         ← catalogo, storia, fasi, tappe (tutti i testi)
js/art.js          ← disegni di riserva per i browser senza 3D
js/sito.js         ← tutto il resto, già pronto (generato da src/)
src/               ← sorgenti di js/sito.js: regia, scena 3D, gioielli, configuratore, libro
assets/vendor/     ← GSAP, ScrollTrigger, Lenis, jsPDF
assets/fonts/      ← Bodoni Moda e Jost (ospitati nel sito)
```

Per cambiare testi, gioielli e contatti basta modificare `js/config.js` e `js/data.js`: non serve altro.

## Pubblicazione su GitHub Pages

1. Se il repository contiene la versione precedente, cancella prima i vecchi file (`css`, `js`, `assets`, `index.html`): i nomi sono cambiati.
2. Carica tutto il contenuto della cartella nella radice del repository (`index.html` deve stare in cima, non dentro una sottocartella).
3. **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, cartella `/ (root)`, **Save**.
4. Dopo un paio di minuti il sito è online su `https://NOMEUTENTE.github.io/NOMEREPOSITORY/`.

### Se dopo un aggiornamento il sito sembra rotto

GitHub Pages fa tenere i file in memoria al browser per circa 10 minuti. Per questo `index.html` richiama ogni file con un codice di versione (per esempio `js/sito.js?v=c3f9307a`): a ogni nuova versione il codice cambia e il browser scarica i file giusti. Non togliere quei codici quando modifichi `index.html`.

Se vedi ancora la versione precedente, ricarica senza cache: Ctrl+Shift+R su Windows, Cmd+Shift+R su Mac; su smartphone chiudi la scheda e riaprila, oppure aspetta qualche minuto.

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
| `stile` | collana: `boule`, `fili`, `pendente`; orecchini: `goccia`, `pietra`, `rametto`; bracciale: `boule`, `rigido`; ciondolo: `cornetto`, `ramo`, `stella`, `pietra`; spilla: `ramo`, `fiore` |
| `taglio` | per gli anelli: `cabochon`, `ovale`, `tondo`, `smeraldo` |
| `pietra` | `corallo`, `corallo-rosa`, `zaffiro`, `smeraldo` |
| `metallo` | `oro-giallo`, `oro-rosa`, `oro-bianco`, `argento` |
| `contorno` | facoltativo: `diamanti`, `corallo`, `zaffiri`, `smeraldi` |

Per aggiungere un gioiello copia un blocco esistente, cambia `id`, nome, testi e ricetta. La categoria decide in quale collezione compare.

**Foto vere**: carica le immagini in `assets/img/gioielli/` e scrivi il percorso nel campo `foto` (anche più foto in elenco). Compaiono nella scheda "Dettagli"; il modello 3D resta nella vetrina e nella galleria. Ogni nuovo gioiello compare da solo anche in galleria.

**La storia del libro** nasce dai testi di `js/data.js`: `storia` (i primi capitoli), `processo` (le fasi del mestiere) e `cronologia` (le tappe). Cambiando quei testi cambia anche il racconto.

> Tutti i testi, le date, l'indirizzo e i contatti attuali sono **di esempio**: vanno sostituiti con quelli veri. Anche l'informativa privacy è un testo di esempio da far verificare.

## Modificare la scena 3D o la regia (facoltativo)

Solo se cambi i file in `src/` serve rigenerare `js/sito.js`, con [Node.js](https://nodejs.org) installato:

```bash
npm install
npm run build
```

## Accessibilità e compatibilità

- Tutto si usa anche da tastiera: frecce per sfogliare la vetrina e i capitoli del libro, Tab per scorrere la galleria, Esc per chiudere menu, schede e libro, focus sempre visibile.
- Con "riduci movimento" attivo niente scorrimento morbido, velo, voli o trasformazioni: le sezioni e i capitoli cambiano subito e i gioielli non ruotano da soli.
- Nei browser senza 3D (WebGL) al posto dei modelli compaiono illustrazioni disegnate.
- Se per qualsiasi motivo lo script non parte, dopo pochi secondi la pagina mostra comunque tutti i contenuti.
- Font e librerie sono ospitati nel sito. Solo se il file di jsPDF mancasse, il PDF userebbe la copia pubblica su cdnjs.

## Licenze

three.js, Lenis e jsPDF: licenza MIT. GSAP e ScrollTrigger: gratuiti anche per uso commerciale. Bodoni Moda e Jost: SIL Open Font License.
