/* =============================================================================
   LyricsEngine – výměna obrázků v lyrics scénách podle rytmu hudby.
   Každá lyrics scéna má v configu mapu `cues` (pořadí obrázku → čas v MP3).
   Řízené časem přehrávání přes update(sceneId, audioTime); vždy je vidět
   právě jeden obrázek (třída .lyric-active).
   ============================================================================= */
class LyricsEngine {
  constructor(cfg) {
    this.activeClass = cfg.activeClass;
    this.scenes = {};
    for (const [id, sc] of Object.entries(cfg.scenes)) {
      this.scenes[id] = {
        imgs: Array.from(document.querySelectorAll(sc.imgSelector)),
        cues: sc.cues,
      };
    }
  }

  manages(sceneId) { return sceneId in this.scenes; }

  /* Schová všechny obrázky dané scény. */
  reset(sceneId) {
    const s = this.scenes[sceneId];
    if (s) s.imgs.forEach(img => img.classList.remove(this.activeClass));
  }

  /* Zobrazí obrázek, jehož cue point jako poslední nastal. */
  update(sceneId, audioTime) {
    const s = this.scenes[sceneId];
    if (!s) return;

    let target = -1;
    s.imgs.forEach((img, i) => {
      const t = s.cues[i + 1];
      if (t != null && audioTime >= t) target = i;
    });

    s.imgs.forEach((img, i) => {
      img.classList.toggle(this.activeClass, i === target);
    });
  }
}

window.LyricsEngine = LyricsEngine;
