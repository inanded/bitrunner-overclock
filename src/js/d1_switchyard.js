// LEVEL 1: SWITCHES & WAVES — 4 Prerequisite-Ordered Year 7 Interactive Lessons
// Part 1: Analogue vs Digital Light Lab (Why computers use 0/1 transistor switches)
// Part 2: Real-World Tech Scanner (6 everyday gadgets with self-paced Next Device button)
// Part 3: Base-10 vs Base-2 & 4-Bit Binary Dot Cards (Doubling ×2 rule + 5, 11, 0, 15)
// Part 4: Sound Wave Sampling Lab (Save 3-bit binary samples + bust the "digital = better" myth)

const District1 = (() => {
  let root = null;
  let rafId = null;
  let keyHandler = null;
  let score = 0, streak = 0, correctCount = 0, totalCount = 0;
  let part = 0; // 0..3

  // Part 1: Light Lab state
  let dimmerVal = 15.0; // 0..100 continuous
  let switchVal = 0;    // 0 or 1 discrete
  let didDimmer = false, didSwitchOn = false, didSwitchOff = false;
  let anaHistory = new Array(80).fill(0.15);
  let digHistory = new Array(80).fill(0);

  // Part 2: Real-World Tech Scanner (no answer giveaways in names or art!)
  const SCAN_ITEMS = [
    { id: 'vinyl',   name: 'Vinyl Record',          answer: 'analogue', why: 'The groove depth changes smoothly along the spiral — endless tiny in-between positions.' },
    { id: 'mp3',     name: 'MP3 Audio Chip',        answer: 'digital',  why: 'Sound is saved in memory as separate fixed numbers made of 0s and 1s.' },
    { id: 'dimmer',  name: 'Light Dimmer Knob',     answer: 'analogue', why: 'Turning the knob changes brightness smoothly across endless in-between levels.' },
    { id: 'switch',  name: 'ON / OFF Light Switch', answer: 'digital',  why: 'Only two exact fixed states exist: OFF (0) or ON (1) — just like a binary bit!' },
    { id: 'mercury', name: 'Mercury Thermometer',   answer: 'analogue', why: 'The liquid rises smoothly up the glass tube without jumping in fixed steps.' },
    { id: 'clock',   name: 'LED Watch',             answer: 'digital',  why: 'The display jumps cleanly from one exact number to the next in fixed steps.' },
  ];
  let scanIdx = 0;
  let scanAngle = 0;
  let scanSolved = false;

  // Part 3: Base-10 vs Base-2 & 4-Bit Visual Binary Dot Cards (includes 0 and 15!)
  const COLS = [128, 64, 32, 16, 8, 4, 2, 1];
  const BLANK_ORDER = [3, 1, 0]; // 16, 64, 128
  let blankStep = 0;
  const DOT_TASKS = [
    { len: 4, target: 5,  guided: true,  label: '4-Bit Nibble (Guided)',       tip: 'Count the dots! Flip the 4-dot card and the 1-dot card ON (4 + 1 = 5).' },
    { len: 4, target: 11, guided: false, label: '4-Bit Nibble (Try Yourself)', tip: 'Start from the biggest dot card on the left that fits inside 11!' },
    { len: 4, target: 0,  guided: false, label: 'Zero Counts Too!',            tip: 'How does a computer store zero using 4 binary switches?' },
    { len: 4, target: 15, guided: false, label: 'Max 4-Bit Nibble (1111)',     tip: 'Build 15 — the biggest number 4 binary switches can hold!' },
  ];
  let dotIdx = -1; // -1 = doubling columns phase, 0..3 = 4-bit dot card builds
  let bits = [];

  // Part 4: Sound Sampling Lab state
  const PROBE_XS = [0.16, 0.33, 0.50, 0.67, 0.84];
  const WAVE_FN = (u) => 0.5 + 0.36 * Math.sin(u * Math.PI * 2.1 - 0.3) + 0.11 * Math.cos(u * Math.PI * 4.2);
  let sampled = [null, null, null, null, null];

  function start(container) {
    root = container;
    SoundFX.setMood('puzzle');
    score = 0; streak = 0; correctCount = 0; totalCount = 0;
    part = 0;
    dimmerVal = 15.0; switchVal = 0; didDimmer = false; didSwitchOn = false; didSwitchOff = false;
    anaHistory = new Array(80).fill(0.15); digHistory = new Array(80).fill(0);
    scanIdx = 0; scanAngle = 0; scanSolved = false;
    blankStep = 0; dotIdx = -1; bits = [];
    sampled = [null, null, null, null, null];
    renderPart();
  }

  function clearKey() {
    if (keyHandler) { window.removeEventListener('keydown', keyHandler); keyHandler = null; }
  }

  function stop() {
    clearKey();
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
    else if (part === 1) renderPart2HoloScanner();
    else if (part === 2) renderPart3DotCards();
    else renderPart4SamplingLab();
  }

  function learnBanner(title, explanation) {
    return `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1px solid var(--border-subtle)">
        <div style="flex:1;min-width:240px">
          <h2 style="margin:0 0 4px;font-size:20px">${title}</h2>
          <p class="learn-strip" style="margin:4px 0 0;padding:8px 12px">${explanation}</p>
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
          '<span><strong>Analogue</strong> signals change smoothly across endless in-between levels. <strong>Digital</strong> signals jump between <strong>discrete</strong> (separate fixed) steps. Computers use digital <strong>0 (OFF)</strong> and <strong>1 (ON)</strong> because billions of tiny switches (transistors) sense two voltage states reliably!</span>'
        )}

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px;align-items:start">
          <div class="modal-band" style="display:flex;flex-direction:column;gap:12px;border-color:rgba(255,59,154,0.45)">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:16px;color:var(--magenta)">Analogue (Smooth &amp; Continuous)</strong>
              <span id="d1-dim-readout" style="font-family:var(--font-mono);font-size:15px;font-weight:700;color:var(--gold)">15.0%</span>
            </div>
            <canvas id="d1-ana-cv" style="width:100%;height:205px;border-radius:11px;background:#050814;border:1px solid rgba(255,59,154,0.28)"></canvas>
            <div>
              <label for="d1-dim-slider" style="display:flex;justify-content:space-between;font-size:13px;color:var(--text-secondary);margin-bottom:4px">
                <span>Smooth Dimmer Slider</span>
                <span>Endless in-between values</span>
              </label>
              <input id="d1-dim-slider" type="range" min="0" max="100" step="0.1" value="15" style="width:100%;accent-color:#ff3b9a;cursor:pointer" />
            </div>
          </div>

          <div class="modal-band" style="display:flex;flex-direction:column;gap:12px;border-color:rgba(0,232,255,0.45)">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:16px;color:var(--cyan)">Digital (Fixed Steps: 0 or 1)</strong>
              <span id="d1-dig-readout" style="font-family:var(--font-mono);font-size:15px;font-weight:700;color:var(--cyan)">0 (OFF)</span>
            </div>
            <canvas id="d1-dig-cv" style="width:100%;height:205px;border-radius:11px;background:#050814;border:1px solid rgba(0,232,255,0.28)"></canvas>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
              <span style="font-size:13px;color:var(--text-secondary)">Only 2 exact states — no half-way!</span>
              <button type="button" id="d1-dig-toggle" class="btn btn-primary" style="min-width:142px">
                <img id="d1-dig-swimg" src="${window.ASSETS.switch_off}" style="width:24px;height:24px;object-fit:contain" alt="" />
                Flip to 1 (ON)
              </button>
            </div>
          </div>
        </div>

        <div id="d1-p1-footer" class="diag-bar">
          <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:13px">
            <span id="chk-ana" style="color:var(--gold)">1. Drag the Analogue dimmer between 35% and 70%</span>
            <span id="chk-dig" style="color:var(--gold)">2. Flip the Digital switch ON (1), then OFF (0)</span>
          </div>
          <button type="button" id="d1-p1-next" class="btn btn-lime" disabled>Complete Both Experiments</button>
        </div>
      </div>
    `;

    const slider = document.getElementById('d1-dim-slider');
    const toggleBtn = document.getElementById('d1-dig-toggle');
    const nextBtn = document.getElementById('d1-p1-next');
    const chkAna = document.getElementById('chk-ana');
    const chkDig = document.getElementById('chk-dig');

    const checkReady = () => {
      if (didDimmer) { chkAna.style.color = 'var(--lime)'; chkAna.textContent = '✓ Analogue dimmer tested (smooth values!)'; }
      if (didSwitchOn && didSwitchOff) { chkDig.style.color = 'var(--lime)'; chkDig.textContent = '✓ Digital switch tested (only 0 or 1!)'; }
      if (didDimmer && didSwitchOn && didSwitchOff) {
        nextBtn.disabled = false;
        nextBtn.textContent = 'Next: Tech Scanner →';
        document.getElementById('d1-p1-footer').className = 'diag-bar good';
      }
    };

    slider.addEventListener('input', () => {
      SoundFX.unlock();
      dimmerVal = parseFloat(slider.value);
      document.getElementById('d1-dim-readout').textContent = `${dimmerVal.toFixed(1)}%`;
      if (dimmerVal >= 35 && dimmerVal <= 70 && !didDimmer) {
        didDimmer = true; SoundFX.combo(1); score += 100; updateMetrics();
      }
      checkReady();
    });

    toggleBtn.addEventListener('click', () => {
      SoundFX.unlock();
      switchVal = switchVal ? 0 : 1;
      SoundFX.bitFlip(switchVal === 1, 3);
      document.getElementById('d1-dig-readout').textContent = switchVal ? '1 (ON)' : '0 (OFF)';
      toggleBtn.innerHTML = `<img src="${switchVal ? window.ASSETS.switch_on : window.ASSETS.switch_off}" style="width:24px;height:24px;object-fit:contain" alt="" /> ${switchVal ? 'Flip to 0 (OFF)' : 'Flip to 1 (ON)'}`;
      if (switchVal === 1) didSwitchOn = true;
      if (switchVal === 0 && didSwitchOn && !didSwitchOff) {
        didSwitchOff = true; SoundFX.combo(2); score += 100; updateMetrics();
      }
      checkReady();
    });

    nextBtn.addEventListener('click', () => {
      SoundFX.success();
      correctCount++; totalCount++; GameState.recordSkill('fundamentals', true);
      part = 1; renderPart();
    });

    const anaCv = document.getElementById('d1-ana-cv');
    const digCv = document.getElementById('d1-dig-cv');
    const anaC = anaCv.getContext('2d');
    const digC = digCv.getContext('2d');
    let frameTick = 0;

    function loopLab() {
      rafId = requestAnimationFrame(loopLab);
      frameTick++;
      if (frameTick % 2 === 0) {
        anaHistory.shift(); anaHistory.push(dimmerVal / 100);
        digHistory.shift(); digHistory.push(switchVal);
      }
      drawLightCanvas(anaCv, anaC, dimmerVal / 100, anaHistory, '#ff3b9a', false);
      drawLightCanvas(digCv, digC, switchVal, digHistory, '#00e8ff', true);
    }

    function drawLightCanvas(cv, c, level, hist, waveCol, isDigital) {
      const W = cv.clientWidth || 340, H = cv.clientHeight || 205;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      c.clearRect(0, 0, W, H);
      const calm = GameState.get().reducedMotion;

      const bx = 64, by = H / 2 - 6;
      const glowR = 24 + level * 42;
      if (level > 0.02) {
        const g = c.createRadialGradient(bx, by, 4, bx, by, glowR);
        g.addColorStop(0, isDigital ? `rgba(0, 232, 255, ${calm ? 0.55 : 0.85})` : `rgba(255, 195, 70, ${level * (calm ? 0.6 : 0.92)})`);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        c.fillStyle = g;
        c.beginPath(); c.arc(bx, by, glowR, 0, Math.PI * 2); c.fill();
      }

      if (isDigital) {
        c.save();
        c.translate(bx, by);
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          if (i === 0) c.moveTo(Math.cos(a) * 26, Math.sin(a) * 26);
          else c.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
        }
        c.closePath();
        c.fillStyle = level ? '#00e8ff' : '#16213d';
        c.strokeStyle = level ? '#ffffff' : '#3a4f7a';
        c.lineWidth = 2.5; c.fill(); c.stroke();
        c.fillStyle = level ? '#041020' : '#7f95be';
        c.font = '700 22px "JetBrains Mono", monospace';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(level ? '1' : '0', 0, 1);
        c.restore();
      } else {
        c.save();
        c.beginPath(); c.arc(bx, by, 24, 0, Math.PI * 2);
        c.fillStyle = `rgba(255, ${Math.round(130 + level * 115)}, ${Math.round(45 + level * 165)}, ${0.18 + level * 0.82})`;
        c.strokeStyle = 'rgba(255, 220, 150, 0.6)'; c.lineWidth = 2; c.fill(); c.stroke();
        c.fillStyle = '#334155'; c.fillRect(bx - 11, by + 23, 22, 13);
        c.fillStyle = '#64748b'; c.fillRect(bx - 9, by + 36, 18, 5);
        c.restore();
      }

      const gx = 128, gw = W - gx - 14, gy = 18, gh = H - 36;
      c.strokeStyle = 'rgba(148,179,224,0.14)'; c.lineWidth = 1;
      c.strokeRect(gx, gy, gw, gh);
      c.beginPath(); c.moveTo(gx, gy + gh / 2); c.lineTo(gx + gw, gy + gh / 2); c.stroke();

      c.save();
      c.strokeStyle = waveCol; c.lineWidth = 3;
      if (!calm) { c.shadowColor = waveCol; c.shadowBlur = 10; }
      c.beginPath();
      for (let i = 0; i < hist.length; i++) {
        const x = gx + (i / (hist.length - 1)) * gw;
        const y = gy + gh - hist[i] * gh;
        if (i === 0) c.moveTo(x, y);
        else {
          if (isDigital) c.lineTo(x, gy + gh - hist[i - 1] * gh);
          c.lineTo(x, y);
        }
      }
      c.stroke();
      c.restore();
    }
    loopLab();
  }

  // =========================================================================
  // PART 2: REAL-WORLD TECH SCANNER (SELF-PACED NEXT BUTTON FOR DYSLEXIA/EAL!)
  // =========================================================================
  function renderPart2HoloScanner() {
    clearKey();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (scanIdx >= SCAN_ITEMS.length) {
      part = 2; renderPart(); return;
    }
    scanSolved = false;
    const item = SCAN_ITEMS[scanIdx];

    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:12px;flex:1">
        ${learnBanner(
          `Part 2: Real-World Tech Scanner (${scanIdx + 1} of ${SCAN_ITEMS.length})`,
          '<span>Inspect each everyday gadget in the scanner: does it change <strong>smoothly (Analogue)</strong> or use <strong>separate fixed steps / 0s and 1s (Digital)</strong>?</span>'
        )}

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;align-items:center;flex:1">
          <canvas id="d1-holo-cv" style="width:100%;height:220px;border-radius:14px;background:#040814;border:1.5px solid var(--border-accent)"></canvas>

          <div style="display:flex;flex-direction:column;gap:12px">
            <div>
              <h3 style="margin:0 0 4px;font-size:24px">${item.name}</h3>
              <p style="margin:0;font-size:14px;color:var(--text-secondary)">How does this device store or show information?</p>
            </div>
            <button type="button" id="d1-pick-ana" class="btn btn-magenta" style="padding:14px;font-size:15px;justify-content:space-between">
              <span>Analogue</span>
              <span style="font-size:12px;opacity:0.92">Smooth &amp; Continuous</span>
            </button>
            <button type="button" id="d1-pick-dig" class="btn btn-primary" style="padding:14px;font-size:15px;justify-content:space-between">
              <span>Digital</span>
              <span style="font-size:12px;opacity:0.92">Separate Fixed Steps (0 &amp; 1)</span>
            </button>
            <div id="d1-scan-diag" class="diag-bar">
              <span>Pick Analogue or Digital to scan this device!</span>
            </div>
          </div>
        </div>
      </div>
    `;

    const advanceScan = () => {
      if (!scanSolved) return;
      SoundFX.click();
      scanIdx++;
      renderPart2HoloScanner();
    };

    keyHandler = (e) => {
      if (scanSolved && e.key === 'Enter' && !document.querySelector('.modal-backdrop.open')) {
        e.preventDefault();
        advanceScan();
      }
    };
    window.addEventListener('keydown', keyHandler);

    const submit = (pick, btn) => {
      if (scanSolved) return;
      totalCount++;
      const ok = pick === item.answer;
      GameState.recordSkill('fundamentals', ok);
      const diag = document.getElementById('d1-scan-diag');
      if (ok) {
        scanSolved = true;
        streak++; correctCount++;
        const pts = Math.round((140 + streak * 20) * (GameState.get().proMode ? 2 : 1));
        score += pts;
        SoundFX.combo(streak);
        FX.burstEl(btn, pick === 'digital' ? '#00e8ff' : '#ff3b9a', 26);
        FX.popupEl(btn, `+${pts}`, '#a3f71b', 22);
        diag.className = 'diag-bar good';
        diag.innerHTML = `
          <span><strong>Spot on!</strong> ${item.why}</span>
          <button type="button" id="d1-scan-next" class="btn btn-lime btn-sm">${scanIdx + 1 < SCAN_ITEMS.length ? 'Next Device [Enter]' : 'Next: Binary Dot Cards →'}</button>
        `;
        document.getElementById('d1-pick-ana').disabled = true;
        document.getElementById('d1-pick-dig').disabled = true;
        const nb = document.getElementById('d1-scan-next');
        nb.addEventListener('click', advanceScan);
        nb.focus();
        updateMetrics();
      } else {
        streak = 0; SoundFX.softBump(); FX.shake(5);
        diag.className = 'diag-bar hint';
        diag.innerHTML = `<span><strong>Hint:</strong> ${item.why} Try the other button!</span>`;
        updateMetrics();
      }
    };
    document.getElementById('d1-pick-ana').addEventListener('click', (e) => submit('analogue', e.currentTarget));
    document.getElementById('d1-pick-dig').addEventListener('click', (e) => submit('digital', e.currentTarget));

    const cv = document.getElementById('d1-holo-cv');
    const c = cv.getContext('2d');
    function drawScanner() {
      rafId = requestAnimationFrame(drawScanner);
      const calm = GameState.get().reducedMotion;
      if (!calm) scanAngle += 0.032;
      const W = cv.clientWidth || 360, H = cv.clientHeight || 220;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      c.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2 - 4;

      const cone = c.createLinearGradient(cx, H, cx, 20);
      cone.addColorStop(0, 'rgba(0,232,255,0.20)');
      cone.addColorStop(1, 'rgba(0,232,255,0)');
      c.fillStyle = cone;
      c.beginPath(); c.moveTo(cx - 56, H - 14); c.lineTo(cx - 108, 20); c.lineTo(cx + 108, 20); c.lineTo(cx + 56, H - 14); c.fill();

      c.strokeStyle = 'rgba(0,232,255,0.55)'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(cx, H - 20, 68, 12, 0, 0, Math.PI * 2); c.stroke();

      c.save();
      c.translate(cx, cy + (calm ? 0 : Math.sin(scanAngle * 1.4) * 4));
      if (item.id === 'vinyl') {
        c.fillStyle = '#0f172a'; c.strokeStyle = '#ff3b9a'; c.lineWidth = 2.5;
        c.beginPath(); c.arc(0, 0, 62, 0, Math.PI * 2); c.fill(); c.stroke();
        for (let r = 24; r <= 54; r += 7) {
          c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1.2;
          c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
        }
        c.fillStyle = '#ff3b9a'; c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#040814'; c.beginPath(); c.arc(0, 0, 5, 0, Math.PI * 2); c.fill();
        c.rotate(scanAngle);
        c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 4;
        c.beginPath(); c.arc(0, 0, 44, -0.4, 0.4); c.stroke();
      } else if (item.id === 'mp3') {
        // Clean microchip with musical note (no answer giveaway word!)
        c.fillStyle = '#132042'; c.strokeStyle = '#00e8ff'; c.lineWidth = 2.5;
        c.fillRect(-48, -42, 96, 84); c.strokeRect(-48, -42, 96, 84);
        c.fillStyle = '#ffd166';
        for (let i = -30; i <= 30; i += 15) {
          c.fillRect(i - 3, -52, 6, 10); c.fillRect(i - 3, 42, 6, 10);
        }
        c.strokeStyle = '#00e8ff'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(-10, 14); c.lineTo(-10, -20); c.lineTo(18, -26); c.lineTo(18, 8); c.stroke();
        c.fillStyle = '#00e8ff';
        c.beginPath(); c.arc(-16, 14, 7, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(12, 8, 7, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#a3f71b'; c.font = '700 13px "Space Grotesk", sans-serif'; c.textAlign = 'center';
        c.fillText('MP3 CHIP', 0, 32);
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
        c.fillStyle = '#ffffff'; c.font = '700 20px "JetBrains Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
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
        c.fillStyle = '#14203e'; c.strokeStyle = '#00e8ff'; c.lineWidth = 3;
        c.fillRect(-66, -36, 132, 72); c.strokeRect(-66, -36, 132, 72);
        c.fillStyle = '#040814'; c.fillRect(-56, -24, 112, 48);
        c.fillStyle = '#a3f71b'; c.font = '700 32px "JetBrains Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('08:15', 0, 2);
      }
      c.restore();

      if (!calm) {
        const scanY = 24 + ((scanAngle * 38) % (H - 48));
        c.strokeStyle = 'rgba(0,232,255,0.45)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(24, scanY); c.lineTo(W - 24, scanY); c.stroke();
      }
    }
    drawScanner();
  }

  // =========================================================================
  // PART 3: BASE-10 vs BASE-2 & 4-BIT VISUAL BINARY DOT CARDS (5, 11, 0, 15)
  // =========================================================================
  function renderPart3DotCards(focusBit = -1) {
    if (dotIdx === -1) {
      const tIdx = BLANK_ORDER[blankStep];
      const expected = COLS[tIdx];
      const choices = [expected, expected + 10, expected * 2, Math.max(10, Math.round(expected * 0.75))]
        .filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);

      root.innerHTML = `
        <div class="panel-card" style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center">
          ${learnBanner(
            'Part 3: Bits, Bytes & The Doubling Rule',
            '<span>Humans count in <strong>Denary (Base-10)</strong> where columns multiply by <strong>&times;10</strong> (1, 10, 100). Computers count in <strong>Binary (Base-2)</strong> where each bit column <strong>doubles (&times;2)</strong> from right to left! <strong>8 bits = 1 byte.</strong></span>'
          )}
          <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;align-items:center">
            ${COLS.map((val, idx) => {
              const future = BLANK_ORDER.slice(blankStep + 1).includes(idx);
              const isTarg = idx === tIdx;
              return `
                <div style="width:74px;padding:12px 4px;border-radius:12px;text-align:center;font-family:var(--font-mono);font-weight:700;
                  background:${isTarg ? 'rgba(255,209,102,0.2)' : 'rgba(7,11,24,0.92)'};
                  border:2px solid ${isTarg ? 'var(--gold)' : (future ? 'var(--border-subtle)' : 'var(--cyan)')}">
                  <div style="font-size:12px;color:var(--text-muted)">Col ${8 - idx}</div>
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
            streak++; correctCount++; score += Math.round(140 * (GameState.get().proMode ? 2 : 1));
            SoundFX.combo(streak); FX.burstEl(btn, '#ffd166', 22);
            blankStep++; updateMetrics();
            if (blankStep >= BLANK_ORDER.length) {
              dotIdx = 0; bits = new Array(DOT_TASKS[0].len).fill(0);
              setTimeout(() => renderPart3DotCards(), 420);
            } else renderPart3DotCards();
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
      part = 3; renderPart(); return;
    }

    const task = DOT_TASKS[dotIdx];
    const cur = UI.bitsToValue(bits);
    const diff = task.target - cur;
    const pro = GameState.get().proMode;

    const renderDots = (weight) => {
      const dots = Array.from({ length: weight }, () => `<span style="width:7px;height:7px;border-radius:50%;background:currentColor;display:inline-block"></span>`).join('');
      return `<div style="display:grid;grid-template-columns:repeat(${weight <= 2 ? weight : (weight === 4 ? 2 : 4)},7px);gap:3px;min-height:18px;align-content:center;justify-content:center">${dots}</div>`;
    };

    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center;align-items:center">
        <div style="width:100%">
          ${learnBanner(
            `Part 3: Build ${task.target} with Dot Cards (${dotIdx + 1} of ${DOT_TASKS.length})`,
            `<span><strong>${task.label}:</strong> ${task.tip}</span>`
          )}
        </div>

        <div class="math-hud" style="width:100%">
          <div class="math-chip target">
            <div class="math-chip-lbl">Target Denary</div>
            <div class="math-chip-val">${task.target}</div>
          </div>
          <div class="math-chip current">
            <div class="math-chip-lbl">Your Total</div>
            <div class="math-chip-val">${pro ? '?' : cur}</div>
          </div>
          ${!pro ? `
            <div class="math-chip ${diff === 0 ? 'need-exact' : (diff < 0 ? 'need-over' : 'need-under')}">
              <div class="math-chip-lbl">Still Needed</div>
              <div class="math-chip-val">${diff === 0 ? 'EXACT!' : (diff > 0 ? `+${diff} more` : `Over by ${Math.abs(diff)}`)}</div>
            </div>
          ` : ''}
        </div>

        <div class="bit-board">
          ${bits.map((b, i) => {
            const w = Math.pow(2, bits.length - 1 - i);
            return `
              <button type="button" class="bit-col${b ? ' on' : ''}" data-bit="${i}" aria-pressed="${b ? 'true' : 'false'}" style="min-width:98px;padding:10px 6px;gap:6px">
                <div class="bit-weight${pro ? ' hidden-hint' : ''}">${pro ? '?' : w}</div>
                <div style="color:${b ? 'var(--cyan)' : 'rgba(148,179,224,0.32)'}">${renderDots(w)}</div>
                <img src="${b ? window.ASSETS.switch_on : window.ASSETS.switch_off}" alt="" style="width:48px;height:48px" />
                <div class="bit-digit">${b}</div>
              </button>
            `;
          }).join('')}
        </div>

        <div id="d1-dot-diag" class="diag-bar" style="width:100%">
          <span>${pro ? 'PRO 2× Mode: Calculate mentally and click Check Answer!' : `Equation: <strong style="font-family:var(--font-mono)">${UI.formatBreakdown(bits)} = ${cur}</strong> (Binary: <strong style="font-family:var(--font-mono);color:var(--cyan)">${bits.join('')}</strong>)`}</span>
          <button type="button" id="d1-dot-check" class="btn btn-primary">Check Answer</button>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-bit]').forEach(btn => {
      const idx = parseInt(btn.dataset.bit, 10);
      if (idx === focusBit) requestAnimationFrame(() => btn.focus());
      btn.addEventListener('click', () => {
        bits[idx] = bits[idx] ? 0 : 1;
        SoundFX.bitFlip(bits[idx] === 1, bits.length - 1 - idx);
        renderPart3DotCards(idx);
      });
    });

    document.getElementById('d1-dot-check').addEventListener('click', (e) => {
      totalCount++;
      const ok = cur === task.target;
      GameState.recordSkill('bit4', ok);
      if (ok) {
        streak++; correctCount++;
        const pts = Math.round((220 + streak * 30) * (pro ? 2 : 1));
        score += pts;
        SoundFX.success(); FX.burstEl(e.currentTarget, '#a3f71b', 32); FX.popupEl(e.currentTarget, `+${pts}!`, '#a3f71b', 22);
        updateMetrics();
        dotIdx++;
        if (dotIdx < DOT_TASKS.length) {
          bits = new Array(DOT_TASKS[dotIdx].len).fill(0);
          // For Target 0, start with 1 bit ON so the student actively flips it OFF to build 0000!
          if (DOT_TASKS[dotIdx].target === 0) bits = [0, 1, 0, 1];
        }
        setTimeout(() => renderPart3DotCards(), 600);
      } else {
        streak = 0; SoundFX.softBump(); FX.shake(5);
        const d = document.getElementById('d1-dot-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = `<strong>Almost!</strong> Your cards add up to <strong>${cur}</strong>, target is <strong>${task.target}</strong> (${diff > 0 ? `turn ON +${diff} more` : `turn OFF ${Math.abs(diff)}`})!`;
        updateMetrics();
      }
    });
  }

  // =========================================================================
  // PART 4: SOUND WAVE SAMPLING LAB (NOW STUDENTS ALREADY KNOW 3-BIT BINARY!)
  // =========================================================================
  function renderPart4SamplingLab() {
    const doneCount = sampled.filter(Boolean).length;
    const allSampled = doneCount === PROBE_XS.length;

    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:12px;flex:1">
        ${learnBanner(
          'Part 4: Turn an Analogue Sound Wave into Binary',
          '<span>Now use your new binary skills! A microphone measures a smooth <strong>analogue</strong> wave at regular moments (<strong>sampling</strong>) and saves each height as a <strong>3-bit binary number</strong> (from <strong>000 = 0</strong> up to <strong>111 = 7</strong>).</span>'
        )}

        <canvas id="d1-samp-cv" style="width:100%;height:220px;border-radius:14px;background:#040814;border:1.5px solid var(--border-subtle);cursor:pointer"></canvas>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center">
          <strong style="font-size:13px;color:var(--text-secondary)">Saved Digital Binary File:</strong>
          ${PROBE_XS.map((_, i) => {
            const s = sampled[i];
            return `
              <button type="button" class="btn btn-sm ${s ? 'btn-primary' : ''}" data-probe="${i}" style="font-family:var(--font-mono);min-width:108px">
                ${s ? `S${i + 1}: ${s.bin} (${s.level})` : `Sample #${i + 1}`}
              </button>
            `;
          }).join('')}
        </div>

        ${allSampled ? `
          <div class="modal-band" style="border-color:var(--cyan)">
            <div style="font-weight:700;font-size:15px;margin-bottom:8px">Final Check: Why does the cyan digital recording look like stair-steps instead of a smooth pink curve?</div>
            <div class="choice-grid">
              <button type="button" class="choice-card" data-q="ok">Digital sound snaps each sample onto separate fixed binary steps (000–111), not smooth curves.</button>
              <button type="button" class="choice-card" data-q="no1">Digital recordings always have more detail than the original analogue wave.</button>
              <button type="button" class="choice-card" data-q="no2">Microphones can only hear loud sounds, never quiet ones.</button>
            </div>
            <div id="d1-sq-diag" style="margin-top:8px;font-size:13px;color:var(--text-secondary)">Pick the best explanation to complete Level 1!</div>
          </div>
        ` : `
          <div class="diag-bar">
            <span><strong>Step:</strong> Click each <strong>Sample #1–#5</strong> button (or tap the vertical lines on the wave) to measure the wave height in 3-bit binary!</span>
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
      renderPart4SamplingLab();
    };

    root.querySelectorAll('[data-probe]').forEach(b => b.addEventListener('click', () => triggerProbe(parseInt(b.dataset.probe, 10))));

    const cv = document.getElementById('d1-samp-cv');
    cv.addEventListener('pointerdown', (e) => {
      const br = cv.getBoundingClientRect();
      const u = (e.clientX - br.left - 82) / Math.max(1, br.width - 100);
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
          correctCount++; streak++; score += Math.round(220 * (GameState.get().proMode ? 2 : 1));
          SoundFX.success(); FX.burstEl(btn, '#a3f71b', 30); FX.popupEl(btn, '+220 SPOT ON!', '#a3f71b', 22);
          stop();
          setTimeout(() => App.finishDistrict('d1', score, totalCount > 0 ? correctCount / totalCount : 1), 620);
        } else {
          streak = 0; SoundFX.softBump(); FX.shake(4);
          const d = document.getElementById('d1-sq-diag');
          d.style.color = 'var(--gold)';
          d.textContent = btn.dataset.q === 'no1'
            ? 'Careful! Digital is NOT automatically more detailed — rounding onto fixed steps actually loses the tiny smooth curves in between. Try again!'
            : 'Not quite — look at the numbers on the left: digital sound jumps in separate fixed binary steps (000 to 111). Try again!';
        }
      });
    });

    const c = cv.getContext('2d');
    let t = 0;
    function drawScope() {
      rafId = requestAnimationFrame(drawScope);
      const calm = GameState.get().reducedMotion;
      if (!calm) t += 0.05;
      const W = cv.clientWidth || 720, H = cv.clientHeight || 220;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      c.clearRect(0, 0, W, H);

      const padL = 82, padR = 18, padT = 18, padB = 26;
      const gw = W - padL - padR, gh = H - padT - padB;

      c.font = '700 12px "JetBrains Mono", monospace';
      c.textAlign = 'right'; c.textBaseline = 'middle';
      for (let lv = 0; lv <= 7; lv++) {
        const y = padT + gh - (lv / 7) * gh;
        c.strokeStyle = 'rgba(148,179,224,0.14)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(padL, y); c.lineTo(padL + gw, y); c.stroke();
        c.fillStyle = '#9db2d9';
        c.fillText(`${lv} (${lv.toString(2).padStart(3, '0')})`, padL - 10, y);
      }

      c.save();
      c.strokeStyle = '#ff3b9a'; c.lineWidth = 3.5;
      if (!calm) { c.shadowColor = '#ff3b9a'; c.shadowBlur = 12; }
      c.beginPath();
      for (let i = 0; i <= 140; i++) {
        const u = i / 140;
        const x = padL + u * gw;
        const y = padT + gh - WAVE_FN(u) * gh;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
      c.restore();

      c.save();
      c.strokeStyle = '#00e8ff'; c.lineWidth = 3;
      if (!calm) { c.shadowColor = '#00e8ff'; c.shadowBlur = 10; }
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

      PROBE_XS.forEach((px, i) => {
        const x = padL + px * gw;
        const s = sampled[i];
        c.save();
        c.strokeStyle = s ? 'rgba(0,232,255,0.45)' : `rgba(255,209,102,${0.55 + (calm ? 0 : 0.25 * Math.sin(t + i))})`;
        c.setLineDash(s ? [] : [5, 5]); c.lineWidth = s ? 2 : 2.5;
        c.beginPath(); c.moveTo(x, padT); c.lineTo(x, padT + gh); c.stroke();
        c.setLineDash([]);

        if (s) {
          const sy = padT + gh - (s.level / 7) * gh;
          c.fillStyle = '#00e8ff';
          if (!calm) { c.shadowColor = '#00e8ff'; c.shadowBlur = 12; }
          c.beginPath(); c.arc(x, sy, 7, 0, Math.PI * 2); c.fill();
          c.shadowBlur = 0; c.fillStyle = '#ffd166'; c.textAlign = 'center';
          c.font = '700 12px "JetBrains Mono", monospace';
          c.fillText(s.bin, x, sy - 16);
        } else {
          c.fillStyle = '#ffd166'; c.textAlign = 'center';
          c.font = '700 12px "Space Grotesk", sans-serif';
          c.fillText(`CLICK #${i + 1}`, x, padT + gh + 14);
        }
        c.restore();
      });
    }
    drawScope();
  }

  function onProModeChanged() { if (part === 2 && dotIdx >= 0) renderPart3DotCards(); }

  return { start, stop, onProModeChanged };
})();

App.registerDistrict('d1', District1);
