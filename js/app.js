(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Basis
  // ---------------------------------------------------------------------------
  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  // Wat de kinderen zien: letters op witte toetsen, cijfers 1-5 op zwarte toetsen (per octaaf).
  const LABELS = ['C', '1', 'D', '2', 'E', 'F', '3', 'G', '4', 'A', '5', 'B'];
  const BLACK = new Set([1, 3, 6, 8, 10]);
  const isBlack = (m) => BLACK.has(((m % 12) + 12) % 12);
  const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const KB_LO = 53;       // F3: laagste toets van het keyboard (F tot F, 37 toetsen)
  const KB_HI = 89;       // F6: hoogste toets
  const VIS_BEATS = 4.5;  // zoveel tellen zie je vooruit
  const LEAD = 4;         // aanloop in tellen voor de eerste noot

  // Kleuren (stijl: donker, oranje noten, turquoise aanslagen)
  const C_NOTE_TOP = '#ffa863';
  const C_NOTE_BOT = '#ff7440';
  const C_HIT = '#2dd4bf';
  const C_WRONG = '#ef4444';
  const C_MISS = '#4b5563';

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const Settings = { sens: 8, tempo: 0.75, wait: true, tab: 'nl', levelFilter: 0, favs: [], hidden: [], showHidden: false, v: 2 };
  try { Object.assign(Settings, JSON.parse(localStorage.getItem('pianopret') || '{}')); } catch (e) { /* geen opslag */ }
  if (!Array.isArray(Settings.favs)) Settings.favs = [];
  if (!Array.isArray(Settings.hidden)) Settings.hidden = [];
  function saveSettings() { try { localStorage.setItem('pianopret', JSON.stringify(Settings)); } catch (e) { /* geen opslag */ } }
  // Versie 2: de iPad-microfoon bleek zachter; oude standaard (5) omhoog naar 8.
  if (!(Settings.v >= 2)) { Settings.sens = Math.max(Settings.sens, 8); Settings.v = 2; saveSettings(); }
  const sensToThreshold = (s) => 0.05 * Math.pow(0.65, s - 1);

  let audioCtx = null;
  function getCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
  }

  // ---------------------------------------------------------------------------
  // Liedjes inlezen
  // ---------------------------------------------------------------------------
  function parseSong(str) {
    const notes = [];
    let beat = 0, phrase = 0;
    for (const tok of str.trim().split(/\s+/)) {
      if (tok === '|') { phrase++; continue; }
      const m = /^([A-GR])(#?)(,|'{0,2})(?:([*/])([\d.]+))?$/.exec(tok);
      if (!m) throw new Error('Onbekende noot: ' + tok);
      let dur = 1;
      if (m[4] === '*') dur = parseFloat(m[5]);
      else if (m[4] === '/') dur = 1 / parseFloat(m[5]);
      if (m[1] !== 'R') {
        const oct = m[3] === ',' ? -12 : m[3].length * 12;
        const midi = 60 + BASE[m[1]] + (m[2] ? 1 : 0) + oct;
        if (midi < KB_LO || midi > KB_HI) throw new Error('Noot buiten bereik: ' + tok);
        notes.push({ midi, pc: midi % 12, start: beat, dur, phrase });
      }
      beat += dur;
    }
    return { notes, phrases: phrase + 1 };
  }

  const songs = (window.SONGS || []).map((s) => {
    try { return Object.assign({ bpb: 4, pickup: 0 }, s, { parsed: parseSong(s.notes) }); }
    catch (e) { console.error('Fout in liedje', s.title, e); return null; }
  }).filter(Boolean);

  // Versie van de app (uit ?v= van dit script), zodat Safari geen oud pakket gebruikt.
  const APP_VERSION = ((document.currentScript && document.currentScript.src) || '').split('v=')[1] || '1';

  // Groot liedjespakket (liedjes/pakket.json, gemaakt met tools/maak_pakket.py).
  // Ontbreekt het, dan werkt de app gewoon met de ingebouwde liedjes.
  async function laadPakket() {
    try {
      const r = await fetch('liedjes/pakket.json?v=' + encodeURIComponent(APP_VERSION));
      if (!r.ok) return 0;
      const data = await r.json();
      const ids = new Set(songs.map((s) => s.id));
      let n = 0;
      for (const p of data.liedjes || []) {
        if (!p.id || ids.has(p.id) || !Array.isArray(p.notes) || !p.notes.length) continue;
        const notes = p.notes
          .filter((x) => x[0] >= KB_LO && x[0] <= KB_HI && x[2] > 0)
          .map(([midi, start, dur, phrase]) => ({ midi, pc: midi % 12, start, dur, phrase: phrase || 0 }));
        if (notes.length < 4) continue;
        const phrases = Math.max.apply(null, notes.map((x) => x.phrase)) + 1;
        songs.push(Object.assign({ bpb: 4, pickup: 0, level: 2, bpm: 100 }, p, { notes: undefined, parsed: { notes, phrases }, pakket: true }));
        ids.add(p.id);
        n++;
      }
      return n;
    } catch (e) {
      console.warn('Liedjespakket niet geladen', e);
      return 0;
    }
  }

  // ---------------------------------------------------------------------------
  // Geluid voor "voordoen"
  // ---------------------------------------------------------------------------
  function playTone(midi, when, dur) {
    const ctx = getCtx();
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const g = ctx.createGain();
    const o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = f;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2;
    const g2 = ctx.createGain(); g2.gain.value = 0.25;
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(ctx.destination);
    const len = Math.max(0.25, dur * 0.95);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.4, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.12, when + len * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, when + len + 0.25);
    o1.start(when); o2.start(when);
    o1.stop(when + len + 0.3); o2.stop(when + len + 0.3);
  }

  // ---------------------------------------------------------------------------
  // Scherm wakker houden tijdens het spelen
  // ---------------------------------------------------------------------------
  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && !wakeLock && 'wakeLock' in navigator) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
      }
    } catch (e) { /* niet ondersteund */ }
  }

  // ---------------------------------------------------------------------------
  // Tekenen: vallende noten + toetsenbord
  // ---------------------------------------------------------------------------
  function roundRect(g, x, y, w, h, r) {
    if (typeof r === 'number') r = [r, r, r, r];
    const [tl, tr, br, bl] = r.map((v) => Math.max(0, Math.min(v, w / 2, h / 2)));
    g.beginPath();
    g.moveTo(x + tl, y);
    g.lineTo(x + w - tr, y); g.arcTo(x + w, y, x + w, y + tr, tr);
    g.lineTo(x + w, y + h - br); g.arcTo(x + w, y + h, x + w - br, y + h, br);
    g.lineTo(x + bl, y + h); g.arcTo(x, y + h, x, y + h - bl, bl);
    g.lineTo(x, y + tl); g.arcTo(x, y, x + tl, y, tl);
    g.closePath();
  }
  const font = (size, weight) => `${weight || 800} ${size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`;
  const prevWhite = (m) => { m--; while (isBlack(m)) m--; return m; };
  const nextWhite = (m) => { m++; while (isBlack(m)) m++; return m; };

  class Stage {
    constructor(canvas) {
      this.cv = canvas;
      this.g = canvas.getContext('2d');
      this.flashes = new Map();
      this.parts = [];
      this.W = 0;
    }

    resize() {
      const r = this.cv.parentElement.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.dpr = dpr;
      this.cv.width = Math.round(r.width * dpr);
      this.cv.height = Math.round(r.height * dpr);
      this.W = r.width; this.H = r.height;

      this.kbH = clamp(this.H * 0.28, 100, 210);
      this.barH = 14;                         // grijze raaklijn
      this.keysY = this.H - this.kbH;
      this.hitY = this.keysY - this.barH;     // hier komen de noten aan
      this.ppb = this.hitY / VIS_BEATS;

      // Bereik: het hele keyboard F3-F6 (22 witte toetsen). Op een smal scherm
      // alleen het bereik van het liedje, zodat de toetsen groot genoeg blijven.
      let lo = KB_LO, hi = KB_HI;
      if (this.W / 22 < 34) [lo, hi] = this.fitRange || [60, 72];
      this.lo = lo; this.hi = hi;
      this.whites = []; this.blacks = [];
      for (let m = lo; m <= hi; m++) (isBlack(m) ? this.blacks : this.whites).push(m);
      this.ww = this.W / this.whites.length;
      this.bw = this.ww * 0.6;
      this.bh = this.kbH * 0.62;
      this.rects = new Map();
      this.whites.forEach((m, i) => this.rects.set(m, { x: i * this.ww, y: this.keysY, w: this.ww, h: this.kbH, black: false }));
      this.blacks.forEach((m) => {
        const right = this.rects.get(m + 1);
        this.rects.set(m, { x: right.x - this.bw / 2, y: this.keysY, w: this.bw, h: this.bh, black: true });
      });
    }

    // Smal scherm: toon alleen de toetsen van min..max (plus één witte toets marge).
    setFit(minMidi, maxMidi) {
      let lo = isBlack(minMidi) ? minMidi - 1 : minMidi;
      let hi = isBlack(maxMidi) ? maxMidi + 1 : maxMidi;
      lo = Math.max(KB_LO, prevWhite(lo));
      hi = Math.min(KB_HI, nextWhite(hi));
      while (hi - lo < 12) { lo = Math.max(KB_LO, prevWhite(lo)); hi = Math.min(KB_HI, nextWhite(hi)); }
      this.fitRange = [lo, hi];
      this.resize();
    }

    // Toets voor deze noot; valt hij buiten beeld, dan dezelfde letter in het dichtstbijzijnde octaaf.
    keyRect(midi) { return this.rects.get(this.nearest(midi, midi)); }

    // Toets met dezelfde letter als `midi`, zo dicht mogelijk bij `near`.
    nearest(midi, near) {
      const pc = ((midi % 12) + 12) % 12;
      let best = null;
      for (const m of this.rects.keys()) {
        if (m % 12 !== pc) continue;
        if (best === null || Math.abs(m - near) < Math.abs(best - near)) best = m;
      }
      return best === null ? midi : best;
    }

    lane(midi) {
      const r = this.keyRect(midi);
      return r.black ? { x: r.x + 2, w: r.w - 4 } : { x: r.x + r.w * 0.09, w: r.w * 0.82 };
    }

    keyAt(px, py) {
      if (py < this.keysY) return null;
      for (const m of this.blacks) {
        const r = this.rects.get(m);
        if (px >= r.x && px <= r.x + r.w && py <= r.y + r.h) return m;
      }
      for (const m of this.whites) {
        const r = this.rects.get(m);
        if (px >= r.x && px <= r.x + r.w) return m;
      }
      return null;
    }

    flash(midi, color, ms) {
      // Raak-kleur gloeit langer na en vervaagt via donker turquoise.
      if (color === C_HIT) ms = Math.max(ms, 700);
      this.flashes.set(midi, { color, until: performance.now() + ms, start: performance.now() });
    }

    // Vult het huidige pad (de toets) met de flitskleur, vervagend in de tijd.
    fillFlash(g, f, now) {
      const t = clamp((now - f.start) / (f.until - f.start), 0, 1);
      if (f.color === C_HIT) {
        g.globalAlpha = 0.9 * (1 - t);
        g.fillStyle = '#115e59'; g.fill();
        g.globalAlpha = 0.95 * Math.pow(1 - t, 2.2);
        g.fillStyle = C_HIT; g.fill();
      } else {
        g.globalAlpha = 0.9 * (1 - t * t);
        g.fillStyle = f.color; g.fill();
      }
      g.globalAlpha = 1;
    }

    // Raak-animatie: lichtflits op de raaklijn + een wolkje vonken dat uitspat.
    sparkle(midi, color) {
      const l = this.lane(midi);
      const cx = l.x + l.w / 2, cy = this.hitY + this.barH * 0.4;
      const size = Math.max(48, l.w * 2.1);
      // flits
      this.parts.push({ type: 'glow', x: cx, y: cy, age: 0, life: 0.55, r: size });
      // heldere kern-wolkjes
      for (let i = 0; i < 16; i++) {
        const ang = Math.random() * Math.PI * 2, sp = 20 + Math.random() * 80;
        this.parts.push({ type: 'blob', x: cx + (Math.random() - 0.5) * l.w * 0.8, y: cy - Math.random() * 18,
          vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 35, age: 0, life: 0.3 + Math.random() * 0.35,
          r: size * (0.16 + Math.random() * 0.2) });
      }
      // vonken, vooral omhoog en opzij
      for (let i = 0; i < 55; i++) {
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.7;
        const sp = 60 + Math.random() * 320;
        this.parts.push({ type: 'spark', x: cx + (Math.random() - 0.5) * l.w * 0.6, y: cy + (Math.random() - 0.5) * 8,
          vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, age: 0, life: 0.35 + Math.random() * 0.6,
          r: 0.8 + Math.random() * 2.6, color });
      }
    }

    bubble(midi) {
      const l = this.lane(midi);
      this.parts.push({ bubble: true, x: l.x, w: l.w, y: this.hitY - 54, h: 50, vy: -140, age: 0, life: 2.8,
        label: LABELS[midi % 12] });
      this.sparkle(midi, C_HIT);
    }

    drawNote(g, x, y, w, h, label, state, glow) {
      const rad = Math.min(w * 0.28, 10);
      if (glow > 0) { g.shadowColor = 'rgba(255,140,80,0.9)'; g.shadowBlur = 24 * glow; }
      roundRect(g, x, y, w, h, rad);
      if (state === 'miss') {
        g.fillStyle = C_MISS;
      } else if (state === 'hit') {
        const gr = g.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, '#7af0dc'); gr.addColorStop(1, '#17b8a3');
        g.fillStyle = gr;
      } else {
        const gr = g.createLinearGradient(0, y, 0, y + h);
        gr.addColorStop(0, C_NOTE_TOP); gr.addColorStop(1, C_NOTE_BOT);
        g.fillStyle = gr;
      }
      g.fill();
      g.shadowBlur = 0; g.shadowColor = 'transparent';
      // subtiel glanslijntje
      g.fillStyle = 'rgba(255,255,255,0.18)';
      roundRect(g, x + 3, y + 2, Math.max(0, w - 6), Math.min(4, h / 4), 2);
      g.fill();
      const fs = Math.max(11, Math.min(w * (label.length > 1 ? 0.42 : 0.56), 24, h * 0.7));
      g.fillStyle = state === 'miss' ? '#cbd5e1' : state === 'hit' ? '#0b2b27' : '#161616';
      g.font = font(fs, 900);
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillText(label, x + w / 2, y + h - Math.max(5, Math.min(10, h * 0.18)));
    }

    drawTimeline(g, view) {
      const W = this.W;
      const x0 = 70, x1 = W - (view.mic ? 150 : 24), y = 12, h = 26;
      if (view.mic) this.drawMic(g, view.mic, W - 138, y, 122, h);
      roundRect(g, x0, y, x1 - x0, h, h / 2);
      g.fillStyle = 'rgba(16,16,18,0.92)'; g.fill();
      g.lineWidth = 1.5; g.strokeStyle = '#34343a'; g.stroke();
      const ix0 = x0 + 16, ix1 = x1 - 16, iw = ix1 - ix0;
      // streepjes
      const n = Math.max(2, view.ticks || 32);
      g.fillStyle = 'rgba(255,255,255,0.55)';
      for (let i = 0; i <= n; i++) {
        const tx = ix0 + (iw * i) / n;
        g.fillRect(Math.round(tx), y + 8, 1.5, h - 16);
      }
      // voortgang
      const p = clamp(view.progress || 0, 0, 1);
      roundRect(g, ix0 - 4, y + 7, Math.max(16, iw * p + 4), h - 14, 3);
      g.fillStyle = '#dc2626'; g.fill();
      // stopwatch-icoon
      const cx = 46, cy = y + h / 2 + 1;
      g.strokeStyle = '#9ca3af'; g.lineWidth = 1.8;
      g.beginPath(); g.arc(cx, cy, 7.5, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - 4.5); g.stroke();
      g.fillStyle = '#9ca3af'; g.fillRect(cx - 2.5, cy - 12, 5, 2.2);
      // tempo-label links
      if (view.tempoLabel) {
        g.fillStyle = '#6b7280'; g.font = font(13, 700);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(view.tempoLabel, 18, cy);
      }
    }

    // Microfoon-meter: laat zien of de app geluid hoort en hoe hard.
    drawMic(g, mic, x, y, w, h) {
      roundRect(g, x, y, w, h, h / 2);
      g.fillStyle = 'rgba(16,16,18,0.92)'; g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = mic.on && !mic.silent ? '#34343a' : '#7f1d1d'; g.stroke();
      g.font = font(14, 800); g.textBaseline = 'middle'; g.textAlign = 'left';
      g.fillStyle = mic.on && !mic.silent ? '#e5e7eb' : '#f87171';
      g.fillText('🎤', x + 9, y + h / 2 + 1);
      const bx = x + 32, bw = w - 44, by = y + 9, bh = h - 18;
      if (!mic.on || mic.silent) {
        g.fillText(mic.on ? 'geen geluid' : 'uit', bx, y + h / 2 + 1);
        return;
      }
      roundRect(g, bx, by, bw, bh, bh / 2); g.fillStyle = '#2a2a2e'; g.fill();
      const lv = dbPos(mic.level);
      if (lv > 0) {
        roundRect(g, bx, by, Math.max(bh, bw * lv), bh, bh / 2);
        g.fillStyle = mic.level > mic.thr ? C_HIT : '#6b7280'; g.fill();
      }
      g.fillStyle = '#f3f4f6';
      g.fillRect(bx + bw * dbPos(mic.thr) - 1, by - 3, 2, bh + 6);
    }

    draw(view, dt) {
      if (!this.W) this.resize();
      if (!this.W) return;
      const g = this.g, W = this.W, H = this.H, hitY = this.hitY, keysY = this.keysY, now = performance.now();
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      g.clearRect(0, 0, W, H);

      // achtergrond
      g.fillStyle = '#131313'; g.fillRect(0, 0, W, hitY);

      // verticale rasterlijnen bij elke C en F
      for (const m of this.whites) {
        const pc = m % 12;
        if (pc !== 0 && pc !== 5) continue;
        const x = Math.round(this.rects.get(m).x) + 0.5;
        g.fillStyle = pc === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(255,255,255,0.07)';
        g.fillRect(x, 0, 1, hitY);
      }
      // horizontale maatstrepen
      if (view.notes && view.bpb) {
        g.fillStyle = 'rgba(255,255,255,0.08)';
        const first = Math.ceil((view.beat - view.pickup) / view.bpb);
        for (let k = first; ; k++) {
          const b = view.pickup + k * view.bpb;
          const y = hitY - (b - view.beat) * this.ppb;
          if (y < 0) break;
          if (y <= hitY && b <= view.end + 0.01) g.fillRect(0, Math.round(y) + 0.5, W, 1);
        }
      }

      // vallende noten
      if (view.notes) {
        g.save();
        g.beginPath(); g.rect(0, 0, W, hitY); g.clip();
        const ppb = this.ppb;
        const pulse = 0.5 + 0.5 * Math.sin(now / 170);
        for (const n of view.notes) {
          const yb = hitY - (n.start - view.beat) * ppb;
          const yt = yb - n.dur * ppb + 3;
          if (yt > hitY || yb < 0) continue;
          const l = this.lane(n.midi);
          const glow = view.hintNote === n ? 0.4 + 0.6 * pulse : 0;
          this.drawNote(g, l.x, yt, l.w, yb - yt, LABELS[n.pc], n.state, glow);
        }
        g.restore();
      }

      // bellen (vrij spelen)
      for (const p of this.parts) {
        if (!p.bubble) continue;
        p.age += dt; p.y += p.vy * dt;
        const a = Math.max(0, 1 - p.age / p.life);
        g.globalAlpha = a;
        g.shadowColor = 'rgba(45,212,191,0.8)'; g.shadowBlur = 14;
        roundRect(g, p.x, p.y, p.w, p.h, Math.min(p.w * 0.28, 10));
        g.fillStyle = C_HIT; g.fill();
        g.shadowBlur = 0; g.shadowColor = 'transparent';
        g.fillStyle = '#0b2b27'; g.font = font(Math.min(22, p.w * 0.5), 900);
        g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillText(p.label, p.x + p.w / 2, p.y + p.h - 9);
      }
      g.globalAlpha = 1;

      // grijze raaklijn + rood vilt
      const bar = g.createLinearGradient(0, hitY, 0, keysY);
      bar.addColorStop(0, '#9a9a9a'); bar.addColorStop(0.35, '#6e6e6e'); bar.addColorStop(1, '#3d3d3d');
      g.fillStyle = bar; g.fillRect(0, hitY, W, this.barH);
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(0, hitY, W, 1);
      g.fillStyle = '#0a0a0a'; g.fillRect(0, keysY, W, H - keysY);
      g.fillStyle = '#5b1414'; g.fillRect(0, keysY, W, 3);

      // witte toetsen
      const kTop = keysY + 3;
      const hintPulse = 0.25 + 0.25 * Math.sin(now / 170);
      for (const m of this.whites) {
        const r = this.rects.get(m);
        const x = r.x + 1, w = r.w - 2, h = r.h - 3 - 2;
        roundRect(g, x, kTop, w, h, [0, 0, 5, 5]);
        const kg = g.createLinearGradient(0, kTop, 0, kTop + h);
        kg.addColorStop(0, '#e9e9e9'); kg.addColorStop(0.12, '#fbfbfb'); kg.addColorStop(0.92, '#ffffff'); kg.addColorStop(1, '#d4d4d4');
        g.fillStyle = kg; g.fill();
        const f = this.flashes.get(m);
        if (f && f.until > now) this.fillFlash(g, f, now);
        else if (view.hint === m) { g.globalAlpha = hintPulse; g.fillStyle = C_NOTE_BOT; g.fill(); g.globalAlpha = 1; }
        // sticker met de letter, zoals op het echte keyboard
        g.fillStyle = '#4b5563';
        g.font = font(clamp(w * 0.36, 11, 19), 800);
        g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillText(LABELS[m % 12], x + w / 2, kTop + h - 10);
      }

      // zwarte toetsen
      for (const m of this.blacks) {
        const r = this.rects.get(m);
        const h = r.h;
        roundRect(g, r.x, kTop, r.w, h, [0, 0, 4, 4]);
        const kg = g.createLinearGradient(0, kTop, 0, kTop + h);
        kg.addColorStop(0, '#1a1a1a'); kg.addColorStop(0.85, '#2b2b2b'); kg.addColorStop(1, '#3a3a3a');
        g.fillStyle = kg; g.fill();
        // bovenvlak
        g.fillStyle = 'rgba(255,255,255,0.07)';
        roundRect(g, r.x + 3, kTop + h - 12, r.w - 6, 8, 3); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)';
        g.font = font(clamp(r.w * 0.34, 8, 13), 800);
        g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillText(LABELS[m % 12], r.x + r.w / 2, kTop + h - 17);
        const f = this.flashes.get(m);
        if (f && f.until > now) { roundRect(g, r.x, kTop, r.w, h, [0, 0, 4, 4]); this.fillFlash(g, f, now); }
        else if (view.hint === m) { g.globalAlpha = hintPulse + 0.2; g.fillStyle = C_NOTE_BOT; roundRect(g, r.x, kTop, r.w, h, [0, 0, 4, 4]); g.fill(); g.globalAlpha = 1; }
      }

      // raak-animatie (flits, wolkjes, vonken) met oplichtende kleuren
      g.globalCompositeOperation = 'lighter';
      for (const p of this.parts) {
        if (p.bubble) continue;
        p.age += dt;
        const t = clamp(p.age / p.life, 0, 1);
        const a = 1 - t;
        if (p.type === 'glow') {
          const rad = p.r * (0.55 + 0.9 * Math.sqrt(t));
          const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
          gr.addColorStop(0, `rgba(255,255,255,${0.95 * a})`);
          gr.addColorStop(0.22, `rgba(153,246,228,${0.85 * a})`);
          gr.addColorStop(0.55, `rgba(45,212,191,${0.45 * a})`);
          gr.addColorStop(1, 'rgba(45,212,191,0)');
          g.fillStyle = gr;
          g.beginPath(); g.arc(p.x, p.y, rad, 0, Math.PI * 2); g.fill();
          continue;
        }
        const drag = Math.exp(-(p.type === 'blob' ? 4 : 3.2) * dt);
        p.vx *= drag; p.vy *= drag; p.vy -= 18 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.type === 'blob') {
          const rad = p.r * (1 - 0.4 * t);
          const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
          gr.addColorStop(0, `rgba(220,255,250,${0.8 * a})`);
          gr.addColorStop(0.5, `rgba(94,234,212,${0.55 * a})`);
          gr.addColorStop(1, 'rgba(45,212,191,0)');
          g.fillStyle = gr;
          g.beginPath(); g.arc(p.x, p.y, rad, 0, Math.PI * 2); g.fill();
        } else {
          g.globalAlpha = a;
          g.shadowColor = p.color; g.shadowBlur = 10;
          g.beginPath(); g.arc(p.x, p.y, p.r * (1 - 0.5 * t), 0, Math.PI * 2);
          g.fillStyle = t < 0.25 ? '#ccfbf1' : p.color; g.fill();
          g.shadowBlur = 0; g.globalAlpha = 1;
        }
      }
      g.globalCompositeOperation = 'source-over';
      g.shadowBlur = 0; g.shadowColor = 'transparent';
      g.globalAlpha = 1;
      this.parts = this.parts.filter((p) => p.age < p.life);

      // tijdlijn bovenin
      if (view.progress != null) this.drawTimeline(g, view);

      // middentekst
      if (view.center) {
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = 'rgba(19,19,19,0.75)';
        const cy = hitY * 0.45;
        roundRect(g, W / 2 - 230, cy - 46, 460, view.centerSub ? 104 : 80, 20); g.fill();
        g.fillStyle = '#fff';
        g.font = font(Math.min(36, W / 14), 900);
        g.fillText(view.center, W / 2, cy - (view.centerSub ? 8 : -2));
        if (view.centerSub) {
          g.fillStyle = '#9ca3af';
          g.font = font(Math.min(19, W / 28), 700);
          g.fillText(view.centerSub, W / 2, cy + 32);
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Microfoon
  // ---------------------------------------------------------------------------
  const listener = new window.PitchListener(getCtx);
  listener.threshold = sensToThreshold(Settings.sens);

  function micMessage(err) {
    if (!err) return '';
    if (err.name === 'InsecureContext') {
      return '🔒 De microfoon werkt alleen via een <b>https</b>-adres (of localhost). Zie LEESMIJ.md voor de NAS. Tot die tijd kun je op de toetsen op het scherm tikken.';
    }
    if (err.name === 'NotAllowedError' || err.name === 'SecurityError') {
      return '🎤 Geen toegang tot de microfoon. Tik in Safari op <b>aA</b> in de adresbalk → Website-instellingen → Microfoon: Sta toe. Herlaad daarna de pagina.';
    }
    if (err.name === 'NotFoundError') return '🎤 Geen microfoon gevonden.';
    return '🎤 De microfoon kon niet starten (' + esc(err.message || err.name) + ').';
  }

  async function ensureMic(screenEl) {
    const box = screenEl.querySelector('.micmsg');
    try {
      await listener.startMic();
      box.classList.add('hidden');
      return true;
    } catch (e) {
      box.innerHTML = micMessage(e);
      box.classList.remove('hidden');
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Schermen
  // ---------------------------------------------------------------------------
  let current = 'home';
  const stagePlayer = new Stage($('#cvPlayer'));
  const stageFree = new Stage($('#cvFree'));

  function show(id) {
    if (current === 'player' && id !== 'player') stopPlayer();
    $$('.screen').forEach((el) => el.classList.toggle('hidden', el.id !== id));
    current = id;
    if (id === 'player') stagePlayer.resize();
    if (id === 'free') stageFree.resize();
  }

  // ---------------------------------------------------------------------------
  // Startscherm
  // ---------------------------------------------------------------------------
  const isFav = (id) => Settings.favs.indexOf(id) >= 0;

  function toggleFav(id) {
    const i = Settings.favs.indexOf(id);
    if (i >= 0) Settings.favs.splice(i, 1); else Settings.favs.push(id);
    saveSettings();
    renderHome();
  }

  function renderHome() {
    const tabs = [];
    if (songs.some((s) => isFav(s.id))) tabs.push({ id: 'fav', name: 'Favorieten', emoji: '⭐' });
    for (const c of window.CATEGORIES || []) if (songs.some((s) => s.cat === c.id)) tabs.push(c);
    if (!tabs.some((t) => t.id === Settings.tab)) {
      const firstCat = tabs.find((t) => t.id !== 'fav');
      Settings.tab = firstCat ? firstCat.id : (tabs[0] ? tabs[0].id : '');
    }

    // tabbladen
    const tabEl = $('#tabs');
    tabEl.innerHTML = '';
    for (const t of tabs) {
      const b = document.createElement('button');
      b.className = 'tab' + (t.id === Settings.tab ? ' active' : '');
      b.innerHTML = `<span>${t.emoji}</span> ${esc(t.short || t.name)}`;
      b.addEventListener('click', () => { Settings.tab = t.id; saveSettings(); renderHome(); });
      tabEl.appendChild(b);
    }

    // niveaufilter
    $$('#levelFilter button').forEach((b) => b.classList.toggle('active', parseInt(b.dataset.l, 10) === Settings.levelFilter));

    renderList();
  }

  // Zoektekst (niet onthouden). Zoeken gaat door alle groepen heen.
  let zoek = '';
  const zoekNorm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  function renderList() {
    const root = $('#songList');
    root.innerHTML = '';
    const q = zoekNorm(zoek);
    let list = q
      ? songs.filter((s) => zoekNorm(s.title + ' ' + (s.sub || '')).includes(q))
      : Settings.tab === 'fav' ? songs.filter((s) => isFav(s.id)) : songs.filter((s) => s.cat === Settings.tab);
    if (Settings.levelFilter) list = list.filter((s) => s.level === Settings.levelFilter);
    const verborgen = list.filter((s) => isHidden(s.id));
    if (!Settings.showHidden) list = list.filter((s) => !isHidden(s.id));
    if (q) root.insertAdjacentHTML('beforeend', `<p class="info">${list.length} liedje${list.length === 1 ? '' : 's'} gevonden in alle groepen</p>`);
    if (!list.length) {
      root.insertAdjacentHTML('beforeend', `<p class="empty">${q ? 'Geen liedje gevonden.' : 'Geen liedjes op dit niveau in deze groep.'}</p>`);
    }
    const grid = document.createElement('div');
    grid.className = 'grid';
    for (const s of list) {
      const b = document.createElement('div');
      const hidden = isHidden(s.id);
      b.className = 'song' + (hidden ? ' is-hidden' : '');
      b.setAttribute('role', 'button');
      const ms = s.parsed.notes.map((n) => n.midi);
      const hasBlack = s.parsed.notes.some((n) => BLACK.has(n.pc));
      const wide = Math.max.apply(null, ms) - Math.min.apply(null, ms) > 12;
      const fav = isFav(s.id);
      b.innerHTML =
        `<span class="lvl">Niveau <b>${'●'.repeat(s.level)}<i>${'●'.repeat(3 - s.level)}</i></b></span>` +
        `<button class="heart${fav ? ' on' : ''}" aria-label="Favoriet">${fav ? '♥' : '♡'}</button>` +
        `<strong>${esc(s.title)}</strong>` +
        `<small>${esc(s.sub || '')}</small>` +
        '<span class="badges">' +
        (hasBlack ? '<span class="badge">zwarte toetsen</span>' : '') +
        (wide ? '<span class="badge">2 octaven</span>' : '') +
        (s.check ? '<span class="badge check">controleren</span>' : '') +
        '</span>' +
        '<span class="cardfoot">' +
        (s.bron ? `<span class="src">${esc(s.bron)}${s.licentie ? ' · ' + esc(s.licentie) : ''}</span>` : '<span class="src"></span>') +
        `<button class="hide" aria-label="${hidden ? 'Terugzetten' : 'Verwijderen'}">${hidden ? '↩︎ terugzetten' : '🗑'}</button>` +
        '</span>';
      b.addEventListener('click', () => openSong(s));
      b.querySelector('.heart').addEventListener('click', (ev) => { ev.stopPropagation(); toggleFav(s.id); });
      // Verwijderen in twee tikken ("Zeker?"), zodat het niet per ongeluk gebeurt.
      const del = b.querySelector('.hide');
      del.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (hidden || del.classList.contains('armed')) { toggleHidden(s.id); return; }
        del.classList.add('armed');
        del.textContent = 'Zeker? 🗑';
        setTimeout(() => { del.classList.remove('armed'); del.textContent = '🗑'; }, 3000);
      });
      grid.appendChild(b);
    }
    root.appendChild(grid);
    if (verborgen.length) {
      const t = document.createElement('button');
      t.className = 'showhidden';
      t.textContent = Settings.showHidden
        ? 'Verwijderde liedjes weer wegstoppen'
        : `🗑 ${verborgen.length} verwijderd${verborgen.length === 1 ? ' liedje' : 'e liedjes'} terugzetten…`;
      t.addEventListener('click', () => { Settings.showHidden = !Settings.showHidden; saveSettings(); renderList(); });
      root.appendChild(t);
    }
  }

  const isHidden = (id) => Settings.hidden.indexOf(id) >= 0;
  function toggleHidden(id) {
    const i = Settings.hidden.indexOf(id);
    if (i >= 0) Settings.hidden.splice(i, 1); else Settings.hidden.push(id);
    saveSettings();
    renderList();
  }

  // ---------------------------------------------------------------------------
  // Speelscherm
  // ---------------------------------------------------------------------------
  const P = { song: null, notes: [], beat: 0, end: 0, pickup: 0, state: 'ready', waiting: false, part: -1,
              lastHit: { pc: -1, t: 0 }, demoNext: 0, wrong: 0 };

  function openSong(s) {
    P.song = s;
    $('#songTitle').textContent = s.title;
    $('#songSub').textContent = s.sub || '';
    const sel = $('#partSel');
    sel.innerHTML = '<option value="-1">🎵 Hele liedje</option>';
    for (let i = 0; i < s.parsed.phrases; i++) {
      if (s.parsed.notes.some((n) => n.phrase === i)) sel.innerHTML += `<option value="${i}">🧩 Stukje ${i + 1}</option>`;
    }
    sel.value = '-1';
    P.part = -1;
    resetPlayer();
    show('player');
    const ms = s.parsed.notes.map((n) => n.midi);
    stagePlayer.setFit(Math.min.apply(null, ms), Math.max.apply(null, ms));
  }

  function buildNotes() {
    let src = P.song.parsed.notes;
    let off = 0;
    if (P.part >= 0) {
      src = src.filter((n) => n.phrase === P.part);
      off = src[0].start;
      src = src.map((n) => Object.assign({}, n, { start: n.start - off }));
    }
    const bpb = P.song.bpb;
    P.pickup = (((P.song.pickup - off) % bpb) + bpb) % bpb;
    P.notes = src.map((n) => Object.assign({}, n, { state: 'pending', firstTry: true }));
    P.end = Math.max.apply(null, P.notes.map((n) => n.start + n.dur));
  }

  function resetPlayer() {
    buildNotes();
    P.beat = -LEAD;
    P.state = 'ready';
    P.waiting = false;
    P.wrong = 0;
    P.lastHit = { pc: -1, t: 0 };
    $('#overlay').classList.add('hidden');
    updateButtons();
  }

  function stopPlayer() {
    if (P.state === 'demo') listener.ignoreUntil = performance.now() + 600;
    P.state = 'ready';
    keepAwake(false);
  }

  const nextPending = () => P.notes.find((n) => n.state === 'pending') || null;
  const beatsPerSec = () => (P.song.bpm / 60) * Settings.tempo;

  function updateButtons() {
    const play = $('#btnPlay'), demo = $('#btnDemo'), wait = $('#btnWait');
    play.textContent = P.state === 'playing' ? '⏸ Pauze' : P.state === 'paused' ? '▶ Verder' : '▶ Start';
    demo.textContent = P.state === 'demo' ? '⏹ Stop' : '👂 Voordoen';
    wait.textContent = Settings.wait ? '⏳ Wachten: aan' : '⏳ Wachten: uit';
    wait.classList.toggle('on', Settings.wait);
    $$('#tempoSeg button').forEach((b) => b.classList.toggle('active', parseFloat(b.dataset.t) === Settings.tempo));
  }

  async function onPlay() {
    if (P.state === 'playing') { P.state = 'paused'; updateButtons(); keepAwake(false); return; }
    if (P.state === 'paused') { P.state = 'playing'; updateButtons(); keepAwake(true); return; }
    await ensureMic($('#player'));
    listener.ignoreUntil = performance.now() + 300;
    resetPlayer();
    P.state = 'playing';
    updateButtons();
    keepAwake(true);
  }

  function onDemo() {
    if (P.state === 'demo') { stopPlayer(); resetPlayer(); return; }
    getCtx().resume();
    resetPlayer();
    P.state = 'demo';
    P.beat = -1.5;
    P.demoNext = 0;
    listener.ignoreUntil = Infinity;
    updateButtons();
    keepAwake(true);
  }

  function hit(n) {
    n.state = 'hit';
    P.lastHit = { pc: n.pc, t: performance.now() };
    stagePlayer.flash(n.midi, C_HIT, 320);
    stagePlayer.sparkle(n.midi, C_HIT);
  }

  // heard = gehoorde toonhoogte (midi), tapped = aangetikte toets; alleen om de goede toets te laten oplichten
  function wrong(pc, tapped) {
    P.wrong++;
    const next = nextPending();
    const midi = tapped != null ? tapped : stagePlayer.nearest(pc, next ? next.midi : 66);
    stagePlayer.flash(midi, C_WRONG, 300);
  }

  function onPlayerInput(pc, heard, tapped) {
    const now = performance.now();
    if (P.state !== 'playing') {
      if (P.state !== 'demo') stagePlayer.flash(tapped != null ? tapped : stagePlayer.nearest(pc, heard || 66), C_HIT, 250);
      return;
    }
    const doubleTrigger = P.lastHit.pc === pc && now - P.lastHit.t < 150;
    if (doubleTrigger) return;
    const next = nextPending();
    if (!next) return;

    if (Settings.wait) {
      if (pc === next.pc && P.beat >= next.start - 1.5) hit(next);
      else {
        if (P.beat >= next.start - 1.5) next.firstTry = false;
        wrong(pc, tapped);
      }
    } else {
      const win = 0.4 * beatsPerSec();
      let target = null;
      for (const n of P.notes) {
        if (n.state !== 'pending') continue;
        if (n.start - P.beat > win) break;
        if (n.pc === pc && Math.abs(n.start - P.beat) <= win) { target = n; break; }
      }
      if (target) hit(target); else wrong(pc, tapped);
    }
  }

  function updatePlayer(dt) {
    if (P.state === 'demo') {
      P.beat += dt * beatsPerSec();
      const ctx = getCtx();
      while (P.demoNext < P.notes.length && P.notes[P.demoNext].start <= P.beat) {
        const n = P.notes[P.demoNext++];
        const secs = n.dur / beatsPerSec();
        playTone(n.midi, ctx.currentTime + 0.01, secs);
        n.state = 'hit';
        stagePlayer.flash(n.midi, C_HIT, Math.max(150, secs * 1000 - 40));
        stagePlayer.sparkle(n.midi, C_HIT);
      }
      if (P.beat > P.end + 1) { stopPlayer(); resetPlayer(); }
      return;
    }
    if (P.state !== 'playing') return;

    const next = nextPending();
    if (Settings.wait) {
      let nb = P.beat + dt * beatsPerSec();
      P.waiting = !!(next && nb >= next.start);
      if (P.waiting) nb = next.start;
      P.beat = Math.max(P.beat, nb);
    } else {
      P.waiting = false;
      P.beat += dt * beatsPerSec();
      const win = 0.4 * beatsPerSec();
      for (const n of P.notes) {
        if (n.state === 'pending' && P.beat > n.start + win) { n.state = 'miss'; n.firstTry = false; }
      }
    }
    if (!nextPending() && P.beat >= P.end + 0.3) finish();
  }

  function finish() {
    P.state = 'done';
    keepAwake(false);
    updateButtons();
    const total = P.notes.length;
    const good = P.notes.filter((n) => (Settings.wait ? n.firstTry : n.state === 'hit')).length;
    const pct = good / total;
    let emoji, title;
    if (pct >= 0.9) { emoji = '🌟'; title = 'Super gespeeld!'; }
    else if (pct >= 0.7) { emoji = '🎉'; title = 'Goed gedaan!'; }
    else { emoji = '💪'; title = 'Blijven oefenen!'; }
    $('#ovEmoji').textContent = emoji;
    $('#ovTitle').textContent = title;
    $('#ovText').textContent = Settings.wait
      ? `${good} van de ${total} noten in één keer goed.`
      : `${good} van de ${total} noten op tijd gespeeld.`;
    let tip = '';
    if (pct < 0.7) {
      if (Settings.tempo > 0.5) tip = 'Tip: probeer het eens met 🐢 Langzaam.';
      else if (P.part < 0 && P.song.parsed.phrases > 1) tip = 'Tip: oefen eerst één 🧩 stukje.';
      else tip = 'Tip: luister eerst met 👂 Voordoen.';
    } else if (pct >= 0.9 && Settings.tempo < 1.5) {
      tip = Settings.tempo < 1
        ? 'Klaar voor de volgende stap? Zet het tempo hoger!'
        : 'Knap! Durf je het nog sneller? Probeer ' + (Settings.tempo < 1.25 ? '🚀 Snel' : '⚡ Supersnel') + '.';
    } else if (pct >= 0.9 && Settings.wait) {
      tip = 'Echte uitdaging: zet ⏳ Wachten uit en speel mee op de maat.';
    }
    $('#ovTip').textContent = tip;
    $('#overlay').classList.remove('hidden');
  }

  function playerView() {
    const next = nextPending();
    const span = P.end + LEAD;
    const v = {
      notes: P.notes, beat: P.beat, end: P.end, bpb: P.song.bpb, pickup: P.pickup,
      progress: clamp((P.beat + LEAD) / span, 0, 1),
      ticks: Math.max(8, Math.round(P.end)),
      tempoLabel: Math.round(Settings.tempo * 100) + '%',
      hint: null, hintNote: null,
      mic: { on: listener.hasMic, silent: listener.silent, level: listener.level || 0, thr: listener.effThreshold || listener.threshold },
    };
    if (P.state === 'playing' || P.state === 'paused') {
      if (next && next.start - P.beat < 1.5) { v.hint = next.midi; v.hintNote = next; }
    }
    if (P.state === 'ready') { v.center = 'Druk op ▶ Start'; v.centerSub = 'of eerst 👂 Voordoen om te luisteren'; }
    if (P.state === 'paused') { v.center = '⏸ Pauze'; }
    return v;
  }

  // ---------------------------------------------------------------------------
  // Vrij spelen
  // ---------------------------------------------------------------------------
  function onFreeInput(pc, heard, tapped) {
    const midi = tapped != null ? tapped : stageFree.nearest(pc, heard || 66);
    stageFree.flash(midi, C_HIT, 320);
    stageFree.bubble(midi);
    const big = $('#bigNote');
    big.textContent = LABELS[pc];
    big.classList.add('on');
  }

  function updateSensUI() {
    $('#sens').value = Settings.sens;
    $('#sensVal').textContent = Settings.sens;
    $('#meterThr').style.left = dbPos(listener.threshold) * 100 + '%';
  }
  const dbPos = (rms) => Math.max(0, Math.min(1, (20 * Math.log10(Math.max(rms, 1e-6)) + 70) / 60));

  let lastHzUpdate = 0;
  listener.onFrame = (f) => {
    if (current !== 'free') return;
    $('#meterFill').style.width = dbPos(f.rms) * 100 + '%';
    $('#meterThr').style.left = dbPos(listener.effThreshold || listener.threshold) * 100 + '%';
    const now = performance.now();
    if (now - lastHzUpdate > 120) {
      lastHzUpdate = now;
      if (listener.silent) $('#hz').textContent = '⚠️ De microfoon geeft geen geluid door. Herlaad de pagina en tik op Sta toe.';
      else if (f.loud && f.pc !== null) $('#hz').textContent = `Ik hoor: ${LABELS[f.pc]}${BLACK.has(f.pc) ? ' (' + NAMES[f.pc] + ')' : ''} – ${Math.round(f.freq)} Hz`;
      else if (!f.loud) $('#hz').textContent = 'Stil… speel een toets';
    }
  };

  listener.onNote = (e) => {
    if (current === 'player') onPlayerInput(e.pc, e.midi);
    else if (current === 'free') onFreeInput(e.pc, e.midi);
  };

  // ---------------------------------------------------------------------------
  // Invoer koppelen
  // ---------------------------------------------------------------------------
  function bindTap(stage, handler) {
    stage.cv.addEventListener('pointerdown', (ev) => {
      const r = stage.cv.getBoundingClientRect();
      const m = stage.keyAt(ev.clientX - r.left, ev.clientY - r.top);
      if (m != null) { ev.preventDefault(); handler(((m % 12) + 12) % 12, m); }
    });
  }
  // iOS kan de audio onderbreken (bv. na een melding of app-wissel): elke tik herstart hem.
  document.addEventListener('pointerdown', () => {
    if (audioCtx && audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  }, true);

  bindTap(stagePlayer, (pc, m) => { if (current === 'player') onPlayerInput(pc, m, m); });
  bindTap(stageFree, (pc, m) => { if (current === 'free') onFreeInput(pc, m, m); });

  $$('[data-back]').forEach((b) => b.addEventListener('click', () => show('home')));
  $('#btnFree').addEventListener('click', () => {
    show('free');
    $('#bigNote').textContent = '?';
    $('#bigNote').classList.remove('on');
    ensureMic($('#free'));
  });
  $('#search').addEventListener('input', (e) => { zoek = e.target.value; renderList(); });
  $$('#levelFilter button').forEach((b) => b.addEventListener('click', () => {
    Settings.levelFilter = parseInt(b.dataset.l, 10); saveSettings(); renderHome();
  }));
  $('#btnPlay').addEventListener('click', onPlay);
  $('#btnDemo').addEventListener('click', onDemo);
  $('#ovAgain').addEventListener('click', () => { resetPlayer(); onPlay(); });
  $('#btnWait').addEventListener('click', () => { Settings.wait = !Settings.wait; saveSettings(); updateButtons(); });
  $$('#tempoSeg button').forEach((b) => b.addEventListener('click', () => {
    Settings.tempo = parseFloat(b.dataset.t); saveSettings(); updateButtons();
  }));
  $('#partSel').addEventListener('change', (e) => {
    if (P.state === 'demo') stopPlayer();
    P.part = parseInt(e.target.value, 10);
    resetPlayer();
  });
  $('#sens').addEventListener('input', (e) => {
    Settings.sens = parseInt(e.target.value, 10);
    listener.threshold = sensToThreshold(Settings.sens);
    saveSettings();
    updateSensUI();
  });

  window.addEventListener('resize', () => { stagePlayer.resize(); stageFree.resize(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && P.state === 'playing') { P.state = 'paused'; updateButtons(); }
    if (document.hidden && P.state === 'demo') { stopPlayer(); resetPlayer(); }
  });

  // ---------------------------------------------------------------------------
  // Hoofdlus
  // ---------------------------------------------------------------------------
  let last = performance.now();
  function frame(t) {
    const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
    last = t;
    if (current === 'player' && P.song) {
      updatePlayer(dt);
      stagePlayer.draw(playerView(), dt);
    } else if (current === 'free') {
      stageFree.draw({}, dt);
    }
    requestAnimationFrame(frame);
  }

  renderHome();
  updateSensUI();
  requestAnimationFrame(frame);
  laadPakket().then((n) => { if (n) renderHome(); });

  // Voor testen in de console
  window.Pianopret = { listener, songs, P, Settings, getCtx, parseSong, stagePlayer, playerView };
})();
