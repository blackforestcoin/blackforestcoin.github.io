/*
  Forest sound for Black Forest Coin.
  Everything is generated live in the browser (Web Audio API):
  wind, a slow ambient pad, bird calls and the cuckoo.
  No audio files, so no licence issues.
  Optional: set KUCKU.musicFile / KUCKU.birdsFile in index.html to use your own files instead.
*/
(function () {
  "use strict";
  var cfg = (typeof KUCKU !== "undefined") ? KUCKU : {};
  var btn = document.getElementById("sound");
  var callout = document.getElementById("sound-callout");
  var calloutTitle = callout ? callout.querySelector(".sound-callout-title") : null;
  var calloutSub = callout ? callout.querySelector(".sound-callout-sub") : null;
  var clock = document.getElementById("clock");
  var settleTimer = null;
  if (!btn) return;

  var ctx = null, master = null, reverb = null, on = false;
  var timers = [], fileAudio = [];

  function makeImpulse(seconds, decay) {
    var rate = ctx.sampleRate, len = rate * seconds;
    var buf = ctx.createBuffer(2, len, rate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    reverb = ctx.createConvolver();
    reverb.buffer = makeImpulse(4, 2.5);
    var wet = ctx.createGain();
    wet.gain.value = 0.5;
    reverb.connect(wet);
    wet.connect(master);
  }

  /* ---------- wind: filtered brown noise with slow gusts ---------- */
  function wind() {
    var len = ctx.sampleRate * 4;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = last * 3.5;
    }
    var src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    var lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 500;
    var g = ctx.createGain(); g.gain.value = 0.12;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    var lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain); lfoGain.connect(g.gain);
    var lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.05;
    var lfo2Gain = ctx.createGain(); lfo2Gain.gain.value = 250;
    lfo2.connect(lfo2Gain); lfo2Gain.connect(lp.frequency);
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start(); lfo.start(); lfo2.start();
  }

  /* ---------- ambient pad: slow minor chords, very soft ---------- */
  var chords = [
    [220.00, 261.63, 329.63, 440.00],   // A minor
    [174.61, 220.00, 261.63, 349.23],   // F major
    [130.81, 196.00, 261.63, 329.63],   // C major
    [196.00, 246.94, 293.66, 392.00]    // G major
  ];
  var chordIndex = 0;
  function playChord() {
    if (!on) return;
    var now = ctx.currentTime, dur = 11;
    chords[chordIndex % chords.length].forEach(function (f, i) {
      [-4, 4].forEach(function (cents) {
        var o = ctx.createOscillator();
        o.type = i === 0 ? "triangle" : "sine";
        o.frequency.value = f / 2;
        o.detune.value = cents;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(0.022, now + 4);
        g.gain.linearRampToValueAtTime(0.018, now + dur - 3);
        g.gain.linearRampToValueAtTime(0, now + dur + 2);
        o.connect(g); g.connect(master); g.connect(reverb);
        o.start(now); o.stop(now + dur + 2.5);
      });
    });
    // a lone high note now and then, like a distant horn
    if (Math.random() < 0.6) {
      var mel = chords[chordIndex % chords.length];
      var n = ctx.createOscillator();
      n.type = "sine";
      n.frequency.value = mel[Math.floor(Math.random() * mel.length)] * 2;
      var ng = ctx.createGain();
      var t = now + 2 + Math.random() * 4;
      ng.gain.setValueAtTime(0, t);
      ng.gain.linearRampToValueAtTime(0.02, t + 1.5);
      ng.gain.linearRampToValueAtTime(0, t + 5);
      n.connect(ng); ng.connect(reverb);
      n.start(t); n.stop(t + 5.5);
    }
    chordIndex++;
    timers.push(setTimeout(playChord, (dur - 1) * 1000));
  }

  /* ---------- birds: short whistled phrases from random directions ---------- */
  function chirp(t, f0, f1, len, vol, pan) {
    var o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + len * 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    o.connect(g);
    if (p) { p.pan.value = pan; g.connect(p); p.connect(master); p.connect(reverb); }
    else { g.connect(master); g.connect(reverb); }
    o.start(t); o.stop(t + len + 0.05);
  }
  function birdPhrase() {
    if (!on) return;
    var t = ctx.currentTime + 0.05;
    var pan = Math.random() * 1.6 - 0.8;
    var vol = 0.015 + Math.random() * 0.02;
    var kind = Math.floor(Math.random() * 3);
    var base = 2600 + Math.random() * 1800;
    var notes = 3 + Math.floor(Math.random() * 5);
    for (var i = 0; i < notes; i++) {
      if (kind === 0) {          // rising whistles
        chirp(t, base * 0.8, base * 1.25, 0.09, vol, pan); t += 0.13;
      } else if (kind === 1) {   // falling trill
        chirp(t, base * 1.3, base * 0.9, 0.06, vol, pan); t += 0.08;
      } else {                   // two-tone song
        chirp(t, base, base * (i % 2 ? 1.2 : 0.95), 0.15, vol, pan); t += 0.2;
      }
    }
    timers.push(setTimeout(birdPhrase, 1800 + Math.random() * 5200));
  }

  /* ---------- cuckoo call (also used when the clock is clicked) ---------- */
  function cuckoo() {
    if (!on || !ctx) return;
    var t = ctx.currentTime + 0.05;
    [[698, 0], [587, 0.38]].forEach(function (n) {
      var o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(n[0] * 1.02, t + n[1]);
      o.frequency.exponentialRampToValueAtTime(n[0], t + n[1] + 0.05);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, t + n[1]);
      g.gain.linearRampToValueAtTime(0.09, t + n[1] + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + 0.32);
      o.connect(g); g.connect(master); g.connect(reverb);
      o.start(t + n[1]); o.stop(t + n[1] + 0.4);
    });
  }
  window.kuckuSound = cuckoo;

  /* ---------- optional own files ---------- */
  function startFiles() {
    [[cfg.musicFile, 0.5], [cfg.birdsFile, 0.6]].forEach(function (f) {
      if (!f[0]) return;
      var a = new Audio(f[0]);
      a.loop = true; a.volume = f[1];
      a.play().catch(function () {});
      fileAudio.push(a);
    });
  }

  function start() {
    if (!ctx) {
      setup();
      wind();
    }
    ctx.resume();
    on = true;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 2);
    if (!cfg.musicFile) playChord();
    if (!cfg.birdsFile) timers.push(setTimeout(birdPhrase, 800));
    startFiles();
  }
  function stop() {
    on = false;
    timers.forEach(clearTimeout); timers = [];
    fileAudio.forEach(function (a) { a.pause(); }); fileAudio = [];
    if (ctx) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      setTimeout(function () { if (!on) ctx.suspend(); }, 1000);
    }
  }

  function syncUi() {
    btn.textContent = on ? "Sound on" : "Sound off";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? "Turn off forest sound" : "Turn on forest sound");
    btn.classList.toggle("active", on);
    btn.classList.toggle("sound-hint", !on);
    if (!callout) return;
    callout.setAttribute("aria-pressed", on ? "true" : "false");
    callout.classList.toggle("is-on", on);
    callout.classList.remove("is-settled");
    if (calloutTitle) calloutTitle.textContent = on ? "Sound On" : "Turn on Sound";
    if (calloutSub) calloutSub.textContent = on ? "The Schwarzwald is awake" : "Step into the Schwarzwald";
    callout.setAttribute("aria-label", on
      ? "Sound On — turn forest sound off"
      : "Turn on Sound — Step into the Schwarzwald");
    clearTimeout(settleTimer);
    if (on) {
      settleTimer = setTimeout(function () {
        if (!on || !callout) return;
        callout.classList.add("is-settled");
        if (calloutTitle) calloutTitle.textContent = "Sound On";
        callout.setAttribute("aria-label", "Sound On — turn forest sound off");
      }, 2800);
    }
  }

  function toggle() {
    if (on) stop(); else start();
    syncUi();
  }

  btn.addEventListener("click", toggle);
  if (callout) callout.addEventListener("click", toggle);
  syncUi();
})();
