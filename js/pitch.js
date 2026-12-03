/*
  Toonherkenning via de microfoon.

  Werking:
  1. De microfoon levert geluid aan een AnalyserNode (Web Audio).
  2. Elke ~16 ms bepalen we het volume (RMS) en de toonhoogte met het
     YIN-algoritme (zoekt de periode waarin de golfvorm zich herhaalt).
  3. Frequentie -> MIDI-noot -> toonklasse (C, C#, D ...). Het octaaf
     negeren we bewust: een C is een C, of hij nu hoog of laag klinkt.
  4. Een nieuwe noot ("aanslag") herkennen we aan een plotselinge
     volumestijging, of aan een andere toonhoogte terwijl het geluid doorklinkt.
*/
(function () {
  'use strict';

  const WINDOW = 1024;

  function yin(buf, sr, threshold) {
    const W = WINDOW;
    const tauMax = Math.min(Math.floor(sr / 70), buf.length - W);
    const tauMin = Math.max(2, Math.floor(sr / 1600));
    const off = buf.length - W - tauMax;
    const d = new Float32Array(tauMax + 1);
    for (let tau = 1; tau <= tauMax; tau++) {
      let sum = 0;
      for (let j = 0; j < W; j++) {
        const diff = buf[off + j] - buf[off + j + tau];
        sum += diff * diff;
      }
      d[tau] = sum;
    }
    // Cumulatief genormaliseerd verschil
    d[0] = 1;
    let running = 0;
    for (let tau = 1; tau <= tauMax; tau++) {
      running += d[tau];
      d[tau] = running > 0 ? (d[tau] * tau) / running : 1;
    }
    let tau = -1;
    for (let t = tauMin; t <= tauMax; t++) {
      if (d[t] < threshold) {
        while (t + 1 <= tauMax && d[t + 1] < d[t]) t++;
        tau = t;
        break;
      }
    }
    if (tau < 0) return -1;
    let better = tau;
    if (tau > 1 && tau < tauMax) {
      const a = d[tau - 1], b = d[tau], c = d[tau + 1];
      const den = a + c - 2 * b;
      if (den !== 0) better = tau + (a - c) / (2 * den);
    }
    return sr / better;
  }

  class PitchListener {
    constructor(getCtx) {
      this.getCtx = getCtx;
      this.threshold = 0.01;   // volumedrempel (RMS)
      this.onNote = null;      // ({pc, midi, freq}) => void
      this.onFrame = null;     // ({rms, freq, pc, loud}) => void
      this.ignoreUntil = 0;    // negeer noten tot dit tijdstip (bv. tijdens voordoen)
      this.running = false;
      this.hist = [];
      this.pcHist = [];
      this.wasLoud = false;
      this.lastOnset = -1e9;
      this.pending = null;
      this.currentPc = null;
      this.quietSince = 0;
    }

    ensureGraph() {
      if (this.analyser) return;
      const ctx = this.getCtx();
      this.input = ctx.createGain();
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0;
      this.input.connect(this.analyser);
      // Safari verwerkt audio soms alleen als de keten met de uitgang verbonden is.
      // Daarom via een stille versterker (volume 0) naar de luidspreker.
      this.sink = ctx.createGain();
      this.sink.gain.value = 0;
      this.analyser.connect(this.sink);
      this.sink.connect(ctx.destination);
      this.buf = new Float32Array(this.analyser.fftSize);
      this.sr = ctx.sampleRate;
    }

    get hasMic() {
      const t = this.stream && this.stream.getAudioTracks()[0];
      return !!(t && t.readyState === 'live');
    }

    async startMic() {
      const ctx = this.getCtx();
      const resumed = ctx.resume();
      if (this.hasMic) { await resumed; return; }
      if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        const e = new Error('Microfoon alleen beschikbaar via https');
        e.name = 'InsecureContext';
        throw e;
      }
      this.ensureGraph();
      if (this.micNode) { try { this.micNode.disconnect(); } catch (e) { /* al los */ } }
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      await resumed;
      this.micNode = ctx.createMediaStreamSource(this.stream);
      this.micNode.connect(this.input);
      // iOS zet de audio soms op pauze tijdens het toestemmingsvenster.
      if (ctx.state !== 'running') { try { await ctx.resume(); } catch (e) { /* volgende tik */ } }
      this.micStarted = performance.now();
      this.peakSinceStart = 0;
      this.start();
    }

    // true als de microfoon aan staat maar na 2,5 s nog helemaal niets levert
    get silent() {
      return this.hasMic && performance.now() - this.micStarted > 2500 && this.peakSinceStart < 1e-5;
    }

    start() {
      this.ensureGraph();
      if (this.running) return;
      this.running = true;
      this.timer = setInterval(() => this.tick(), 16);
    }

    tick() {
      const buf = this.buf, N = buf.length;
      this.analyser.getFloatTimeDomainData(buf);
      let s = 0;
      for (let i = N - WINDOW; i < N; i++) s += buf[i] * buf[i];
      const rms = Math.sqrt(s / WINDOW);
      this.level = rms;
      if (rms > (this.peakSinceStart || 0)) this.peakSinceStart = rms;
      const now = performance.now();

      // Achtergrondgeluid volgen: zakt meteen mee, stijgt heel langzaam
      // (een gespeelde noot verhoogt het dus nauwelijks).
      if (rms > 0) {
        if (this.floor === undefined || rms < this.floor) this.floor = rms;
        else this.floor += (rms - this.floor) * 0.002;
      }
      // Drempel: de ingestelde gevoeligheid, maar altijd ruim boven het achtergrondgeluid.
      const thr = Math.max(this.threshold, (this.floor || 0) * 3);
      this.effThreshold = thr;

      let freq = -1, midi = null, pc = null;
      if (rms > thr * 0.5) {
        const f = yin(buf, this.sr, 0.15);
        if (f > 60 && f < 2000) {
          freq = f;
          midi = 69 + 12 * Math.log2(f / 440);
          pc = ((Math.round(midi) % 12) + 12) % 12;
        }
      }
      const loud = rms > thr;

      const prev = this.hist.slice(-6);
      const minPrev = prev.length ? Math.min.apply(null, prev) : 0;
      this.hist.push(rms);
      if (this.hist.length > 12) this.hist.shift();
      this.pcHist.push(pc);
      if (this.pcHist.length > 4) this.pcHist.shift();
      const p = this.pcHist;

      // Nieuwe aanslag: geluid begint, of volume schiet plots omhoog.
      if (loud && !this.pending && now - this.lastOnset > 110 &&
          (!this.wasLoud || rms > minPrev * 1.8)) {
        this.pending = { t: now };
        this.lastOnset = now;
      }

      if (this.pending) {
        // Wacht ~35 ms zodat het analysevenster gevuld is met de nieuwe noot,
        // en eis twee frames dezelfde toonhoogte.
        const stable = pc !== null && p.length >= 2 && p[p.length - 2] === pc;
        if (stable && now - this.pending.t >= 35) {
          this.emit(pc, midi, freq, now);
          this.pending = null;
        } else if (now - this.pending.t > 220) {
          this.pending = null;
        }
      } else if (loud && pc !== null && this.currentPc !== null && pc !== this.currentPc &&
                 p.length >= 3 && p[p.length - 2] === pc && p[p.length - 3] === pc &&
                 now - this.lastOnset > 110) {
        // Andere toon zonder duidelijke aanslag (legato spelen).
        this.lastOnset = now;
        this.emit(pc, midi, freq, now);
      }

      if (!loud) {
        if (this.wasLoud) this.quietSince = now;
        if (now - this.quietSince > 80) this.currentPc = null;
      }
      this.wasLoud = loud;

      if (this.onFrame) this.onFrame({ rms, freq, pc, loud });
    }

    emit(pc, midi, freq, now) {
      this.currentPc = pc;
      if (now < this.ignoreUntil) return;
      if (this.onNote) this.onNote({ pc, midi: Math.round(midi), freq });
    }

    // Voor testen zonder microfoon: speel een (stille) testtoon de herkenning in.
    testTone(midi, when, dur, type) {
      this.ensureGraph();
      this.start();
      const ctx = this.getCtx();
      const o = ctx.createOscillator();
      o.type = type || 'square';
      o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, when);
      g.gain.linearRampToValueAtTime(0.3, when + 0.005);
      g.gain.exponentialRampToValueAtTime(0.06, when + dur);
      g.gain.linearRampToValueAtTime(0, when + dur + 0.02);
      o.connect(g);
      g.connect(this.input);
      o.start(when);
      o.stop(when + dur + 0.05);
    }
  }

  window.PitchListener = PitchListener;
})();
