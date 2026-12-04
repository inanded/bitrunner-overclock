// LEVEL 1: SWITCHES & WAVES — 4 High-Craft Interactive Visual Lessons
// Part 1: Analogue vs Digital Light Lab (Hands-on continuous dimmer vs discrete 0/1 switch)
// Part 2: Sound Wave Sampling Lab (Click probes along a wave to record exact 3-bit binary samples + concept check)
// Part 3: Volumetric Holo-Scanner (Custom vector hardware art: classify 6 real-world Analogue vs Digital devices)
// Part 4: Bits, Bytes & Visual Binary Dot Cards (Doubling ×2 rule + CS-Unplugged Dot-Card switch builder)

const District1 = (() => {
  let root = null;
  let rafId = null;
  let score = 0, streak = 0, correctCount = 0, totalCount = 0;
  let part = 0; // 0..3

  // Part 1: Light Lab state
  let dimmerVal = 15.0; // 0..100 continuous
  let switchVal = 0;    // 0 or 1 discrete
  let didDimmer = false, didSwitchOn = false, didSwitchOff = false;
  let anaHistory = new Array(80).fill(0.15);
  let digHistory = new Array(80).fill(0);

  // Part 2: Sound Sampling Lab state
  const PROBE_XS = [0.16, 0.33, 0.50, 0.67, 0.84];
  const WAVE_FN = (u) => 0.5 + 0.36 * Math.sin(u * Math.PI * 2.1 - 0.3) + 0.11 * Math.cos(u * Math.PI * 4.2);
  let sampled = [null, null, null, null, null]; // stores { level: 0..7, bin: '101' }
  let sampleQuizAnswered = false;

  // Part 3: Volumetric Holo-Scanner items
  const SCAN_ITEMS = [
    { id: 'vinyl',   name: 'Vinyl Record',          answer: 'analogue', why: 'The groove depth varies smoothly and continuously along the spiral—infinite tiny positions.' },
    { id: 'mp3',     name: 'MP3 Audio File',        answer: 'digital',  why: 'Stored in computer memory as discrete binary numbers (0s and 1s).' },
    { id: 'dimmer',  name: 'Rotary Dimmer Dial',    answer: 'analogue', why: 'Turning the knob changes brightness smoothly across endless in-between values.' },
    { id: 'switch',  name: 'ON / OFF Light Switch', answer: 'digital',  why: 'Only two exact discrete states exist: OFF (0) or ON (1)—just like a binary bit!' },
    { id: 'mercury', name: 'Mercury Thermometer',   answer: 'analogue', why: 'The liquid rises smoothly and continuously up the glass tube without jumping in steps.' },
    { id: 'clock',   name: 'Digital LED Watch',     answer: 'digital',  why: 'Displays exact discrete digits that jump cleanly from one number to the next.' },
  ];
  let scanIdx = 0;
  let scanAngle = 0;

  // Part 4: Bits, Bytes & Visual Binary Dot Cards
  const COLS = [128, 64, 32, 16, 8, 4, 2, 1];
  const BLANK_ORDER = [3, 1, 0]; // 16, 64, 128
  let blankStep = 0;
  const DOT_TASKS = [
    { len: 4, target: 5,   label: '4-Bit Nibble (half a byte)', tip: 'Count the dots! Turn ON the 4-dot card and the 1-dot card (4 + 1 = 5).' },
    { len: 4, target: 11,  label: '4-Bit Nibble (0–15)',        tip: 'Start with the biggest card that fits inside 11: turn ON 8, then 2, then 1!' },
    { len: 8, target: 130, label: '8-Bit Byte (8 bits = 1 byte)', tip: 'Eight switches make ONE full byte! Turn ON 128 and 2 to make 130.' },
  ];
  let dotIdx = -1; // -1 = doubling columns phase, 0..2 = switch builds
  let bits = [];

  function start(container) {
    root = container;
    SoundFX.setMood('puzzle');
    score = 0; streak = 0; correctCount = 0; totalCount = 0;
    part = 0;
    dimmerVal = 15.0; switchVal = 0; didDimmer = false; didSwitchOn = false; didSwitchOff = false;
    anaHistory = new Array(80).fill(0.15); digHistory = new Array(80).fill(0);
    sampled = [null, null, null, null, null]; sampleQuizAnswered = false;
    scanIdx = 0; scanAngle = 0;
    blankStep = 0; dotIdx = -1; bits = [];
    renderPart();
  }

  function stop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function updateMetrics() {
    UI.setMetrics([
      { label: 'Lesson Part', val: `${part + 1} / 4`, color: 'var(--cyan)' },
      { label: 'Streak', val: `x${Math.max(1, streak)}`, color: 'var(--gold)' },
      { label: 'Score', val: score.toLocaleString(), color: 'var(--lime)' },
    ]);
  }

  function renderPart() {
    stop();
    updateMetrics();
    if (part === 0) renderPart1LightLab();
    else if (part === 1) renderPart2SamplingLab();
    else if (part === 2) renderPart3HoloScanner();
    else renderPart4DotCards();
  }

  function learnBanner(title, explanation) {
    return `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px solid var(--border-subtle)">
        <div style="flex:1;min-width:240px">
          <h2 style="margin:0 0 4px;font-size:20px">${title}</h2>
          <p style="margin:0;font-size:14px;color:var(--text-secondary);line-height:1.5">${explanation}</p>
        </div>
        <div class="step-dots" aria-label="Part ${part + 1} of 4">
          ${[0,1,2,3].map(i => `<span class="step-dot ${i < part ? 'done' : (i === part ? 'cur' : '')}"></span>`).join('')}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // PART 1: ANALOGUE vs DIGITAL — SIDE-BY-SIDE INTERACTIVE LIGHT LAB
  // =========================================================================
  function renderPart1LightLab() {
    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:14px;flex:1">
        ${learnBanner(
          'Part 1: Analogue vs. Digital Light Lab',
          '<strong>Analogue</strong> data changes smoothly across <em>any</em> in-between value (like a dimmer). <strong>Digital</strong> data uses exact discrete steps — inside computers, switches are only <strong>0 (OFF)</strong> or <strong>1 (ON)</strong>.'
        )}

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px;align-items:start">
          <!-- LEFT: ANALOGUE CONTINUOUS DIMMER -->
          <div class="modal-band" style="display:flex;flex-direction:column;gap:12px;border-color:rgba(255,59,154,0.45)">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:16px;color:var(--magenta)">Analogue (Continuous)</strong>
              <span id="d1-dim-readout" style="font-family:var(--font-mono);font-size:15px;font-weight:700;color:var(--gold)">15.0%</span>
            </div>
            <canvas id="d1-ana-cv" style="width:100%;height:205px;border-radius:11px;background:#050814;border:1px solid rgba(255,59,154,0.28)"></canvas>
            <div>
              <label for="d1-dim-slider" style="display:flex;justify-content:space-between;font-size:13px;color:var(--text-secondary);margin-bottom:4px">
                <span>Smooth Dimmer Control</span>
                <span>Infinite in-between values</span>
              </label>
              <input id="d1-dim-slider" type="range" min="0" max="100" step="0.1" value="15" style="width:100%;accent-color:#ff3b9a;cursor:pointer" />
            </div>
          </div>

          <!-- RIGHT: DIGITAL DISCRETE ELECTRONIC SWITCH -->
          <div class="modal-band" style="display:flex;flex-direction:column;gap:12px;border-color:rgba(0,232,255,0.45)">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:16px;color:var(--cyan)">Digital (Discrete 0 / 1)</strong>
              <span id="d1-dig-readout" style="font-family:var(--font-mono);font-size:15px;font-weight:700;color:var(--cyan)">0 (OFF)</span>
            </div>
            <canvas id="d1-dig-cv" style="width:100%;height:205px;border-radius:11px;background:#050814;border:1px solid rgba(0,232,255,0.28)"></canvas>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
              <span style="font-size:13px;color:var(--text-secondary)">Only 2 exact states — zero in-between!</span>
              <button type="button" id="d1-dig-toggle" class="btn btn-primary" style="min-width:140px">
                <img id="d1-dig-swimg" src="${window.ASSETS.switch_off}" style="width:24px;height:24px;object-fit:contain" alt="" />
                Flip to 1 (ON)
              </button>
            </div>
          </div>
        </div>

        <div id="d1-p1-footer" class="diag-bar">
          <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:13px">
            <span id="chk-ana" style="color:var(--gold)">1. Drag Analogue dimmer between 35% and 70%</span>
            <span id="chk-dig" style="color:var(--gold)">2. Flip Digital switch ON (1), then OFF (0)</span>
          </div>
          <button type="button" id="d1-p1-next" class="btn btn-lime" disabled>Complete Both Experiments</button>
        </div>
      </div>
    `;

    const slider = document.getElementById('d1-dim-slider');
    const toggleBtn = document.getElementById('d1-dig-toggle');
    const nextBtn = document.getElementById('d1-p1-next');

    const checkDone = () => {
      const aEl = document.getElementById('chk-ana');
      const dEl = document.getElementById('chk-dig');
      if (didDimmer) { aEl.style.color = 'var(--lime)'; aEl.innerHTML = `${Icons.svg('check')} Analogue continuous values tested`; }
      if (didSwitchOn && didSwitchOff) { dEl.style.color = 'var(--lime)'; dEl.innerHTML = `${Icons.svg('check')} Digital OFF (0) &amp; ON (1) tested`; }
      if (didDimmer && didSwitchOn && didSwitchOff) {
        nextBtn.disabled = false;
        nextBtn.innerHTML = `Next: Sound Sampling Lab ${Icons.svg('play')}`;
        document.getElementById('d1-p1-footer').className = 'diag-bar good';
      }
    };

    slider.addEventListener('input', () => {
      SoundFX.unlock();
      dimmerVal = parseFloat(slider.value);
      document.getElementById('d1-dim-readout').textContent = `${dimmerVal.toFixed(1)}%`;
      if (dimmerVal >= 35 && dimmerVal <= 70 && !didDimmer) {
        didDimmer = true; SoundFX.combo(1); checkDone();
      }
    });

    toggleBtn.addEventListener('click', () => {
      SoundFX.unlock();
      switchVal = switchVal ? 0 : 1;
      SoundFX.bitFlip(switchVal === 1, 2);
      document.getElementById('d1-dig-readout').textContent = switchVal ? '1 (ON)' : '0 (OFF)';
      toggleBtn.innerHTML = `<img src="${switchVal ? window.ASSETS.switch_on : window.ASSETS.switch_off}" style="width:24px;height:24px;object-fit:contain" alt="" /> ${switchVal ? 'Flip to 0 (OFF)' : 'Flip to 1 (ON)'}`;
      if (switchVal === 1) didSwitchOn = true;
      if (switchVal === 0 && didSwitchOn) {
        if (!didSwitchOff) SoundFX.combo(2);
        didSwitchOff = true;
      }
      checkDone();
    });

    nextBtn.addEventListener('click', () => {
      score += 200; streak++; correctCount++; totalCount++;
      GameState.recordSkill('fundamentals', true);
      SoundFX.success(); FX.burstEl(nextBtn, '#a3f71b', 28);
      part = 1; renderPart();
    });

    // Live 60fps Studio Bulb + Waveform Canvas Loop for BOTH chambers
    const anaCv = document.getElementById('d1-ana-cv');
    const digCv = document.getElementById('d1-dig-cv');
    const aCtx = anaCv.getContext('2d');
    const dCtx = digCv.getContext('2d');
    let frame = 0;

    function loopLab() {
      rafId = requestAnimationFrame(loopLab);
      frame++;
      if (frame % 2 === 0) {
        anaHistory.push(dimmerVal / 100); anaHistory.shift();
        digHistory.push(switchVal); digHistory.shift();
      }
      drawChamber(anaCv, aCtx, dimmerVal / 100, anaHistory, '#ff3b9a', '#ffad42', false);
      drawChamber(digCv, dCtx, switchVal, digHistory, '#00e8ff', '#00e8ff', true);
    }

    function drawChamber(cv, c, level, hist, waveCol, glowCol, isDigital) {
      const W = cv.clientWidth || 320, H = cv.clientHeight || 150;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      c.clearRect(0, 0, W, H);

      // Left side: Glowing Light Bulb / LED Core
      const bx = 66, by = H / 2;
      if (level > 0.02) {
        const rg = c.createRadialGradient(bx, by, 4, bx, by, 58);
        rg.addColorStop(0, glowCol);
        rg.addColorStop(0.4, isDigital ? `rgba(0,232,255,${level * 0.45})` : `rgba(255,173,66,${level * 0.48})`);
        rg.addColorStop(1, 'rgba(5,8,20,0)');
        c.fillStyle = rg;
        c.beginPath(); c.arc(bx, by, 58, 0, Math.PI * 2); c.fill();
      }

      // Bulb glass shell / LED housing
      c.save();
      c.strokeStyle = level > 0.05 ? glowCol : 'rgba(148,179,224,0.35)';
      c.lineWidth = 2.5;
      c.fillStyle = level > 0.05 ? (isDigital ? `rgba(0,232,255,${0.25 + level * 0.65})` : `rgba(255,195,90,${0.18 + level * 0.78})`) : 'rgba(20,30,56,0.9)';
      if (isDigital) {
        // Hex LED core
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 - Math.PI / 6;
          const px = bx + Math.cos(a) * 28, py = by + Math.sin(a) * 28;
          if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath(); c.fill(); c.stroke();
        c.fillStyle = level ? '#04101f' : '#8ea5cc';
        c.font = '700 22px "JetBrains Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(level), bx, by + 1);
      } else {
        // Warm filament glass bulb
        c.beginPath(); c.arc(bx, by - 6, 26, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#475569'; c.fillRect(bx - 11, by + 18, 22, 13);
        c.strokeStyle = level > 0.1 ? '#fff7d6' : '#64748b'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(bx - 8, by + 12); c.lineTo(bx - 5, by - 8); c.lineTo(bx, by - 2); c.lineTo(bx + 5, by - 8); c.lineTo(bx + 8, by + 12); c.stroke();
      }
      c.restore();

      // Right side: Live scrolling waveform trace
      const gx = 128, gw = W - gx - 14, gy = 18, gh = H - 36;
      c.strokeStyle = 'rgba(148,179,224,0.14)'; c.lineWidth = 1;
      c.strokeRect(gx, gy, gw, gh);
      c.beginPath(); c.moveTo(gx, gy + gh / 2); c.lineTo(gx + gw, gy + gh / 2); c.stroke();

      c.save();
      c.strokeStyle = waveCol; c.lineWidth = 3;
      c.shadowColor = waveCol; c.shadowBlur = 10;
      c.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = gx + (i / (hist.length - 1)) * gw;
        const y = gy + gh - hist[i] * gh;
        if (i === 0) c.moveTo(x, y);
        else {
          if (isDigital) c.lineTo(x, gy + gh - hist[i - 1] * gh); // crisp vertical digital jump!
          c.lineTo(x, y);
        }
      }
      c.stroke();
      c.restore();
    }
    loopLab();
  }

  // =========================================================================
  // PART 2: INTERACTIVE SOUND WAVE SAMPLING LAB (CLICK 5 PROBES → 3-BIT FILE)
  // =========================================================================
  function renderPart2SamplingLab() {
    const doneCount = sampled.filter(Boolean).length;
    const allSampled = doneCount === PROBE_XS.length;

    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:12px;flex:1">
        ${learnBanner(
          'Part 2: Turn an Analogue Sound Wave into Binary',
          'A microphone measures a smooth <strong>analogue</strong> wave at regular moments (<strong>sampling</strong>) and rounds each height to the nearest <strong>binary number</strong> (000 to 111).'
        )}

        <canvas id="d1-samp-cv" style="width:100%;height:225px;border-radius:14px;background:#040814;border:1.5px solid var(--border-subtle);cursor:pointer"></canvas>

        <!-- Saved Digital Binary Tape -->
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center">
          <strong style="font-size:13px;color:var(--text-secondary)">Saved Digital Binary File:</strong>
          ${PROBE_XS.map((_, i) => {
            const s = sampled[i];
            return `
              <button type="button" class="btn btn-sm ${s ? 'btn-primary' : ''}" data-probe="${i}" style="font-family:var(--font-mono);min-width:106px">
                ${s ? `S${i + 1}: ${s.bin} (${s.level})` : `Sample #${i + 1}`}
              </button>
            `;
          }).join('')}
        </div>

        ${allSampled ? `
          <div class="modal-band" style="border-color:var(--cyan)">
            <div style="font-weight:700;font-size:15px;margin-bottom:8px">Quick Check: Why does the cyan digital recording look like stair-steps instead of a smooth curve?</div>
            <div class="choice-grid">
              <button type="button" class="choice-card" data-q="ok">Digital data saves exact discrete binary steps (000–111), not infinite smooth values.</button>
              <button type="button" class="choice-card" data-q="no1">Computers cannot measure quiet sounds at all.</button>
              <button type="button" class="choice-card" data-q="no2">Analogue waves are actually made of squares.</button>
            </div>
            <div id="d1-sq-diag" style="margin-top:8px;font-size:13px;color:var(--text-secondary)">Pick the best explanation to move to Part 3!</div>
          </div>
        ` : `
          <div class="diag-bar">
            <span><strong>Step:</strong> Click each glowing <strong>Sample #1–#5</strong> button (or tap the glowing vertical lines on the wave) to measure the wave height in binary!</span>
            <span style="font-family:var(--font-mono);color:var(--gold)">${doneCount} / 5 sampled</span>
          </div>
        `}
      </div>
    `;

    const triggerProbe = (idx) => {
      if (sampled[idx]) return;
      SoundFX.unlock();
      const raw = WAVE_FN(PROBE_XS[idx]);
      const level = Math.max(0, Math.min(7, Math.round(raw * 7)));
      sampled[idx] = { level, bin: level.toString(2).padStart(3, '0') };
      SoundFX.playNote4Bit(level * 2 + 1, 0.25);
      score += 50;
      updateMetrics();
      renderPart2SamplingLab();
    };

    root.querySelectorAll('[data-probe]').forEach(b => b.addEventListener('click', () => triggerProbe(parseInt(b.dataset.probe, 10))));

    const cv = document.getElementById('d1-samp-cv');
    cv.addEventListener('pointerdown', (e) => {
      const br = cv.getBoundingClientRect();
      const u = (e.clientX - br.left - 78) / Math.max(1, br.width - 96);
      let best = -1, bestD = 0.14;
      PROBE_XS.forEach((px, i) => { const d = Math.abs(u - px); if (d < bestD) { bestD = d; best = i; } });
      if (best >= 0) triggerProbe(best);
    });

    root.querySelectorAll('[data-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        totalCount++;
        const ok = btn.dataset.q === 'ok';
        GameState.recordSkill('fundamentals', ok);
        if (ok) {
          correctCount++; streak++; score += 220;
          SoundFX.success(); FX.burstEl(btn, '#a3f71b', 30); FX.popupEl(btn, '+220 SPOT ON!', '#a3f71b', 22);
          part = 2; setTimeout(renderPart, 650);
        } else {
          streak = 0; SoundFX.softBump(); FX.shake(4);
          const d = document.getElementById('d1-sq-diag');
          d.style.color = 'var(--gold)';
          d.textContent = 'Not quite — look at the Y-axis: each sample snaps to one of the exact discrete binary steps (000 to 111)! Try again.';
        }
      });
    });

    // Draw high-craft interactive sampling oscilloscope
    const c = cv.getContext('2d');
    let t = 0;
    function drawScope() {
      rafId = requestAnimationFrame(drawScope);
      t += 0.05;
      const W = cv.clientWidth || 720, H = cv.clientHeight || 225;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      c.clearRect(0, 0, W, H);

      const padL = 78, padR = 18, padT = 18, padB = 26;
      const gw = W - padL - padR, gh = H - padT - padB;

      // Y-axis discrete binary ruler (000..111)
      c.font = '700 11px "JetBrains Mono", monospace';
      c.textAlign = 'right'; c.textBaseline = 'middle';
      for (let lv = 0; lv <= 7; lv++) {
        const y = padT + gh - (lv / 7) * gh;
        c.strokeStyle = 'rgba(148,179,224,0.14)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(padL, y); c.lineTo(padL + gw, y); c.stroke();
        c.fillStyle = '#8ea5cc';
        c.fillText(`${lv} (${lv.toString(2).padStart(3, '0')})`, padL - 10, y);
      }

      // Smooth Pink Analogue Sound Wave
      c.save();
      c.strokeStyle = '#ff3b9a'; c.lineWidth = 3.5;
      c.shadowColor = '#ff3b9a'; c.shadowBlur = 12;
      c.beginPath();
      for (let i = 0; i <= 140; i++) {
        const u = i / 140;
        const x = padL + u * gw;
        const y = padT + gh - WAVE_FN(u) * gh;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
      c.restore();

      // Reconstructed Digital Stair-Step Curve across all sampled points
      c.save();
      c.strokeStyle = '#00e8ff'; c.lineWidth = 3;
      c.shadowColor = '#00e8ff'; c.shadowBlur = 10;
      c.beginPath();
      let started = false;
      PROBE_XS.forEach((px, i) => {
        const s = sampled[i]; if (!s) return;
        const x1 = padL + (i === 0 ? 0 : (PROBE_XS[i - 1] + px) / 2) * gw;
        const x2 = padL + (i === PROBE_XS.length - 1 ? 1 : (px + PROBE_XS[i + 1]) / 2) * gw;
        const y = padT + gh - (s.level / 7) * gh;
        if (!started) { c.moveTo(x1, y); started = true; } else { c.lineTo(x1, y); }
        c.lineTo(x2, y);
      });
      if (started) c.stroke();
      c.restore();

      // 5 Vertical Interactive Sample Probes
      PROBE_XS.forEach((px, i) => {
        const x = padL + px * gw;
        const s = sampled[i];
        c.save();
        c.strokeStyle = s ? 'rgba(0,232,255,0.45)' : `rgba(255,209,102,${0.45 + 0.3 * Math.sin(t + i)})`;
        c.setLineDash(s ? [] : [5, 5]); c.lineWidth = s ? 2 : 2.5;
        c.beginPath(); c.moveTo(x, padT); c.lineTo(x, padT + gh); c.stroke();
        c.setLineDash([]);

        if (s) {
          const sy = padT + gh - (s.level / 7) * gh;
          c.fillStyle = '#00e8ff'; c.shadowColor = '#00e8ff'; c.shadowBlur = 12;
          c.beginPath(); c.arc(x, sy, 7, 0, Math.PI * 2); c.fill();
          c.shadowBlur = 0; c.fillStyle = '#ffd166'; c.textAlign = 'center';
          c.font = '700 12px "JetBrains Mono", monospace';
          c.fillText(s.bin, x, sy - 16);
        } else {
          c.fillStyle = '#ffd166'; c.textAlign = 'center';
          c.font = '700 11px "Space Grotesk", sans-serif';
          c.fillText(`CLICK #${i + 1}`, x, padT + gh + 14);
        }
        c.restore();
      });
    }
    drawScope();
  }

  // =========================================================================
  // PART 3: HIGH-CRAFT VOLUMETRIC HOLO-SCANNER (REAL-WORLD CLASSIFIER)
  // =========================================================================
  function renderPart3HoloScanner() {
    if (scanIdx >= SCAN_ITEMS.length) {
      part = 3; renderPart(); return;
    }
    const item = SCAN_ITEMS[scanIdx];

    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:12px;flex:1">
        ${learnBanner(
          `Part 3: Real-World Tech Scanner (${scanIdx + 1} of ${SCAN_ITEMS.length})`,
          'Inspect each real-world device in the Holo-Scanner: does it vary <strong>smoothly (Analogue)</strong> or use <strong>exact discrete steps / binary (Digital)</strong>?'
        )}

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:center;flex:1">
          <canvas id="d1-holo-cv" style="width:100%;height:220px;border-radius:14px;background:#040814;border:1.5px solid var(--border-accent)"></canvas>

          <div style="display:flex;flex-direction:column;gap:12px">
            <div>
              <h3 style="margin:0 0 4px;font-size:24px">${item.name}</h3>
              <p style="margin:0;font-size:14px;color:var(--text-secondary)">How does this technology represent information?</p>
            </div>
            <button type="button" id="d1-pick-ana" class="btn btn-magenta" style="padding:14px;font-size:15px;justify-content:space-between">
              <span>Analogue</span>
              <span style="font-size:12px;opacity:0.88">Smooth &amp; Continuous</span>
            </button>
            <button type="button" id="d1-pick-dig" class="btn btn-primary" style="padding:14px;font-size:15px;justify-content:space-between">
              <span>Digital</span>
              <span style="font-size:12px;opacity:0.88">Exact Discrete Steps (0 &amp; 1)</span>
            </button>
            <div id="d1-scan-diag" class="diag-bar"><span>Choose Analogue or Digital to log this device!</span></div>
          </div>
        </div>
      </div>
    `;

    const submit = (pick, btn) => {
      totalCount++;
      const ok = pick === item.answer;
      GameState.recordSkill('fundamentals', ok);
      const diag = document.getElementById('d1-scan-diag');
      if (ok) {
        streak++; correctCount++;
        const pts = 140 + streak * 20;
        score += pts;
        SoundFX.combo(streak);
        FX.burstEl(btn, pick === 'digital' ? '#00e8ff' : '#ff3b9a', 26);
        FX.popupEl(btn, `+${pts}`, '#a3f71b', 22);
        diag.className = 'diag-bar good';
        diag.innerHTML = `<span><strong>Correct!</strong> ${item.why}</span>`;
        document.getElementById('d1-pick-ana').disabled = true;
        document.getElementById('d1-pick-dig').disabled = true;
        updateMetrics();
        setTimeout(() => { scanIdx++; renderPart3HoloScanner(); }, 1050);
      } else {
        streak = 0; SoundFX.softBump(); FX.shake(5);
        diag.className = 'diag-bar hint';
        diag.innerHTML = `<span><strong>Hint:</strong> ${item.why} Try the other button!</span>`;
        updateMetrics();
      }
    };
    document.getElementById('d1-pick-ana').addEventListener('click', (e) => submit('analogue', e.currentTarget));
    document.getElementById('d1-pick-dig').addEventListener('click', (e) => submit('digital', e.currentTarget));

    // High-Craft 60fps Volumetric Holo-Scanner Vector Hardware Renderer
    const cv = document.getElementById('d1-holo-cv');
    const c = cv.getContext('2d');
    function drawScanner() {
      rafId = requestAnimationFrame(drawScanner);
      scanAngle += GameState.get().reducedMotion ? 0.008 : 0.032;
      const W = cv.clientWidth || 360, H = cv.clientHeight || 220;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      c.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2 - 4;

      // Pedestal projector rings & volumetric light cone
      const cone = c.createLinearGradient(cx, H, cx, 20);
      cone.addColorStop(0, 'rgba(0,232,255,0.22)');
      cone.addColorStop(1, 'rgba(0,232,255,0)');
      c.fillStyle = cone;
      c.beginPath(); c.moveTo(cx - 56, H - 14); c.lineTo(cx - 108, 20); c.lineTo(cx + 108, 20); c.lineTo(cx + 56, H - 14); c.fill();

      c.strokeStyle = 'rgba(0,232,255,0.55)'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(cx, H - 20, 68, 12, 0, 0, Math.PI * 2); c.stroke();

      // Custom High-Craft Vector Art for Each Real-World Hardware Device!
      c.save();
      c.translate(cx, cy + (GameState.get().reducedMotion ? 0 : Math.sin(scanAngle * 1.4) * 4));
      if (item.id === 'vinyl') {
        c.fillStyle = '#0f172a'; c.strokeStyle = '#ff3b9a'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(0, 0, 62, 0, Math.PI * 2); c.fill(); c.stroke();
        for (let r = 24; r <= 54; r += 7) {
          c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1.2;
          c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
        }
        c.fillStyle = '#ff3b9a'; c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#040814'; c.beginPath(); c.arc(0, 0, 5, 0, Math.PI * 2); c.fill();
        // Rotating stylus sheen
        c.rotate(scanAngle);
        c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 4;
        c.beginPath(); c.arc(0, 0, 44, -0.4, 0.4); c.stroke();
      } else if (item.id === 'mp3') {
        c.fillStyle = '#132042'; c.strokeStyle = '#00e8ff'; c.lineWidth = 2.5;
        c.fillRect(-48, -42, 96, 84); c.strokeRect(-48, -42, 96, 84);
        // Microchip pins
        c.fillStyle = '#ffd166';
        for (let i = -30; i <= 30; i += 15) {
          c.fillRect(i - 3, -52, 6, 10); c.fillRect(i - 3, 42, 6, 10);
        }
        c.fillStyle = '#00e8ff'; c.font = '700 14px "JetBrains Mono", monospace'; c.textAlign = 'center';
        c.fillText('01011001', 0, -10); c.fillText('11001010', 0, 12);
        c.fillStyle = '#a3f71b'; c.font = '700 12px "Space Grotesk", sans-serif'; c.fillText('MP3 BINARY', 0, 32);
      } else if (item.id === 'dimmer') {
        c.strokeStyle = 'rgba(255,59,154,0.35)'; c.lineWidth = 8;
        c.beginPath(); c.arc(0, 0, 56, Math.PI * 0.75, Math.PI * 2.25); c.stroke();
        c.strokeStyle = '#ff3b9a'; c.lineWidth = 8;
        const aEnd = Math.PI * 0.75 + (0.5 + 0.4 * Math.sin(scanAngle)) * Math.PI * 1.5;
        c.beginPath(); c.arc(0, 0, 56, Math.PI * 0.75, aEnd); c.stroke();
        c.fillStyle = '#1e2b4d'; c.strokeStyle = '#e2e8f0'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(0, 0, 38, 0, Math.PI * 2); c.fill(); c.stroke();
        c.rotate(aEnd);
        c.strokeStyle = '#ffd166'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(10, 0); c.lineTo(32, 0); c.stroke();
      } else if (item.id === 'switch') {
        c.fillStyle = '#14203e'; c.strokeStyle = '#00e8ff'; c.lineWidth = 2.5;
        c.fillRect(-44, -56, 88, 112); c.strokeRect(-44, -56, 88, 112);
        const on = Math.sin(scanAngle * 1.2) > 0;
        c.fillStyle = on ? '#00e8ff' : '#26365e';
        c.fillRect(-26, on ? -38 : 2, 52, 36);
        c.fillStyle = '#fff'; c.font = '700 20px "JetBrains Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('1', 0, -20); c.fillText('0', 0, 20);
      } else if (item.id === 'mercury') {
        c.fillStyle = '#132042'; c.strokeStyle = '#b7c8e6'; c.lineWidth = 2.5;
        c.fillRect(-13, -58, 26, 92); c.strokeRect(-13, -58, 26, 92);
        c.beginPath(); c.arc(0, 42, 22, 0, Math.PI * 2); c.fill(); c.stroke();
        const lv = 0.45 + 0.38 * Math.sin(scanAngle);
        c.fillStyle = '#ff3b9a';
        c.beginPath(); c.arc(0, 42, 16, 0, Math.PI * 2); c.fill();
        c.fillRect(-6, 36 - lv * 82, 12, lv * 82);
      } else {
        // Digital LED Watch
        c.fillStyle = '#14203e'; c.strokeStyle = '#00e8ff'; c.lineWidth = 3;
        c.fillRect(-66, -36, 132, 72); c.strokeRect(-66, -36, 132, 72);
        c.fillStyle = '#040814'; c.fillRect(-56, -24, 112, 48);
        c.fillStyle = '#a3f71b'; c.font = '700 32px "JetBrains Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('08:15', 0, 2);
      }
      c.restore();

      // Animated horizontal laser scanline
      const scanY = 24 + ((scanAngle * 38) % (H - 48));
      c.strokeStyle = 'rgba(0,232,255,0.45)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(24, scanY); c.lineTo(W - 24, scanY); c.stroke();
    }
    drawScanner();
  }

  // =========================================================================
  // PART 4: BITS, BYTES & VISUAL BINARY DOT CARDS (CS UNPLUGGED METHOD!)
  // =========================================================================
  function renderPart4DotCards() {
    if (dotIdx === -1) {
      // Step 4A: Complete the ×2 Doubling Chain
      const tIdx = BLANK_ORDER[blankStep];
      const expected = COLS[tIdx];
      const choices = [expected, expected + 10, expected * 2, Math.max(10, Math.round(expected * 0.75))]
        .filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);

      root.innerHTML = `
        <div class="panel-card" style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center">
          ${learnBanner(
            'Part 4: Bits, Bytes & The Doubling Rule',
            '<strong>1 switch = 1 bit</strong>. <strong>8 bits = 1 byte</strong>. Binary columns always <strong>double (&times;2)</strong> starting from <strong>1</strong> on the right! Complete the missing column:'
          )}
          <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;align-items:center">
            ${COLS.map((val, idx) => {
              const future = BLANK_ORDER.slice(blankStep + 1).includes(idx);
              const isTarg = idx === tIdx;
              return `
                <div style="width:74px;padding:12px 4px;border-radius:12px;text-align:center;font-family:var(--font-mono);font-weight:700;
                  background:${isTarg ? 'rgba(255,209,102,0.2)' : 'rgba(7,11,24,0.92)'};
                  border:2px solid ${isTarg ? 'var(--gold)' : (future ? 'var(--border-subtle)' : 'var(--cyan)')}">
                  <div style="font-size:11px;color:var(--text-muted)">Bit ${7 - idx}</div>
                  <div style="font-size:22px;margin-top:4px;color:${isTarg ? 'var(--gold)' : (future ? 'var(--text-muted)' : 'var(--cyan)')}">
                    ${isTarg ? '?' : (future ? '—' : val)}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="choice-grid" style="max-width:520px;margin:0 auto;width:100%">
            ${choices.map(ch => `<button type="button" class="choice-card" style="font-size:22px;font-family:var(--font-mono);color:var(--cyan)" data-col="${ch}">${ch}</button>`).join('')}
          </div>
          <div id="d1-col-diag" class="diag-bar"><span>Look at the column right next to the gold <strong>?</strong> (${COLS[tIdx + 1]}) and multiply by 2!</span></div>
        </div>
      `;

      root.querySelectorAll('[data-col]').forEach(btn => {
        btn.addEventListener('click', () => {
          const v = parseInt(btn.dataset.col, 10);
          totalCount++;
          const ok = v === expected;
          GameState.recordSkill('fundamentals', ok);
          if (ok) {
            streak++; correctCount++; score += 140;
            SoundFX.combo(streak); FX.burstEl(btn, '#ffd166', 22);
            blankStep++; updateMetrics();
            if (blankStep >= BLANK_ORDER.length) {
              dotIdx = 0; bits = new Array(DOT_TASKS[0].len).fill(0);
              setTimeout(renderPart4DotCards, 450);
            } else renderPart4DotCards();
          } else {
            streak = 0; SoundFX.softBump(); FX.shake(4);
            const d = document.getElementById('d1-col-diag'); d.className = 'diag-bar hint';
            d.innerHTML = `<span><strong>Hint:</strong> Double the column to its right: <strong>${COLS[tIdx + 1]} &times; 2 = ?</strong></span>`;
          }
        });
      });
      return;
    }

    if (dotIdx >= DOT_TASKS.length) {
      App.finishDistrict('d1', score, totalCount > 0 ? correctCount / totalCount : 1);
      return;
    }

    // Step 4B: Interactive Binary Dot Cards (Visual dots on 4-bit cards + Live Running Total!)
    const task = DOT_TASKS[dotIdx];
    const cur = UI.bitsToValue(bits);
    const diff = task.target - cur;
    const pro = GameState.get().proMode;

    const renderDots = (weight) => {
      if (weight > 8) return `<div style="font-family:var(--font-mono);font-size:12px;color:var(--text-muted)">${weight} pts</div>`;
      const dots = Array.from({ length: weight }, () => `<span style="width:7px;height:7px;border-radius:50%;background:currentColor;display:inline-block"></span>`).join('');
      return `<div style="display:grid;grid-template-columns:repeat(${weight <= 2 ? weight : (weight === 4 ? 2 : 4)},7px);gap:3px;min-height:18px;align-content:center;justify-content:center">${dots}</div>`;
    };

    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center;align-items:center">
        <div style="width:100%">
          ${learnBanner(
            `Part 4: Build ${task.target} in Binary (${dotIdx + 1} of ${DOT_TASKS.length})`,
            `<strong>${task.label}:</strong> ${task.tip}`
          )}
        </div>

        <div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center">
          <div class="metric-box" style="min-width:130px;border-color:var(--gold)"><div class="metric-label">Target</div><div class="metric-val" style="font-size:32px;color:var(--gold)">${task.target}</div></div>
          <div class="metric-box" style="min-width:130px;border-color:var(--cyan)"><div class="metric-label">Your Total</div><div class="metric-val" style="font-size:32px">${pro ? '?' : cur}</div></div>
          ${!pro ? `<div class="metric-box" style="min-width:150px;border-color:${diff === 0 ? 'var(--lime)' : (diff < 0 ? 'var(--orange)' : 'var(--border-strong)')}">
            <div class="metric-label">Still Needed</div>
            <div class="metric-val" style="font-size:24px;color:${diff === 0 ? 'var(--lime)' : (diff < 0 ? 'var(--orange)' : 'var(--text-main)')}">${diff === 0 ? 'EXACT!' : (diff > 0 ? `+${diff}` : `${diff}`)}</div>
          </div>` : ''}
        </div>

        <!-- Visual Binary Dot-Card Switches -->
        <div class="bit-board">
          ${bits.map((b, i) => {
            const w = Math.pow(2, bits.length - 1 - i);
            return `
              <button type="button" class="bit-col${b ? ' on' : ''}${bits.length > 4 ? ' compact' : ''}" data-bit="${i}" style="min-width:${bits.length > 4 ? '68px' : '96px'};padding:10px 6px;gap:6px">
                <div class="bit-weight${pro ? ' hidden-hint' : ''}">${pro ? '?' : w}</div>
                <div style="color:${b ? 'var(--cyan)' : 'rgba(148,179,224,0.28)'}">${renderDots(w)}</div>
                <img src="${b ? window.ASSETS.switch_on : window.ASSETS.switch_off}" alt="${b ? 'ON' : 'OFF'}" style="width:${bits.length > 4 ? '38px' : '48px'};height:${bits.length > 4 ? '38px' : '48px'}" />
                <div class="bit-digit">${b}</div>
              </button>
            `;
          }).join('')}
        </div>

        <div id="d1-dot-diag" class="diag-bar ${diff === 0 && !pro ? 'good' : ''}" style="width:100%">
          <span>${pro ? 'Pro Mode active (1.5× pts): Calculate mentally and click Check Answer!' : `Equation: <strong style="font-family:var(--font-mono)">${UI.formatBreakdown(bits)} = ${cur}</strong> (Binary: <strong style="font-family:var(--font-mono);color:var(--cyan)">${bits.join('')}</strong>)`}</span>
          <button type="button" id="d1-dot-check" class="btn ${diff === 0 && !pro ? 'btn-lime' : 'btn-primary'}">Check Answer</button>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-bit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = parseInt(btn.dataset.bit, 10);
        bits[i] = bits[i] ? 0 : 1;
        SoundFX.bitFlip(bits[i] === 1, bits.length - 1 - i);
        renderPart4DotCards();
      });
    });

    document.getElementById('d1-dot-check').addEventListener('click', (e) => {
      totalCount++;
      const ok = cur === task.target;
      GameState.recordSkill(task.len === 4 ? 'bit4' : 'bit8', ok);
      if (ok) {
        streak++; correctCount++;
        const pts = Math.round((240 + streak * 30) * (pro ? 1.5 : 1));
        score += pts;
        SoundFX.success(); FX.burstEl(e.currentTarget, '#a3f71b', 32); FX.popupEl(e.currentTarget, `+${pts}!`, '#a3f71b', 22);
        updateMetrics();
        dotIdx++;
        if (dotIdx < DOT_TASKS.length) bits = new Array(DOT_TASKS[dotIdx].len).fill(0);
        setTimeout(renderPart4DotCards, 650);
      } else {
        streak = 0; SoundFX.softBump(); FX.shake(5);
        const d = document.getElementById('d1-dot-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = `<strong>Almost!</strong> Your cards add up to <strong>${cur}</strong>, target is <strong>${task.target}</strong> (${diff > 0 ? `turn ON +${diff} more` : `turn OFF ${Math.abs(diff)}`})!`;
        updateMetrics();
      }
    });
  }

  function onProModeChanged() { if (part === 3 && dotIdx >= 0) renderPart4DotCards(); }

  return { start, stop, onProModeChanged };
})();

App.registerDistrict('d1', District1);
