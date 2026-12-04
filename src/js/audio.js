// BITRUNNER 3D — Dynamic Multi-Layer Web Audio Synthwave, Foley & Captioned Voiceover Engine
// 100% offline zero-dependency Web Audio API + bundled ElevenLabs MP3 clips with live captions.

const SoundFX = (() => {
  let ctx = null;
  let muted = false;
  let musicOn = true;
  let masterGain = null;
  let sfxGain = null;
  let musicGain = null;
  let musicTimer = null;
  let musicStep = 0;
  let currentMood = 'hub'; // 'hub' | 'action' | 'puzzle' | 'boss'
  let captionTimer = null;

  const VOICE_CAPTIONS = {
    welcome:        'Welcome to Bitrunner! Click Level 1, or explore the islands to collect binary fact shards.',
    d1_intro:       'Level 1: Switches and Waves! Spot analogue and digital signals, then build numbers with binary switches.',
    d2_intro:       'Level 2: Four-Bit Hover Dash! Convert four-bit binary to smash straight through every gate.',
    d3_intro:       'Level 3: Eight-Bit Byte Blast! Take your time building eight-bit numbers and collect bonus power cards.',
    d4_intro:       'Level 4: Eight-Bit Signal Defense! Lock onto glitched packets and fix their binary bytes before they hit your server.',
    d5_intro:       'Level 5: Pixels, Colours, Text and Sound! Discover how binary builds everything on your screen.',
    d6_intro:       'Level 6: The Gigacore! Eight bits only reach 255 — time to unlock ten, twelve, and sixteen bits!',
    overdrive:      'Brilliant streak! Overdrive!',
    district_clear: 'Level complete! Brilliant binary work!',
    rank_up:        'Rank up! You just unlocked a new badge!',
    overflow:       'Eight-bit overflow! Time to add extra bits!',
    gigacore_win:   'You did it! You mastered sixteen-bit binary and powered up every island!',
  };

  const SCALE_16 = [
    220.00, 246.94, 261.63, 293.66, 329.63, 349.23, 392.00, 440.00,
    493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 1046.50
  ];
  const PENTA = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];

  const MOODS = {
    hub: {
      ms: 265, drums: false,
      bass: [110, 110, 130.81, 130.81, 146.83, 146.83, 164.81, 130.81],
      arp:  [440, 523.25, 659.25, 523.25, 587.33, 659.25, 783.99, 659.25]
    },
    puzzle: {
      ms: 245, drums: true,
      bass: [98, 98, 110, 110, 130.81, 130.81, 146.83, 130.81],
      arp:  [392, 493.88, 587.33, 493.88, 523.25, 659.25, 783.99, 587.33]
    },
    action: {
      ms: 195, drums: true,
      bass: [110, 110, 110, 130.81, 146.83, 146.83, 164.81, 146.83],
      arp:  [440, 659.25, 880, 659.25, 587.33, 783.99, 1046.5, 783.99]
    },
    boss: {
      ms: 180, drums: true,
      bass: [82.41, 82.41, 98.00, 110.00, 82.41, 82.41, 123.47, 110.00],
      arp:  [329.63, 493.88, 659.25, 783.99, 659.25, 493.88, 783.99, 987.77]
    }
  };

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.68;
      masterGain.connect(ctx.destination);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.85;
      sfxGain.connect(masterGain);

      musicGain = ctx.createGain();
      musicGain.gain.value = musicOn ? 0.13 : 0;
      musicGain.connect(masterGain);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }

  let activeVoice = null;

  function showCaption(text) {
    const el = document.getElementById('voice-caption');
    if (!el || !text) return;
    el.textContent = text;
    el.classList.add('show');
    if (captionTimer) clearTimeout(captionTimer);
    captionTimer = setTimeout(() => { el.classList.remove('show'); }, 4400);
  }

  function hideCaption() {
    const el = document.getElementById('voice-caption');
    if (el) el.classList.remove('show');
    if (captionTimer) { clearTimeout(captionTimer); captionTimer = null; }
  }

  function setMuted(val) {
    muted = !!val;
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(muted ? 0 : 0.68, ctx.currentTime, 0.02);
    if (muted && activeVoice) {
      try { activeVoice.pause(); activeVoice.currentTime = 0; } catch {}
      activeVoice = null;
    }
  }
  function isMuted() { return muted; }

  function setMusic(val) {
    musicOn = !!val;
    if (musicGain && ctx) musicGain.gain.setTargetAtTime(musicOn ? 0.13 : 0, ctx.currentTime, 0.08);
    if (musicOn && ctx) restartSequencer();
  }
  function isMusicOn() { return musicOn; }

  function setMood(mood) {
    if (!MOODS[mood] || currentMood === mood) return;
    currentMood = mood;
    if (musicTimer) restartSequencer();
  }

  function tone(freq, dur, type = 'triangle', vol = 0.22, delay = 0, slideTo = null, dest = null, filterHz = null) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (filterHz) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(filterHz, t0);
      osc.connect(f); f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(dest || sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur = 0.04, vol = 0.12, highpass = 1400, delay = 0, dest = null) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(16, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(dest || sfxGain);
    src.start(t0);
  }

  function restartSequencer() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    const m = MOODS[currentMood] || MOODS.hub;
    musicTimer = setInterval(() => {
      if (muted || !musicOn || !ctx || ctx.state !== 'running') return;
      const step = musicStep++;
      const b = m.bass[step % m.bass.length];
      const a = m.arp[step % m.arp.length];

      tone(b, (m.ms / 1000) * 0.85, 'sawtooth', 0.22, 0, null, musicGain, 520);
      if (step % 2 === 0 || currentMood === 'action' || currentMood === 'boss') {
        tone(a, (m.ms / 1000) * 0.72, 'triangle', 0.12, 0.01, null, musicGain, 2400);
      }
      if (m.drums && !(window.GameState && GameState.get().reducedMotion)) {
        if (step % 4 === 0) tone(135, 0.11, 'sine', 0.36, 0, 40, musicGain);
        if (step % 4 === 2) noiseBurst(0.06, 0.13, 1600, 0, musicGain);
        if (step % 2 === 1) noiseBurst(0.025, 0.05, 6500, 0, musicGain);
      }
    }, m.ms);
  }

  function playClip(key, vol = 0.80) {
    if (muted || !window.VOICE_CLIPS || !window.VOICE_CLIPS[key]) return null;
    try {
      const a = new Audio(window.VOICE_CLIPS[key]);
      a.volume = vol;
      a.play().catch(() => {});
      return a;
    } catch { return null; }
  }

  function playVoice(key) {
    // Always display accessible caption even if muted (supports Deaf/HoH & EAL pupils!)
    if (VOICE_CAPTIONS[key]) showCaption(VOICE_CAPTIONS[key]);
    if (muted || !window.VOICE_CLIPS || !window.VOICE_CLIPS[key]) return;
    if (activeVoice) {
      try { activeVoice.pause(); activeVoice.currentTime = 0; } catch {}
      activeVoice = null;
    }
    try {
      const a = new Audio(window.VOICE_CLIPS[key]);
      a.volume = 0.90;
      activeVoice = a;
      if (musicGain && ctx && musicOn) {
        musicGain.gain.setTargetAtTime(0.04, ctx.currentTime, 0.06);
      }
      const restore = () => {
        if (activeVoice === a) activeVoice = null;
        if (musicGain && ctx && musicOn) {
          musicGain.gain.setTargetAtTime(0.13, ctx.currentTime, 0.14);
        }
      };
      a.addEventListener('ended', restore, { once: true });
      a.addEventListener('error', restore, { once: true });
      a.play().catch(restore);
    } catch {}
  }

  function click() {
    tone(660, 0.05, 'triangle', 0.14, 0, 820);
    noiseBurst(0.018, 0.06, 2600);
  }

  function bitFlip(isOn, bitPos = 0) {
    const idx = Math.max(0, Math.min(PENTA.length - 1, 9 - Math.min(bitPos, 9)));
    const base = PENTA[idx];
    noiseBurst(0.025, 0.09, isOn ? 2200 : 1000);
    if (isOn) {
      tone(base, 0.12, 'triangle', 0.22, 0, base * 1.12);
      tone(base * 2, 0.08, 'sine', 0.09, 0.015);
    } else {
      tone(base * 0.72, 0.09, 'sine', 0.14, 0, base * 0.56);
    }
  }

  function jumpPad() {
    if (playClip('sfx_jump_pad', 0.72)) return;
    tone(220, 0.28, 'sine', 0.24, 0, 880);
    tone(330, 0.24, 'triangle', 0.16, 0.04, 1320);
    noiseBurst(0.14, 0.08, 1200);
  }

  function gateSmash(streak = 1) {
    playClip('sfx_gate_smash', 0.68);
    tone(140, 0.14, 'sine', 0.26, 0, 48);
    combo(streak);
    if (streak === 4) setTimeout(() => playVoice('overdrive'), 160);
  }

  function combo(streak = 1) {
    const idx = Math.min(PENTA.length - 1, Math.max(0, streak - 1));
    const f = PENTA[idx];
    tone(f, 0.18, 'triangle', 0.24, 0);
    tone(f * 1.5, 0.22, 'sine', 0.16, 0.05);
    if (streak >= 3) tone(f * 2, 0.24, 'triangle', 0.15, 0.10);
  }

  function multTick(step = 0) {
    const f = 360 * Math.pow(1.10, Math.min(step, 16));
    tone(f, 0.09, 'square', 0.11, 0, f * 1.07, null, 2800);
    tone(f * 1.5, 0.12, 'triangle', 0.18, 0.01);
  }

  function success() {
    [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => tone(f, 0.26, 'triangle', 0.20, i * 0.055));
  }

  function softBump() {
    tone(175, 0.14, 'triangle', 0.22, 0, 108);
    tone(125, 0.15, 'sine', 0.14, 0.04, 90);
  }

  function patchBeam() {
    tone(980, 0.12, 'sawtooth', 0.11, 0, 340, null, 2400);
    tone(1320, 0.15, 'triangle', 0.18, 0.02, 1760);
  }

  function shardPickup() {
    tone(783.99, 0.12, 'sine', 0.18, 0);
    tone(1046.50, 0.16, 'triangle', 0.20, 0.05);
    tone(1567.98, 0.26, 'sine', 0.15, 0.11);
  }

  function rankUp(playVoiceLine = true) {
    [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50].forEach((f, i) =>
      tone(f, 0.45, 'triangle', 0.19, i * 0.06)
    );
    if (playVoiceLine) playVoice('rank_up');
  }

  // Decoupled SFX from 'overflow' voice line so Hub unlocks & 12/16-bit upgrades don't mis-announce 8->10 bit!
  function overflowShift(speakOverflow = false) {
    playClip('sfx_overflow', 0.72);
    tone(110, 0.45, 'sawtooth', 0.14, 0, 440, null, 1800);
    tone(523.25, 0.36, 'sine', 0.18, 0.42);
    if (speakOverflow) setTimeout(() => playVoice('overflow'), 260);
  }

  function playNote4Bit(val, dur = 0.24, delay = 0) {
    const clamped = Math.max(0, Math.min(15, val | 0));
    const freq = SCALE_16[clamped];
    tone(freq, dur, 'triangle', 0.24, delay);
    tone(freq * 2, dur * 0.65, 'sine', 0.08, delay + 0.01);
    return freq;
  }

  function unlock() {
    if (ensure() && musicOn && !musicTimer) restartSequencer();
  }

  function stopVoice() {
    if (activeVoice) {
      try { activeVoice.pause(); activeVoice.currentTime = 0; } catch {}
      activeVoice = null;
    }
    hideCaption();
    if (musicGain && ctx && musicOn) musicGain.gain.setTargetAtTime(0.13, ctx.currentTime, 0.12);
  }

  return {
    unlock, setMuted, isMuted, setMusic, isMusicOn, setMood, playVoice, stopVoice,
    click, bitFlip, jumpPad, gateSmash, combo, multTick, success, softBump,
    patchBeam, shardPickup, rankUp, overflowShift, playNote4Bit
  };
})();
