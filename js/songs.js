/*
  Liedjes voor Pianopret
  ======================
  Alle liedjes zijn rechtenvrij (traditioneel of klassiek).

  Het keyboard loopt van F tot F (37 toetsen). Zo schrijf je noten:
  - Middelste octaaf:  C D E F G A B           (C4 t/m B4)
  - Hoger octaaf:      C' D' E' ... B'          (C5 t/m B5)
  - Hoogste stukje:    C'' D'' E'' F''          (C6 t/m F6)
  - Laagste stukje:    F, G, A, B,              (F3 t/m B3)
  - Zwarte toetsen:    C# D# F# G# A#  (ook met ' of , erachter, bv. F#' of A#,)
                       Op het scherm heten ze 1-5: C#=1 D#=2 F#=3 G#=4 A#=5
  - Rust / stilte:     R
  - Lengte (in tellen), standaard 1 tel:
            G*2   = 2 tellen      G*1.5 = 1,5 tel
            G/2   = halve tel     G*0.75 = driekwart tel
  - Een | maakt een nieuw "stukje" (om apart te oefenen).

  Velden per liedje:
  - level:  1 = makkelijk, 2 = gemiddeld, 3 = moeilijker
  - bpm:    tellen per minuut bij 100% tempo
  - bpb:    tellen per maat (standaard 4; 3 voor een driekwartsmaat)
  - pickup: aantal tellen opmaat vóór de eerste maatstreep (standaard 0)
  - check:  true = melodie nog niet zeker; luister met 👂 Voordoen en verbeter waar nodig
*/

window.CATEGORIES = [
  { id: 'nl', name: 'Nederlandse kinderliedjes', short: 'Nederlands', emoji: '🇳🇱' },
  { id: 'en', name: 'Engelse liedjes', short: 'Engels', emoji: '🇬🇧' },
  { id: 'feest', name: 'Feestliedjes', short: 'Feest', emoji: '🎉' },
  { id: 'klassiek', name: 'Klassiek', short: 'Klassiek', emoji: '🎻' },
];

