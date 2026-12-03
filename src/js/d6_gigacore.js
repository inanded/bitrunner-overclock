// DISTRICT 06: GIGACORE REBOOT v2.0 — REAL-TIME 3D THREE.JS QUANTUM MAINFRAME FINALE + ENDLESS OVERCLOCK + SANDBOX!
// Teaches LARGER BINARY NUMBERS (10-Bit, 12-Bit & 16-Bit: 256 → 32,768) with 4-bit Nibble Colour-Chunking!

const District6 = (() => {
  let root = null;
  let mode = 'reboot'; // 'reboot' | 'endless' | 'sandbox'
  let score = 0, streak = 0, correctCount = 0, totalCount = 0;

  // Real-time Three.js 3D Gigacore stage
  let renderer = null, scene = null, camera = null, rafId = null, clock = null;
  let corePivot = null, rings3D = [], pulseShock = 0;

  const LOCKS = [
    { phase: 1, bitLen: 8,  val: 300,   kind: 'overflow', title: '8-BIT BUS OVERFLOW DETECTED!', hint: 'Max out all 8 bits (255). Can 8 bits reach 300?' },
    { phase: 1, bitLen: 10, val: 300,   kind: 'd2b', title: 'PHASE 1 • 10-BIT RING (256 & 512 ONLINE)', hint: '300 = 256 + 32 + 8 + 4!' },
    { phase: 1, bitLen: 10, val: 515,   kind: 'd2b', title: 'PHASE 1 • 10-BIT RING', hint: '515 = 512 + 2 + 1!' },
    { phase: 1, bitLen: 10, val: 768,   kind: 'b2d', title: 'PHASE 1 • DECODE 10-BIT SIGNAL', hint: 'Add 512 + 256!' },
    { phase: 2, bitLen: 12, val: 1028,  kind: 'd2b', title: 'PHASE 2 • 12-BIT RING (1024 & 2048 ONLINE)', hint: '1028 = 1024 + 4!' },
    { phase: 2, bitLen: 12, val: 2304,  kind: 'd2b', title: 'PHASE 2 • 12-BIT RING', hint: '2304 = 2048 + 256!' },
    { phase: 2, bitLen: 12, val: 3073,  kind: 'b2d', title: 'PHASE 2 • DECODE 12-BIT SIGNAL', hint: '2048 + 1024 + 1!' },
    { phase: 3, bitLen: 16, val: 4608,  kind: 'd2b', title: 'PHASE 3 • 16-BIT OVERCLOCK (MAX 65,535!)', hint: '4608 = 4096 + 512!' },
    { phase: 3, bitLen: 16, val: 17408, kind: 'd2b', title: 'PHASE 3 • 16-BIT OVERCLOCK', hint: '17408 = 16384 + 1024!' },
    { phase: 3, bitLen: 16, val: 33025, kind: 'd2b', title: 'FINAL LOCK • 16-BIT QUANTUM REBOOT!', hint: '33025 = 32768 + 256 + 1!' },
  ];
  let lockIdx = 0, bits = [];

  // Endless Overclock state
  let endScore = 0, endStreak = 0, endTarget = 42, endLen = 8, endBits = [];

  // Sandbox state
  let sbPixels = Array.from({ length: 8 }, () => new Array(8).fill(0));
  let sbNotes = [4, 7, 11, 14, 11, 7, 4, 2];

  function start(container) {
    root = container;
    SoundFX.setMood('boss');
    mode = 'reboot';
    score = 0; streak = 0; correctCount = 0; totalCount = 0;
    lockIdx = 0; bits = new Array(LOCKS[0].bitLen).fill(0);
    renderShell();
  }

  function stop3D() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (renderer) { renderer.dispose(); renderer = null; }
  }
  function stop() { stop3D(); }

  function setMode(m) {
    SoundFX.click(); stop3D(); mode = m;
    if (m === 'endless') { SoundFX.setMood('action'); nextEndless(); }
    else { SoundFX.setMood(m === 'reboot' ? 'boss' : 'puzzle'); renderShell(); }
  }

  function updateMetrics() {
    if (mode === 'reboot') {
      const cur = LOCKS[Math.min(lockIdx, LOCKS.length - 1)];
      UI.setMetrics([
        { label: 'Phase', val: `${cur.phase}/3`, color: 'var(--gold)' },
        { label: 'Bus', val: `${cur.bitLen}-BIT`, color: 'var(--cyan)' },
        { label: 'Lock', val: `${Math.min(lockIdx + 1, LOCKS.length)}/${LOCKS.length}`, color: 'var(--magenta)' },
        { label: 'Score', val: score.toLocaleString(), color: 'var(--lime)' },
      ]);
    } else if (mode === 'endless') {
      UI.setMetrics([
        { label: 'Mode', val: `${endLen}-BIT`, color: 'var(--magenta)' },
        { label: 'Streak', val: `x${Math.max(1, endStreak)}`, color: 'var(--gold)' },
        { label: 'Score', val: endScore.toLocaleString(), color: 'var(--lime)' },
        { label: 'Best', val: GameState.get().endlessBest.toLocaleString(), color: 'var(--cyan)' },
      ]);
    } else {
      UI.setMetrics([{ label: 'Mode', val: 'CREATOR SANDBOX', color: 'var(--violet)' }]);
    }
  }

  function init3DGigacore(mountEl, phase, bitLen) {
    stop3D();
    if (!mountEl || !window.THREE) return;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050816);
    camera = new THREE.PerspectiveCamera(45, (mountEl.clientWidth || 720) / 165, 0.1, 100);
    camera.position.set(0, 1.5, 6.2);
    camera.lookAt(0, 1.45, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mountEl.clientWidth || 720, 165, false);
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x99ddff, 0x220c44, 1.0));
    const p1 = new THREE.PointLight(phase === 3 ? 0xffd166 : (phase === 2 ? 0xff2e93 : 0x00f0ff), 4, 22);
    p1.position.set(4, 5, 5);
    scene.add(p1);

    corePivot = new THREE.Group();
    GLBStore.load('d6_gigacore').then(m => {
      m.scale.setScalar(1.05);
      corePivot.add(m);
    });
    scene.add(corePivot);

    // 3 Orbiting Neon Containment Rings representing 10-bit, 12-bit, 16-bit!
    rings3D = [];
    const ringColors = [0x00f0ff, 0xff2e93, 0xffd166];
    for (let i = 0; i < 3; i++) {
      const lit = (i + 1) <= phase && bitLen >= 10;
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(2.1 + i * 0.45, 0.055, 8, 40),
        new THREE.MeshBasicMaterial({ color: ringColors[i], transparent: true, opacity: lit ? 0.92 : 0.18 })
      );
      r.position.y = 1.45;
      r.rotation.set(0.6 * (i + 1), 0.4 * i, 0);
      scene.add(r);
      rings3D.push(r);
    }

    clock = new THREE.Clock();
    function animate() {
      if (!renderer) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const reduced = GameState.get().reducedMotion;
      if (corePivot && !reduced) {
        corePivot.rotation.y += (0.7 + phase * 0.35) * dt;
        corePivot.position.y = Math.sin(performance.now() * 0.003) * 0.12;
        if (pulseShock > 0) {
          pulseShock = Math.max(0, pulseShock - dt * 2.5);
          corePivot.scale.setScalar(1 + pulseShock * 0.25);
        }
      }
      rings3D.forEach((r, idx) => {
        if (!reduced) {
          r.rotation.x += (0.5 + idx * 0.3) * dt;
          r.rotation.y += (0.8 - idx * 0.2) * dt;
        }
      });
      const w = mountEl.clientWidth || 720;
      if (renderer.domElement.width !== w) {
        camera.aspect = w / 165;
        camera.updateProjectionMatrix();
        renderer.setSize(w, 165, false);
      }
      renderer.render(scene, camera);
    }
    animate();
  }

  function renderShell() {
    updateMetrics();
    const d6Done = GameState.get().districts.d6.completed || GameState.get().teacherUnlockAll;
    root.innerHTML = `
      <div style="display:flex;gap:7px;flex-wrap:wrap;justify-content:center">
        <button class="btn btn-sm ${mode === 'reboot' ? 'btn-gold' : ''}" onclick="District6.setMode('reboot')">⚡ 3D Gigacore Reboot (10–16 Bit)</button>
        <button class="btn btn-sm ${mode === 'endless' ? 'btn-magenta' : ''}" ${d6Done ? '' : 'disabled'} onclick="District6.setMode('endless')">
          ${d6Done ? '🔥 Endless Overclock Arena' : '🔒 Endless Arena (Beat Reboot)'}
        </button>
        <button class="btn btn-sm ${mode === 'sandbox' ? 'btn-primary' : ''}" ${d6Done ? '' : 'disabled'} onclick="District6.setMode('sandbox')">
          ${d6Done ? '🎨 Pixel &amp; Synth Sandbox' : '🔒 Creator Sandbox (Beat Reboot)'}
        </button>
      </div>
      <div id="d6-host" class="panel-card" style="flex:1;display:flex;flex-direction:column;gap:10px"></div>
    `;
    const host = document.getElementById('d6-host');
    if (mode === 'reboot') renderReboot(host);
    else if (mode === 'endless') renderEndless(host);
    else renderSandbox(host);
  }

  function renderReboot(host) {
    const lk = LOCKS[lockIdx];
    const pro = GameState.get().proMode;
    const maxCap = Math.pow(2, lk.bitLen) - 1;
    const curVal = UI.bitsToValue(bits);
    const pct = Math.round((lockIdx / LOCKS.length) * 100);

    host.innerHTML = `
      <div style="position:relative;width:100%;height:165px;border-radius:14px;overflow:hidden;border:2px solid ${lk.phase === 3 ? 'var(--gold)' : 'var(--border-subtle)'};background:#050816">
        <div id="d6-3d-mount" style="width:100%;height:100%"></div>
        <div style="position:absolute;top:10px;left:12px;pointer-events:none">
          <div style="font-size:10px;font-weight:900;color:var(--gold);letter-spacing:1px">${lk.title}</div>
          <div style="font-size:17px;font-weight:900">0xFFFF // QUANTUM GIGACORE</div>
        </div>
        <div style="position:absolute;top:10px;right:12px;text-align:right;pointer-events:none">
          <div style="font-size:11px;font-weight:900;color:var(--cyan)">${lk.bitLen}-BIT BUS • MAX ${maxCap.toLocaleString()}</div>
          <div style="font-size:12px;font-weight:900;color:var(--lime)">REBOOT: ${pct}%</div>
        </div>
      </div>
      <div id="d6-stage-area" style="display:flex;flex-direction:column;align-items:center;gap:10px"></div>
    `;

    init3DGigacore(document.getElementById('d6-3d-mount'), lk.phase, lk.bitLen);
    const area = document.getElementById('d6-stage-area');

    if (lk.kind === 'overflow') {
      const allOn = curVal === 255;
      area.innerHTML = `
        <div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center">
          <div class="metric-box" style="border:2px solid var(--magenta);min-width:140px"><div class="metric-label">GIGACORE LOCK</div><div class="metric-val" style="font-size:30px;color:var(--magenta)">300</div></div>
          <div class="metric-box" style="border:2px solid var(--cyan);min-width:165px"><div class="metric-label">YOUR 8-BIT BUS</div><div class="metric-val" style="font-size:30px">${curVal} <span style="font-size:12px;color:var(--text-dim)">/ 255 max</span></div></div>
        </div>
        <div id="d6-bits"></div>
        <div class="diag-bar ${allOn ? 'good' : 'hint'}" style="width:100%">
          <span>${allOn ? '🚨 <strong>8-BIT OVERFLOW!</strong> All 8 bits ON = only <strong>255</strong>! Expand your bus to unlock 256 &amp; 512!' : 'Test if 8 bits can reach <strong>300</strong> (try turning all 8 switches ON)!'}</span>
          <div style="display:flex;gap:7px">
            ${!allOn ? `<button id="d6-max8" class="btn btn-sm">Fill All 8 Bits (255)</button>` : ''}
            <button id="d6-expand-btn" class="btn btn-gold" ${allOn ? '' : 'disabled'}>⚡ EXPAND TO 10-BIT BUS!</button>
          </div>
        </div>
      `;
      UI.renderBitBoard(document.getElementById('d6-bits'), {
        bits, showWeights: true, compact: true, nibbleGroups: true,
        onToggle: (i) => { bits[i] = bits[i] ? 0 : 1; renderReboot(host); }
      });
      document.getElementById('d6-max8')?.addEventListener('click', () => { bits = new Array(8).fill(1); SoundFX.bitFlip(true, 7); renderReboot(host); });
      document.getElementById('d6-expand-btn').addEventListener('click', (e) => {
        SoundFX.overflowShift(); pulseShock = 1.0;
        FX.burstEl(e.currentTarget, ['#ffd166', '#00f0ff', '#ff2e93'], 42); FX.shake(7);
        score += 250; correctCount++; totalCount++; GameState.recordSkill('largeBin', true);
        FX.toast('⚡ 10-BIT BUS ONLINE!', 'Columns 256 & 512 unlocked — max jumped from 255 to 1,023!', '#ffd166');
        advanceLock();
      });
      return;
    }

    if (lk.kind === 'd2b') {
      area.innerHTML = `
        <div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center">
          <div class="metric-box" style="border:2px solid var(--gold);min-width:160px"><div class="metric-label">TARGET (${lk.bitLen}-BIT)</div><div class="metric-val" style="font-size:30px;color:var(--gold)">${lk.val.toLocaleString()}</div></div>
          <div class="metric-box" style="border:2px solid var(--cyan);min-width:160px"><div class="metric-label">YOUR OUTPUT</div><div class="metric-val" style="font-size:30px">${pro ? '???' : curVal.toLocaleString()}</div></div>
        </div>
        <div id="d6-bits" style="width:100%"></div>
        <div id="d6-diag" class="diag-bar" style="width:100%">
          <span>${pro ? '🔥 Pro Mode ×1.75: Calculate mentally!' : `Active sum: <strong>${UI.formatBreakdown(bits)} = ${curVal.toLocaleString()}</strong>`}</span>
          <div style="display:flex;gap:7px">
            <button class="btn btn-sm" id="d6-clear">Clear</button>
            <button class="btn btn-gold" id="d6-submit">⚡ FIRE ${lk.bitLen}-BIT PULSE</button>
          </div>
        </div>
      `;
      UI.renderBitBoard(document.getElementById('d6-bits'), {
        bits, showWeights: !pro, compact: true, keyHints: false, nibbleGroups: true,
        onToggle: (i) => { bits[i] = bits[i] ? 0 : 1; renderReboot(host); }
      });
      document.getElementById('d6-clear').addEventListener('click', () => { bits = new Array(lk.bitLen).fill(0); SoundFX.click(); renderReboot(host); });
      document.getElementById('d6-submit').addEventListener('click', (e) => {
        totalCount++;
        const ok = UI.bitsToValue(bits) === lk.val;
        GameState.recordSkill('largeBin', ok);
        if (ok) {
          streak++; correctCount++; pulseShock = 1.0;
          const pts = Math.round((330 + lk.phase * 120) * (pro ? 1.75 : 1));
          score += pts; SoundFX.combo(streak); FX.burstEl(e.currentTarget, ['#ffd166', '#00f0ff'], 34);
          FX.popupEl(e.currentTarget, `+${pts}!`, '#9cff00', 24);
          advanceLock();
        } else {
          streak = 0; SoundFX.softBump(); FX.shake(5);
          const diff = lk.val - UI.bitsToValue(bits);
          const d = document.getElementById('d6-diag'); d.className = 'diag-bar hint';
          d.querySelector('span').innerHTML = `💡 Output = <strong>${UI.bitsToValue(bits).toLocaleString()}</strong> — needs <strong>${diff > 0 ? `+${diff.toLocaleString()} more` : `${Math.abs(diff).toLocaleString()} less`}</strong> (${lk.hint})`;
        }
      });
    } else {
      const targetBits = UI.valueToBits(lk.val, lk.bitLen);
      area.innerHTML = `
        <div class="bit-board">
          ${targetBits.map((b, i) => `
            <div class="bit-col compact${b ? ' on' : ''}" style="cursor:default">
              <div class="bit-weight${pro ? ' hidden-hint' : ''}">${pro ? '?' : Math.pow(2, lk.bitLen - 1 - i).toLocaleString()}</div>
              <img src="${b ? window.ASSETS.switch_on : window.ASSETS.switch_off}" alt="" />
              <div class="bit-digit">${b}</div>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:10px;align-items:center">
          <input id="d6-dec-in" class="cyber-input" type="number" placeholder="Denary" />
          <button id="d6-dec-go" class="btn btn-gold" style="padding:11px 18px;font-size:15px">⚡ DECODE SIGNAL</button>
        </div>
        <div id="d6-diag" class="diag-bar" style="width:100%"><span>Add the glowing 1 columns to decode this ${lk.bitLen}-bit number!</span></div>
      `;
      const inp = document.getElementById('d6-dec-in');
      const go = () => {
        const g = parseInt(inp.value, 10); if (isNaN(g)) return;
        totalCount++;
        const ok = g === lk.val;
        GameState.recordSkill('largeBin', ok);
        if (ok) {
          streak++; correctCount++; pulseShock = 1.0;
          score += Math.round(380 * (pro ? 1.75 : 1)); SoundFX.success(); FX.burstEl(inp, '#9cff00', 30);
          advanceLock();
        } else {
          streak = 0; SoundFX.softBump(); FX.shake(5);
          const d = document.getElementById('d6-diag'); d.className = 'diag-bar hint';
          d.innerHTML = `<span>💡 ${g} is ${g < lk.val ? 'too low' : 'too high'}! Hint: ${lk.hint}</span>`;
          inp.select();
        }
      };
      inp.focus();
      document.getElementById('d6-dec-go').addEventListener('click', go);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    }
  }

  function advanceLock() {
    const prevLen = LOCKS[lockIdx].bitLen;
    lockIdx++;
    if (lockIdx >= LOCKS.length) {
      stop3D();
      const extra = `<div style="margin-top:8px;padding:7px;border-radius:9px;background:rgba(156,255,0,0.14);color:#d9ff8f;font-weight:800;text-align:center">🎉 UNLOCKED: Endless Overclock Arena &amp; Pixel/Synth Creator Sandbox!</div>`;
      App.finishDistrict('d6', score, totalCount > 0 ? correctCount / totalCount : 1, extra);
      lockIdx = 0; bits = new Array(LOCKS[0].bitLen).fill(0);
      return;
    }
    const nextLen = LOCKS[lockIdx].bitLen;
    bits = new Array(nextLen).fill(0);
    if (nextLen > prevLen) {
      SoundFX.overflowShift();
      FX.toast(`⚡ BUS UPGRADED TO ${nextLen}-BIT!`, `Max capacity is now ${(Math.pow(2, nextLen) - 1).toLocaleString()}!`, '#ffd166');
    }
    renderShell();
  }

  // ==================== ENDLESS OVERCLOCK ARENA ====================
  function nextEndless() {
    const tiers = [4, 8, 8, 10, 12];
    endLen = tiers[Math.min(tiers.length - 1, Math.floor(endStreak / 3) + (Math.random() > 0.6 ? 1 : 0))];
    if (endLen === 4) endTarget = 1 + Math.floor(Math.random() * 15);
    else if (endLen === 8) endTarget = 16 + Math.floor(Math.random() * 239);
    else if (endLen === 10) endTarget = 256 + Math.floor(Math.random() * 760);
    else {
      const w = [2048, 1024, 512, 256, 128, 64, 32, 16, 8, 4, 2, 1];
      endTarget = 1024 + (Math.random() > 0.5 ? 2048 : 0) + w[2 + Math.floor(Math.random() * 6)] + w[6 + Math.floor(Math.random() * 6)];
    }
    endBits = new Array(endLen).fill(0);
    renderShell();
  }

  function renderEndless(host) {
    const pro = GameState.get().proMode, cur = UI.bitsToValue(endBits);
    const heatPct = Math.min(100, endStreak * 14);
    host.innerHTML = `
      <div style="text-align:center">
        <div style="font-size:11px;font-weight:900;color:var(--magenta);letter-spacing:1.2px">ENDLESS OVERCLOCK ARENA • EARN BONUS XP &amp; CREDITS!</div>
        <h2 style="margin:4px 0">Convert ${endLen}-Bit Target: <span style="color:var(--gold);font-size:32px">${endTarget.toLocaleString()}</span></h2>
        <div style="max-width:340px;margin:6px auto;height:10px;border-radius:99px;background:rgba(255,255,255,0.1);overflow:hidden">
          <div style="height:100%;width:${heatPct}%;background:linear-gradient(90deg,#00f0ff,#ff2e93,#ffd166);transition:width 0.3s"></div>
        </div>
        <div style="font-size:12px;color:var(--text-dim)">${pro ? '🔥 PRO MODE ×2!' : `Your output: <strong style="color:var(--cyan)">${cur.toLocaleString()}</strong> (${UI.formatBreakdown(endBits)})`}</div>
      </div>
      <div id="d6-end-bits"></div>
      <div id="d6-end-diag" class="diag-bar">
        <span>Build huge streaks to scale from 4-bit → 8-bit → 10-bit → 12-bit!</span>
        <button id="d6-end-go" class="btn btn-magenta">⚡ SUBMIT OVERCLOCK</button>
      </div>
    `;
    UI.renderBitBoard(document.getElementById('d6-end-bits'), {
      bits: endBits, showWeights: !pro, compact: endLen > 8, keyHints: endLen <= 8, nibbleGroups: endLen > 8,
      onToggle: (i) => { endBits[i] = endBits[i] ? 0 : 1; renderEndless(host); }
    });
    document.getElementById('d6-end-go').addEventListener('click', (e) => {
      const ok = UI.bitsToValue(endBits) === endTarget;
      GameState.recordSkill(endLen <= 4 ? 'bit4' : (endLen === 8 ? 'bit8' : 'largeBin'), ok);
      if (ok) {
        endStreak++;
        const pts = Math.round((160 + endLen * 15 + endStreak * 35) * (pro ? 2 : 1));
        endScore += pts;
        const st = GameState.get(); if (endScore > st.endlessBest) st.endlessBest = endScore;
        GameState.addRewards(Math.round(pts * 0.45), Math.round(pts * 0.16));
        App.refreshTopBar(); SoundFX.combo(endStreak);
        FX.burstEl(e.currentTarget, ['#ff2e93', '#ffd166', '#00f0ff'], 28); FX.popupEl(e.currentTarget, `+${pts}!`, '#9cff00', 22);
        nextEndless();
      } else {
        endStreak = 0; SoundFX.softBump(); FX.shake(4);
        const diff = endTarget - UI.bitsToValue(endBits);
        const d = document.getElementById('d6-end-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = `💡 Current = <strong>${UI.bitsToValue(endBits).toLocaleString()}</strong> — needs <strong>${diff > 0 ? `+${diff}` : `${diff}`}</strong>!`;
      }
    });
  }

  // ==================== CREATOR SANDBOX ====================
  function renderSandbox(host) {
    host.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;align-items:start">
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
          <div style="font-size:12px;font-weight:900;color:var(--cyan)">🎨 8×8 BINARY PIXEL DESIGNER</div>
          <div style="display:flex;gap:8px;align-items:center">
            <div class="pixel-grid" id="sb-pix-grid"></div>
            <div style="display:flex;flex-direction:column;gap:3px;font-family:monospace;font-size:11px">
              ${sbPixels.map(row => `<div style="height:26px;display:flex;align-items:center;gap:5px"><span style="color:var(--text-dim)">${row.join('')}</span>=<strong style="color:var(--gold)">${UI.bitsToValue(row)}</strong></div>`).join('')}
            </div>
          </div>
          <div style="display:flex;gap:7px">
            <button class="btn btn-sm" id="sb-pix-clear">Clear</button>
            <button class="btn btn-primary btn-sm" id="sb-pix-heart">Heart Preset</button>
            <button class="btn btn-magenta btn-sm" id="sb-pix-bolt">Bolt Preset</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px">
          <div style="font-size:12px;font-weight:900;color:var(--lime)">🎵 8-STEP 4-BIT BINARY SYNTH COMPOSER</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:7px">
            ${sbNotes.map((n, i) => `
              <div style="padding:7px;border-radius:11px;background:rgba(6,11,26,0.9);border:1.5px solid var(--border-subtle);text-align:center">
                <div style="font-size:9px;color:var(--text-dim)">STEP ${i + 1}</div>
                <div style="font-family:monospace;font-size:13px;font-weight:900;color:var(--cyan)">${n.toString(2).padStart(4, '0')}</div>
                <div style="font-size:11px;color:var(--gold);font-weight:800">${n}</div>
                <input type="range" min="0" max="15" value="${n}" data-note="${i}" style="width:100%;accent-color:#9cff00" />
              </div>
            `).join('')}
          </div>
          <button class="btn btn-lime" id="sb-play-seq">▶ PLAY YOUR 4-BIT BINARY MELODY</button>
        </div>
      </div>
    `;

    const grid = document.getElementById('sb-pix-grid');
    sbPixels.forEach((row, r) => row.forEach((v, c) => {
      const cell = document.createElement('div');
      cell.className = `pix-cell${v ? ' lit' : ''}`;
      cell.addEventListener('click', () => { sbPixels[r][c] = sbPixels[r][c] ? 0 : 1; SoundFX.bitFlip(sbPixels[r][c] === 1, 7 - c); renderSandbox(host); });
      grid.appendChild(cell);
    }));
    document.getElementById('sb-pix-clear').addEventListener('click', () => { sbPixels = Array.from({ length: 8 }, () => new Array(8).fill(0)); SoundFX.click(); renderSandbox(host); });
    document.getElementById('sb-pix-heart').addEventListener('click', () => { sbPixels = [0,102,255,255,255,126,60,24].map(v => UI.valueToBits(v, 8)); SoundFX.success(); renderSandbox(host); });
    document.getElementById('sb-pix-bolt').addEventListener('click', () => { sbPixels = [24,48,96,254,127,12,24,48].map(v => UI.valueToBits(v, 8)); SoundFX.success(); renderSandbox(host); });
    host.querySelectorAll('[data-note]').forEach(sl => sl.addEventListener('input', () => {
      const i = parseInt(sl.dataset.note, 10); sbNotes[i] = parseInt(sl.value, 10); SoundFX.playNote4Bit(sbNotes[i], 0.16); renderSandbox(host);
    }));
    document.getElementById('sb-play-seq').addEventListener('click', () => {
      sbNotes.forEach((v, i) => { if (v > 0) SoundFX.playNote4Bit(v, 0.22, i * 0.16); });
    });
  }

  function onProModeChanged() { renderShell(); }

  return { start, stop, setMode, onProModeChanged };
})();

App.registerDistrict('d6', District6);
