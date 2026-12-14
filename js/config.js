/* ==========================================================================
   Il Coralliere — impostazioni da personalizzare
   Modifica solo i valori tra virgolette.
   ========================================================================== */
window.CORALLIERE_CONFIG = {
  /* --- Richieste su misura ---------------------------------------------
     Indirizzo che riceve le richieste con la scheda PDF in allegato.
     Il servizio usato è FormSubmit (gratuito, nessuna registrazione):
     1. scrivi qui l'email del laboratorio e pubblica il sito;
     2. invia una richiesta di prova dal sito;
     3. conferma l'email di attivazione che FormSubmit manda a quell'indirizzo.
     Da quel momento ogni richiesta arriva con il PDF allegato.
     Se lasci vuoto, il sito funziona in modalità dimostrativa: il PDF viene
     solo scaricato e non parte nessuna email. */
  emailRichieste: "",

  /* Facoltativo: dopo l'attivazione FormSubmit ti mostra un codice alias
     (es. "a1b2c3d4e5..."). Incollalo qui per non mostrare l'email nel codice. */
  aliasFormSubmit: "",

  /* --- Contatti mostrati nel sito e nel PDF --------------------------- */
  contatti: {
    email: "info@ilcoralliere.it",
    telefono: "+39 081 000 0000",
    whatsapp: "390810000000",          // solo numeri, con prefisso internazionale
    indirizzo: "Via del Corallo 12, 80059 Torre del Greco (NA)",
    mappa: "https://maps.google.com/?q=Torre+del+Greco",
    orari: ["Lunedì – venerdì: 9:30 – 13:00, 15:30 – 19:30", "Sabato: 9:30 – 13:00", "Visite in laboratorio su appuntamento"],
    partitaIva: "P. IVA 00000000000"
  },

  social: [
    { nome: "Instagram", url: "https://instagram.com/ilcoralliere", icona: "instagram" },
    { nome: "Facebook", url: "https://facebook.com/ilcoralliere", icona: "facebook" },
    { nome: "TikTok", url: "https://tiktok.com/@ilcoralliere", icona: "tiktok" },
    { nome: "Pinterest", url: "https://pinterest.com/ilcoralliere", icona: "pinterest" }
  ],

  /* Tempo di risposta indicato a chi invia una richiesta */
  tempoRisposta: "entro due giorni lavorativi"
};
