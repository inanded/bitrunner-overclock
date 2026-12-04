// LEVEL 5: PIXELS, COLOURS, TEXT & SOUND — 4 Year 7 Calibrated Data Representation Studios
// (1) Pixel Holo-Forge (button grid + scaffold fade), (2) Additive RGB Spotlights (Yellow & Violet, no cheat buttons),
// (3) Accurate 7-bit-in-8-bit ASCII Text Decoder (required Denary + Tap-to-Add), (4) 4-Bit Sound Lab (Sample Detail toggle + zero button-rebuilding loop!)

const District5 = (() => {
  let root = null;
  let score = 0, correctCount = 0, totalCount = 0;
  let activeLab = 0;
  let labsDone = [false, false, false, false];
  let synthLoopTimer = null;
  let synthPlayStep = -1;
  let synthStepTime = 0;
  let scopeRafId = null;
  let highDetailPreview = false;

  // Lab 1: Pixel Forge (8x8 retro space-invader sprite)
  const SPRITE_ROWS = [24, 60, 126, 219, 255, 90, 129, 66];
  const EDIT_ROWS = [1, 2, 3, 5];
  let pixGrid = [], pixRowStep = 0;

  // Lab 2: Additive RGB Light Mixer (Bright Yellow = classic R+G additive aha!, then Cyber Violet)
  const RGB_TARGETS = [
    { name: 'Bright Yellow', r: 255, g: 255, b: 0,   hint: 'Surprise! With light (not paint), full Red (255) + full Green (255) + zero Blue (0) makes Bright Yellow!' },
    { name: 'Cyber Violet',  r: 192, g: 0,   b: 255, hint: 'Mix Red 192 + zero Green (0) + full Blue (255). Use the Biggest-First trick for 192!' },
  ];
  let rgbIdx = 0;
  let rgbBits = { r: new Array(8).fill(0), g: new Array(8).fill(0), b: new Array(8).fill(0) };

  // Lab 3: ASCII Text Decoder
  const PASSKEYS = ['BIT', 'CPU', 'RAM'];
  let passkey = 'BIT', asciiInputs = ['', '', ''], asciiDenary = ['', '', ''];
  let asciiTallies = [new Array(8).fill(false), new Array(8).fill(false), new Array(8).fill(false)];

  // Lab 4: 4-Bit Sound Sampling Lab
  const WAVE_TARGET = [4, 7, 11, 15];
  let synthSamples = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
  let dawLooping = false;

  function start(container) {
    root = container;
    SoundFX.setMood('puzzle');
    score = 0; correctCount = 0; totalCount = 0;
    activeLab = 0; labsDone = [false, false, false, false];
    pixGrid = SPRITE_ROWS.map((v, r) => EDIT_ROWS.includes(r) ? new Array(8).fill(0) : UI.valueToBits(v, 8));
    pixRowStep = 0; rgbIdx = 0;
    rgbBits = { r: new Array(8).fill(0), g: new Array(8).fill(0), b: new Array(8).fill(0) };
    passkey = PASSKEYS[Math.floor(Math.random() * PASSKEYS.length)];
    asciiInputs = ['', '', ''];
    asciiDenary = ['', '', ''];
    asciiTallies = [new Array(8).fill(false), new Array(8).fill(false), new Array(8).fill(false)];
    synthSamples = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
    highDetailPreview = false;
    stopLoop();
    renderShell();
  }

  function stopScope() {
    if (scopeRafId) { cancelAnimationFrame(scopeRafId); scopeRafId = null; }
  }

  function stopLoop() {
    stopScope();
    dawLooping = false; synthPlayStep = -1;
    if (synthLoopTimer) { clearInterval(synthLoopTimer); synthLoopTimer = null; }
  }
  function stop() { stopLoop(); }

  function updateMetrics() {
    UI.setMetrics([
      { label: 'Studios Done', val: `${labsDone.filter(Boolean).length}/4`, color: 'var(--violet)' },
      { label: 'Score', val: score.toLocaleString(), color: 'var(--lime)' },
    ]);
  }

  function completeLab(idx, pts) {
    stopLoop();
    const proMult = GameState.get().proMode ? 2 : 1;
    if (!labsDone[idx]) {
      labsDone[idx] = true; score += pts * proMult;
      SoundFX.rankUp(false); FX.confetti(32);
    }
    updateMetrics();
    if (labsDone.every(Boolean)) {
      setTimeout(() => App.finishDistrict('d5', score, totalCount > 0 ? correctCount / totalCount : 1), 850);
    } else {
      const next = labsDone.findIndex(d => !d);
      if (next >= 0) activeLab = next;
      setTimeout(renderShell, 700);
    }
  }

  function renderShell() {
    stopScope();
    updateMetrics();
    const tabs = [
      { icon: '🖼️', name: '1. Images (Pixels)' },
      { icon: '🎨', name: '2. Colours (RGB)' },
      { icon: '🔤', name: '3. Text (ASCII)' },
      { icon: '🎵', name: '4. Sound (Waves)' },
    ];
    root.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
        ${tabs.map((t, i) => `
          <button type="button" class="btn btn-sm ${activeLab === i ? 'btn-primary' : (labsDone[i] ? 'btn-lime' : '')}" onclick="District5.switchLab(${i})">
            ${labsDone[i] ? '✓' : t.icon} ${t.name}
          </button>
        `).join('')}
      </div>
      <div id="d5-lab-host" class="panel-card" style="flex:1;display:flex;flex-direction:column;gap:12px"></div>
    `;
    const host = document.getElementById('d5-lab-host');
    if (activeLab === 0) renderPixelLab(host);
    else if (activeLab === 1) renderRGBLab(host);
    else if (activeLab === 2) renderASCIILab(host);
    else renderSynthLab(host);
  }

  function switchLab(i) { SoundFX.click(); stopLoop(); activeLab = i; renderShell(); }

  // ==================== STUDIO 1: PIXEL HOLO-FORGE ====================
  function drawHoloSpritePreview(cv, grid, activeRow) {
    if (!cv) return;
    const c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const calm = GameState.get().reducedMotion;
    c.clearRect(0, 0, W, H);
    const grad = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.7);
    grad.addColorStop(0, '#0f2544');
    grad.addColorStop(1, '#040814');
    c.fillStyle = grad;
    c.fillRect(0, 0, W, H);

    const pad = 16, cell = (W - pad * 2) / 8;
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        const lit = grid[r][col] === 1;
        const x = pad + col * cell;
        const y = pad + r * cell;
        if (lit) {
          c.save();
          c.fillStyle = r === activeRow ? '#ffd166' : '#00e8ff';
          if (!calm) { c.shadowColor = r === activeRow ? '#ffd166' : '#00e8ff'; c.shadowBlur = 10; }
          c.fillRect(x + 1, y + 1, cell - 2, cell - 2);
          c.restore();
        } else {
          c.fillStyle = r === activeRow ? 'rgba(255, 209, 102, 0.10)' : 'rgba(255, 255, 255, 0.04)';
          c.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        }
      }
    }
    if (!calm) {
      c.fillStyle = 'rgba(0, 232, 255, 0.06)';
      for (let sy = 0; sy < H; sy += 4) c.fillRect(0, sy, W, 1);
    }
  }

  function renderPixelLab(host, focusCol = -1) {
    const pro = GameState.get().proMode;
    const curRow = EDIT_ROWS[Math.min(pixRowStep, EDIT_ROWS.length - 1)];
    const targetDen = SPRITE_ROWS[curRow];
    const curVal = UI.bitsToValue(pixGrid[curRow]);
    const diff = targetDen - curVal;
    // Gradual Scaffold Fade: Live row sum on Rows 1–2, Solo retrieval on Rows 3–4!
    const showLiveSum = !pro && pixRowStep < 2;
    const needClass = diff === 0 ? 'need-exact' : (diff < 0 ? 'need-over' : 'need-under');
    const needLabel = diff === 0 ? 'EXACT MATCH' : (diff > 0 ? `+${diff} more` : `Over by ${Math.abs(diff)}`);

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <h2 style="margin:0;font-size:20px">Pixel Holo-Forge: Rebuild the 8&times;8 Sprite</h2>
        <span class="mod-chip">Row ${Math.min(pixRowStep + 1, EDIT_ROWS.length)} of ${EDIT_ROWS.length} &middot; 1 Bit per Pixel</span>
      </div>

      <div class="learn-strip">
        <span><strong>How Computers Store Images:</strong> Every screen picture is a grid of pixels. In a black-and-white <strong>bitmap</strong>, <strong>0 = dark</strong> and <strong>1 = lit</strong>. Packing 8 pixels across into 1 byte lets us write each row as a number from 0 to 255!</span>
      </div>

      <div style="display:flex;gap:20px;align-items:center;justify-content:center;flex-wrap:wrap;flex:1">
        <div>
          <div style="display:grid;grid-template-columns:repeat(8,28px);gap:3px;padding:0 8px 5px;text-align:center;font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--gold)">
            ${[128,64,32,16,8,4,2,1].map(w => `<span>${pro ? '?' : w}</span>`).join('')}
          </div>
          <div class="pixel-grid" id="d5-pix-grid"></div>
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
          <div style="font-size:12px;font-weight:700;color:var(--cyan)">Live Hologram Preview</div>
          <canvas id="d5-holo-cv" width="136" height="136" style="width:136px;height:136px;border-radius:14px;border:1.5px solid var(--border-accent);background:#040814"></canvas>
          <div style="font-size:12px;color:var(--text-muted);font-family:var(--font-mono)">8&times;8 = 64 bits (8 bytes)</div>
        </div>

        <div style="max-width:340px;flex:1;min-width:250px;display:flex;flex-direction:column;gap:10px">
          ${labsDone[0]
            ? `<div class="diag-bar good"><span>Hologram Complete! Every bitmap picture is built from rows of binary 0s and 1s.</span></div>`
            : `
              ${showLiveSum ? `
                <div class="math-hud">
                  <div class="math-chip target" style="min-width:94px"><div class="math-chip-lbl">Row #${curRow + 1} Target</div><div class="math-chip-val">${targetDen}</div></div>
                  <div class="math-chip current" style="min-width:94px"><div class="math-chip-lbl">Your Row</div><div class="math-chip-val">${curVal}</div></div>
                  <div class="math-chip ${needClass}" style="min-width:110px"><div class="math-chip-lbl">Still Needed</div><div class="math-chip-val" style="font-size:16px">${needLabel}</div></div>
                </div>
              ` : `
                <div class="metric-box" style="border:1.5px solid var(--gold);padding:10px">
                  <div class="metric-label">Build Row #${curRow + 1} (${pro ? 'PRO 2×' : 'Solo Row'})</div>
                  <div class="metric-val" style="font-size:34px;color:var(--gold)">${targetDen}</div>
                </div>
              `}
              <div style="font-size:13px;color:var(--text-secondary)">Click pixels in the gold-outlined <strong>Row #${curRow + 1}</strong> to switch bits ON (1) or OFF (0).</div>
              <button type="button" id="d5-pix-lock" class="btn ${showLiveSum && diff === 0 ? 'btn-lime' : 'btn-primary'}">Check Row #${curRow + 1}</button>
              <div id="d5-pix-diag" class="diag-bar"><span>${showLiveSum
                ? `Row Sum: <strong style="font-family:var(--font-mono)">${UI.formatBreakdown(pixGrid[curRow])} = ${curVal}</strong>`
                : `Row Binary: <strong style="font-family:var(--font-mono)">${UI.formatNibbles(pixGrid[curRow].join(''))}</strong> — click Check Row #${curRow + 1} to verify!`}</span></div>
            `
          }
        </div>
      </div>
    `;

    const gridEl = document.getElementById('d5-pix-grid');
    pixGrid.forEach((rowBits, r) => rowBits.forEach((b, c) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      const editable = !labsDone[0] && r === curRow;
      cell.className = `pix-cell${b ? ' lit' : ''}${editable ? ' row-active' : ''}`;
      cell.disabled = !editable;
      cell.setAttribute('aria-pressed', b ? 'true' : 'false');
      cell.setAttribute('aria-label', `Row ${r + 1}, Column ${Math.pow(2, 7 - c)}: ${b ? 'Lit (1)' : 'Dark (0)'}`);
      if (editable) {
        cell.addEventListener('click', () => {
          pixGrid[r][c] = pixGrid[r][c] ? 0 : 1;
          SoundFX.bitFlip(pixGrid[r][c] === 1, 7 - c);
          renderPixelLab(host, c);
        });
        if (focusCol === c) requestAnimationFrame(() => cell.focus());
      }
      gridEl.appendChild(cell);
    }));

    drawHoloSpritePreview(document.getElementById('d5-holo-cv'), pixGrid, labsDone[0] ? -1 : curRow);

    document.getElementById('d5-pix-lock')?.addEventListener('click', (e) => {
      totalCount++;
      const ok = UI.bitsToValue(pixGrid[curRow]) === targetDen;
      GameState.recordSkill('dataRep', ok);
      if (ok) {
        correctCount++; score += Math.round(150 * (pro ? 2 : 1));
        SoundFX.combo(pixRowStep + 1); FX.burstEl(e.currentTarget, '#00e8ff', 24);
        pixRowStep++; updateMetrics();
        if (pixRowStep >= EDIT_ROWS.length) completeLab(0, 200);
        else renderPixelLab(host);
      } else {
        SoundFX.softBump(); FX.shake(4);
        const df = targetDen - UI.bitsToValue(pixGrid[curRow]);
        const d = document.getElementById('d5-pix-diag');
        d.className = 'diag-bar hint';
        d.innerHTML = `<span>Row #${curRow + 1} equals <strong>${UI.bitsToValue(pixGrid[curRow])}</strong> (${UI.formatBreakdown(pixGrid[curRow])}) — needs <strong>${df > 0 ? `+${df} more` : `${Math.abs(df)} less`}</strong>.</span>`;
      }
    });
  }

  // ==================== STUDIO 2: ADDITIVE RGB SPOTLIGHTS LAB ====================
  function drawRGBSpotlights(cv, rV, gV, bV, tr, tg, tb) {
    if (!cv) return;
    const c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    const calm = GameState.get().reducedMotion;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#040814';
    c.fillRect(0, 0, W, H);

    const cx = W * 0.30, cy = H * 0.54, rad = 42, off = 20;
    c.save();
    c.globalCompositeOperation = 'lighter';

    const drawBeam = (bx, by, rgbStr, alpha) => {
      if (alpha <= 0.01) return;
      const g = c.createRadialGradient(bx, by, 4, bx, by, rad);
      g.addColorStop(0, `rgba(${rgbStr}, ${Math.min(1, alpha)})`);
      g.addColorStop(0.7, `rgba(${rgbStr}, ${Math.min(0.88, alpha * 0.85)})`);
      g.addColorStop(1, `rgba(${rgbStr}, 0)`);
      c.fillStyle = g;
      c.beginPath(); c.arc(bx, by, rad, 0, Math.PI * 2); c.fill();
    };

    drawBeam(cx, cy - off * 0.85, '255, 50, 75', rV / 255);
    drawBeam(cx - off * 0.9, cy + off * 0.65, '34, 255, 130', gV / 255);
    drawBeam(cx + off * 0.9, cy + off * 0.65, '56, 168, 255', bV / 255);
    c.restore();

    c.save();
    c.strokeStyle = 'rgba(255, 77, 109, 0.35)'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(cx, cy - off * 0.85, 28, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(34, 255, 136, 0.35)';
    c.beginPath(); c.arc(cx - off * 0.9, cy + off * 0.65, 28, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(56, 163, 255, 0.35)';
    c.beginPath(); c.arc(cx + off * 0.9, cy + off * 0.65, 28, 0, Math.PI * 2); c.stroke();
    c.restore();

    c.fillStyle = '#9db2d9';
    c.font = '700 12px "Space Grotesk", sans-serif';
    c.textAlign = 'center';
    c.fillText('R + G + B LIGHT MIX', cx, 16);

    c.fillStyle = '#ffd166';
    c.font = '700 18px "JetBrains Mono", monospace';
    c.fillText('=', W * 0.56, H * 0.55);

    const drawOrb = (ox, oy, rr, gg, bb, label, sub) => {
      const og = c.createRadialGradient(ox - 8, oy - 8, 3, ox, oy, 26);
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.35, `rgb(${rr},${gg},${bb})`);
      og.addColorStop(1, '#081022');
      c.save();
      c.fillStyle = og;
      if (!calm) { c.shadowColor = `rgb(${rr},${gg},${bb})`; c.shadowBlur = 14; }
      c.beginPath(); c.arc(ox, oy, 24, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 1.6; c.stroke();
      c.restore();

      c.fillStyle = '#e2ecff';
      c.font = '700 12px "Space Grotesk", sans-serif';
      c.fillText(label, ox, oy - 32);
      c.fillStyle = '#9db2d9';
      c.font = '700 12px "JetBrains Mono", monospace';
      c.fillText(sub, ox, oy + 40);
    };

    drawOrb(W * 0.69, H * 0.54, rV, gV, bV, 'YOUR MIX', `${rV}, ${gV}, ${bV}`);
    drawOrb(W * 0.88, H * 0.54, tr, tg, tb, 'TARGET', `${tr}, ${tg}, ${tb}`);
  }

  function renderRGBLab(host) {
    const t = RGB_TARGETS[Math.min(rgbIdx, RGB_TARGETS.length - 1)];
    const rV = UI.bitsToValue(rgbBits.r), gV = UI.bitsToValue(rgbBits.g), bV = UI.bitsToValue(rgbBits.b);
    const pro = GameState.get().proMode;

    const chRow = (ch, label, color, targ) => {
      const val = UI.bitsToValue(rgbBits[ch]);
      const ok = val === targ;
      return `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 11px;border-radius:12px;background:rgba(7,12,26,0.9);border:1.5px solid ${ok && !pro ? 'var(--lime)' : color}">
          <div style="min-width:144px;font-weight:700;font-size:13px;color:${color};font-family:var(--font-mono)">
            ${label}: ${pro ? '?' : val} <span style="color:var(--text-muted)">/ ${targ}</span>
            ${ok && !pro ? '<span style="margin-left:4px;color:var(--lime)">✓ MATCH</span>' : ''}
          </div>
          <div style="display:flex;gap:4px;flex:1;justify-content:center;flex-wrap:wrap">
            ${rgbBits[ch].map((bit, i) => `
              <button type="button" class="btn btn-sm" data-ch="${ch}" data-i="${i}" aria-pressed="${bit ? 'true' : 'false'}" style="min-width:44px;padding:4px 3px;flex-direction:column;gap:1px;
                background:${bit ? color : 'rgba(20,30,58,0.9)'};color:${bit ? '#050d18' : 'var(--text-secondary)'}">
                <span style="font-size:12px;font-family:var(--font-mono);opacity:0.88">${pro ? '?' : Math.pow(2, 7 - i)}</span>
                <span style="font-size:15px;font-weight:700;font-family:var(--font-mono)">${bit}</span>
              </button>
            `).join('')}
          </div>
          <button type="button" class="btn btn-sm" data-zero="${ch}">Reset 0s</button>
        </div>
      `;
    };

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <h2 style="margin:0;font-size:20px">RGB Light Lab: Mix &ldquo;${t.name}&rdquo; (${rgbIdx + 1}/${RGB_TARGETS.length})</h2>
        <span class="mod-chip">Target: R:${t.r} &middot; G:${t.g} &middot; B:${t.b}</span>
      </div>

      <div class="learn-strip" style="border-color:rgba(255,59,154,0.35);background:rgba(255,59,154,0.06)">
        <span><strong>How Computers Store Colour:</strong> Every screen pixel shines three tiny LEDs — <strong>Red, Green, and Blue</strong>. Each uses one 8-bit byte (<strong>0 = OFF</strong> to <strong>255 = full power</strong>). Flip the switches below to blend light!</span>
      </div>

      <canvas id="d5-rgb-cv" width="680" height="122" style="width:100%;max-width:680px;height:122px;margin:0 auto;border-radius:14px;border:1.5px solid var(--border-subtle);background:#040814"></canvas>

      ${chRow('r', 'RED', '#ff4d6d', t.r)}
      ${chRow('g', 'GREEN', '#22ff88', t.g)}
      ${chRow('b', 'BLUE', '#38a3ff', t.b)}

      <div id="d5-rgb-diag" class="diag-bar">
        <span>${labsDone[1] ? 'RGB Lab Complete! Three 8-bit bytes (24 bits per pixel) create 16.7 million screen colours.' : t.hint}</span>
        ${labsDone[1] ? '' : `<button type="button" id="d5-rgb-lock" class="btn btn-magenta">Check Orb Colour</button>`}
      </div>
    `;

    drawRGBSpotlights(document.getElementById('d5-rgb-cv'), rV, gV, bV, t.r, t.g, t.b);

    host.querySelectorAll('[data-ch]').forEach(btn => btn.addEventListener('click', () => {
      const ch = btn.dataset.ch, i = parseInt(btn.dataset.i, 10);
      rgbBits[ch][i] = rgbBits[ch][i] ? 0 : 1; SoundFX.bitFlip(rgbBits[ch][i] === 1, 7 - i); renderRGBLab(host);
    }));
    host.querySelectorAll('[data-zero]').forEach(btn => btn.addEventListener('click', () => { rgbBits[btn.dataset.zero] = new Array(8).fill(0); SoundFX.bitFlip(false, 0); renderRGBLab(host); }));

    document.getElementById('d5-rgb-lock')?.addEventListener('click', (e) => {
      totalCount++;
      const ok = rV === t.r && gV === t.g && bV === t.b;
      GameState.recordSkill('dataRep', ok);
      if (ok) {
        correctCount++; score += Math.round(200 * (pro ? 2 : 1));
        SoundFX.success(); FX.burstEl(e.currentTarget, `rgb(${t.r},${t.g},${t.b})`, 32);
        rgbIdx++; rgbBits = { r: new Array(8).fill(0), g: new Array(8).fill(0), b: new Array(8).fill(0) };
        if (rgbIdx >= RGB_TARGETS.length) completeLab(1, 200); else renderRGBLab(host);
      } else {
        SoundFX.softBump(); FX.shake(4);
        const d = document.getElementById('d5-rgb-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = `Target is <strong>R:${t.r}, G:${t.g}, B:${t.b}</strong> (yours: R:${rV}, G:${gV}, B:${bV}). Remember: 255 = all eight 1s!`;
      }
    });
  }

  // ==================== STUDIO 3: ACCURATE 7-BIT-IN-8-BIT ASCII TEXT DECODER ====================
  function renderASCIILab(host) {
    const codes = passkey.split('').map(ch => ch.charCodeAt(0));
    const pro = GameState.get().proMode;
    const activeNums = asciiDenary.map(v => parseInt(v, 10)).filter(n => !isNaN(n));

    const refLetters = [];
    for (let c = 65; c <= 90; c++) {
      const hi = activeNums.includes(c);
      refLetters.push(`
        <span data-ref-code="${c}" style="padding:3px 7px;border-radius:7px;font-family:var(--font-mono);font-size:12px;
          background:${hi ? 'rgba(255, 209, 102, 0.28)' : 'rgba(0, 232, 255, 0.08)'};
          border:1px solid ${hi ? 'var(--gold)' : 'rgba(0, 232, 255, 0.22)'};color:${hi ? '#ffffff' : 'var(--text-secondary)'}">
          <strong style="color:${hi ? 'var(--gold)' : 'var(--lime)'}">${String.fromCharCode(c)}</strong>=${c}
        </span>
      `);
    }

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <h2 style="margin:0;font-size:20px">ASCII Text Decoder: Read the 3-Letter Word</h2>
        <span class="mod-chip">1. Binary &rarr; 2. Denary &rarr; 3. Letter</span>
      </div>

      <div class="learn-strip" style="border-color:rgba(255,209,102,0.35);background:rgba(255,209,102,0.06)">
        <span><strong>How Computers Store Text:</strong> Standard <strong>ASCII</strong> uses 7-bit codes (0–127) saved inside an 8-bit byte (with a leading 0). Codes 0–64 hold Space (32), punctuation and digits; uppercase <strong>A starts at 65</strong> (lowercase <strong>a = 97</strong>).</span>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:10px">
        ${codes.map((code, i) => {
          const bArr = UI.valueToBits(code, 8);
          const denGuess = parseInt(asciiDenary[i], 10);
          const denOk = denGuess === code;
          let tapSum = 0;
          const tapParts = [];
          bArr.forEach((b, bi) => { if (b && asciiTallies[i][bi]) { const w = Math.pow(2, 7 - bi); tapSum += w; tapParts.push(w); } });
          return `
            <div style="padding:12px;border-radius:14px;background:#050b1a;border:1.5px solid ${denOk ? 'var(--lime)' : 'rgba(0,232,255,0.32)'};display:flex;flex-direction:column;gap:8px;align-items:center">
              <div style="font-size:12px;font-weight:700;color:var(--gold)">LETTER #${i + 1}</div>
              <div style="display:flex;gap:3px;justify-content:center;flex-wrap:wrap">
                ${bArr.map((b, bi) => {
                  const tapped = !pro && b && asciiTallies[i][bi];
                  const tag = (!pro && b) ? 'button' : 'div';
                  return `<${tag} ${tag === 'button' ? `type="button" data-at-row="${i}" data-at-bi="${bi}"` : ''} style="min-width:29px;padding:3px 2px;border-radius:6px;text-align:center;font-family:var(--font-mono);cursor:${tag === 'button' ? 'pointer' : 'default'};
                    background:${tapped ? 'rgba(163,247,27,0.28)' : (b ? 'rgba(0,232,255,0.22)' : 'rgba(255,255,255,0.04)')};border:1px solid ${tapped ? 'var(--lime)' : (b ? 'var(--cyan)' : 'rgba(255,255,255,0.12)')}">
                    <div style="font-size:12px;color:${pro ? 'rgba(255,255,255,0.28)' : 'var(--gold)'}">${pro ? '?' : Math.pow(2, 7 - bi)}</div>
                    <div style="font-size:14px;font-weight:700;color:${b ? '#ffffff' : 'var(--text-muted)'}">${b}</div>
                  </${tag}>`;
                }).join('')}
              </div>
              ${!pro ? `<div style="font-size:12px;font-family:var(--font-mono);color:${tapSum ? 'var(--lime)' : 'var(--text-muted)'}">${tapSum ? `Tapped: ${tapParts.join('+')} = ${tapSum}` : 'Tap glowing 1s to add them up'}</div>` : ''}
              <div style="display:flex;align-items:center;gap:8px;justify-content:center;width:100%">
                <div style="text-align:center">
                  <div style="font-size:12px;color:var(--text-muted);margin-bottom:2px">2. Denary</div>
                  <input class="cyber-input d5-den-in" data-idx="${i}" type="number" min="65" max="90" value="${asciiDenary[i]}" placeholder="65–90" style="width:82px;font-size:17px;padding:5px" />
                </div>
                <div style="font-size:18px;color:var(--gold);padding-top:16px">&rarr;</div>
                <div style="text-align:center">
                  <div style="font-size:12px;color:var(--text-muted);margin-bottom:2px">3. Letter</div>
                  <input class="cyber-input d5-ascii-in" data-idx="${i}" maxlength="1" value="${asciiInputs[i]}" placeholder="A–Z" style="width:68px;text-transform:uppercase;font-size:20px;padding:4px" />
                </div>
              </div>
              <div class="d5-pipe-hint" data-idx="${i}" style="font-size:12px;color:${denOk ? 'var(--lime)' : 'var(--text-muted)'};min-height:18px">
                ${denOk ? `✓ Denary ${code} matches '${String.fromCharCode(code)}' below!` : 'Type the Denary sum, then its letter'}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="padding:10px 12px;border-radius:12px;background:rgba(6,11,26,0.92);border:1px solid var(--border-subtle)">
        <div style="font-size:12px;font-weight:700;color:var(--gold);margin-bottom:6px">ASCII Lookup Table (Uppercase A = 65 through Z = 90):</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px">${refLetters.join('')}</div>
      </div>

      <div id="d5-asc-diag" class="diag-bar">
        <span>${labsDone[2] ? `Word "${passkey}" decoded from binary ASCII!` : 'Fill in BOTH the Denary number and the Letter for all 3 bytes, then click Check Word!'}</span>
        ${labsDone[2] ? '' : `<button type="button" id="d5-asc-unlock" class="btn btn-gold">Check Word</button>`}
      </div>
    `;

    host.querySelectorAll('[data-at-row]').forEach(btn => {
      btn.addEventListener('click', () => {
        const r = parseInt(btn.dataset.atRow, 10), bi = parseInt(btn.dataset.atBi, 10);
        asciiTallies[r][bi] = !asciiTallies[r][bi];
        SoundFX.click();
        renderASCIILab(host);
      });
    });

    host.querySelectorAll('.d5-den-in').forEach(inp => {
      inp.addEventListener('input', () => {
        const i = parseInt(inp.dataset.idx, 10);
        asciiDenary[i] = inp.value;
        const n = parseInt(inp.value, 10);
        host.querySelectorAll('[data-ref-code]').forEach(el => {
          const rc = parseInt(el.dataset.refCode, 10);
          const match = asciiDenary.some(v => parseInt(v, 10) === rc);
          el.style.background = match ? 'rgba(255, 209, 102, 0.28)' : 'rgba(0, 232, 255, 0.08)';
          el.style.borderColor = match ? 'var(--gold)' : 'rgba(0, 232, 255, 0.22)';
          el.style.color = match ? '#ffffff' : 'var(--text-secondary)';
        });
        const hintEl = host.querySelector(`.d5-pipe-hint[data-idx="${i}"]`);
        if (hintEl) {
          if (n === codes[i]) {
            hintEl.style.color = 'var(--lime)';
            hintEl.textContent = `✓ ${n} found! Look at ${n} in the table below.`;
            SoundFX.click();
          } else if (n >= 65 && n <= 90) {
            hintEl.style.color = 'var(--cyan)';
            hintEl.textContent = `${n} = '${String.fromCharCode(n)}' — double-check your 1 columns!`;
          } else {
            hintEl.style.color = 'var(--text-muted)';
            hintEl.textContent = 'Type the Denary sum, then its letter';
          }
        }
      });
    });

    host.querySelectorAll('.d5-ascii-in').forEach(inp => {
      inp.addEventListener('input', () => {
        const i = parseInt(inp.dataset.idx, 10);
        asciiInputs[i] = (inp.value || '').toUpperCase().replace(/[^A-Z]/g, '');
        inp.value = asciiInputs[i];
        if (asciiInputs[i] && i < 2) host.querySelector(`.d5-ascii-in[data-idx="${i + 1}"]`)?.focus();
      });
    });

    document.getElementById('d5-asc-unlock')?.addEventListener('click', (e) => {
      const denFilled = asciiDenary.every((v, i) => parseInt(v, 10) === codes[i]);
      const lettersOk = asciiInputs.join('') === passkey;
      totalCount++;
      const ok = denFilled && lettersOk;
      GameState.recordSkill('dataRep', ok);
      if (ok) {
        correctCount++; score += Math.round(260 * (pro ? 2 : 1));
        SoundFX.success(); FX.burstEl(e.currentTarget, '#ffd166', 32); completeLab(2, 200);
      } else {
        SoundFX.softBump(); FX.shake(4);
        // Progressive hint: point only to the first letter that needs checking (don't leak all 3 answers!)
        const badIdx = codes.findIndex((c, i) => parseInt(asciiDenary[i], 10) !== c || asciiInputs[i] !== passkey[i]);
        const bArr = UI.valueToBits(codes[badIdx], 8);
        const litWeights = [];
        bArr.forEach((b, bi) => { if (b) litWeights.push(Math.pow(2, 7 - bi)); });
        const d = document.getElementById('d5-asc-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = `Check <strong>Letter #${badIdx + 1}</strong>: make sure both its Denary number and Letter are filled! Lit columns: <strong>${litWeights.join(' + ')}</strong>.`;
      }
    });
  }

  // ==================== STUDIO 4: 4-BIT SOUND SAMPLING LAB (NO BUTTON-DESTROYING LOOP!) ====================
  function startScopeLoop() {
    stopScope();
    const cv = document.getElementById('d5-scope-cv');
    if (!cv) return;
    const c = cv.getContext('2d');

    function draw() {
      if (activeLab !== 3 || !document.getElementById('d5-scope-cv')) { stopScope(); return; }
      scopeRafId = requestAnimationFrame(draw);
      const W = cv.clientWidth || 720, H = cv.clientHeight || 124;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      c.clearRect(0, 0, W, H);
      const calm = GameState.get().reducedMotion;

      const padL = 82, padR = 18, padT = 16, padB = 18;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const yForVal = (v) => padT + plotH * (1 - v / 15);
      // Smooth reference analogue wave passing smoothly through 4, 7, 11, 15
      const smoothY = (u) => {
        const s = u * 3;
        const idx = Math.min(2, Math.floor(s));
        const f = s - idx;
        const mu = (1 - Math.cos(f * Math.PI)) / 2;
        return WAVE_TARGET[idx] * (1 - mu) + WAVE_TARGET[idx + 1] * mu;
      };

      c.fillStyle = '#040814';
      c.fillRect(0, 0, W, H);
      [0, 5, 10, 15].forEach(lvl => {
        const y = yForVal(lvl);
        c.strokeStyle = 'rgba(148, 179, 224, 0.14)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(padL, y); c.lineTo(W - padR, y); c.stroke();
        c.fillStyle = '#9db2d9';
        c.font = '700 12px "JetBrains Mono", monospace';
        c.textAlign = 'right'; c.textBaseline = 'middle';
        c.fillText(`${lvl} (${lvl.toString(2).padStart(4, '0')})`, padL - 8, y);
      });

      if (highDetailPreview) {
        // High-Detail 16-sample comparison bars showing why higher sample rate captures the wave better!
        const sw = plotW / 16;
        for (let k = 0; k < 16; k++) {
          const v = Math.round(smoothY((k + 0.5) / 16));
          const x = padL + k * sw + 2;
          const topY = yForVal(v), baseY = yForVal(0);
          c.fillStyle = 'rgba(192, 132, 252, 0.28)';
          c.fillRect(x, topY, sw - 4, baseY - topY);
          c.strokeStyle = '#c084fc'; c.lineWidth = 1.5;
          c.strokeRect(x, topY, sw - 4, Math.max(2, baseY - topY));
        }
      } else {
        // Student's 4 digital amplitude sample bars
        const stepW = plotW / 4;
        for (let s = 0; s < 4; s++) {
          const cur = UI.bitsToValue(synthSamples[s]);
          const targ = WAVE_TARGET[s];
          const x = padL + s * stepW + 8;
          const bw = stepW - 16;
          const topY = yForVal(cur);
          const baseY = yForVal(0);
          const matched = cur === targ;
          const isPlay = dawLooping && synthPlayStep === s;

          c.save();
          c.fillStyle = matched ? 'rgba(163, 247, 27, 0.24)' : 'rgba(0, 232, 255, 0.22)';
          c.fillRect(x, topY, bw, baseY - topY);
          c.strokeStyle = isPlay ? '#ffffff' : (matched ? '#a3f71b' : '#00e8ff');
          c.lineWidth = isPlay ? 3 : 2;
          if (isPlay && !calm) { c.shadowColor = '#00e8ff'; c.shadowBlur = 12; }
          c.strokeRect(x, topY, bw, Math.max(2, baseY - topY));
          c.restore();
        }
      }

      // Smooth golden Target Analogue Wave overlay
      c.save();
      c.strokeStyle = '#ffd166'; c.lineWidth = 2.4; c.setLineDash([7, 5]);
      c.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        const x = padL + u * plotW;
        const y = yForVal(smoothY(u));
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
      c.setLineDash([]);
      if (!highDetailPreview) {
        const stepW = plotW / 4;
        for (let s = 0; s < 4; s++) {
          const cx = padL + (s + 0.5) * stepW;
          const cy = yForVal(WAVE_TARGET[s]);
          c.fillStyle = '#040814';
          c.beginPath(); c.arc(cx, cy, 6, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#ffd166'; c.lineWidth = 2.2; c.stroke();
        }
      }
      c.restore();

      if (dawLooping && synthPlayStep >= 0 && !highDetailPreview) {
        const stepW = plotW / 4;
        const elapsed = Math.min(1, (performance.now() - synthStepTime) / 360);
        const playX = padL + (synthPlayStep + elapsed) * stepW;
        c.save();
        c.strokeStyle = '#ff3b9a'; c.lineWidth = 2.5;
        if (!calm) { c.shadowColor = '#ff3b9a'; c.shadowBlur = 10; }
        c.beginPath(); c.moveTo(playX, padT); c.lineTo(playX, padT + plotH); c.stroke();
        c.restore();
      }
    }
    draw();
  }

  function highlightActiveSynthCard() {
    if (!root) return;
    root.querySelectorAll('.synth-card').forEach((card, idx) => {
      card.classList.toggle('playing', dawLooping && synthPlayStep === idx);
    });
  }

  function renderSynthLab(host) {
    const pro = GameState.get().proMode;
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <h2 style="margin:0;font-size:20px">4-Bit Sound Lab: Sample Wave Heights 4 &rarr; 7 &rarr; 11 &rarr; 15</h2>
        <div style="display:flex;gap:7px;flex-wrap:wrap">
          <button type="button" id="d5-detail-toggle" class="btn btn-sm ${highDetailPreview ? 'btn-gold' : ''}">
            ${highDetailPreview ? 'Back to My 4 Samples' : 'Compare: 16 Samples (High Detail)'}
          </button>
          <button type="button" id="d5-play-target" class="btn btn-sm">Hear Target</button>
          <button type="button" id="d5-toggle-loop" class="btn btn-sm ${dawLooping ? 'btn-magenta' : 'btn-primary'}">${dawLooping ? 'Stop Loop' : 'Play My Wave'}</button>
        </div>
      </div>

      <div class="learn-strip" style="border-color:rgba(163,247,27,0.35);background:rgba(163,247,27,0.06)">
        <span><strong>How Computers Store Sound:</strong> Microphones measure a wave's <strong>height (amplitude)</strong> thousands of times per second and save each sample in binary! Toggle the <strong>4-bit samples (0–15)</strong> below — or click <strong>Compare: 16 Samples</strong> to see how higher sample rates capture smoother detail (using more binary data).</span>
      </div>

      <canvas id="d5-scope-cv" style="width:100%;height:124px;border-radius:14px;border:1.5px solid var(--border-subtle);background:#040814"></canvas>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
        ${WAVE_TARGET.map((targ, s) => {
          const cur = UI.bitsToValue(synthSamples[s]);
          const matched = cur === targ;
          return `
            <div class="synth-card${dawLooping && synthPlayStep === s ? ' playing' : ''}" data-card="${s}" style="padding:10px;border-radius:14px;background:rgba(6,11,26,0.92);
              border:1.5px solid ${matched && !pro ? 'var(--lime)' : 'var(--border-subtle)'};display:flex;flex-direction:column;align-items:center;gap:8px">
              <div style="font-size:13px;font-weight:700;color:var(--gold)">Sample ${s + 1} &middot; Height: ${targ}</div>
              <div style="display:flex;gap:4px">
                ${synthSamples[s].map((b, bi) => `
                  <button type="button" class="btn btn-sm" data-s="${s}" data-bi="${bi}" aria-pressed="${b ? 'true' : 'false'}" style="min-width:36px;padding:4px 2px;flex-direction:column;gap:1px;
                    background:${b ? 'var(--cyan)' : ''};color:${b ? '#041020' : ''}">
                    <span style="font-size:12px;font-family:var(--font-mono);opacity:0.85">${pro ? '?' : Math.pow(2, 3 - bi)}</span>
                    <span style="font-size:14px;font-weight:700;font-family:var(--font-mono)">${b}</span>
                  </button>
                `).join('')}
              </div>
              <div style="font-size:13px;font-family:var(--font-mono);color:${matched && !pro ? 'var(--lime)' : 'var(--text-secondary)'}">
                ${pro ? synthSamples[s].join('') : `${synthSamples[s].join('')} = ${cur}${matched ? ' ✓' : ''}`}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div id="d5-syn-diag" class="diag-bar">
        <span>${labsDone[3] ? 'Sound Lab Complete! More samples per second = smoother sound, but larger binary files.' : 'Match all 4 sample heights to 4, 7, 11, and 15 — click "Play My Wave" to listen while you edit!'}</span>
        ${labsDone[3] ? '' : `<button type="button" id="d5-syn-lock" class="btn btn-lime">Check My Wave</button>`}
      </div>
    `;

    startScopeLoop();

    document.getElementById('d5-detail-toggle').addEventListener('click', () => {
      highDetailPreview = !highDetailPreview;
      SoundFX.click();
      renderSynthLab(host);
    });

    host.querySelectorAll('[data-s]').forEach(btn => btn.addEventListener('click', () => {
      const s = parseInt(btn.dataset.s, 10), bi = parseInt(btn.dataset.bi, 10);
      highDetailPreview = false;
      synthSamples[s][bi] = synthSamples[s][bi] ? 0 : 1;
      SoundFX.playNote4Bit(UI.bitsToValue(synthSamples[s]), 0.22);
      renderSynthLab(host);
    }));

    document.getElementById('d5-play-target').addEventListener('click', () => {
      WAVE_TARGET.forEach((v, i) => SoundFX.playNote4Bit(v, 0.25, i * 0.22));
    });

    // CRITICAL ACCESSIBILITY FIX: Never rebuild buttons inside setInterval — toggle CSS highlight class only!
    document.getElementById('d5-toggle-loop').addEventListener('click', () => {
      highDetailPreview = false;
      if (dawLooping) {
        dawLooping = false; synthPlayStep = -1;
        if (synthLoopTimer) { clearInterval(synthLoopTimer); synthLoopTimer = null; }
        renderSynthLab(host);
      } else {
        dawLooping = true; synthPlayStep = 0; synthStepTime = performance.now();
        const btn = document.getElementById('d5-toggle-loop');
        if (btn) { btn.textContent = 'Stop Loop'; btn.className = 'btn btn-sm btn-magenta'; }
        const tick = () => {
          if (!dawLooping) return;
          synthStepTime = performance.now();
          SoundFX.playNote4Bit(UI.bitsToValue(synthSamples[synthPlayStep]), 0.22);
          highlightActiveSynthCard();
          synthPlayStep = (synthPlayStep + 1) % 4;
        };
        tick();
        synthLoopTimer = setInterval(tick, 360);
      }
    });

    document.getElementById('d5-syn-lock')?.addEventListener('click', (e) => {
      totalCount++;
      const ok = WAVE_TARGET.every((t, i) => UI.bitsToValue(synthSamples[i]) === t);
      GameState.recordSkill('dataRep', ok);
      if (ok) {
        correctCount++; score += Math.round(260 * (pro ? 2 : 1));
        WAVE_TARGET.forEach((v, i) => SoundFX.playNote4Bit(v, 0.28, i * 0.16));
        FX.burstEl(e.currentTarget, '#a3f71b', 30);
        completeLab(3, 200);
      } else {
        SoundFX.softBump(); FX.shake(4);
        const d = document.getElementById('d5-syn-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = 'Match all 4 sample heights to <strong>4, 7, 11, and 15</strong> in 4-bit binary!';
      }
    });
  }

  function onProModeChanged() { renderShell(); }

  return { start, stop, switchLab, onProModeChanged };
})();

App.registerDistrict('d5', District5);
