// DISTRICT 01: THE SWITCHYARD v2.0 — Oscilloscope + 60fps Factory Conveyor Sorter + Live Electron PCB Reactor!

const District1 = (() => {
  let root = null;
  let rafId = null;
  let keyHandler = null;
  let score = 0, streak = 0, correctCount = 0, totalCount = 0;
  let stage = 0; // 0 = Wave Quantizer, 1 = 60fps Conveyor Sorter, 2 = Doubling Columns & Electron PCB

  // Stage 0
  let wavePhase = 0, quantLevels = 0;

  // Stage 1: Conveyor Factory Sorter
  const CRATES = [
    { icon: '🎵', name: 'Vinyl Record',     answer: 'analogue', why: 'Smooth continuous physical groove.' },
    { icon: '🎧', name: 'MP3 Audio File',   answer: 'digital',  why: 'Discrete binary 0s and 1s.' },
    { icon: '💡', name: 'ON/OFF Switch',    answer: 'digital',  why: 'Only two exact states: OFF (0) or ON (1)!' },
    { icon: '🎛️', name: 'Dimmer Dial',      answer: 'analogue', why: 'Brightness varies smoothly across infinite values.' },
    { icon: '🌡️', name: 'Mercury Gauge',    answer: 'analogue', why: 'Liquid rises continuously without steps.' },
    { icon: '⌚', name: 'Digital LED Clock',answer: 'digital',  why: 'Exact discrete digits updated in clean steps.' },
    { icon: '🔊', name: 'Live Sound Wave',  answer: 'analogue', why: 'Air vibrations are smooth continuous waves.' },
    { icon: '💾', name: 'Binary Data File', answer: 'digital',  why: 'Pure discrete bits stored in memory.' },
  ];
  let crateIdx = 0;
  let crateProg = 0; // 0..1 rolling along conveyor to diverter
  let diverterDir = 0; // -1 = Analogue (top), +1 = Digital (bottom)
  let beltOffset = 0;
  let sortedAnims = []; // flying routed crates

  // Stage 2: Doubling columns + Live Electron PCB Switches
  const SWITCH_TASKS = [
    { kind: 'columns', columns: [128, 64, 32, 16, 8, 4, 2, 1] },
    { kind: 'switches', len: 4, target: 5,   title: '4-BIT NIBBLE REACTOR', prompt: 'Flip 3D switches (ON=1, OFF=0) to charge the Nibble Core to 5!' },
    { kind: 'switches', len: 4, target: 10,  title: '4-BIT NIBBLE REACTOR', prompt: 'Route current to output denary 10 using 4 bits!' },
    { kind: 'switches', len: 8, target: 130, title: '8-BIT BYTE REACTOR (1 BYTE = 8 BITS)', prompt: '8 bits = 1 Byte! Charge the plasma reactor to 130 (Hint: 128 + 2)!' },
  ];
  let taskIdx = 0;
  let colBlankOrder = [3, 1, 0]; // 16, 64, 128
  let colBlankStep = 0;
  let switchBits = [];
  let electrons = [];

  function start(container) {
    root = container;
    SoundFX.setMood('puzzle');
    score = 0; streak = 0; correctCount = 0; totalCount = 0;
    stage = 0; quantLevels = 0; crateIdx = 0; crateProg = 0; diverterDir = -1;
    sortedAnims = []; taskIdx = 0; colBlankStep = 0;
    updateMetrics();
    renderStage0();
  }

  function stop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (keyHandler) { window.removeEventListener('keydown', keyHandler); keyHandler = null; }
  }

  function updateMetrics() {
    UI.setMetrics([
      { label: 'Stage', val: `${stage + 1} / 3`, color: 'var(--cyan)' },
      { label: 'Streak', val: `x${Math.max(1, streak)}`, color: 'var(--gold)' },
      { label: 'Score', val: score.toLocaleString(), color: 'var(--lime)' },
    ]);
  }

  // ==================== STAGE 0: LIVE OSCILLOSCOPE ====================
  function renderStage0() {
    stop();
    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:12px;flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <div style="font-size:11px;font-weight:900;color:var(--cyan);letter-spacing:1px">STAGE 1 OF 3 • ANALOGUE VS DIGITAL OSCILLOSCOPE</div>
            <h2 style="margin:2px 0 0;font-size:19px">Quantize the Continuous Wave into Digital Steps</h2>
          </div>
          <span class="mod-chip">Slide right to snap pink Analogue → cyan Digital</span>
        </div>

        <canvas id="d1-wave-cv" style="width:100%;height:230px;border-radius:14px;background:#040814;border:2px solid var(--border-subtle)"></canvas>

        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:10px 14px;border-radius:13px;background:rgba(8,14,32,0.9);border:1.5px solid var(--border-subtle)">
          <div style="flex:1;min-width:210px">
            <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;margin-bottom:5px">
              <span id="d1-mode-lbl" style="color:var(--magenta)">ANALOGUE (Smooth Continuous Wave)</span>
              <span id="d1-step-lbl" style="color:var(--gold)">∞ values</span>
            </div>
            <input id="d1-quant-slider" type="range" min="0" max="3" step="1" value="0" style="width:100%;accent-color:#00f0ff;cursor:pointer" />
            <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-dim);font-weight:800;margin-top:3px">
              <span>Analogue</span><span>2-Bit (4 steps)</span><span>3-Bit (8 steps)</span><span>4-Bit (16 steps)</span>
            </div>
          </div>
          <button id="d1-lock-wave" class="btn btn-primary" disabled>🔒 Slide to 3-Bit or 4-Bit</button>
        </div>

        <div id="d1-wave-diag" class="diag-bar">
          <span>Watch how computers sample a smooth <strong>analogue</strong> curve into exact <strong>discrete digital</strong> binary values!</span>
        </div>
      </div>
    `;

    const slider = document.getElementById('d1-quant-slider');
    const lockBtn = document.getElementById('d1-lock-wave');
    const modeLbl = document.getElementById('d1-mode-lbl');
    const stepLbl = document.getElementById('d1-step-lbl');
    const diag = document.getElementById('d1-wave-diag');
    const levels = [0, 4, 8, 16];
    const names = ['ANALOGUE (Continuous)', 'DIGITAL 2-Bit (00–11)', 'DIGITAL 3-Bit (000–111)', 'DIGITAL 4-Bit (0000–1111)'];

    slider.addEventListener('input', () => {
      SoundFX.unlock();
      const v = parseInt(slider.value, 10);
      quantLevels = levels[v];
      SoundFX.bitFlip(v > 0, v);
      modeLbl.textContent = names[v];
      modeLbl.style.color = v === 0 ? 'var(--magenta)' : 'var(--cyan)';
      stepLbl.textContent = v === 0 ? '∞ continuous' : `${quantLevels} discrete levels`;
      if (v >= 2) {
        lockBtn.disabled = false;
        lockBtn.textContent = '⚡ LOCK SIGNAL (+200)';
        diag.className = 'diag-bar good';
        diag.innerHTML = '<span>✅ Locked! Notice the crisp discrete binary stair-steps matching the continuous pink wave!</span>';
      } else {
        lockBtn.disabled = true;
        lockBtn.textContent = v === 1 ? 'Try 3-Bit or 4-Bit for clearer detail!' : '🔒 Slide to 3-Bit or 4-Bit';
        diag.className = 'diag-bar hint';
      }
    });

    lockBtn.addEventListener('click', () => {
      SoundFX.success(); score += 200; streak++; correctCount++; totalCount++;
      GameState.recordSkill('fundamentals', true);
      FX.burstEl(lockBtn, '#00f0ff', 28);
      stage = 1; updateMetrics();
      renderStage1Conveyor();
    });

    const cv = document.getElementById('d1-wave-cv');
    const c = cv.getContext('2d');
    function drawWave() {
      rafId = requestAnimationFrame(drawWave);
      const W = cv.clientWidth || 700, H = cv.clientHeight || 230;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      wavePhase += GameState.get().reducedMotion ? 0.01 : 0.042;
      c.clearRect(0, 0, W, H);

      // CRT grid
      c.strokeStyle = 'rgba(0, 240, 255, 0.09)'; c.lineWidth = 1;
      const rows = quantLevels > 0 ? quantLevels : 8;
      for (let r = 1; r < rows; r++) { c.beginPath(); c.moveTo(0, (H * r) / rows); c.lineTo(W, (H * r) / rows); c.stroke(); }
      for (let x = 0; x < W; x += 48) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }

      // Analogue curve
      c.save();
      c.strokeStyle = quantLevels > 0 ? 'rgba(255,46,147,0.42)' : '#ff2e93';
      c.lineWidth = quantLevels > 0 ? 2.5 : 4;
      c.shadowColor = '#ff2e93'; c.shadowBlur = quantLevels > 0 ? 4 : 16;
      c.beginPath();
      for (let x = 0; x <= W; x += 3) {
        const norm = 0.5 + 0.36 * Math.sin(x * 0.016 + wavePhase) + 0.08 * Math.sin(x * 0.036 - wavePhase * 0.6);
        const y = H * (1 - norm);
        if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke(); c.restore();

      if (quantLevels > 0) {
        c.save();
        c.strokeStyle = '#00f0ff'; c.lineWidth = 3.5; c.shadowColor = '#00f0ff'; c.shadowBlur = 12;
        const stepW = Math.max(16, Math.round(W / (quantLevels * 3)));
        c.beginPath();
        let prevY = null;
        for (let x = 0; x < W; x += stepW) {
          const norm = 0.5 + 0.36 * Math.sin((x + stepW / 2) * 0.016 + wavePhase) + 0.08 * Math.sin((x + stepW / 2) * 0.036 - wavePhase * 0.6);
          const q = Math.round(norm * (quantLevels - 1)) / (quantLevels - 1);
          const y = H * (1 - q);
          if (prevY === null) c.moveTo(x, y); else { c.lineTo(x, prevY); c.lineTo(x, y); }
          c.lineTo(x + stepW, y);
          prevY = y;
        }
        c.stroke();
        c.fillStyle = '#ffd166'; c.font = '800 10px ui-monospace, monospace'; c.textAlign = 'center';
        const bLen = Math.round(Math.log2(quantLevels));
        for (let x = stepW; x < W - stepW; x += stepW * 2) {
          const norm = 0.5 + 0.36 * Math.sin((x + stepW / 2) * 0.016 + wavePhase) + 0.08 * Math.sin((x + stepW / 2) * 0.036 - wavePhase * 0.6);
          const lv = Math.max(0, Math.min(quantLevels - 1, Math.round(norm * (quantLevels - 1))));
          const y = H * (1 - lv / (quantLevels - 1));
          c.beginPath(); c.arc(x + stepW / 2, y, 4, 0, Math.PI * 2); c.fill();
          c.fillText(lv.toString(2).padStart(bLen, '0'), x + stepW / 2, y - 9);
        }
        c.restore();
      }
    }
    drawWave();
  }

  // ==================== STAGE 1: 60FPS FACTORY CONVEYOR BELT SORTER ====================
  function renderStage1Conveyor() {
    stop();
    SoundFX.setMood('action');
    crateIdx = 0; crateProg = 0.05; diverterDir = -1; sortedAnims = [];

    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:10px;flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div>
            <div style="font-size:11px;font-weight:900;color:var(--magenta);letter-spacing:1px">STAGE 2 OF 3 • 60FPS FACTORY CONVEYOR SORTER</div>
            <h2 style="margin:2px 0 0;font-size:18px">Route Each Crate to ANALOGUE or DIGITAL Chute!</h2>
          </div>
          <div style="font-size:12px;color:var(--gold);font-weight:800">Crate <span id="d1-cr-num">1</span> / ${CRATES.length}</div>
        </div>

        <canvas id="d1-conv-cv" style="width:100%;height:265px;border-radius:15px;background:#050918;border:2px solid var(--border-subtle);cursor:pointer"></canvas>

        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
          <button id="d1-route-ana" class="btn btn-magenta" style="flex:1;max-width:280px;padding:13px;font-size:15px">
            ⬆ ANALOGUE CHUTE [W / A] <span style="font-size:11px;opacity:0.85">(Continuous)</span>
          </button>
          <button id="d1-route-dig" class="btn btn-primary" style="flex:1;max-width:280px;padding:13px;font-size:15px">
            ⬇ DIGITAL CHUTE [S / D] <span style="font-size:11px;opacity:0.85">(Discrete 0 &amp; 1)</span>
          </button>
        </div>

        <div id="d1-conv-diag" class="diag-bar">
          <span>Press <span class="kbd">W/A</span> or <span class="kbd">S/D</span> (or click a chute!) to blast the rolling crate into the matching tunnel!</span>
        </div>
      </div>
    `;

    const routeNow = (pick) => {
      if (crateIdx >= CRATES.length) return;
      const item = CRATES[crateIdx];
      diverterDir = pick === 'analogue' ? -1 : 1;
      totalCount++;
      const ok = pick === item.answer;
      GameState.recordSkill('fundamentals', ok);
      const diag = document.getElementById('d1-conv-diag');

      if (ok) {
        streak++; correctCount++;
        const pts = 130 + streak * 25;
        score += pts;
        SoundFX.combo(streak);
        sortedAnims.push({ icon: item.icon, x: 0.62, y: 0.5, dir: diverterDir, life: 1.0, ok: true });
        const cv = document.getElementById('d1-conv-cv');
        const br = cv.getBoundingClientRect();
        FX.burst(br.left + br.width * 0.72, br.top + br.height * (diverterDir < 0 ? 0.28 : 0.72), pick === 'digital' ? '#00f0ff' : '#ff2e93', 24);
        FX.popup(br.left + br.width * 0.65, br.top + br.height * 0.45, `+${pts}!`, '#9cff00', 22);
        diag.className = 'diag-bar good';
        diag.innerHTML = `<span>✅ Routed <strong>${item.name}</strong> → ${pick.toUpperCase()}! ${item.why}</span>`;
        crateIdx++;
        crateProg = 0.02;
        updateMetrics();
        const numEl = document.getElementById('d1-cr-num');
        if (numEl) numEl.textContent = Math.min(crateIdx + 1, CRATES.length);
        if (crateIdx >= CRATES.length) {
          setTimeout(() => { stage = 2; updateMetrics(); renderStage2(); }, 850);
        }
      } else {
        streak = 0;
        SoundFX.softBump(); FX.shake(5);
        crateProg = Math.max(0.18, crateProg - 0.25); // belt gently reverses so student learns & retries!
        diag.className = 'diag-bar hint';
        diag.innerHTML = `<span>💡 Belt Reversed! Think about <strong>${item.name}</strong>: ${item.why} Try the other chute!</span>`;
        updateMetrics();
      }
    };

    document.getElementById('d1-route-ana').addEventListener('click', () => routeNow('analogue'));
    document.getElementById('d1-route-dig').addEventListener('click', () => routeNow('digital'));

    const cv = document.getElementById('d1-conv-cv');
    cv.addEventListener('pointerdown', (e) => {
      const br = cv.getBoundingClientRect();
      routeNow((e.clientY - br.top) < br.height / 2 ? 'analogue' : 'digital');
    });

    keyHandler = (e) => {
      if (stage !== 1 || document.querySelector('.modal-backdrop.open')) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 'arrowup', 'arrowleft'].includes(k)) { e.preventDefault(); routeNow('analogue'); }
      if (['s', 'd', 'arrowdown', 'arrowright'].includes(k)) { e.preventDefault(); routeNow('digital'); }
    };
    window.addEventListener('keydown', keyHandler);

    const c = cv.getContext('2d');
    function drawFactory() {
      rafId = requestAnimationFrame(drawFactory);
      const W = cv.clientWidth || 760, H = cv.clientHeight || 265;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const reduced = GameState.get().reducedMotion;

      beltOffset = (beltOffset + (reduced ? 0.5 : 2.2)) % 36;
      if (crateIdx < CRATES.length) {
        crateProg += (reduced ? 0.0014 : 0.0022);
        if (crateProg >= 0.62) crateProg = 0.62; // waits cleanly right at the diverter arm!
      }

      c.clearRect(0, 0, W, H);
      const midY = H * 0.5;
      const divX = W * 0.64;

      // Upper Analogue Chute (Magenta) & Lower Digital Chute (Cyan)
      const drawChute = (yCenter, color, label, sub) => {
        c.save();
        c.fillStyle = color === '#ff2e93' ? 'rgba(255,46,147,0.16)' : 'rgba(0,240,255,0.16)';
        c.strokeStyle = color; c.lineWidth = 3;
        c.beginPath();
        c.moveTo(divX, midY);
        c.lineTo(W - 12, yCenter - 36);
        c.lineTo(W - 12, yCenter + 36);
        c.lineTo(divX, midY);
        c.fill(); c.stroke();

        c.fillStyle = '#fff'; c.font = "900 15px 'Segoe UI', sans-serif"; c.textAlign = 'right';
        c.fillText(label, W - 22, yCenter - 4);
        c.fillStyle = color; c.font = "800 11px 'Segoe UI', sans-serif";
        c.fillText(sub, W - 22, yCenter + 14);
        c.restore();
      };
      drawChute(H * 0.24, '#ff2e93', '〰️ ANALOGUE CHUTE', 'Continuous Values');
      drawChute(H * 0.76, '#00f0ff', '▓ DIGITAL CHUTE', 'Discrete 0 & 1');

      // Moving Main Conveyor Belt
      c.fillStyle = '#111a36';
      c.fillRect(0, midY - 38, divX, 76);
      c.strokeStyle = '#38bdf8'; c.lineWidth = 3;
      c.strokeRect(0, midY - 38, divX, 76);

      // Animated conveyor treads
      c.strokeStyle = 'rgba(0, 240, 255, 0.30)'; c.lineWidth = 3;
      for (let x = -36 + beltOffset; x < divX; x += 36) {
        c.beginPath(); c.moveTo(x, midY - 34); c.lineTo(x + 14, midY); c.lineTo(x, midY + 34); c.stroke();
      }

      // Mechanical Diverter Gate Arm
      c.save();
      c.translate(divX, midY);
      c.rotate(diverterDir * 0.42);
      c.fillStyle = diverterDir < 0 ? '#ff2e93' : '#00f0ff';
      c.shadowColor = c.fillStyle; c.shadowBlur = 14;
      c.fillRect(0, -6, 62, 12);
      c.restore();
      c.fillStyle = '#ffd166';
      c.beginPath(); c.arc(divX, midY, 12, 0, Math.PI * 2); c.fill();

      // Active Rolling Crate
      if (crateIdx < CRATES.length) {
        const item = CRATES[crateIdx];
        const cx = 48 + crateProg * (divX - 96);
        c.save();
        c.fillStyle = '#16244b';
        c.strokeStyle = '#ffd166'; c.lineWidth = 3;
        c.shadowColor = '#ffd166'; c.shadowBlur = 16;
        c.fillRect(cx - 58, midY - 46, 116, 92);
        c.strokeRect(cx - 58, midY - 46, 116, 92);
        c.shadowBlur = 0;
        c.font = '38px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(item.icon, cx, midY - 12);
        c.font = "900 13px 'Segoe UI', sans-serif"; c.fillStyle = '#ffffff';
        c.fillText(item.name, cx, midY + 28);
        c.restore();
      }

      // Flying Routed Crates
      for (let i = sortedAnims.length - 1; i >= 0; i--) {
        const a = sortedAnims[i];
        a.x += 0.025;
        a.y += a.dir * 0.018;
        a.life -= 0.04;
        if (a.life <= 0) { sortedAnims.splice(i, 1); continue; }
        c.save();
        c.globalAlpha = a.life;
        c.font = '34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(a.icon, a.x * W, a.y * H);
        c.restore();
      }
    }
    drawFactory();
  }

  // ==================== STAGE 2: DOUBLING PLACE VALUES & ELECTRON PCB SWITCHBOARD ====================
  function renderStage2() {
    stop();
    SoundFX.setMood('puzzle');
    if (taskIdx >= SWITCH_TASKS.length) {
      App.finishDistrict('d1', score, totalCount > 0 ? correctCount / totalCount : 1);
      return;
    }
    const task = SWITCH_TASKS[taskIdx];
    const dots = SWITCH_TASKS.map((_, i) => `<span class="step-dot ${i < taskIdx ? 'done' : (i === taskIdx ? 'cur' : '')}"></span>`).join('');

    if (task.kind === 'columns') {
      const cols = task.columns;
      const targetIdx = colBlankOrder[colBlankStep];
      const expected = cols[targetIdx];
      const choices = [expected, expected + 10, expected * 2, Math.max(10, Math.round(expected * 0.75))]
        .filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a - b);

      root.innerHTML = `
        <div class="panel-card" style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div style="font-size:11px;font-weight:900;color:var(--gold);letter-spacing:1px">STAGE 3 OF 3 • BINARY DOUBLING COLUMNS (1 BYTE = 8 BITS)</div>
            <div class="step-dots">${dots}</div>
          </div>
          <h2 style="margin:0;font-size:19px">Each column DOUBLES from right to left! Fill the glowing <span style="color:var(--gold)">?</span> box:</h2>
          <div style="display:flex;justify-content:center;gap:7px;flex-wrap:wrap">
            ${cols.map((val, idx) => {
              const isFuture = colBlankOrder.slice(colBlankStep + 1).includes(idx);
              const isTarg = idx === targetIdx;
              return `
                <div style="width:76px;padding:12px 4px;border-radius:13px;text-align:center;font-family:monospace;font-weight:900;
                  background:${isTarg ? 'rgba(255,209,102,0.2)' : 'rgba(8,14,32,0.9)'};
                  border:2px solid ${isTarg ? 'var(--gold)' : (isFuture ? 'rgba(255,255,255,0.12)' : 'var(--cyan)')}">
                  <div style="font-size:9px;color:var(--text-dim)">BIT ${7 - idx}</div>
                  <div style="font-size:22px;margin-top:3px;color:${isTarg ? 'var(--gold)' : (isFuture ? 'rgba(255,255,255,0.22)' : 'var(--cyan)')}">
                    ${isTarg ? '?' : (isFuture ? '—' : val)}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="choice-grid" style="max-width:520px;margin:0 auto;width:100%">
            ${choices.map(ch => `<button class="choice-card" style="font-size:22px;color:var(--cyan)" data-val="${ch}">${ch}</button>`).join('')}
          </div>
          <div id="d1-col-diag" class="diag-bar"><span>Multiply the column just to its right (${cols[targetIdx + 1]}) by 2!</span></div>
        </div>
      `;

      root.querySelectorAll('.choice-card').forEach(btn => {
        btn.addEventListener('click', () => {
          const v = parseInt(btn.dataset.val, 10);
          totalCount++;
          const ok = v === expected;
          GameState.recordSkill('fundamentals', ok);
          if (ok) {
            streak++; correctCount++; score += 150;
            SoundFX.combo(streak); FX.burstEl(btn, '#ffd166', 22);
            colBlankStep++; updateMetrics();
            if (colBlankStep >= colBlankOrder.length) { taskIdx++; setTimeout(renderStage2, 480); }
            else renderStage2();
          } else {
            streak = 0; SoundFX.softBump(); FX.shake(4);
            document.getElementById('d1-col-diag').className = 'diag-bar hint';
            document.getElementById('d1-col-diag').innerHTML = `<span>💡 Look right: <strong>${cols[targetIdx + 1]} × 2 = ?</strong></span>`;
          }
        });
      });
      return;
    }

    switchBits = new Array(task.len).fill(0);
    electrons = [];
    renderElectronPCB(task, dots);
  }

  function renderElectronPCB(task, dots) {
    stop();
    const pro = GameState.get().proMode;
    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:10px;flex:1;align-items:center">
        <div style="display:flex;justify-content:space-between;align-items:center;width:100%">
          <div style="font-size:11px;font-weight:900;color:var(--cyan);letter-spacing:1px">STAGE 3 OF 3 • ${task.title}</div>
          <div class="step-dots">${dots}</div>
        </div>
        <div style="font-size:16px;font-weight:900;text-align:center">${task.prompt}</div>

        <canvas id="d1-pcb-cv" style="width:100%;height:135px;border-radius:14px;background:#040814;border:1.5px solid var(--border-subtle)"></canvas>
        <div id="d1-sw-board"></div>

        <div id="d1-sw-diag" class="diag-bar" style="width:100%">
          <span id="d1-sw-msg">Flip switches ON (1) to send electrons into the Plasma Reactor!</span>
          <button id="d1-sw-submit" class="btn btn-primary">⚡ CHARGE REACTOR</button>
        </div>
      </div>
    `;

    const board = document.getElementById('d1-sw-board');
    const redrawBoard = () => {
      UI.renderBitBoard(board, {
        bits: switchBits, showWeights: !GameState.get().proMode,
        onToggle: (idx) => {
          switchBits[idx] = switchBits[idx] ? 0 : 1;
          redrawBoard();
        }
      });
      const v = UI.bitsToValue(switchBits);
      document.getElementById('d1-sw-msg').innerHTML = GameState.get().proMode
        ? 'Pro Mode (1.5× pts): Calculate mentally and hit Charge Reactor!'
        : `Active circuit: <strong>${UI.formatBreakdown(switchBits)} = ${v}</strong> (Target: <strong style="color:var(--gold)">${task.target}</strong>)`;
    };
    redrawBoard();

    // Animated Live Electron PCB & Liquid-Neon Battery Core Canvas!
    const cv = document.getElementById('d1-pcb-cv');
    const c = cv.getContext('2d');
    let animT = 0;
    function drawPCB() {
      rafId = requestAnimationFrame(drawPCB);
      const W = cv.clientWidth || 720, H = cv.clientHeight || 135;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      animT += 0.04;
      c.clearRect(0, 0, W, H);

      const cur = UI.bitsToValue(switchBits);
      const frac = Math.min(1.25, cur / Math.max(1, task.target));
      const matched = cur === task.target;
      const n = switchBits.length;
      const batX = W / 2, batY = 44;

      // Draw PCB copper/neon traces from bottom switch positions up into central Battery Core!
      for (let i = 0; i < n; i++) {
        const sx = (W * (i + 0.5)) / n;
        const on = switchBits[i] === 1;
        c.save();
        c.strokeStyle = on ? (matched ? '#9cff00' : '#00f0ff') : 'rgba(125,211,252,0.16)';
        c.lineWidth = on ? 4 : 2;
        if (on) { c.shadowColor = c.strokeStyle; c.shadowBlur = 10; }
        c.beginPath();
        c.moveTo(sx, H);
        c.lineTo(sx, H * 0.66);
        c.lineTo(batX, batY + 18);
        c.stroke();

        // Racing electron orb along live wire!
        if (on) {
          const u = (animT + i * 0.19) % 1;
          const ex = u < 0.35 ? sx : sx + (batX - sx) * ((u - 0.35) / 0.65);
          const ey = u < 0.35 ? H - (H * 0.34) * (u / 0.35) : (H * 0.66) + (batY + 18 - H * 0.66) * ((u - 0.35) / 0.65);
          c.fillStyle = '#ffffff';
          c.beginPath(); c.arc(ex, ey, 4, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      }

      // Central Liquid-Neon Plasma Battery Core
      const bw = 220, bh = 54;
      c.save();
      c.fillStyle = '#0a1228';
      c.strokeStyle = matched ? '#9cff00' : (cur > task.target ? '#ff7b3a' : '#00f0ff');
      c.lineWidth = 3;
      c.shadowColor = c.strokeStyle; c.shadowBlur = matched ? 20 : 10;
      c.fillRect(batX - bw / 2, batY - bh / 2, bw, bh);
      // Plasma fill bar
      const fillW = Math.min(1, frac) * (bw - 8);
      c.fillStyle = matched ? 'rgba(156,255,0,0.42)' : (cur > task.target ? 'rgba(255,123,58,0.42)' : 'rgba(0,240,255,0.34)');
      c.fillRect(batX - bw / 2 + 4, batY - bh / 2 + 4, fillW, bh - 8);
      c.strokeRect(batX - bw / 2, batY - bh / 2, bw, bh);

      c.shadowBlur = 0;
      c.fillStyle = '#fff'; c.font = "900 20px ui-monospace, monospace";
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const txt = GameState.get().proMode ? `TARGET: ${task.target}` : `${cur} / ${task.target}`;
      c.fillText(txt, batX, batY);
      c.restore();
    }
    drawPCB();

    document.getElementById('d1-sw-submit').addEventListener('click', (e) => {
      const v = UI.bitsToValue(switchBits);
      totalCount++;
      const ok = v === task.target;
      GameState.recordSkill(task.len === 4 ? 'bit4' : 'bit8', ok);
      if (ok) {
        streak++; correctCount++;
        const pts = Math.round((230 + streak * 30) * (GameState.get().proMode ? 1.5 : 1));
        score += pts;
        SoundFX.success(); FX.burstEl(e.currentTarget, '#9cff00', 30);
        FX.popupEl(e.currentTarget, `+${pts} CHARGED!`, '#9cff00', 22);
        updateMetrics();
        e.currentTarget.disabled = true;
        taskIdx++;
        setTimeout(renderStage2, 800);
      } else {
        streak = 0; SoundFX.softBump(); FX.shake(5);
        const diff = task.target - v;
        const diag = document.getElementById('d1-sw-diag');
        diag.className = 'diag-bar hint';
        document.getElementById('d1-sw-msg').innerHTML = `💡 Reactor is at <strong>${v}</strong> — needs <strong>${diff > 0 ? `+${diff} more` : `${Math.abs(diff)} less`}</strong>!`;
        updateMetrics();
      }
    });
  }

  function onProModeChanged() {
    if (stage === 2 && SWITCH_TASKS[taskIdx]?.kind === 'switches') {
      const dots = SWITCH_TASKS.map((_, i) => `<span class="step-dot ${i < taskIdx ? 'done' : (i === taskIdx ? 'cur' : '')}"></span>`).join('');
      renderElectronPCB(SWITCH_TASKS[taskIdx], dots);
    }
  }

  return { start, stop, onProModeChanged };
})();

App.registerDistrict('d1', District1);
