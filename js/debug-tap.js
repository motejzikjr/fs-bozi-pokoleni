/* =============================================================================
   Debug tap mód – pomůcka pro naklikání časů podle hudby.
   Klávesy:
     t → zaznamenej aktuální audio.currentTime
     d → vypiš záznam (surové časy + mapa beats pro figure-N v opačném pořadí)
     c → smaž záznam
   Aktivuje se přes config.debug.tap.
   ============================================================================= */
function initDebugTap(engine) {
  const taps = [];
  const figureCount =
    document.querySelectorAll(engine.cfg.figures.gridSelector + ' > div').length;

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;

    switch (e.key) {
      case 't': {
        const t = +engine.getAudioTime().toFixed(2);
        taps.push(t);
        console.log(`[tap] #${taps.length}: ${t}s`);
        break;
      }
      case 'd': {
        console.log('[tap] surové časy:', JSON.stringify(taps));
        // Mapování na postavy: první tap = poslední figura (opačné pořadí).
        const beats = {};
        taps.forEach((time, i) => { beats[figureCount - i] = time; });
        console.log('[tap] figures.beats:\n' + JSON.stringify(beats, null, 2));
        break;
      }
      case 'c':
        taps.length = 0;
        console.log('[tap] záznam vymazán');
        break;
    }
  });

  console.log('[debug tap] aktivní – t: záznam, d: výpis, c: smazat');
}

window.initDebugTap = initDebugTap;