window.SONGS = [
  // =====================================================================
  // Nederlands
  // =====================================================================
  {
    id: 'kortjakje', cat: 'nl', level: 1, bpm: 100,
    title: 'Altijd is Kortjakje ziek',
    sub: 'Zelfde melodie als Twinkle Twinkle Little Star',
    notes: 'C C G G A A G*2 | F F E E D D C*2 | G G F F E E D*2 | G G F F E E D*2 | C C G G A A G*2 | F F E E D D C*2',
  },
  {
    id: 'alle-eendjes', cat: 'nl', level: 1, bpm: 110,
    title: 'Alle eendjes zwemmen in het water',
    sub: 'Falderalderiere…',
    notes: 'C D E F G*2 G*2 | A A A A G*4 | A A A A G*4 | F F F F E*2 E*2 | D D D D C*4',
  },
  {
    id: 'vader-jacob', cat: 'nl', level: 2, bpm: 100,
    title: 'Vader Jacob',
    sub: 'Slaapt gij nog? Bim bam bom!',
    notes: 'C D E C C D E C | E F G*2 E F G*2 | G/2 A/2 G/2 F/2 E C G/2 A/2 G/2 F/2 E C | C G, C*2 C G, C*2',
  },
  {
    id: 'maneschijn', cat: 'nl', level: 2, bpm: 100,
    title: 'In de maneschijn',
    sub: 'Met één zwarte toets (3)',
    notes: 'G G G A B*2 A*2 | G B A A G*4 | G G G A B*2 A*2 | G B A A G*4 | A A A A E*2 E*2 | A G F# E D*4 | G G G A B*2 A*2 | G B A A G*4',
  },
  {
    id: 'hoofd-schouders', cat: 'nl', level: 1, bpm: 110, check: true,
    title: 'Hoofd, schouders, knie en teen',
    sub: 'Op de melodie van London Bridge',
    notes: 'G*1.5 A/2 G F E F G*2 | D E F*2 E F G*2 | G*1.5 A/2 G F E F G*2 | D*2 G*2 E C*3',
  },

  // =====================================================================
  // Engels
  // =====================================================================
  {
    id: 'hot-cross-buns', cat: 'en', level: 1, bpm: 100,
    title: 'Hot Cross Buns',
    sub: 'Het makkelijkste liedje: maar 3 noten',
    notes: 'E D C*2 | E D C*2 | C/2 C/2 C/2 C/2 D/2 D/2 D/2 D/2 | E D C*2',
  },
  {
    id: 'mary', cat: 'en', level: 1, bpm: 110,
    title: 'Mary Had a Little Lamb',
    sub: 'Maar drie verschillende noten om mee te beginnen',
    notes: 'E D C D E E E*2 | D D D*2 E G G*2 | E D C D E E E E | D D E D C*4',
  },
  {
    id: 'saints', cat: 'en', level: 1, bpm: 120,
    title: 'When the Saints Go Marching In',
    sub: 'Oh when the saints…',
    notes: 'C E F G*4 | C E F G*4 | C E F G*2 E*2 C*2 E*2 D*4 | E E D C*3 C E*2 G G*2 F*3 | E F G*2 E*2 C*2 D*2 C*4',
  },
  {
    id: 'london-bridge', cat: 'en', level: 1, bpm: 110,
    title: 'London Bridge Is Falling Down',
    sub: 'My fair lady!',
    notes: 'G*1.5 A/2 G F E F G*2 | D E F*2 E F G*2 | G*1.5 A/2 G F E F G*2 | D*2 G*2 E C*3',
  },
  {
    id: 'kumbaya', cat: 'en', level: 1, bpm: 90,
    title: 'Kumbaya',
    sub: 'Rustig liedje',
    notes: 'C E G*2 G G A A G*4 | C E G*2 G G F E D*4 | C E G*2 G G A A G*4 | F E D*2 D C*4',
  },
  {
    id: 'old-macdonald', cat: 'en', level: 2, bpm: 110,
    title: 'Old MacDonald Had a Farm',
    sub: 'E-I-E-I-O!',
    notes: 'G G G D E E D*2 | B B A A G*3 D | G G G D E E D*2 | B B A A G*4',
  },
  {
    id: 'this-old-man', cat: 'en', level: 2, bpm: 110,
    title: 'This Old Man',
    sub: 'With a knick-knack paddywhack',
    notes: 'G E G*2 G E G*2 | A G F E D E F*2 | E F G*2 C/2 C/2 C C/2 C/2 C | C/2 D/2 E/2 F/2 G*2 G D D F/2 E/2 | D C*3',
  },
  {
    id: 'wheels-bus', cat: 'en', level: 2, bpm: 110, pickup: 1,
    title: 'The Wheels on the Bus',
    sub: 'Go round and round',
    notes: 'C F F/2 F/2 F A C\' A F*2 | G E C*2 C\' A F*2 | C F F/2 F/2 F A C\' A F*2 | G*2 C*2 F*3',
  },
  {
    id: 'itsy-bitsy', cat: 'en', level: 2, bpm: 100, bpb: 3, pickup: 0.5,
    title: 'Itsy Bitsy Spider',
    sub: 'Het spinnetje klimt de regenpijp op',
    notes: 'G,/2 C C/2 C D/2 E E/2 E D/2 C D/2 E C*1.5 | E E/2 F G/2 G*1.5 F E/2 F G/2 E*1.5 | C C/2 D E/2 E*1.5 D C/2 D E/2 C*1.5 | G,/2 G,/2 C/2 C C/2 D E/2 E D/2 C D/2 E C*1.5',
  },
  {
    id: 'yankee-doodle', cat: 'en', level: 2, bpm: 120,
    title: 'Yankee Doodle',
    sub: 'Met een hoger refrein',
    notes: 'C C D E C E D G, | C C D E C*2 B,*2 | C C D E F E D C | B, G, A, B, C*2 C*2 | A*1.5 B/2 A G A B C\'*2 | G*1.5 A/2 G F E*2 G*2 | A*1.5 B/2 A G A B C\' A | G C\' B D\' C\'*2 C\'*2',
  },
  {
    id: 'row-your-boat', cat: 'en', level: 2, bpm: 100, bpb: 3,
    title: 'Row, Row, Row Your Boat',
    sub: 'Met snelle noten in het midden',
    notes: 'C*1.5 C*1.5 C D/2 E*1.5 | E D/2 E F/2 G*3 | C\'/2 C\'/2 C\'/2 G/2 G/2 G/2 E/2 E/2 E/2 C/2 C/2 C/2 | G F/2 E D/2 C*3',
  },
  {
    id: 'clementine', cat: 'en', level: 2, bpm: 110, bpb: 3, pickup: 1,
    title: 'Oh My Darling, Clementine',
    sub: 'Driekwartsmaat',
    notes: 'C*0.75 C/4 C*2 G, E*0.75 E/4 E*2 C | C*0.75 E/4 G*1.5 G/2 F E D*3 | D*0.75 E/4 F*2 F E*0.75 D/4 E*2 C | C*0.75 E/4 D*1.5 G,/2 B, D C*3',
  },
  {
    id: 'bingo', cat: 'en', level: 2, bpm: 120, check: true,
    title: 'Bingo',
    sub: 'B-I-N-G-O!',
    notes: 'G, C C G, G, A, A, G, G, | C C D D E*2 C*2 | E*2 E*2 F*2 F*2 | D*2 D*2 E*2 E*2 | C*2 C*2 D*2 D*2 | E C D B, C*4',
  },
  {
    id: 'skip-to-my-lou', cat: 'en', level: 2, bpm: 120, check: true,
    title: 'Skip to My Lou',
    sub: 'Lou, lou, skip to my lou',
    notes: 'E*2 C*2 E*1.5 E/2 G*2 | D*2 B,*2 D*1.5 D/2 F*2 | E*2 C*2 E*1.5 E/2 G*2 | D E F D C*4',
  },
  {
    id: 'oh-susanna', cat: 'en', level: 3, bpm: 110, pickup: 1, check: true,
    title: 'Oh! Susanna',
    sub: 'I come from Alabama…',
    notes: 'C/2 D/2 E G G*1.5 A/2 G E C*1.5 D/2 | E E D C D*3 C/2 D/2 | E G G*1.5 A/2 G E C*1.5 D/2 | E E D D C*3 | F*2 A*2 A*2 G G | E C D*3 C/2 D/2 | E G G*1.5 A/2 G E C*1.5 D/2 | E E D D C*4',
  },

  // =====================================================================
  // Feest (verjaardag, Sinterklaas, kerst, oud & nieuw)
  // =====================================================================
  {
    id: 'happy-birthday', cat: 'feest', level: 2, bpm: 100, bpb: 3, pickup: 1,
    title: 'Happy Birthday',
    sub: 'Met één zwarte toets (5)',
    notes: 'C*0.75 C/4 D C F E*2 | C*0.75 C/4 D C G F*2 | C*0.75 C/4 C\' A F E D | A#*0.75 A#/4 A F G F*3',
  },
  {
    id: 'sinterklaas-kapoentje', cat: 'feest', level: 1, bpm: 110, check: true,
    title: 'Sinterklaas kapoentje',
    sub: 'Gooi wat in mijn schoentje',
    notes: 'G G A G E*2 R*2 | G G A G E*2 R*2 | F F G F D*2 R*2 | D E F E C*2 R*2',
  },
  {
    id: 'jingle-bells', cat: 'feest', level: 2, bpm: 120,
    title: 'Jingle Bells',
    sub: 'Het refrein',
    notes: 'E E E*2 E E E*2 | E G C*1.5 D/2 E*4 | F F F*1.5 F/2 F E E E/2 E/2 | E D D E D*2 G*2 | E E E*2 E E E*2 | E G C*1.5 D/2 E*4 | F F F*1.5 F/2 F E E E/2 E/2 | G G F D C*4',
  },
  {
    id: 'o-dennenboom', cat: 'feest', level: 2, bpm: 90, bpb: 3, pickup: 1,
    title: 'O dennenboom',
    sub: 'O Tannenbaum (eerste deel), met zwarte toets 5',
    notes: 'C F*0.75 F/4 F*1.5 G/2 A*0.75 A/4 A*2 | A G A A# E*1.5 G/2 F*2 | C F*0.75 F/4 F*1.5 G/2 A*0.75 A/4 A*2 | A G A A# E*1.5 G/2 F*2',
  },
  {
    id: 'stille-nacht', cat: 'feest', level: 2, bpm: 80, bpb: 3,
    title: 'Stille nacht',
    sub: 'Heilige nacht',
    notes: 'G*1.5 A/2 G E*3 | G*1.5 A/2 G E*3 | D\'*2 D\' B*3 | C\'*2 C\' G*3 | A*2 A C\'*1.5 B/2 A G*1.5 A/2 G E*3 | A*2 A C\'*1.5 B/2 A G*1.5 A/2 G E*3 | D\'*2 D\' F\'*1.5 D\'/2 B C\'*3 E\'*3 | C\'*1.5 G/2 E G*1.5 F/2 D C*6',
  },
  {
    id: 'deck-the-halls', cat: 'feest', level: 2, bpm: 110,
    title: 'Deck the Halls',
    sub: 'Fa-la-la-la-la',
    notes: 'G*1.5 F/2 E D C D E C | D/2 E/2 F/2 D/2 E*1.5 D/2 C B, C*2 | G*1.5 F/2 E D C D E C | D/2 E/2 F/2 D/2 E*1.5 D/2 C B, C*2 | D*1.5 E/2 F D E*1.5 F/2 G D | E/2 F/2 G A/2 B/2 C\' B A G*2 | G*1.5 F/2 E D C D E C | A/2 A/2 A/2 A/2 G*1.5 F/2 E D C*2',
  },
  {
    id: 'joy-to-the-world', cat: 'feest', level: 3, bpm: 100,
    title: 'Joy to the World',
    sub: 'Een hele toonladder omlaag',
    notes: 'C\'*2 B*1.5 A/2 G*3 F E*2 D*2 C*3 | G A*3 A B*3 B C\'*4 | C\'/2 C\'/2 B/2 A/2 G*1.5 F/2 E C\'/2 C\'/2 B/2 A/2 G*1.5 F/2 E | C\' A G*1.5 F/2 E F E*2 D*2 C*4',
  },
  {
    id: 'merry-christmas', cat: 'feest', level: 3, bpm: 120, bpb: 3, pickup: 1,
    title: 'We Wish You a Merry Christmas',
    sub: 'Met één zwarte toets (5)',
    notes: 'C F F/2 G/2 F/2 E/2 D D D | G G/2 A/2 G/2 F/2 E C C | A A/2 A#/2 A/2 G/2 F D C/2 C/2 | D G E F*2',
  },
  {
    id: 'auld-lang-syne', cat: 'feest', level: 2, bpm: 90, pickup: 1,
    title: 'Auld Lang Syne',
    sub: 'Voor oud en nieuw',
    notes: 'C F*1.5 E/2 F A G*1.5 F/2 G A/2 G/2 | F*1.5 F/2 A C\' D\'*3 D\' | C\'*1.5 A/2 A F G*1.5 F/2 G A/2 G/2 | F*1.5 D/2 D C F*3',
  },

  // =====================================================================
  // Klassiek
  // =====================================================================
  {
    id: 'ode', cat: 'klassiek', level: 1, bpm: 110,
    title: 'Ode an die Freude',
    sub: 'Ludwig van Beethoven',
    notes: 'E E F G G F E D | C C D E E*1.5 D/2 D*2 | E E F G G F E D | C C D E D*1.5 C/2 C*2 | D D E C D E/2 F/2 E C | D E/2 F/2 E D C D G,*2 | E E F G G F E D | C C D E D*1.5 C/2 C*2',
  },
  {
    id: 'canon', cat: 'klassiek', level: 1, bpm: 70,
    title: 'Canon in D',
    sub: 'Johann Pachelbel (de bekende melodie, in C)',
    notes: 'E\'*2 D\'*2 C\'*2 B*2 | A*2 G*2 A*2 B*2 | C\'*2 B*2 A*2 G*2 | F*2 E*2 F*2 D*2',
  },
  {
    id: 'largo', cat: 'klassiek', level: 1, bpm: 60,
    title: 'Largo (Going Home)',
    sub: 'Antonín Dvořák, Symfonie uit de Nieuwe Wereld',
    notes: 'E G*1.5 G/2 E*2 D C*3 | D E G E D*4 | E G*1.5 G/2 E*2 D C*3 | D E D C C*4',
  },
  {
    id: 'beethoven-5', cat: 'klassiek', level: 2, bpm: 100,
    title: 'Vijfde symfonie',
    sub: 'Beethoven: ta-ta-ta-taaa! (zwarte toets 2)',
    notes: 'R/2 G/2 G/2 G/2 D#*4 | R/2 F/2 F/2 F/2 D*4 | R/2 G/2 G/2 G/2 D#/2 G#/2 G#/2 G#/2 G*4',
  },
  {
    id: 'morgenstemming', cat: 'klassiek', level: 2, bpm: 80, bpb: 3,
    title: 'Morgenstemming',
    sub: 'Edvard Grieg (Peer Gynt)',
    notes: 'G/2 E/2 D/2 C/2 D/2 E/2 | G/2 E/2 D/2 C/2 D/2 E/2 | D/2 E/2 G/2 E/2 G/2 A/2 | E/2 A/2 G/2 E/2 D/2 C*2',
  },
  {
    id: 'eine-kleine', cat: 'klassiek', level: 2, bpm: 110,
    title: 'Eine kleine Nachtmusik',
    sub: 'Wolfgang Amadeus Mozart (zwarte toets 3)',
    notes: 'G R/2 D/2 G R/2 D/2 | G/2 D/2 G/2 B/2 D\'*2 | C\' R/2 A/2 C\' R/2 A/2 | C\'/2 A/2 F#/2 A/2 D*2',
  },
  {
    id: 'lente', cat: 'klassiek', level: 2, bpm: 100, pickup: 1,
    title: 'De Lente',
    sub: 'Antonio Vivaldi, De vier jaargetijden',
    notes: 'C E E E D/2 C/2 G*2 | G/2 F/2 E E E D/2 C/2 G*2 | G/2 F/2 E F G F E D*2',
  },
  {
    id: 'wilhelm-tell', cat: 'klassiek', level: 2, bpm: 120, check: true,
    title: 'Wilhelm Tell',
    sub: 'Gioachino Rossini (de galop)',
    notes: 'G/2 G/2 G G/2 G/2 G G/2 G/2 C\' D\' E\'*2 | G/2 G/2 G G/2 G/2 C\' E\' D\' B G*2 | G/2 G/2 G G/2 G/2 G G/2 G/2 C\' D\' E\'*2 | C\' E\' D\' B C\'*4',
  },
  {
    id: 'bruiloftsmars', cat: 'klassiek', level: 2, bpm: 70, check: true,
    title: 'Bruiloftsmars',
    sub: 'Richard Wagner (Here comes the bride)',
    notes: 'C F*1.5 F/2 F*2 R | C G*1.5 E/2 F*2 R | C F A#*1.5 A#/2 A G F E F G*3',
  },
  {
    id: 'bergkoning', cat: 'klassiek', level: 3, bpm: 110,
    title: 'In de hal van de bergkoning',
    sub: 'Edvard Grieg — wordt steeds spannender! (zwarte toetsen 2 en 5)',
    notes: 'A B C\' D\' E\' C\' E\'*2 | D#\' B D#\'*2 D\' A# D\'*2 | A B C\' D\' E\' C\' E\' A\' | G\' E\' C\' E\' G\'*4',
  },
  {
    id: 'fur-elise', cat: 'klassiek', level: 3, bpm: 150, bpb: 3, pickup: 1,
    title: 'Für Elise',
    sub: 'Ludwig van Beethoven (het begin, zwarte toetsen 2 en 4)',
    notes: 'E\'/2 D#\'/2 E\'/2 D#\'/2 E\'/2 B/2 D\'/2 C\'/2 A*1.5 C/2 E/2 A/2 B*1.5 E/2 G#/2 B/2 C\'*1.5 E/2 | E\'/2 D#\'/2 E\'/2 D#\'/2 E\'/2 B/2 D\'/2 C\'/2 A*1.5 C/2 E/2 A/2 B*1.5 E/2 C\'/2 B/2 A*3',
  },
  {
    id: 'menuet-g', cat: 'klassiek', level: 3, bpm: 100, bpb: 3,
    title: 'Menuet in G',
    sub: 'Christian Petzold (vroeger toegeschreven aan Bach)',
    notes: 'D\' G/2 A/2 B/2 C\'/2 D\' G G | E\' C\'/2 D\'/2 E\'/2 F#\'/2 G\' G G | C\' D\'/2 C\'/2 B/2 A/2 B C\'/2 B/2 A/2 G/2 | F# G/2 A/2 B/2 G/2 A*3 | D\' G/2 A/2 B/2 C\'/2 D\' G G | E\' C\'/2 D\'/2 E\'/2 F#\'/2 G\' G G | C\' D\'/2 C\'/2 B/2 A/2 B C\'/2 B/2 A/2 G/2 | A B/2 A/2 G/2 F#/2 G*3',
  },
  {
    id: 'zwanenmeer', cat: 'klassiek', level: 3, bpm: 80, check: true,
    title: 'Het Zwanenmeer',
    sub: 'Pjotr Tsjaikovski',
    notes: 'E\'*4 A/2 B/2 C\'/2 D\'/2 | E\'*3 C\' E\'*3 C\' | E\'*3 A C\' A F C\' A*4',
  },
  {
    id: 'turkse-mars', cat: 'klassiek', level: 3, bpm: 150, pickup: 2, check: true,
    title: 'Turkse mars',
    sub: 'Mozart — snel en hoog (zwarte toetsen 2 en 4)',
    notes: 'B/2 A/2 G#/2 A/2 C\'*2 R*2 D\'/2 C\'/2 B/2 C\'/2 E\'*2 R*2 | F\'/2 E\'/2 D#\'/2 E\'/2 B\'/2 A\'/2 G#\'/2 A\'/2 B\'/2 A\'/2 G#\'/2 A\'/2 C\'\'*4',
  },
  {
    id: 'can-can', cat: 'klassiek', level: 3, bpm: 130, bpb: 2, check: true,
    title: 'Can-can',
    sub: 'Jacques Offenbach — snel!',
    notes: 'C*2 D/2 F/2 E/2 D/2 | G G G A/2 E/2 | F F F G/2 E/2 | D D D F/2 D/2 | C/2 C\'/2 B/2 A/2 G/2 F/2 E/2 D/2 C*2',
  },
  {
    id: 'wiegenlied', cat: 'klassiek', level: 3, bpm: 90, bpb: 3, pickup: 1,
    title: 'Wiegenlied',
    sub: 'Johannes Brahms (slaapliedje)',
    notes: 'E/2 E/2 G*2 E/2 E/2 G*2 | E/2 G/2 C\' B*1.5 A/2 A G | D/2 E/2 F D D/2 E/2 F*2 | D/2 F/2 B/2 A/2 G B C\'*2 | C/2 C/2 C\'*2 A/2 F/2 G*2 E/2 C/2 | F G A G*2 | C/2 C/2 C\'*2 A/2 F/2 G*2 E/2 C/2 | F/2 E/2 D E C*3',
  },
];
