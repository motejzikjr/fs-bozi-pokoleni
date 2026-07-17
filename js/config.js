/* =============================================================================
   Konfigurace videoklipu – JEDINÉ místo pro ladění časování.
   Všechny časy scén i postav jsou v SEKUNDÁCH a vztahují se k audio.currentTime
   MP3 (hudba běží od scény scene-intro-1). Preintro běží PŘED hudbou na pevné
   trvání v milisekundách.
   ============================================================================= */
window.CLIP_CONFIG = {

  audio: {
    src: 'audio/funkce-sroubu-bozi-pokoleni.mp3',
    volume: 1.0,
  },

  /* Délka fade přechodu mezi scénami (ms) – měla by odpovídat CSS transition
     u .scene. Video odcházející scény se zastaví až po této době, aby během
     překrytí další scénou dohrávalo a nebyl vidět zamrzlý snímek. */
  transitionMs: 600,

  /* Scény v pořadí přehrávání.
     - mode: 'preintro'  → hraje bez hudby, přepne se po `duration` ms
     - at: <sekundy>     → aktivuje se, jakmile audio.currentTime dosáhne času
     - startsAudio: true → touto scénou začne hrát MP3                         */
  scenes: [
    { id: 'scene-preintro',     mode: 'preintro', duration: 4000 }, // = délka animace bouřky (@keyframes storm-flash)
    { id: 'scene-preintro2',    mode: 'preintro', duration: 2500 }, // = délka animace god-grow (scale 0→1)
    { id: 'scene-intro-1',      at: 0.0, startsAudio: true },
    { id: 'scene-lyrics-1',     at: 25.22 },
    { id: 'scene-video-chorus-1', at: 38.00 },
    { id: 'scene-intro-2',      at: 63.63 },
    { id: 'scene-lyrics-2',     at: 76.56 },
    { id: 'scene-video-chorus-2', at: 89.47 },
    { id: 'scene-video-solo',   at: 114.6 },
    { id: 'scene-video-chorus-all', at: 128.26 },
    { id: 'scene-video-chorus-end-1', at: 141.2 },
    { id: 'scene-video-chorus-end-2', at: 144.0 },
    { id: 'scene-video-chorus-end-3', at: 147.8 },
    { id: 'scene-video-chorus-end-4', at: 150.9 },
    { id: 'scene-video-filmstrip', at: 154.3 }, // filmový pás 5 videí – čas doladíš tapem
  ],

  /* Animace SVG postav v intro scénách.
     Postavy naskakují v OPAČNÉM pořadí (poslední div = figure-18 první).
     Klíč v `beats` = číslo v názvu třídy figure-wrap-N, hodnota = čas v sekundách
     RELATIVNĚ od začátku dané scény (scene-intro-1 startuje na 0 s MP3).       */
  figures: {
    wrapPrefix: 'figure-wrap-',
    animClass:  'figure-in',
    /* „God ukazuje": v intro scéně, kde je god inline SVG, máchne předloktím
       (#rightArmLower) na každý beat tak, aby máchnutí SKONČILO na beatu (start =
       beat − durationMs). Kde je god jen <img> (nemá tu část), se nic neděje.
       durationMs musí sedět s @keyframes god-wave v CSS. */
    god: {
      partSelector: '#rightArmLower',
      waveClass:    'god-wave',
      durationMs:   450,
    },
    /* Druhá půlka intro scény: na 1. beatu se všem (figury i god) přehodí oči
       z křížků na kolečka (krátký fade), god přejde z máchání na plynulé kyvadlo
       a figury střídavě po beatu vzpaží/připaží obě paže („vzývání bohů").
       `beats` = časy RELATIVNĚ od začátku scény (standardní beat, půlintervalové
       vynechány). Sudý index = vzpažit (nahoru), lichý = připažit (dolů).
       Odhadnuto z rozestupu 1. půlky (~0,79 s) – dolaď tapem. */
    secondHalf: {
      eyesClass:   'eyes-circle',      // na scéně: fade křížky→kolečka
      armsUpClass: 'figures-arms-up',  // na scéně: figury vzpaženy + předloktí boha
      beats: {
        'scene-intro-1': [
          12.68, 13.47, 14.26, 15.05, 15.84, 16.63, 17.42, 18.21,
          19.00, 19.79, 20.58, 21.37, 22.16, 22.95, 23.74, 24.53,
        ],
        // intro-2 je celé vzývání (figury přítomné od začátku), takže beaty jdou
        // od začátku scény. Odhad ~0,8 s – dolaď tapem.
        'scene-intro-2': [
          0.80, 1.60, 2.40, 3.20, 4.00, 4.80, 5.60, 6.40,
          7.20, 8.00, 8.80, 9.60, 10.40, 11.20, 12.00, 12.80,
        ],
      },
    },
    scenes: {
      'scene-intro-1': {
        gridSelector: '#scene-intro-1 .figure-grid',
        beats: {
          "1": 12.29, "2": 11.89, "3": 11.1,  "4": 10.29, "5": 9.5,  "6": 8.71,
          "7": 7.92,  "8": 7.12,  "9": 6.35,  "10": 5.91, "11": 5.55, "12": 4.77,
          "13": 4.01, "14": 3.29, "15": 2.52, "16": 1.74, "17": 0.87, "18": 0,
        },
      },
      // intro-2 = vzývání (jako 2. půlka intro-1). Figury naskakování nemají
      // (jsou přítomné rovnou přes CSS), proto prázdné appearance beaty; rytmus
      // vzývání řídí figures.secondHalf.beats['scene-intro-2'].
      'scene-intro-2': {
        gridSelector: '#scene-intro-2 .figure-grid',
        beats: {},
      },
    },
  },

  /* Výměna obrázků v lyrics scénách podle rytmu hudby.
     Pro každou scénu je mapa `cues`: klíč = pořadí obrázku (1 = první <img>),
     hodnota = čas v MP3 (s), kdy se daný obrázek zobrazí. Vždy je vidět jeden. */
  lyrics: {
    activeClass: 'lyric-active',
    scenes: {
      'scene-lyrics-1': {
        imgSelector: '#scene-lyrics-1 img',
        // Liché = původní časy, sudé = nové obrázky (čas mezi sousedními).
        cues: {
          1: 25.22, 2: 26.86, 3: 28.5,  4: 30.15,
          5: 31.8,  6: 33.4,  7: 35.0,  8: 36.5,
        },
      },
      'scene-lyrics-2': {
        imgSelector: '#scene-lyrics-2 img',
        cues: {
          1: 76.56, 2: 78.23, 3: 80.0,  4: 81.2,
          5: 83.1,  6: 84.7,  7: 86.3,  8: 87.88,
        },
      },
    },
  },

  /* Video scény. `startAt` = čas UVNITŘ videa (s), od kterého se přehraje –
     video není přesně oříznuté, tímhle přeskočíš jeho začátek. Na tenhle čas
     se video vrací i při opakování ve smyčce. */
  video: {
    scenes: {
      'scene-video-chorus-1': { startAt: 1.0 },
      'scene-video-chorus-2': { startAt: 1.0 },
      'scene-video-solo':     { startAt: 1.0 },
      'scene-video-chorus-all': { startAt: 1.0 },
      'scene-video-chorus-end-1': { startAt: 1.95 },
      'scene-video-chorus-end-2': { startAt: 9.50 },
      'scene-video-chorus-end-3': { startAt: 8.4 },
      'scene-video-chorus-end-4': { startAt: 16.9 },
      // Filmový pás: jeden startAt na každé z 5 videí (v pořadí zleva doprava).
      // Když video nemá vlastní záznam, spadne na `startAt` níž.
      'scene-video-filmstrip': {
        startAt:  1.0,
        startAts: [15.0, 15.3, 15.0, 16.3, 15.0], // doladíš sám
      },
    },
  },

  /* Závěr klipu: fade do černé (konec písně). Ovládá overlay #blackout, který
     najede přes stále běžící poslední scénu (žádný problík bílého pozadí).
     `at`     = čas v MP3 (s), kdy fade ZAČNE.
     `fadeMs` = jak dlouho trvá ztmavení. Chceš-li černo přesně na konci písně,
                dej `at` o `fadeMs` dřív. */
  outro: { at: 173, fadeMs: 3000 },

  /* Debug tap mód – pomůcka pro naklikání časů podle hudby (viz konzole).   */
  debug: {
    tap:     true,   // klávesy t / d / c pro záznam časů
    logCues: true,   // loguj přepnutí scén do konzole
    // Nastartuj klip rovnou v této vteřině MP3 (přeskočí preintro) – pro ladění
    // přechodů uprostřed. null = normální start. Přebíjí to URL parametr ?t=SEK.
    startAt: null,
  },
};
