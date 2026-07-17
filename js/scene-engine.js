/* =============================================================================
   SceneEngine – sekvencer scén.
   Po PLAY nejprve odehraje preintro scény (bez hudby, řízené `duration`),
   pak spustí MP3 a scény přepíná podle audio.currentTime (cue pointy `at`).
   Přechody scén řeší CSS (třída .active), engine jen třídu přehazuje.
   ============================================================================= */
class SceneEngine {
  constructor(cfg) {
    this.cfg   = cfg;
    this.audio = new Audio(cfg.audio.src);
    this.audio.volume   = cfg.audio.volume ?? 1;
    this.audio.preload  = 'auto';

    this.figureEngine = null;
    this.lyricsEngine = null;
    this.currentId    = null;
    this.rafId        = null;

    this.preintros = cfg.scenes.filter(s => s.mode === 'preintro');
    this.timed     = cfg.scenes
      .filter(s => typeof s.at === 'number')
      .sort((a, b) => a.at - b.at);

    this.sceneById = {};
    cfg.scenes.forEach(s => { this.sceneById[s.id] = s; });

    this.startAt = this._resolveStartAt();
    this.fadeMs  = cfg.transitionMs ?? 600;

    // Závěrečný fade do černé (konec písně) – overlay #blackout, čas z config.outro.
    this.outro     = cfg.outro || null;
    this.outroDone = false;
    if (this.outro?.fadeMs) {
      const b = document.getElementById('blackout');
      if (b) b.style.transitionDuration = `${this.outro.fadeMs / 1000}s`;
    }
  }

  /* Debug: čas startu z URL (?t=SEK) nebo z config.debug.startAt. */
  _resolveStartAt() {
    const q = new URLSearchParams(location.search).get('t');
    if (q !== null && !isNaN(parseFloat(q))) return parseFloat(q);
    const c = this.cfg.debug?.startAt;
    return typeof c === 'number' ? c : null;
  }

  attachFigureEngine(fe) { this.figureEngine = fe; }
  attachLyricsEngine(le) { this.lyricsEngine = le; }

  getAudioTime() { return this.audio.currentTime; }

  /* Spouští se po kliknutí na PLAY (v rámci user gesture). */
  start() {
    const play = document.getElementById('scene-play');
    if (play) play.classList.remove('active');

    // Debug: nastartuj rovnou uprostřed klipu, přeskoč preintro.
    if (this.startAt != null && this.startAt > 0) {
      this._beginAudio(this.startAt);
      return;
    }

    // Odemkne přehrávání pro pozdější automatický start po preintru.
    this.audio.play().then(() => {
      this.audio.pause();
      this.audio.currentTime = 0;
    }).catch(() => {});

    this._runPreintros(0);
  }

  _runPreintros(i) {
    if (i >= this.preintros.length) { this._beginAudio(0); return; }
    const s = this.preintros[i];
    this._show(s.id);
    setTimeout(() => this._runPreintros(i + 1), s.duration);
  }

  /* Spustí MP3 od času `seek` a rozjede sledování scén.
     Přetáčení potřebuje načtená metadata, jinak počká na loadedmetadata. */
  _beginAudio(seek = 0) {
    const begin = () => {
      this.audio.currentTime = seek;
      this.audio.play().catch(err => console.warn('[audio] play blokován:', err));
      if (seek > 0) console.log(`[debug] klip startuje na ${seek}s`);
      this._tick();
    };
    if (this.audio.readyState >= 1) begin();
    else this.audio.addEventListener('loadedmetadata', begin, { once: true });
  }

  _tick() {
    const t = this.audio.currentTime;

    // Závěrečný fade do černé – jakmile audio dosáhne času outro.at.
    if (this.outro && !this.outroDone && t >= this.outro.at) {
      this.outroDone = true;
      document.getElementById('blackout')?.classList.add('on');
      if (this.cfg.debug?.logCues) console.log(`[outro] ${t.toFixed(2)}s → fade do černé`);
    }

    // Najdi poslední scénu, jejíž cue point už nastal.
    let target = null;
    for (const s of this.timed) {
      if (t >= s.at) target = s; else break;
    }
    if (target && target.id !== this.currentId) {
      this._show(target.id);
      if (this.cfg.debug?.logCues) {
        console.log(`[cue] ${t.toFixed(2)}s → ${target.id}`);
      }
    }

    if (this.figureEngine && this.figureEngine.manages(this.currentId)) {
      this.figureEngine.update(this.currentId, t);
    }
    if (this.lyricsEngine && this.lyricsEngine.manages(this.currentId)) {
      this.lyricsEngine.update(this.currentId, t);
    }

    this.rafId = requestAnimationFrame(() => this._tick());
  }

  _show(id) {
    // Video odcházející scény nech dohrávat po dobu fade přechodu, teprve pak
    // zastav – jinak by byl během překrytí vidět zamrzlý poslední snímek.
    const prev = this.currentId && document.getElementById(this.currentId);
    if (prev) {
      const vids = prev.querySelectorAll('video'); // scéna může mít víc videí (filmový pás)
      if (vids.length) setTimeout(() => {
        if (!prev.classList.contains('active')) vids.forEach(v => v.pause());
      }, this.fadeMs);
    }

    document.querySelectorAll('.scene.active')
      .forEach(el => el.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
    this.currentId = id;

    if (this.figureEngine && this.figureEngine.manages(id)) {
      // base = cue scény (relativní beaty se počítají od něj).
      const base = this.sceneById[id]?.at ?? this.audio.currentTime;
      this.figureEngine.reset(id, base);
    }
    if (this.lyricsEngine && this.lyricsEngine.manages(id)) this.lyricsEngine.reset(id);

    // Spusť video(a) od nastaveného času (beze zvuku, hudba jede z MP3).
    // Scéna může mít víc videí (filmový pás) – každé má svůj startAt v `startAts`
    // (podle pořadí), jinak spadne na společné `startAt`.
    if (el) {
      const vids = el.querySelectorAll('video');
      if (vids.length) {
        const vcfg = this.cfg.video?.scenes?.[id] ?? {};
        const base = this.sceneById[id]?.at ?? this.audio.currentTime;
        vids.forEach((v, i) => {
          // Modulo: klony videí (filmový pás) berou stejný startAt jako originál.
          const startAt = vcfg.startAts?.[i % vcfg.startAts.length] ?? vcfg.startAt ?? 0;
          this._playVideo(v, startAt, base);
        });
      }
    }
  }

  /* Přehraje video synchronně se scénou: pozice = startAt + čas uplynulý od
     začátku scény (aby debug skok doprostřed scény seděl s normálním během).
     Ve smyčce se počítá modulo délky videa. Přetáčení počká na metadata. */
  _playVideo(v, startAt, base) {
    const seekAndPlay = () => {
      const elapsed = Math.max(0, this.audio.currentTime - base);
      let pos = startAt + elapsed;
      const dur = v.duration;
      if (isFinite(dur) && dur > startAt) {
        pos = startAt + (elapsed % (dur - startAt)); // respektuj smyčku
      }
      try { v.currentTime = pos; } catch (_) {}
      v.muted = true;
      v.play().catch(() => {});
    };
    if (v.readyState >= 1) seekAndPlay();
    else v.addEventListener('loadedmetadata', seekAndPlay, { once: true });

    if (!v._loopBound) {
      // Smyčku řídíme sami, aby začínala na startAt, ne na nepřesném začátku.
      v.addEventListener('ended', () => {
        try { v.currentTime = startAt; } catch (_) {}
        v.play().catch(() => {});
      });
      v._loopBound = true;
    }
  }
}

window.SceneEngine = SceneEngine;
