// LEVEL 5: THE DATA FOUNDRY — 4 High-Craft Interactive Data Representation Studios
// (1) Pixel Holo-Forge + Live Hologram Preview, (2) Additive RGB Spotlights Canvas,
// (3) 3-Step Binary → Denary → ASCII Pipeline, (4) 60fps Oscilloscope 4-Bit Wave Synth DAW!

const District5 = (() => {
  let root = null;
  let score = 0, correctCount = 0, totalCount = 0;
  let activeLab = 0;
  let labsDone = [false, false, false, false];
  let synthLoopTimer = null;
  let synthPlayStep = -1;
  let synthStepTime = 0;
  let scopeRafId = null;

  // Lab 1: Pixel Forge (8x8 retro space-invader sprite)
  const SPRITE_ROWS = [24, 60, 126, 219, 255, 90, 129, 66];
  const EDIT_ROWS = [1, 2, 3, 5];
  let pixGrid = [], pixRowStep = 0;

  // Lab 2: RGB Additive Light Mixer
  const RGB_TARGETS = [
    { name: 'Electric Cyan', r: 0,   g: 255, b: 255, hint: 'Mix full Green (255 = all 1s) + full Blue (255 = all 1s) with Red OFF (0)!' },
    { name: 'Cyber Violet',  r: 192, g: 0,   b: 255, hint: 'Mix Red 192 (128 + 64) + Blue 255 (all 1s) with Green OFF (0)!' },
  ];
  let rgbIdx = 0;
  let rgbBits = { r: new Array(8).fill(0), g: new Array(8).fill(0), b: new Array(8).fill(0) };

  // Lab 3: ASCII Cipher Terminal (Binary -> Denary -> Letter)
  const PASSKEYS = ['BIT', 'CPU', 'RAM'];
  let passkey = 'BIT', asciiInputs = ['', '', ''], asciiDenary = ['', '', ''];

  // Lab 4: 4-Bit Digital Wave Synth DAW
  const MELODY_TARGET = [4, 7, 11, 15];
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
    synthSamples = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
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
      { label: 'Labs Online', val: `${labsDone.filter(Boolean).length}/4`, color: 'var(--violet)' },
      { label: 'Score', val: score.toLocaleString(), color: 'var(--lime)' },
    ]);
  }

  function completeLab(idx, pts) {
    stopLoop();
    if (!labsDone[idx]) {
      labsDone[idx] = true; score += pts;
      SoundFX.rankUp(); FX.confetti(32);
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
          <button class="btn btn-sm ${activeLab === i ? 'btn-primary' : (labsDone[i] ? 'btn-lime' : '')}" onclick="District5.switchLab(${i})">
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

  // ==================== LAB 1: PIXEL HOLO-FORGE ====================
  function drawHoloSpritePreview(cv, grid, activeRow) {
    if (!cv) return;
    const c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    c.clearRect(0, 0, W, H);
    // Hologram backdrop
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
          c.shadowColor = r === activeRow ? '#ffd166' : '#00e8ff';
          c.shadowBlur = 10;
          c.fillRect(x + 1, y + 1, cell - 2, cell - 2);
          c.restore();
        } else {
          c.fillStyle = r === activeRow ? 'rgba(255, 209, 102, 0.10)' : 'rgba(255, 255, 255, 0.04)';
          c.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        }
      }
    }
    // Subtle hologram scanlines
    c.fillStyle = 'rgba(0, 232, 255, 0.06)';
    for (let sy = 0; sy < H; sy += 4) c.fillRect(0, sy, W, 1);
  }

  function renderPixelLab(host) {
    const pro = GameState.get().proMode;
    const curRow = EDIT_ROWS[Math.min(pixRowStep, EDIT_ROWS.length - 1)];
    const targetDen = SPRITE_ROWS[curRow];
    const curVal = UI.bitsToValue(pixGrid[curRow]);
    const diff = targetDen - curVal;
    const needClass = diff === 0 ? 'need-exact' : (diff < 0 ? 'need-over' : 'need-under');
    const needLabel = diff === 0 ? 'EXACT MATCH' : (diff > 0 ? `+${diff} more` : `Over by ${Math.abs(diff)}`);

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <h2 style="margin:0;font-size:20px">Pixel Holo-Forge: Rebuild the 8&times;8 Sprite</h2>
        <span class="mod-chip">Row ${Math.min(pixRowStep + 1, EDIT_ROWS.length)} of ${EDIT_ROWS.length} &middot; 1 Bit per Pixel</span>
      </div>

      <div class="learn-strip">
        <span><strong>How Computers Store Images:</strong> Every bitmap image is a grid of tiny pixels. Here, <strong>0 = dark</strong> and <strong>1 = lit</strong>, so every 8-pixel row is saved as one 8-bit binary byte!</span>
      </div>

      <div style="display:flex;gap:20px;align-items:center;justify-content:center;flex-wrap:wrap;flex:1">
        <div>
          <div style="display:grid;grid-template-columns:repeat(8,26px);gap:3px;padding:0 7px 5px;text-align:center;font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--gold)">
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
              ${!pro ? `
                <div class="math-hud">
                  <div class="math-chip target" style="min-width:94px">
                    <div class="math-chip-lbl">Row #${curRow + 1} Target</div>
                    <div class="math-chip-val">${targetDen}</div>
                  </div>
                  <div class="math-chip current" style="min-width:94px">
                    <div class="math-chip-lbl">Your Row</div>
                    <div class="math-chip-val">${curVal}</div>
                  </div>
                  <div class="math-chip ${needClass}" style="min-width:110px">
                    <div class="math-chip-lbl">Still Needed</div>
                    <div class="math-chip-val" style="font-size:16px">${needLabel}</div>
                  </div>
                </div>
              ` : `
                <div class="metric-box" style="border:1.5px solid var(--gold);padding:10px">
                  <div class="metric-label">Paint Row #${curRow + 1} to Denary</div>
                  <div class="metric-val" style="font-size:34px;color:var(--gold)">${targetDen}</div>
                </div>
              `}
              <div style="font-size:13px;color:var(--text-secondary)">Click pixels in the glowing gold-outlined <strong>Row #${curRow + 1}</strong> to turn bits ON (1) or OFF (0).</div>
              <button id="d5-pix-lock" class="btn ${diff === 0 && !pro ? 'btn-lime' : 'btn-primary'}">Project Row #${curRow + 1}</button>
              <div id="d5-pix-diag" class="diag-bar"><span>${pro ? 'Pro Mode active: place values hidden.' : `Row Sum: <strong style="font-family:var(--font-mono)">${UI.formatBreakdown(pixGrid[curRow])} = ${curVal}</strong>`}</span></div>
            `
          }
        </div>
      </div>
    `;

    const gridEl = document.getElementById('d5-pix-grid');
    pixGrid.forEach((rowBits, r) => rowBits.forEach((b, c) => {
      const cell = document.createElement('div');
      const editable = !labsDone[0] && r === curRow;
      cell.className = `pix-cell${b ? ' lit' : ''}${editable ? ' row-active' : ''}`;
      if (editable) {
        cell.addEventListener('click', () => {
          pixGrid[r][c] = pixGrid[r][c] ? 0 : 1;
          SoundFX.bitFlip(pixGrid[r][c] === 1, 7 - c);
          renderPixelLab(host);
        });
      }
      gridEl.appendChild(cell);
    }));

    drawHoloSpritePreview(document.getElementById('d5-holo-cv'), pixGrid, labsDone[0] ? -1 : curRow);

    document.getElementById('d5-pix-lock')?.addEventListener('click', (e) => {
      totalCount++;
      const ok = UI.bitsToValue(pixGrid[curRow]) === targetDen;
      GameState.recordSkill('dataRep', ok);
      if (ok) {
        correctCount++; score += 150; SoundFX.combo(pixRowStep + 1); FX.burstEl(e.currentTarget, '#00e8ff', 24);
        pixRowStep++; updateMetrics();
        if (pixRowStep >= EDIT_ROWS.length) completeLab(0, 200);
        else renderPixelLab(host);
      } else {
        SoundFX.softBump(); FX.shake(4);
        const df = targetDen - UI.bitsToValue(pixGrid[curRow]);
        const d = document.getElementById('d5-pix-diag');
        d.className = 'diag-bar hint';
        d.innerHTML = `<span>Row #${curRow + 1} equals <strong>${UI.bitsToValue(pixGrid[curRow])}</strong> — needs <strong>${df > 0 ? `+${df} more` : `${Math.abs(df)} less`}</strong>.</span>`;
      }
    });
  }

  // ==================== LAB 2: ADDITIVE RGB SPOTLIGHTS LAB ====================
  function drawRGBSpotlights(cv, rV, gV, bV, tr, tg, tb) {
    if (!cv) return;
    const c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#040814';
    c.fillRect(0, 0, W, H);

    // Draw 3 overlapping additive light spotlights (Red, Green, Blue) on the left/center
    const cx = W * 0.34, cy = H * 0.54, rad = 42, off = 20;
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

    // Subtle wireframe circle outlines so empty channels are still clear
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

    // Divider arrow
    c.fillStyle = '#ffd166';
    c.font = '700 18px "JetBrains Mono", monospace';
    c.fillText('=', W * 0.61, H * 0.55);

    // Resulting blended orb + Target swatch comparison on right
    const drawOrb = (ox, oy, rr, gg, bb, label, sub) => {
      const og = c.createRadialGradient(ox - 8, oy - 8, 3, ox, oy, 26);
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.35, `rgb(${rr},${gg},${bb})`);
      og.addColorStop(1, '#081022');
      c.save();
      c.fillStyle = og;
      c.shadowColor = `rgb(${rr},${gg},${bb})`;
      c.shadowBlur = 16;
      c.beginPath(); c.arc(ox, oy, 24, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 1.6; c.stroke();
      c.restore();

      c.fillStyle = '#e2ecff';
      c.font = '700 12px "Space Grotesk", sans-serif';
      c.fillText(label, ox, oy - 32);
      c.fillStyle = '#9db2d9';
      c.font = '700 12px "JetBrains Mono", monospace';
      c.fillText(sub, ox, oy + 41);
    };

    const hex = '#' + [rV, gV, bV].map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
    const thex = '#' + [tr, tg, tb].map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
    drawOrb(W * 0.72, H * 0.54, rV, gV, bV, 'YOUR MIX', hex);
    drawOrb(W * 0.89, H * 0.54, tr, tg, tb, 'TARGET', thex);
  }

  function renderRGBLab(host) {
    const t = RGB_TARGETS[Math.min(rgbIdx, RGB_TARGETS.length - 1)];
    const rV = UI.bitsToValue(rgbBits.r), gV = UI.bitsToValue(rgbBits.g), bV = UI.bitsToValue(rgbBits.b);
    const pro = GameState.get().proMode;

    const chRow = (ch, label, color, targ) => {
      const val = UI.bitsToValue(rgbBits[ch]);
      const ok = val === targ;
      return `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 11px;border-radius:12px;background:rgba(7,12,26,0.9);border:1.5px solid ${ok ? 'var(--lime)' : color}">
          <div style="width:128px;font-weight:700;font-size:13px;color:${color};font-family:var(--font-mono)">${label}: ${val} <span style="color:var(--text-muted)">/ ${targ}</span></div>
          <div style="display:flex;gap:4px;flex:1;justify-content:center;flex-wrap:wrap">
            ${rgbBits[ch].map((bit, i) => `
              <button class="btn btn-sm" data-ch="${ch}" data-i="${i}" style="min-width:44px;padding:4px 3px;flex-direction:column;gap:1px;
                background:${bit ? color : 'rgba(20,30,58,0.9)'};color:${bit ? '#050d18' : 'var(--text-secondary)'}">
                <span style="font-size:12px;font-family:var(--font-mono);opacity:0.88">${pro ? '?' : Math.pow(2, 7 - i)}</span>
                <span style="font-size:15px;font-weight:700;font-family:var(--font-mono)">${bit}</span>
              </button>
            `).join('')}
          </div>
          <button class="btn btn-sm" data-fill="${ch}">255</button>
          <button class="btn btn-sm" data-zero="${ch}">0</button>
        </div>
      `;
    };

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <h2 style="margin:0;font-size:20px">RGB Light Lab: Mix &ldquo;${t.name}&rdquo; (${rgbIdx + 1}/${RGB_TARGETS.length})</h2>
        <span class="mod-chip">Target: R:${t.r} &middot; G:${t.g} &middot; B:${t.b}</span>
      </div>

      <div class="learn-strip" style="border-color:rgba(255, 59, 154, 0.35);background:rgba(255, 59, 154, 0.06)">
        <span><strong>How Computers Store Colour:</strong> Every screen pixel shines three tiny LEDs — <strong>Red, Green, and Blue</strong>. Each channel uses one 8-bit byte (<strong>0 = OFF</strong> to <strong>255 = full power</strong>) to mix over 16.7 million colours!</span>
      </div>

      <canvas id="d5-rgb-cv" width="680" height="122" style="width:100%;max-width:680px;height:122px;margin:0 auto;border-radius:14px;border:1.5px solid var(--border-subtle);background:#040814"></canvas>

      ${chRow('r', 'RED', '#ff4d6d', t.r)}
      ${chRow('g', 'GREEN', '#22ff88', t.g)}
      ${chRow('b', 'BLUE', '#38a3ff', t.b)}

      <div id="d5-rgb-diag" class="diag-bar">
        <span>${labsDone[1] ? 'RGB Lab Complete! Three 8-bit bytes (24 bits per pixel) create True Colour on screens.' : t.hint}</span>
        ${labsDone[1] ? '' : `<button id="d5-rgb-lock" class="btn ${rV === t.r && gV === t.g && bV === t.b ? 'btn-lime' : 'btn-magenta'}">Lock Orb Colour</button>`}
      </div>
    `;

    drawRGBSpotlights(document.getElementById('d5-rgb-cv'), rV, gV, bV, t.r, t.g, t.b);

    host.querySelectorAll('[data-ch]').forEach(btn => btn.addEventListener('click', () => {
      const ch = btn.dataset.ch, i = parseInt(btn.dataset.i, 10);
      rgbBits[ch][i] = rgbBits[ch][i] ? 0 : 1; SoundFX.bitFlip(rgbBits[ch][i] === 1, 7 - i); renderRGBLab(host);
    }));
    host.querySelectorAll('[data-fill]').forEach(btn => btn.addEventListener('click', () => { rgbBits[btn.dataset.fill] = new Array(8).fill(1); SoundFX.bitFlip(true, 7); renderRGBLab(host); }));
    host.querySelectorAll('[data-zero]').forEach(btn => btn.addEventListener('click', () => { rgbBits[btn.dataset.zero] = new Array(8).fill(0); SoundFX.bitFlip(false, 0); renderRGBLab(host); }));

    document.getElementById('d5-rgb-lock')?.addEventListener('click', (e) => {
      totalCount++;
      const ok = rV === t.r && gV === t.g && bV === t.b;
      GameState.recordSkill('dataRep', ok);
      if (ok) {
        correctCount++; score += 200; SoundFX.success(); FX.burstEl(e.currentTarget, `rgb(${t.r},${t.g},${t.b})`, 32);
        rgbIdx++; rgbBits = { r: new Array(8).fill(0), g: new Array(8).fill(0), b: new Array(8).fill(0) };
        if (rgbIdx >= RGB_TARGETS.length) completeLab(1, 200); else renderRGBLab(host);
      } else {
        SoundFX.softBump(); FX.shake(4);
        const d = document.getElementById('d5-rgb-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = `Target is <strong>R:${t.r}, G:${t.g}, B:${t.b}</strong> (yours: R:${rV}, G:${gV}, B:${bV}).`;
      }
    });
  }

  // ==================== LAB 3: 3-STEP ASCII CIPHER PIPELINE ====================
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
        <h2 style="margin:0;font-size:20px">ASCII Cipher Terminal: Decode the 3-Letter Passkey</h2>
        <span class="mod-chip">Step 1: Binary &rarr; Step 2: Denary &rarr; Step 3: Letter</span>
      </div>

      <div class="learn-strip" style="border-color:rgba(255, 209, 102, 0.35);background:rgba(255, 209, 102, 0.06)">
        <span><strong>How Computers Store Text:</strong> Every keyboard character has a unique 8-bit <strong>ASCII</strong> code number (e.g., <strong>A = 65</strong>). Add the glowing <strong>1</strong> place values to find the Denary number, then look up its letter below!</span>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px">
        ${codes.map((code, i) => {
          const bArr = UI.valueToBits(code, 8);
          const denGuess = parseInt(asciiDenary[i], 10);
          const denOk = denGuess === code;
          return `
            <div style="padding:12px;border-radius:14px;background:#050b1a;border:1.5px solid ${denOk ? 'var(--lime)' : 'rgba(0,232,255,0.32)'};display:flex;flex-direction:column;gap:8px;align-items:center">
              <div style="font-size:12px;font-weight:700;color:var(--gold)">BYTE #${i + 1} PIPELINE</div>
              <div style="display:flex;gap:3px;justify-content:center;flex-wrap:wrap">
                ${bArr.map((b, bi) => `
                  <div style="min-width:26px;padding:3px 2px;border-radius:6px;text-align:center;font-family:var(--font-mono);
                    background:${b ? 'rgba(0,232,255,0.22)' : 'rgba(255,255,255,0.04)'};border:1px solid ${b ? 'var(--cyan)' : 'rgba(255,255,255,0.12)'}">
                    <div style="font-size:12px;color:${pro ? 'rgba(255,255,255,0.22)' : 'var(--gold)'}">${pro ? '?' : Math.pow(2, 7 - bi)}</div>
                    <div style="font-size:14px;font-weight:700;color:${b ? '#ffffff' : 'var(--text-muted)'}">${b}</div>
                  </div>
                `).join('')}
              </div>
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
                ${denOk ? `✓ Denary ${code} matches letter ${String.fromCharCode(code)} in table!` : 'Add the glowing 1 columns above'}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="padding:10px 12px;border-radius:12px;background:rgba(6,11,26,0.92);border:1px solid var(--border-subtle)">
        <div style="font-size:12px;font-weight:700;color:var(--gold);margin-bottom:6px">ASCII Lookup Table (Uppercase Letters A = 65 through Z = 90):</div>
        <div style="display:flex;flex-wrap:wrap;gap:5px">${refLetters.join('')}</div>
      </div>

      <div id="d5-asc-diag" class="diag-bar">
        <span>${labsDone[2] ? `Passkey "${passkey}" cracked from binary ASCII!` : 'Tip: Every uppercase letter has the 64-bit ON (01000000 = 64), plus its position in the alphabet (A=1, B=2...).'}</span>
        ${labsDone[2] ? '' : `<button id="d5-asc-unlock" class="btn btn-gold">Unlock Vault</button>`}
      </div>
    `;

    host.querySelectorAll('.d5-den-in').forEach(inp => {
      inp.addEventListener('input', () => {
        const i = parseInt(inp.dataset.idx, 10);
        asciiDenary[i] = inp.value;
        const n = parseInt(inp.value, 10);
        // Highlight matching cell in ASCII table without full re-render (preserves typing focus!)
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
            hintEl.textContent = 'Add the glowing 1 columns above';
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
      totalCount++;
      const ok = asciiInputs.join('') === passkey;
      GameState.recordSkill('dataRep', ok);
      if (ok) {
        correctCount++; score += 260; SoundFX.success(); FX.burstEl(e.currentTarget, '#ffd166', 32); completeLab(2, 200);
      } else {
        SoundFX.softBump(); FX.shake(4);
        const hint = codes.map((c, i) => `Byte #${i + 1} = 64 + ${c - 64} (${c})`).join(' · ');
        const d = document.getElementById('d5-asc-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = `Check your binary sum: <strong>${hint}</strong>`;
      }
    });
  }

  // ==================== LAB 4: 60FPS OSCILLOSCOPE + LIVE 4-BIT DAW SYNTH ====================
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

      const padL = 78, padR = 18, padT = 16, padB = 18;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      const yForVal = (v) => padT + plotH * (1 - v / 15);

      // Background + grid lines for 0, 5, 10, 15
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

      const stepW = plotW / 4;

      // Student's stepped 4-bit digital sample bars
      for (let s = 0; s < 4; s++) {
        const cur = UI.bitsToValue(synthSamples[s]);
        const targ = MELODY_TARGET[s];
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
        if (isPlay) { c.shadowColor = '#00e8ff'; c.shadowBlur = 14; }
        c.strokeRect(x, topY, bw, Math.max(2, baseY - topY));
        c.restore();
      }

      // Smooth golden Target Melody Curve overlay
      c.save();
      c.strokeStyle = '#ffd166'; c.lineWidth = 2.4; c.setLineDash([7, 5]);
      c.beginPath();
      for (let s = 0; s < 4; s++) {
        const cx = padL + (s + 0.5) * stepW;
        const cy = yForVal(MELODY_TARGET[s]);
        if (s === 0) c.moveTo(cx, cy);
        else {
          const prevX = padL + (s - 0.5) * stepW;
          const prevY = yForVal(MELODY_TARGET[s - 1]);
          const midX = (prevX + cx) / 2;
          c.bezierCurveTo(midX, prevY, midX, cy, cx, cy);
        }
      }
      c.stroke();
      c.setLineDash([]);
      // Target node rings
      for (let s = 0; s < 4; s++) {
        const cx = padL + (s + 0.5) * stepW;
        const cy = yForVal(MELODY_TARGET[s]);
        c.fillStyle = '#040814';
        c.beginPath(); c.arc(cx, cy, 6, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#ffd166'; c.lineWidth = 2.2; c.stroke();
      }
      c.restore();

      // Sweeping Playhead Line when Live Loop is running
      if (dawLooping && synthPlayStep >= 0) {
        const elapsed = Math.min(1, (performance.now() - synthStepTime) / 340);
        const playX = padL + (synthPlayStep + elapsed) * stepW;
        c.save();
        c.strokeStyle = '#ff3b9a'; c.lineWidth = 2.5;
        c.shadowColor = '#ff3b9a'; c.shadowBlur = 12;
        c.beginPath(); c.moveTo(playX, padT); c.lineTo(playX, padT + plotH); c.stroke();
        c.restore();
      }
    }
    draw();
  }

  function renderSynthLab(host) {
    const pro = GameState.get().proMode;
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <h2 style="margin:0;font-size:20px">Wave Synth DAW: Match Notes 4 &rarr; 7 &rarr; 11 &rarr; 15</h2>
        <div style="display:flex;gap:8px">
          <button id="d5-play-target" class="btn btn-sm">Hear Target</button>
          <button id="d5-toggle-loop" class="btn btn-sm ${dawLooping ? 'btn-magenta' : 'btn-primary'}">${dawLooping ? 'Stop Live Loop' : 'Play Live Loop'}</button>
        </div>
      </div>

      <div class="learn-strip" style="border-color:rgba(163, 247, 27, 0.35);background:rgba(163, 247, 27, 0.06)">
        <span><strong>How Computers Store Sound:</strong> Microphones sample a sound wave as numbers. Toggle each note's <strong>4-bit binary sample (0–15)</strong> so the cyan bars rise right up to the dashed gold target wave!</span>
      </div>

      <canvas id="d5-scope-cv" style="width:100%;height:124px;border-radius:14px;border:1.5px solid var(--border-subtle);background:#040814"></canvas>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
        ${MELODY_TARGET.map((targ, s) => {
          const cur = UI.bitsToValue(synthSamples[s]);
          const matched = cur === targ;
          const isPlaying = dawLooping && synthPlayStep === s;
          return `
            <div style="padding:10px;border-radius:14px;background:${isPlaying ? 'rgba(0,232,255,0.14)' : 'rgba(6,11,26,0.92)'};
              border:1.5px solid ${isPlaying ? '#ffffff' : (matched ? 'var(--lime)' : 'var(--border-subtle)')};display:flex;flex-direction:column;align-items:center;gap:8px">
              <div style="font-size:13px;font-weight:700;color:var(--gold)">Note ${s + 1} &middot; Target: ${targ}</div>
              <div style="display:flex;gap:4px">
                ${synthSamples[s].map((b, bi) => `
                  <button class="btn btn-sm" data-s="${s}" data-bi="${bi}" style="min-width:36px;padding:4px 2px;flex-direction:column;gap:1px;
                    background:${b ? 'var(--cyan)' : ''};color:${b ? '#041020' : ''}">
                    <span style="font-size:12px;font-family:var(--font-mono);opacity:0.85">${pro ? '?' : Math.pow(2, 3 - bi)}</span>
                    <span style="font-size:14px;font-weight:700;font-family:var(--font-mono)">${b}</span>
                  </button>
                `).join('')}
              </div>
              <div style="font-size:13px;font-family:var(--font-mono);color:${matched ? 'var(--lime)' : 'var(--text-secondary)'}">
                ${pro ? synthSamples[s].join('') : `${synthSamples[s].join('')} = ${cur}`}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div id="d5-syn-diag" class="diag-bar">
        <span>${labsDone[3] ? 'Sound Lab Complete! Digital audio stores sound waves as streams of binary sample numbers.' : 'Click "Play Live Loop" and flip bits in real time to hear your 4-bit melody lock onto the gold wave!'}</span>
        ${labsDone[3] ? '' : `<button id="d5-syn-lock" class="btn btn-lime">Transmit Audio</button>`}
      </div>
    `;

    startScopeLoop();

    host.querySelectorAll('[data-s]').forEach(btn => btn.addEventListener('click', () => {
      const s = parseInt(btn.dataset.s, 10), bi = parseInt(btn.dataset.bi, 10);
      synthSamples[s][bi] = synthSamples[s][bi] ? 0 : 1;
      SoundFX.playNote4Bit(UI.bitsToValue(synthSamples[s]), 0.22);
      renderSynthLab(host);
    }));

    document.getElementById('d5-play-target').addEventListener('click', () => {
      MELODY_TARGET.forEach((v, i) => SoundFX.playNote4Bit(v, 0.25, i * 0.22));
    });
    document.getElementById('d5-toggle-loop').addEventListener('click', () => {
      if (dawLooping) {
        stopLoop(); renderSynthLab(host);
      } else {
        dawLooping = true; synthPlayStep = 0; synthStepTime = performance.now();
        const tick = () => {
          if (!dawLooping) return;
          synthStepTime = performance.now();
          SoundFX.playNote4Bit(UI.bitsToValue(synthSamples[synthPlayStep]), 0.22);
          renderSynthLab(host);
          synthPlayStep = (synthPlayStep + 1) % 4;
        };
        tick();
        synthLoopTimer = setInterval(tick, 340);
      }
    });

    document.getElementById('d5-syn-lock')?.addEventListener('click', (e) => {
      totalCount++;
      const ok = MELODY_TARGET.every((t, i) => UI.bitsToValue(synthSamples[i]) === t);
      GameState.recordSkill('dataRep', ok);
      if (ok) {
        correctCount++; score += 260;
        MELODY_TARGET.forEach((v, i) => SoundFX.playNote4Bit(v, 0.28, i * 0.16));
        FX.burstEl(e.currentTarget, '#a3f71b', 30);
        completeLab(3, 200);
      } else {
        SoundFX.softBump(); FX.shake(4);
        const d = document.getElementById('d5-syn-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = 'Match all 4 notes to targets <strong>4, 7, 11, 15</strong> in 4-bit binary!';
      }
    });
  }

  function onProModeChanged() { renderShell(); }

  return { start, stop, switchLab, onProModeChanged };
})();

App.registerDistrict('d5', District5);
