// DISTRICT 05: THE DATA FOUNDRY v2.0 — 4 Interactive Cyber-Studios
// (1) Pixel Holo-Forge, (2) Real-Time Shaded RGB Cyber-Orb, (3) CRT ASCII Cipher Terminal, (4) Live Looping 4-Bit DAW Synth!

const District5 = (() => {
  let root = null;
  let score = 0, correctCount = 0, totalCount = 0;
  let activeLab = 0;
  let labsDone = [false, false, false, false];
  let synthLoopTimer = null;
  let synthPlayStep = -1;

  // Lab 1: Pixel Forge (8x8 retro space-invader sprite)
  const SPRITE_ROWS = [24, 60, 126, 219, 255, 90, 129, 66];
  const EDIT_ROWS = [1, 2, 3, 5];
  let pixGrid = [], pixRowStep = 0;

  // Lab 2: Chroma Mixer (RGB 8-bit bytes + live 3D-shaded Orb + Hex bonus!)
  const RGB_TARGETS = [
    { name: 'Electric Cyan', r: 0,   g: 255, b: 255, hint: 'Red = 0, Green = 255 (all 1s), Blue = 255 (all 1s)!' },
    { name: 'Cyber Violet',  r: 192, g: 0,   b: 255, hint: 'Red = 192 (128 + 64), Green = 0, Blue = 255!' },
  ];
  let rgbIdx = 0;
  let rgbBits = { r: new Array(8).fill(0), g: new Array(8).fill(0), b: new Array(8).fill(0) };

  // Lab 3: ASCII Cipher Terminal
  const PASSKEYS = ['BIT', 'CPU', 'RAM'];
  let passkey = 'BIT', asciiInputs = ['', '', ''];

  // Lab 4: Live Looping 4-Bit DAW Synth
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
    synthSamples = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
    stopLoop();
    renderShell();
  }

  function stopLoop() {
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
    updateMetrics();
    const tabs = [
      { icon: '🖼️', name: '1. Pixel Forge' },
      { icon: '🎨', name: '2. RGB Orb Lab' },
      { icon: '🔤', name: '3. ASCII Cipher' },
      { icon: '🎵', name: '4. Wave Synth DAW' },
    ];
    root.innerHTML = `
      <div style="display:flex;gap:7px;flex-wrap:wrap;justify-content:center">
        ${tabs.map((t, i) => `
          <button class="btn btn-sm ${activeLab === i ? 'btn-primary' : (labsDone[i] ? 'btn-lime' : '')}" onclick="District5.switchLab(${i})">
            ${labsDone[i] ? '✅' : t.icon} ${t.name}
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
  function renderPixelLab(host) {
    const pro = GameState.get().proMode;
    const curRow = EDIT_ROWS[Math.min(pixRowStep, EDIT_ROWS.length - 1)];
    const targetDen = SPRITE_ROWS[curRow];
    const curVal = UI.bitsToValue(pixGrid[curRow]);

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div>
          <div style="font-size:11px;font-weight:900;color:var(--cyan);letter-spacing:1px">IMAGES IN BINARY • 1 BIT PER PIXEL (0=OFF, 1=ON)</div>
          <h2 style="margin:2px 0 0;font-size:19px">Pixel Holo-Forge: Project the Hidden 8×8 Sprite</h2>
        </div>
        <span class="mod-chip">Row ${Math.min(pixRowStep + 1, EDIT_ROWS.length)} / ${EDIT_ROWS.length}</span>
      </div>

      <div style="display:flex;gap:22px;align-items:center;justify-content:center;flex-wrap:wrap;flex:1">
        <div>
          <div style="display:grid;grid-template-columns:repeat(8,26px);gap:3px;padding:0 7px 4px;text-align:center;font-family:monospace;font-size:10px;font-weight:900;color:var(--gold)">
            ${[128,64,32,16,8,4,2,1].map(w => `<span>${pro ? '?' : w}</span>`).join('')}
          </div>
          <div class="pixel-grid" id="d5-pix-grid"></div>
        </div>

        <div style="max-width:330px;display:flex;flex-direction:column;gap:10px">
          ${labsDone[0]
            ? `<div class="diag-bar good"><span>✅ Hologram Complete! Every bitmap image is stored as rows of binary 0s and 1s!</span></div>`
            : `
              <div class="metric-box" style="border:2px solid var(--gold);padding:10px">
                <div class="metric-label">PAINT ROW #${curRow + 1} TO DENARY</div>
                <div class="metric-val" style="font-size:36px;color:var(--gold)">${targetDen}</div>
                <div style="font-size:11px;color:var(--text-dim);margin-top:3px">
                  ${pro ? 'Pro Mode active!' : `Row Value: <strong style="color:var(--cyan)">${curVal}</strong> (${UI.formatBreakdown(pixGrid[curRow])})`}
                </div>
              </div>
              <div style="font-size:12px;color:var(--text-dim)">Click cells in the glowing gold-outlined Row #${curRow + 1} to turn pixels ON (1) or OFF (0)!</div>
              <button id="d5-pix-lock" class="btn btn-primary">⚡ PROJECT ROW</button>
              <div id="d5-pix-diag" class="diag-bar"><span>Each lit pixel adds its top place-value weight!</span></div>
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

    document.getElementById('d5-pix-lock')?.addEventListener('click', (e) => {
      totalCount++;
      const ok = UI.bitsToValue(pixGrid[curRow]) === targetDen;
      GameState.recordSkill('dataRep', ok);
      if (ok) {
        correctCount++; score += 150; SoundFX.combo(pixRowStep + 1); FX.burstEl(e.currentTarget, '#00f0ff', 24);
        pixRowStep++; updateMetrics();
        if (pixRowStep >= EDIT_ROWS.length) completeLab(0, 200);
        else renderPixelLab(host);
      } else {
        SoundFX.softBump(); FX.shake(4);
        const diff = targetDen - UI.bitsToValue(pixGrid[curRow]);
        const d = document.getElementById('d5-pix-diag');
        d.className = 'diag-bar hint';
        d.innerHTML = `<span>💡 Row = <strong>${UI.bitsToValue(pixGrid[curRow])}</strong> — needs <strong>${diff > 0 ? `+${diff} more` : `${Math.abs(diff)} less`}</strong>!</span>`;
      }
    });
  }

  // ==================== LAB 2: 3D-SHADED RGB CYBER-ORB MIXER ====================
  function renderRGBLab(host) {
    const t = RGB_TARGETS[Math.min(rgbIdx, RGB_TARGETS.length - 1)];
    const rV = UI.bitsToValue(rgbBits.r), gV = UI.bitsToValue(rgbBits.g), bV = UI.bitsToValue(rgbBits.b);
    const hex = '#' + [rV, gV, bV].map(n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
    const pro = GameState.get().proMode;

    const chRow = (ch, label, color) => {
      const val = UI.bitsToValue(rgbBits[ch]);
      return `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 10px;border-radius:11px;background:rgba(7,12,26,0.88);border:1.5px solid ${color}">
          <div style="width:82px;font-weight:900;font-size:12px;color:${color}">${label}: ${val}</div>
          <div style="display:flex;gap:4px;flex:1;justify-content:center;flex-wrap:wrap">
            ${rgbBits[ch].map((bit, i) => `
              <button class="btn btn-sm" data-ch="${ch}" data-i="${i}" style="min-width:40px;padding:4px 2px;
                background:${bit ? color : 'rgba(20,30,58,0.9)'};color:${bit ? '#06101c' : 'var(--text-dim)'}">
                <div style="font-size:8px;opacity:0.85">${pro ? '?' : Math.pow(2, 7 - i)}</div>
                <div style="font-size:14px;font-weight:900">${bit}</div>
              </button>
            `).join('')}
          </div>
          <button class="btn btn-sm" data-fill="${ch}">255</button>
          <button class="btn btn-sm" data-zero="${ch}">0</button>
        </div>
      `;
    };

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div>
          <div style="font-size:11px;font-weight:900;color:var(--magenta);letter-spacing:1px">COLOURS IN BINARY • THREE 8-BIT RGB BYTES (0–255 EACH)</div>
          <h2 style="margin:2px 0 0;font-size:19px">RGB Orb Lab: Mix "${t.name}" (${rgbIdx + 1}/${RGB_TARGETS.length})</h2>
        </div>
        <div style="display:flex;align-items:center;gap:14px">
          <div style="text-align:center">
            <div style="font-size:9px;font-weight:800;color:var(--text-dim)">TARGET ORB</div>
            <div style="width:52px;height:52px;border-radius:50%;margin:2px auto;background:radial-gradient(circle at 32% 28%,#fff 0%,rgb(${t.r},${t.g},${t.b}) 42%,#070b18 100%);box-shadow:0 0 22px rgb(${t.r},${t.g},${t.b});border:2px solid #fff"></div>
            <div style="font-size:10px;font-family:monospace;color:var(--gold)">R:${t.r} G:${t.g} B:${t.b}</div>
          </div>
          <div style="text-align:center">
            <div style="font-size:9px;font-weight:800;color:var(--text-dim)">YOUR ORB (${hex})</div>
            <div style="width:52px;height:52px;border-radius:50%;margin:2px auto;background:radial-gradient(circle at 32% 28%,#fff 0%,rgb(${rV},${gV},${bV}) 42%,#070b18 100%);box-shadow:0 0 22px rgb(${rV},${gV},${bV});border:2px solid var(--cyan)"></div>
            <div style="font-size:10px;font-family:monospace;color:var(--cyan)">R:${rV} G:${gV} B:${bV}</div>
          </div>
        </div>
      </div>
      ${chRow('r', 'RED', '#ff4d6d')}
      ${chRow('g', 'GREEN', '#22ff88')}
      ${chRow('b', 'BLUE', '#38a3ff')}
      <div id="d5-rgb-diag" class="diag-bar">
        <span>${labsDone[1] ? '✅ RGB Lab Complete! Screens mix 3 bytes (Red, Green, Blue) to make 16.7 million colours!' : `Hint: ${t.hint}`}</span>
        ${labsDone[1] ? '' : `<button id="d5-rgb-lock" class="btn btn-magenta">🎨 LOCK ORB COLOUR</button>`}
      </div>
    `;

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
        d.querySelector('span').innerHTML = `💡 Target is <strong>R:${t.r}, G:${t.g}, B:${t.b}</strong> (yours: R:${rV}, G:${gV}, B:${bV}).`;
      }
    });
  }

  // ==================== LAB 3: CRT ASCII CIPHER TERMINAL ====================
  function renderASCIILab(host) {
    const codes = passkey.split('').map(ch => ch.charCodeAt(0));
    const pro = GameState.get().proMode;
    const refLetters = [];
    for (let c = 65; c <= 90; c++) {
      refLetters.push(`<span style="padding:2px 6px;border-radius:6px;background:rgba(0,240,255,0.08);border:1px solid rgba(0,240,255,0.2);font-family:monospace;font-size:11px"><strong style="color:var(--lime)">${String.fromCharCode(c)}</strong>=${c}</span>`);
    }

    host.innerHTML = `
      <div>
        <div style="font-size:11px;font-weight:900;color:var(--gold);letter-spacing:1px">TEXT IN BINARY • ASCII CHARACTER ENCODING (1 BYTE PER LETTER)</div>
        <h2 style="margin:2px 0 0;font-size:19px">CRT Cipher Terminal: Decode the 3-Letter Vault Passkey</h2>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
        ${codes.map((code, i) => `
          <div style="padding:12px;border-radius:14px;background:#040a16;border:2px solid rgba(156,255,0,0.35);text-align:center">
            <div style="font-size:10px;font-weight:800;color:var(--lime)">BYTE #${i + 1}</div>
            <div style="font-family:monospace;font-size:20px;font-weight:900;color:var(--cyan);letter-spacing:1.5px;margin:5px 0">${code.toString(2).padStart(8, '0')}</div>
            ${pro ? '' : '<div style="font-size:9px;font-family:monospace;color:var(--gold);margin-bottom:6px">128 64 32 16 8 4 2 1</div>'}
            <input class="cyber-input d5-ascii-in" data-idx="${i}" maxlength="1" value="${asciiInputs[i]}" placeholder="?" style="width:68px;text-transform:uppercase;font-size:24px;padding:4px" />
          </div>
        `).join('')}
      </div>
      <div style="padding:8px 10px;border-radius:11px;background:rgba(6,11,26,0.9);border:1px solid var(--border-subtle)">
        <div style="font-size:10px;font-weight:900;color:var(--gold);margin-bottom:5px">ASCII DECODER MATRIX (Convert 8-bit Binary → Denary → Letter):</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px">${refLetters.join('')}</div>
      </div>
      <div id="d5-asc-diag" class="diag-bar">
        <span>${labsDone[2] ? `✅ Passkey "${passkey}" cracked from binary ASCII!` : 'Hint: Every uppercase letter starts with 64 (01000000) + its alphabet position!'}</span>
        ${labsDone[2] ? '' : `<button id="d5-asc-unlock" class="btn btn-gold">🔓 UNLOCK VAULT</button>`}
      </div>
    `;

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
        const hint = codes.map((c, i) => `Byte #${i + 1} = 64 + ${c - 64}`).join(' • ');
        const d = document.getElementById('d5-asc-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = `💡 Check your binary math: ${hint}`;
      }
    });
  }

  // ==================== LAB 4: LIVE LOOPING 4-BIT DAW WAVE SYNTH ====================
  function renderSynthLab(host) {
    const pro = GameState.get().proMode;
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div>
          <div style="font-size:11px;font-weight:900;color:var(--lime);letter-spacing:1px">SOUND IN BINARY • LIVE 4-BIT DIGITAL AUDIO SEQUENCER</div>
          <h2 style="margin:2px 0 0;font-size:19px">Wave Synth DAW: Match Target Notes 4 → 7 → 11 → 15</h2>
        </div>
        <div style="display:flex;gap:7px">
          <button id="d5-play-target" class="btn btn-sm">🎧 Hear Target</button>
          <button id="d5-toggle-loop" class="btn btn-sm ${dawLooping ? 'btn-magenta' : 'btn-primary'}">${dawLooping ? '⏹ Stop Live Loop' : '▶ Live Loop Beat'}</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">
        ${MELODY_TARGET.map((targ, s) => {
          const cur = UI.bitsToValue(synthSamples[s]);
          const matched = cur === targ;
          const isPlaying = synthPlayStep === s;
          return `
            <div style="padding:10px;border-radius:14px;background:${isPlaying ? 'rgba(0,240,255,0.16)' : 'rgba(6,11,26,0.92)'};
              border:2px solid ${isPlaying ? '#fff' : (matched ? 'var(--lime)' : 'var(--border-subtle)')};display:flex;flex-direction:column;align-items:center;gap:7px;transition:all 0.1s">
              <div style="font-size:11px;font-weight:900;color:var(--gold)">NOTE ${s + 1} • TARGET: ${targ}</div>
              <div style="width:100%;height:70px;background:rgba(255,255,255,0.05);border-radius:9px;display:flex;align-items:flex-end;padding:4px">
                <div style="width:100%;height:${Math.max(8, Math.round((cur / 15) * 100))}%;border-radius:5px;transition:height 0.14s;
                  background:${matched ? 'var(--lime)' : 'linear-gradient(180deg,var(--cyan),var(--violet))'};
                  box-shadow:${isPlaying ? '0 0 16px #00f0ff' : 'none'}"></div>
              </div>
              <div style="display:flex;gap:3px">
                ${synthSamples[s].map((b, bi) => `
                  <button class="btn btn-sm" data-s="${s}" data-bi="${bi}" style="min-width:32px;padding:4px 2px;
                    background:${b ? 'var(--cyan)' : ''};color:${b ? '#041020' : ''}">
                    <div style="font-size:8px;opacity:0.8">${pro ? '?' : Math.pow(2, 3 - bi)}</div>
                    <div style="font-size:13px;font-weight:900">${b}</div>
                  </button>
                `).join('')}
              </div>
              <div style="font-size:11px;font-family:monospace;color:${matched ? 'var(--lime)' : 'var(--text-dim)'}">
                ${pro ? synthSamples[s].join('') : `${synthSamples[s].join('')} = ${cur}`}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div id="d5-syn-diag" class="diag-bar">
        <span>${labsDone[3] ? '✅ Sound Lab Complete! Digital audio stores sound waves as streams of binary numbers!' : 'Hit "Live Loop Beat" and toggle bits in real time to hear each 4-bit digital audio sample morph!'}</span>
        ${labsDone[3] ? '' : `<button id="d5-syn-lock" class="btn btn-lime">🎵 TRANSMIT AUDIO</button>`}
      </div>
    `;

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
        dawLooping = true; synthPlayStep = 0;
        const tick = () => {
          if (!dawLooping) return;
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
        FX.burstEl(e.currentTarget, '#9cff00', 30);
        completeLab(3, 200);
      } else {
        SoundFX.softBump(); FX.shake(4);
        const d = document.getElementById('d5-syn-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = '💡 Match all 4 notes to targets <strong>4, 7, 11, 15</strong> in 4-bit binary!';
      }
    });
  }

  function onProModeChanged() { renderShell(); }

  return { start, stop, switchLab, onProModeChanged };
})();

App.registerDistrict('d5', District5);
