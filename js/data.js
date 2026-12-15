/* ==========================================================================
   Il Coralliere — contenuti del sito
   Qui trovi catalogo, materiali, storia e fasi di lavorazione.
   Tutti i testi sono di esempio: sostituiscili con quelli veri.

   FOTO: per usare una foto al posto dell'illustrazione, carica l'immagine in
   assets/img/gioielli/ e scrivi il percorso nel campo `foto`, ad esempio
     foto: "assets/img/gioielli/scoglio.jpg"
   oppure più foto:  foto: ["assets/img/gioielli/scoglio-1.jpg", "assets/img/gioielli/scoglio-2.jpg"]
   Formato consigliato: verticale 4:5 (es. 1200 × 1500 px).
   ========================================================================== */
window.CORALLIERE_DATA = {
  categorie: [
    { id: "anelli", nome: "Anelli" },
    { id: "collane", nome: "Collane" },
    { id: "orecchini", nome: "Orecchini" },
    { id: "bracciali", nome: "Bracciali" },
    { id: "ciondoli", nome: "Ciondoli" },
    { id: "spille", nome: "Spille" }
  ],

  materiali: [
    { id: "corallo-rosso", nome: "Corallo rosso" },
    { id: "corallo-rosa", nome: "Corallo pelle d'angelo" },
    { id: "zaffiro", nome: "Zaffiro" },
    { id: "smeraldo", nome: "Smeraldo" },
    { id: "oro", nome: "Oro" },
    { id: "argento", nome: "Argento" }
  ],

  gioielli: [
    {
      id: "scoglio", nome: "Scoglio", categoria: "anelli",
      materiali: ["corallo-rosso", "oro"],
      descrizione: "Un cabochon di corallo rosso pieno, scelto per il colore uniforme dalla base alla punta del ramo, su una fascia in oro giallo lavorata a mano.",
      dettagli: ["Corallo rosso del Mediterraneo, cabochon ovale 14 × 10 mm", "Oro giallo 18 kt", "Misure dalla 10 alla 22"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "anello", pietra: "corallo", taglio: "cabochon", metallo: "oro-giallo" }
    },
    {
      id: "notte-di-capri", nome: "Notte di Capri", categoria: "anelli",
      materiali: ["zaffiro", "corallo-rosso", "oro"],
      descrizione: "Uno zaffiro ovale circondato da piccole boule di corallo: il blu profondo del mare di notte e il rosso che ci vive dentro.",
      dettagli: ["Zaffiro blu taglio ovale, 1,6 ct", "Contorno di 20 boule di corallo rosso", "Oro bianco 18 kt"],
      prezzo: "", pezzoUnico: true, foto: "",
      arte: { tipo: "anello", pietra: "zaffiro", taglio: "ovale", metallo: "oro-bianco", contorno: "corallo" }
    },
    {
      id: "posidonia", nome: "Posidonia", categoria: "anelli",
      materiali: ["smeraldo", "oro"],
      descrizione: "Uno smeraldo a gradini, verde come le praterie di posidonia, con un contorno di piccoli diamanti.",
      dettagli: ["Smeraldo taglio smeraldo, 1,2 ct", "Contorno di diamanti", "Oro giallo 18 kt"],
      prezzo: "", pezzoUnico: true, foto: "",
      arte: { tipo: "anello", pietra: "smeraldo", taglio: "smeraldo", metallo: "oro-giallo", contorno: "diamanti" }
    },
    {
      id: "aurora", nome: "Aurora", categoria: "anelli",
      materiali: ["corallo-rosa", "oro"],
      descrizione: "Corallo pelle d'angelo, il più chiaro e raro, montato su oro rosa perché il metallo ne riprenda la sfumatura.",
      dettagli: ["Corallo pelle d'angelo, cabochon 13 × 10 mm", "Oro rosa 18 kt"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "anello", pietra: "corallo-rosa", taglio: "cabochon", metallo: "oro-rosa" }
    },
    {
      id: "fondale", nome: "Fondale", categoria: "collane",
      materiali: ["corallo-rosso", "oro"],
      descrizione: "Tre fili di boule di corallo rosso che si chiudono in un'unica chiusura in oro. Si può portare anche a un solo filo.",
      dettagli: ["Boule di corallo rosso da 5 a 9 mm", "Chiusura in oro giallo 18 kt", "Lunghezza 42, 45 e 48 cm"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "collana", stile: "fili", pietra: "corallo", metallo: "oro-giallo" }
    },
    {
      id: "marea", nome: "Marea", categoria: "collane",
      materiali: ["corallo-rosa", "oro"],
      descrizione: "Un filo di boule graduate di corallo pelle d'angelo, più grandi al centro e sempre più piccole verso la chiusura.",
      dettagli: ["Boule graduate da 6 a 15 mm", "Chiusura in oro rosa 18 kt", "Lunghezza 46 cm"],
      prezzo: "", pezzoUnico: true, foto: "",
      arte: { tipo: "collana", stile: "boule", pietra: "corallo-rosa", metallo: "oro-rosa" }
    },
    {
      id: "abisso", nome: "Abisso", categoria: "collane",
      materiali: ["zaffiro", "argento"],
      descrizione: "Una catena sottile in argento e uno zaffiro ovale che scende fino allo sterno.",
      dettagli: ["Zaffiro blu taglio ovale, 2 ct", "Argento 925", "Lunghezza regolabile 42–47 cm"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "collana", stile: "pendente", pietra: "zaffiro", taglio: "ovale", metallo: "argento" }
    },
    {
      id: "gocce-di-sorrento", nome: "Gocce di Sorrento", categoria: "orecchini",
      materiali: ["corallo-rosso", "oro"],
      descrizione: "Due gocce di corallo rosso intagliate dallo stesso ramo, perché abbiano lo stesso identico colore.",
      dettagli: ["Gocce di corallo rosso 22 × 12 mm", "Oro giallo 18 kt", "Chiusura a monachella"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "orecchini", stile: "goccia", pietra: "corallo", metallo: "oro-giallo" }
    },
    {
      id: "sirena", nome: "Sirena", categoria: "orecchini",
      materiali: ["zaffiro", "oro"],
      descrizione: "Zaffiri ovali pendenti, leggeri, con un piccolo diamante che li accompagna sotto.",
      dettagli: ["Zaffiri blu taglio ovale", "Diamanti taglio brillante", "Oro bianco 18 kt"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "orecchini", stile: "pietra", pietra: "zaffiro", metallo: "oro-bianco" }
    },
    {
      id: "rametti", nome: "Rametti", categoria: "orecchini",
      materiali: ["corallo-rosso", "argento"],
      descrizione: "Piccoli rami di corallo lasciati nella loro forma naturale e lucidati a mano. Ogni coppia è diversa dalle altre.",
      dettagli: ["Rametti di corallo rosso naturale", "Argento 925", "Ogni coppia è un pezzo unico"],
      prezzo: "", pezzoUnico: true, foto: "",
      arte: { tipo: "orecchini", stile: "rametto", pietra: "corallo", metallo: "argento" }
    },
    {
      id: "ancora", nome: "Ancora", categoria: "bracciali",
      materiali: ["corallo-rosso", "oro"],
      descrizione: "Un giro di boule di corallo rosso infilate a mano e annodate una per una, con chiusura a barilotto in oro.",
      dettagli: ["Boule di corallo rosso da 8 mm", "Chiusura a barilotto in oro giallo 18 kt", "Lunghezza su misura"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "bracciale", stile: "boule", pietra: "corallo", metallo: "oro-giallo" }
    },
    {
      id: "riviera", nome: "Riviera", categoria: "bracciali",
      materiali: ["smeraldo", "oro"],
      descrizione: "Un bracciale rigido in oro giallo con cinque smeraldi incastonati sul fronte.",
      dettagli: ["5 smeraldi taglio ovale", "Oro giallo 18 kt", "Diametro interno 58 o 62 mm"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "bracciale", stile: "rigido", pietra: "smeraldo", metallo: "oro-giallo" }
    },
    {
      id: "luna-d-argento", nome: "Luna d'argento", categoria: "bracciali",
      materiali: ["zaffiro", "argento"],
      descrizione: "Il rigido in argento con cinque zaffiri: il gioiello di tutti i giorni della collezione.",
      dettagli: ["5 zaffiri blu taglio ovale", "Argento 925", "Diametro interno 60 mm"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "bracciale", stile: "rigido", pietra: "zaffiro", metallo: "argento" }
    },
    {
      id: "cornetto", nome: "Cornetto", categoria: "ciondoli",
      materiali: ["corallo-rosso", "oro"],
      descrizione: "Il portafortuna napoletano, intagliato da un unico pezzo di corallo rosso e chiuso da un cappuccio in oro.",
      dettagli: ["Corallo rosso intagliato, 35 mm", "Cappuccio in oro giallo 18 kt", "Catena venduta a parte"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "ciondolo", stile: "cornetto", pietra: "corallo", metallo: "oro-giallo" }
    },
    {
      id: "ramo-rosso", nome: "Ramo Rosso", categoria: "ciondoli",
      materiali: ["corallo-rosso", "argento"],
      descrizione: "Un ramo di corallo intero, solo lucidato, sospeso a una catena d'argento. La forma la decide il mare.",
      dettagli: ["Ramo di corallo rosso naturale, circa 40 mm", "Argento 925", "Pezzo unico"],
      prezzo: "", pezzoUnico: true, foto: "",
      arte: { tipo: "ciondolo", stile: "ramo", pietra: "corallo", metallo: "argento" }
    },
    {
      id: "stella-di-mare", nome: "Stella di mare", categoria: "ciondoli",
      materiali: ["corallo-rosso", "oro"],
      descrizione: "Una stella intagliata nel corallo, bordata d'oro rosa, con un piccolo diamante al centro.",
      dettagli: ["Corallo rosso intagliato, 30 mm", "Diamante centrale 0,05 ct", "Oro rosa 18 kt"],
      prezzo: "", pezzoUnico: false, foto: "",
      arte: { tipo: "ciondolo", stile: "stella", pietra: "corallo", metallo: "oro-rosa" }
    },
    {
      id: "ramo-di-corallo", nome: "Ramo di corallo", categoria: "spille",
      materiali: ["corallo-rosso", "oro"],
      descrizione: "Una spilla da giacca o da cappotto: un ramo di corallo che nasce da foglie d'oro, con diamanti sulle punte.",
      dettagli: ["Ramo di corallo rosso, circa 70 mm", "Foglie in oro giallo 18 kt", "Diamanti sulle punte"],
      prezzo: "", pezzoUnico: true, foto: "",
      arte: { tipo: "spilla", stile: "ramo", pietra: "corallo", metallo: "oro-giallo" }
    },
    {
      id: "fiore-di-mare", nome: "Fiore di mare", categoria: "spille",
      materiali: ["corallo-rosa", "smeraldo", "oro"],
      descrizione: "Sei petali di corallo pelle d'angelo attorno a uno smeraldo, su uno stelo d'oro con due foglie.",
      dettagli: ["Petali in corallo pelle d'angelo", "Smeraldo centrale 0,8 ct", "Oro giallo 18 kt"],
      prezzo: "", pezzoUnico: true, foto: "",
      arte: { tipo: "spilla", stile: "fiore", pietra: "corallo-rosa", metallo: "oro-giallo", centro: "smeraldo" }
    }
  ],

  storia: {
    titolo: "Chi è il Coralliere",
    paragrafi: [
      "Dietro Il Coralliere c'è un artigiano cresciuto tra i banchi di lavoro del Golfo di Napoli, dove il corallo si lavora da generazioni.",
      "Ha imparato a leggere un ramo prima ancora di saperlo tagliare: la direzione delle venature, il colore che cambia dalla base alla punta, i piccoli difetti che diventano carattere.",
      "Oggi disegna e realizza ogni gioiello nel suo laboratorio, dall'acquisto del ramo grezzo alla lucidatura finale. Accanto al corallo usa zaffiri, smeraldi, oro e argento, scelti per accompagnarne il rosso senza coprirlo."
    ],
    citazione: "Il corallo non si forza. Si ascolta, e poi si accompagna.",
    firma: "Il Coralliere",
    foto: "" // es. "assets/img/coralliere.jpg"
  },

  processo: [
    { titolo: "La scelta del ramo", testo: "Ogni lavoro comincia da un ramo grezzo di corallo rosso del Mediterraneo. Lo scegliamo per colore, compattezza e forma, guardandolo sempre alla luce naturale." },
    { titolo: "Il disegno", testo: "Sul ramo si disegna il gioiello: la forma segue le venature e lo spessore del corallo, non il contrario. Nei pezzi su misura il disegno nasce insieme a te." },
    { titolo: "Taglio e intaglio", testo: "Con seghetti, mole e bulini il corallo diventa boule, cabochon, cornetto o resta ramo. È la fase più lenta: un errore qui costa un ramo intero." },
    { titolo: "L'incastonatura", testo: "Il corallo incontra il metallo. Oro e argento si lavorano a mano per accogliere la pietra; zaffiri e smeraldi si incastonano uno per uno." },
    { titolo: "La lucidatura", testo: "L'ultima fase porta fuori la luce. Il corallo si lucida a mano finché il rosso diventa profondo, come se fosse ancora bagnato." }
  ],

  cronologia: [
    { anno: "1972", titolo: "La bottega di famiglia", testo: "Tutto comincia in una stanza con un solo banco da lavoro, dove si tagliano boule per i gioiellieri della costa." },
    { anno: "1994", titolo: "Il passaggio di mano", testo: "Il mestiere passa alla generazione successiva, che affianca al corallo le prime pietre preziose." },
    { anno: "2011", titolo: "Nasce Il Coralliere", testo: "Il laboratorio comincia a firmare i propri gioielli: disegnati e realizzati interamente in bottega." },
    { anno: "2019", titolo: "Il su misura", testo: "Le richieste personalizzate diventano metà del lavoro: anelli di fidanzamento, regali, gioielli di famiglia rimontati." },
    { anno: "Oggi", titolo: "Un ramo alla volta", testo: "Ogni pezzo nasce ancora a mano, dal ramo grezzo alla scatola che arriva a casa tua." }
  ]
};
