/* =============================================================================
   FigureEngine – animace SVG postav v intro scénách.
   Podporuje víc intro scén (config.figures.scenes, klíč = id scény). Každé scéně
   doplní třídy figure-wrap-1..N a podle beat mapy přidává animační třídu.
   Časy v `beats` jsou RELATIVNÍ od začátku scény, takže se dají mezi scénami
   sdílet; base (absolutní čas cue) předává SceneEngine přes reset().
   Postavy naskakují v opačném pořadí (poslední div = nejnižší čas).
   ============================================================================= */
class FigureEngine {
  constructor(cfg) {
    this.cfg = cfg;
    this.god = cfg.god || null;
    this.secondHalf = cfg.secondHalf || null;
    // Šablona postavy jako inline SVG (kvůli animaci očí/paží v 2. půlce).
    const tpl = document.getElementById('figure-template');
    const figSvg = tpl ? tpl.content.querySelector('svg') : null;

    this.scenes = {};
    for (const [id, sc] of Object.entries(cfg.scenes)) {
      const grid  = document.querySelector(sc.gridSelector);
      const wraps = grid ? Array.from(grid.children) : [];
      wraps.forEach((div, i) => {
        const n = i + 1;
        div.classList.add(cfg.wrapPrefix + n);
        div.dataset.figure = n;
        // Nahraď <img> inline klonem šablony, ať jdou animovat vnitřní části.
        // Vnitřní <style> zahodíme (neúplný a globálně by přebíjel ostatní SVG);
        // vzhled figur řeší externě scoped .figure-grid v style.css.
        const img = figSvg && div.querySelector('img');
        if (img) {
          const clone = figSvg.cloneNode(true);
          clone.querySelector('style')?.remove();
          div.replaceChild(clone, img);
        }
      });
      // God „ukazuje" jen tam, kde je inline SVG s danou částí (jinak <img> → null).
      const godPart = this.god
        ? document.querySelector(`#${id} ${this.god.partSelector}`)
        : null;
      const secondBeats = this.secondHalf?.beats?.[id]
        ? [...this.secondHalf.beats[id]].sort((a, b) => a - b)
        : [];
      this.scenes[id] = {
        wraps, beats: sc.beats, base: null, godPart,
        waved: new Set(), secondBeats, secondIdx: 0,
      };
    }
  }

  manages(sceneId) { return sceneId in this.scenes; }

  /* Schová postavy a nastaví base = absolutní čas MP3, od kterého se počítají
     relativní beaty. */
  reset(sceneId, base) {
    const s = this.scenes[sceneId];
    if (!s) return;
    s.base = base;
    s.wraps.forEach(div => div.classList.remove(this.cfg.animClass));
    if (s.godPart) s.godPart.classList.remove(this.god.waveClass);
    s.waved = new Set();
    // Vynuluj stav 2. půlky (oči/paže/kyvadlo).
    s.secondIdx = 0;
    const sh = this.secondHalf;
    const sceneEl = document.getElementById(sceneId);
    if (sh && sceneEl) sceneEl.classList.remove(sh.eyesClass, sh.armsUpClass);
  }

  /* Volá se každý snímek, dokud je daná intro scéna aktivní. */
  update(sceneId, audioTime) {
    const s = this.scenes[sceneId];
    if (!s || s.base == null) return;
    const rel = audioTime - s.base;
    // Máchnutí startuje o svou délku dřív, aby SKONČILO přesně na beatu.
    const leadSec = s.godPart ? (this.god.durationMs ?? 450) / 1000 : 0;
    for (const div of s.wraps) {
      const n = div.dataset.figure;
      const t = s.beats[n];
      if (t == null) continue;
      if (rel >= t) div.classList.add(this.cfg.animClass);
      if (s.godPart && !s.waved.has(n) && rel >= t - leadSec) {
        s.waved.add(n);
        this._wave(s.godPart);
      }
    }
    // Druhá půlka: přechod očí, alternace paží figur, přepnutí boha na kyvadlo.
    while (s.secondIdx < s.secondBeats.length && rel >= s.secondBeats[s.secondIdx]) {
      this._secondHalfBeat(sceneId, s, s.secondIdx);
      s.secondIdx++;
    }
  }

  /* Restartuje CSS animaci máchnutí (odebrat třídu → reflow → přidat). */
  _wave(el) {
    const cls = this.god.waveClass;
    el.classList.remove(cls);
    void el.getBoundingClientRect();   // vynutí reflow → animace se přehraje znovu
    el.classList.add(cls);
  }

  /* Jeden beat druhé půlky. idx 0 = start (oči + přepnutí boha na kyvadlo);
     každý beat střídá vzpažit/připažit (sudý = nahoru, lichý = dolů). */
  _secondHalfBeat(sceneId, s, idx) {
    const sh = this.secondHalf;
    const sceneEl = document.getElementById(sceneId);
    if (!sh || !sceneEl) return;
    if (idx === 0) {
      sceneEl.classList.add(sh.eyesClass);            // fade křížky→kolečka
      if (s.godPart) s.godPart.classList.remove(this.god.waveClass); // konec máchání 1. půlky
    }
    // Paže figur i předloktí boha řídí stejná třída → synchronní pohyb na beat.
    sceneEl.classList.toggle(sh.armsUpClass, idx % 2 === 0);
  }
}

window.FigureEngine = FigureEngine;
