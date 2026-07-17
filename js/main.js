/* =============================================================================
   Vstupní bod – propojí engine, postavy, PLAY tlačítko a debug tap.
   ============================================================================= */
document.addEventListener('DOMContentLoaded', () => {
  const engine  = new SceneEngine(CLIP_CONFIG);
  const figures = new FigureEngine(CLIP_CONFIG.figures);
  const lyrics  = new LyricsEngine(CLIP_CONFIG.lyrics);
  engine.attachFigureEngine(figures);
  engine.attachLyricsEngine(lyrics);

  // Filmové pásy (postavy/videa/postavy).
  const strip = document.getElementById('scene-video-filmstrip');
  if (strip) {
    // 1) Kinofilm: naplň každý pás postav na jednu sadu = 5 videí × počet okének
    //    na video (--figure-per-video z CSS). V HTML je jen jedno vzorové okénko.
    const perVideo = parseInt(
      getComputedStyle(strip).getPropertyValue('--figure-per-video'), 10) || 7;
    const figuresPerSet = 5 * perVideo;
    strip.querySelectorAll('.filmstrip-figures').forEach(row => {
      const tpl = row.querySelector('.filmstrip-frame');
      while (row.querySelectorAll('.filmstrip-frame').length < figuresPerSet) {
        row.appendChild(tpl.cloneNode(true));
      }
    });

    // 2) Všechny pásy: zdvoj sadu, aby se posun mohl nekonečně opakovat (co zmizí
    //    vlevo, přichází zprava). querySelectorAll vrací statický seznam, takže
    //    iterujeme jen originály, ne už přidané klony.
    strip.querySelectorAll('.filmstrip').forEach(row => {
      row.querySelectorAll('.filmstrip-frame')
        .forEach(frame => row.appendChild(frame.cloneNode(true)));
    });
  }

  const playBtn = document.querySelector('#scene-play button');
  if (playBtn) {
    playBtn.addEventListener('click', () => engine.start(), { once: true });
  }

  if (CLIP_CONFIG.debug?.tap) initDebugTap(engine);
});
