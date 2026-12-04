// LEVEL 6: 10–16 BIT GIGACORE MAINFRAME — Persistent Single-Context 3D Stage, Doubling Lesson & Creator Sandbox
// Fixes WebGL context exhaustion (reuses 1 persistent WebGLRenderer across all 10 locks!) + clean Post-Game Victory Hub!

const District6 = (() => {
  let root = null;
  let mode = 'reboot'; // 'reboot' | 'victory' | 'endless' | 'sandbox'
  let score = 0, streak = 0, correctCount = 0, totalCount = 0;

  // Persistent single Three.js 3D Gigacore stage (created ONCE per reboot session — zero WebGL context leaks!)
  let renderer = null, scene = null, camera = null, rafId = null, clock = null;
  let corePivot = null, rings3D = [], coreLight = null, pulseShock = 0;
  let activePhase = 1, activeBitLen = 8;
  let keyHandler = null;

  const CAPACITY_STEPS = [
    { bits: 4,  max: '15' },
    { bits: 8,  max: '255' },
    { bits: 9,  max: '511' },
    { bits: 10, max: '1,023' },
    { bits: 12, max: '4,095' },
    { bits: 16, max: '65,535' },
  ];

  const LOCKS = [
    { phase: 1, bitLen: 8,  val: 300,   kind: 'overflow', title: '8-Bit Overflow Check (Can 8 Bits Hold 300?)', hint: 'Turn all 8 switches ON (128+64+32+16+8+4+2+1 = 255). Notice 255 is still less than 300!' },
    { phase: 1, bitLen: 10, val: 300,   kind: 'd2b', title: 'Phase 1 · 10-Bit Ring (256 & 512 Online)', hint: '300 = 256 + 32 + 8 + 4' },
    { phase: 1, bitLen: 10, val: 515,   kind: 'd2b', title: 'Phase 1 · 10-Bit Ring', hint: '515 = 512 + 2 + 1' },
    { phase: 1, bitLen: 10, val: 768,   kind: 'b2d', title: 'Phase 1 · Decode 10-Bit Signal', hint: 'Add 512 + 256' },
    { phase: 2, bitLen: 12, val: 1028,  kind: 'd2b', title: 'Phase 2 · 12-Bit Ring (1,024 & 2,048 Online)', hint: '1,028 = 1,024 + 4' },
    { phase: 2, bitLen: 12, val: 2304,  kind: 'd2b', title: 'Phase 2 · 12-Bit Ring', hint: '2,304 = 2,048 + 256' },
    { phase: 2, bitLen: 12, val: 3073,  kind: 'b2d', title: 'Phase 2 · Decode 12-Bit Signal', hint: '2,048 + 1,024 + 1' },
    { phase: 3, bitLen: 16, val: 4608,  kind: 'd2b', title: 'Phase 3 · 16-Bit Mainframe (Max 65,535)', hint: '4,608 = 4,096 + 512' },
    { phase: 3, bitLen: 16, val: 17408, kind: 'd2b', title: 'Phase 3 · 16-Bit Mainframe', hint: '17,408 = 16,384 + 1,024' },
    { phase: 3, bitLen: 16, val: 33025, kind: 'd2b', title: 'Final Lock · 16-Bit Gigacore Reboot', hint: '33,025 = 32,768 + 256 + 1' },
  ];
  let lockIdx = 0, bits = [];

  // Endless Challenge state
  let endScore = 0, endStreak = 0, endTarget = 42, endLen = 8, endBits = [];

  // Creator Sandbox state
  let sbPixels = Array.from({ length: 8 }, () => new Array(8).fill(0));
  let sbNotes = [4, 7, 11, 14, 11, 7, 4, 2];

  function start(container) {
    root = container;
    SoundFX.setMood('boss');
    mode = 'reboot';
    score = 0; streak = 0; correctCount = 0; totalCount = 0;
    lockIdx = 0; bits = new Array(LOCKS[0].bitLen).fill(0);
    stop3D();
    renderShell();
  }

  function clearKey() {
    if (keyHandler) { window.removeEventListener('keydown', keyHandler); keyHandler = null; }
  }

  function stop3D() {
    clearKey();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (renderer) {
      try { renderer.forceContextLoss(); } catch {}
      try { renderer.dispose(); } catch {}
      renderer = null;
    }
    scene = null; camera = null; corePivot = null; rings3D = []; coreLight = null;
  }
  function stop() { stop3D(); }

  function setMode(m) {
    SoundFX.click(); stop3D(); mode = m;
    if (m === 'endless') { SoundFX.setMood('action'); nextEndless(); }
    else if (m === 'reboot') {
      lockIdx = 0; bits = new Array(LOCKS[0].bitLen).fill(0);
      SoundFX.setMood('boss'); renderShell();
    } else {
      SoundFX.setMood('puzzle'); renderShell();
    }
  }

  function updateMetrics() {
    if (mode === 'reboot') {
      const cur = LOCKS[Math.min(lockIdx, LOCKS.length - 1)];
      UI.setMetrics([
        { label: 'Phase', val: `${cur.phase}/3`, color: 'var(--gold)' },
        { label: 'Width', val: `${cur.bitLen}-BIT`, color: 'var(--cyan)' },
        { label: 'Lock', val: `${Math.min(lockIdx + 1, LOCKS.length)}/${LOCKS.length}`, color: 'var(--magenta)' },
        { label: 'Score', val: score.toLocaleString(), color: 'var(--lime)' },
      ]);
    } else if (mode === 'victory') {
      UI.setMetrics([
        { label: 'Status', val: 'ALL CLEAR', color: 'var(--lime)' },
        { label: 'Score', val: score.toLocaleString(), color: 'var(--gold)' },
      ]);
    } else if (mode === 'endless') {
      UI.setMetrics([
        { label: 'Width', val: `${endLen}-BIT`, color: 'var(--magenta)' },
        { label: 'Streak', val: `x${Math.max(1, endStreak)}`, color: 'var(--gold)' },
        { label: 'Score', val: endScore.toLocaleString(), color: 'var(--lime)' },
        { label: 'Best', val: GameState.get().endlessBest.toLocaleString(), color: 'var(--cyan)' },
      ]);
    } else {
      UI.setMetrics([{ label: 'Mode', val: 'CREATOR SANDBOX', color: 'var(--violet)' }]);
    }
  }

  // Updates existing 3D stage ring glow & light colour WITHOUT recreating WebGLRenderer!
  function sync3DStageVisuals(phase, bitLen) {
    activePhase = phase;
    activeBitLen = bitLen;
    if (coreLight) {
      coreLight.color.setHex(phase === 3 ? 0xffd166 : (phase === 2 ? 0xff3b9a : 0x00e8ff));
    }
    rings3D.forEach((r, i) => {
      const lit = (i + 1) <= phase && bitLen >= 10;
      r.material.opacity = lit ? 0.92 : 0.18;
    });
  }

  function ensure3DGigacore(mountEl, phase, bitLen) {
    activePhase = phase;
    activeBitLen = bitLen;
    if (!mountEl) return;
    // Reuse existing WebGLRenderer if still mounted!
    if (renderer && mountEl.contains(renderer.domElement)) {
      sync3DStageVisuals(phase, bitLen);
      return;
    }
    stop3D();
    if (!window.THREE) return;
    try {
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x050816);
      camera = new THREE.PerspectiveCamera(45, (mountEl.clientWidth || 720) / 145, 0.1, 100);
      camera.position.set(0, 1.5, 6.2);
      camera.lookAt(0, 1.45, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(mountEl.clientWidth || 720, 145, false);
      renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }, false);
      mountEl.innerHTML = '';
      mountEl.appendChild(renderer.domElement);

      scene.add(new THREE.HemisphereLight(0x99ddff, 0x220c44, 1.0));
      coreLight = new THREE.PointLight(phase === 3 ? 0xffd166 : (phase === 2 ? 0xff3b9a : 0x00e8ff), 4, 22);
      coreLight.position.set(4, 5, 5);
      scene.add(coreLight);

      corePivot = new THREE.Group();
      GLBStore.load('d6_gigacore').then(m => {
        if (!corePivot) return;
        m.scale.setScalar(1.05);
        corePivot.add(m);
      });
      scene.add(corePivot);

      rings3D = [];
      const ringColors = [0x00e8ff, 0xff3b9a, 0xffd166];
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
        if (!renderer || !scene || !camera) return;
        rafId = requestAnimationFrame(animate);
        const dt = Math.min(0.05, clock.getDelta());
        const reduced = GameState.get().reducedMotion;
        if (corePivot && !reduced) {
          corePivot.rotation.y += (0.7 + activePhase * 0.35) * dt;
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
          camera.aspect = w / 145;
          camera.updateProjectionMatrix();
          renderer.setSize(w, 145, false);
        }
        renderer.render(scene, camera);
      }
      animate();
    } catch {
      // Graceful non-WebGL fallback (never white-screens on low-end school GPUs!)
      mountEl.innerHTML = `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#050816"><img src="${window.ASSETS.d6_gigacore}" style="height:120px;object-fit:contain" alt="Gigacore" /></div>`;
    }
  }

  function renderCapacityStrip(activeBits) {
    return `
      <div style="display:flex;align-items:center;justify-content:center;gap:5px;flex-wrap:wrap">
        ${CAPACITY_STEPS.map((st, idx) => {
          const isCur = st.bits === activeBits;
          const isPast = st.bits < activeBits;
          return `
            ${idx > 0 ? `<span style="color:var(--text-muted);font-weight:700">&rarr;</span>` : ''}
            <div style="padding:4px 9px;border-radius:8px;font-family:var(--font-mono);font-size:12px;font-weight:700;
              background:${isCur ? 'rgba(255, 209, 102, 0.18)' : (isPast ? 'rgba(163, 247, 27, 0.10)' : 'rgba(255, 255, 255, 0.04)')};
              border:1.5px solid ${isCur ? 'var(--gold)' : (isPast ? 'rgba(163, 247, 27, 0.45)' : 'var(--border-subtle)')};
              color:${isCur ? 'var(--gold)' : (isPast ? 'var(--lime)' : 'var(--text-muted)')}">
              ${st.bits}-bit: 0&ndash;${st.max}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderShell() {
    updateMetrics();
    const d6Done = GameState.get().districts.d6.completed || GameState.isTeacherUnlockAll();
    root.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
        <button type="button" class="btn btn-sm ${mode === 'reboot' || mode === 'victory' ? 'btn-gold' : ''}" onclick="District6.setMode('reboot')">10–16 Bit Gigacore Reboot</button>
        <button type="button" class="btn btn-sm ${mode === 'endless' ? 'btn-magenta' : ''}" ${d6Done ? '' : 'disabled'} onclick="District6.setMode('endless')">
          ${d6Done ? 'Endless Challenge' : '🔒 Endless Challenge (Finish Reboot)'}
        </button>
        <button type="button" class="btn btn-sm ${mode === 'sandbox' ? 'btn-primary' : ''}" ${d6Done ? '' : 'disabled'} onclick="District6.setMode('sandbox')">
          ${d6Done ? 'Pixel &amp; Sound Sandbox' : '🔒 Creator Sandbox (Finish Reboot)'}
        </button>
      </div>
      <div id="d6-host" class="panel-card" style="flex:1;display:flex;flex-direction:column;gap:10px"></div>
    `;
    const host = document.getElementById('d6-host');
    if (mode === 'reboot') mountRebootShell(host);
    else if (mode === 'victory') renderVictoryHub(host);
    else if (mode === 'endless') renderEndless(host);
    else renderSandbox(host);
  }

  // Mounts the persistent 3D container ONCE per reboot session; subsequent updates NEVER recreate WebGL!
  function mountRebootShell(host) {
    host.innerHTML = `
      <div id="d6-3d-frame" style="position:relative;width:100%;height:145px;border-radius:14px;overflow:hidden;border:1.5px solid var(--border-subtle);background:#050816">
        <div id="d6-3d-mount" style="width:100%;height:100%"></div>
        <div style="position:absolute;top:12px;left:14px;pointer-events:none">
          <div style="font-size:18px;font-weight:700">16-Bit Gigacore Mainframe</div>
          <div id="d6-lock-title" style="font-size:13px;font-weight:600;color:var(--gold)"></div>
        </div>
        <div style="position:absolute;top:12px;right:14px;text-align:right;pointer-events:none;font-family:var(--font-mono)">
          <div id="d6-lock-cap" style="font-size:13px;font-weight:700;color:var(--cyan)"></div>
          <div id="d6-lock-pct" style="font-size:13px;font-weight:700;color:var(--lime)"></div>
        </div>
      </div>
      <div id="d6-cap-strip"></div>
      <div id="d6-learn-box" class="learn-strip" style="border-color:rgba(255,209,102,0.38);background:rgba(255,209,102,0.06)"></div>
      <div id="d6-stage-area" style="display:flex;flex-direction:column;align-items:center;gap:10px"></div>
    `;
    const lk = LOCKS[lockIdx];
    ensure3DGigacore(document.getElementById('d6-3d-mount'), lk.phase, lk.bitLen);
    updateRebootStage();
  }

  function updateRebootStage(focusIdx = -1) {
    clearKey();
    updateMetrics();
    const lk = LOCKS[lockIdx];
    const pro = GameState.get().proMode;
    const maxCap = Math.pow(2, lk.bitLen) - 1;
    const curVal = UI.bitsToValue(bits);
    const diff = lk.val - curVal;
    const pct = Math.round((lockIdx / LOCKS.length) * 100);
    const showLiveSum = !pro && lockIdx <= 1;
    const needClass = diff === 0 ? 'need-exact' : (diff < 0 ? 'need-over' : 'need-under');
    const needLabel = diff === 0 ? 'EXACT MATCH' : (diff > 0 ? `+${diff.toLocaleString()} more` : `Over by ${Math.abs(diff).toLocaleString()}`);

    const frame = document.getElementById('d6-3d-frame');
    if (frame) frame.style.borderColor = lk.phase === 3 ? 'var(--gold)' : 'var(--border-subtle)';
    const tEl = document.getElementById('d6-lock-title');
    if (tEl) tEl.textContent = lk.title;
    const cEl = document.getElementById('d6-lock-cap');
    if (cEl) cEl.textContent = `${lk.bitLen}-BIT · MAX ${maxCap.toLocaleString()}`;
    const pEl = document.getElementById('d6-lock-pct');
    if (pEl) pEl.textContent = `REBOOT ${pct}%`;

    sync3DStageVisuals(lk.phase, lk.bitLen);

    const capStrip = document.getElementById('d6-cap-strip');
    if (capStrip) capStrip.innerHTML = renderCapacityStrip(lk.bitLen);

    const learnBox = document.getElementById('d6-learn-box');
    if (learnBox) {
      learnBox.innerHTML = `<span>${lk.kind === 'overflow'
        ? '<strong>Why 8 Bits Isn\'t Enough:</strong> Adding all 8 bits (128+64+32+16+8+4+2+1) only reaches <strong>255</strong> (256 values starting from 0). Turn all 8 switches ON to see an <strong>8-Bit Overflow</strong> — then add extra bits!'
        : '<strong>Why Extra Bits Matter:</strong> Every single bit added on the left <strong>doubles</strong> how many numbers a computer can represent (starting from 0: 8-bit = 0–255, 9-bit = 0–511, 10-bit = 0–1,023). Use the colour-grouped 4-bit nibbles and the Biggest-First trick!'}</span>`;
    }

    const area = document.getElementById('d6-stage-area');
    if (!area) return;

    if (lk.kind === 'overflow') {
      const allOn = curVal === 255;
      area.innerHTML = `
        <div class="math-hud" style="width:100%">
          <div class="math-chip target"><div class="math-chip-lbl">Gigacore Lock Needed</div><div class="math-chip-val">300</div></div>
          <div class="math-chip current"><div class="math-chip-lbl">Your 8-Bit Max (255)</div><div class="math-chip-val">${curVal}</div></div>
          <div class="math-chip ${allOn ? 'need-over' : 'need-under'}">
            <div class="math-chip-lbl">Gap Left</div>
            <div class="math-chip-val">${allOn ? 'STILL 45 SHORT!' : `+${300 - curVal} short`}</div>
          </div>
        </div>
        <div id="d6-bits"></div>
        <div class="diag-bar ${allOn ? 'good' : 'hint'}" style="width:100%">
          <span>${allOn ? '<strong>8-Bit Overflow Proven!</strong> Even with all 8 switches ON (1111 1111 = 255), 8 bits cannot reach 300. Add extra bit columns (256 and 512)!' : 'Turn all 8 switches ON to prove that 8 bits stop at 255 (less than 300).'}</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${!allOn ? `<button type="button" id="d6-max8" class="btn btn-sm">Fill All 8 Bits (255)</button>` : ''}
            <button type="button" id="d6-expand-btn" class="btn btn-gold" ${allOn ? '' : 'disabled'}>Add Extra Bits (10-Bit)</button>
          </div>
        </div>
      `;
      UI.renderBitBoard(document.getElementById('d6-bits'), {
        bits, showWeights: true, compact: true, nibbleGroups: true, focusIdx,
        onToggle: (i) => { bits[i] = bits[i] ? 0 : 1; updateRebootStage(i); }
      });
      document.getElementById('d6-max8')?.addEventListener('click', () => { bits = new Array(8).fill(1); SoundFX.bitFlip(true, 7); updateRebootStage(); });
      document.getElementById('d6-expand-btn').addEventListener('click', (e) => {
        SoundFX.overflowShift(true); pulseShock = 1.0;
        FX.burstEl(e.currentTarget, ['#ffd166', '#00e8ff', '#ff3b9a'], 42); FX.shake(6);
        score += Math.round(250 * (pro ? 2 : 1)); correctCount++; totalCount++; GameState.recordSkill('largeBin', true);
        FX.toast('10-BIT COLUMNS ONLINE!', '256 & 512 unlocked — max jumped from 255 to 1,023!', '#ffd166');
        advanceLock();
      });
      return;
    }

    if (lk.kind === 'd2b') {
      area.innerHTML = `
        <div class="math-hud" style="width:100%">
          <div class="math-chip target"><div class="math-chip-lbl">Target (${lk.bitLen}-Bit)</div><div class="math-chip-val">${lk.val.toLocaleString()}</div></div>
          ${showLiveSum ? `
            <div class="math-chip current"><div class="math-chip-lbl">Your Output</div><div class="math-chip-val">${curVal.toLocaleString()}</div></div>
            <div class="math-chip ${needClass}"><div class="math-chip-lbl">Still Needed</div><div class="math-chip-val">${needLabel}</div></div>
          ` : `
            <div class="math-chip current"><div class="math-chip-lbl">Your Binary</div><div class="math-chip-val" style="font-size:15px">${UI.formatNibbles(bits.join(''))}</div></div>
          `}
        </div>
        <div id="d6-bits" style="width:100%"></div>
        <div id="d6-diag" class="diag-bar" style="width:100%">
          <span>${showLiveSum
            ? `Active Sum: <strong style="font-family:var(--font-mono);color:var(--cyan)">${UI.formatBreakdown(bits)} = ${curVal.toLocaleString()}</strong>`
            : (pro ? 'PRO 2× Mode: Place values hidden — calculate mentally and submit!' : 'Flip the switches that add up to the target, then click Check Answer [Enter]!')}</span>
          <div style="display:flex;gap:8px">
            <button type="button" class="btn btn-sm" id="d6-clear">Reset 0s</button>
            <button type="button" class="btn ${showLiveSum && diff === 0 ? 'btn-lime' : 'btn-gold'}" id="d6-submit">Check Answer [Enter]</button>
          </div>
        </div>
      `;
      UI.renderBitBoard(document.getElementById('d6-bits'), {
        bits, showWeights: !pro, compact: true, nibbleGroups: true, focusIdx,
        onToggle: (i) => { bits[i] = bits[i] ? 0 : 1; updateRebootStage(i); }
      });
      const doSubmit = (eBtn) => {
        totalCount++;
        const ok = UI.bitsToValue(bits) === lk.val;
        GameState.recordSkill('largeBin', ok);
        if (ok) {
          streak++; correctCount++; pulseShock = 1.0;
          const pts = Math.round((330 + lk.phase * 120) * (pro ? 2 : 1));
          score += pts; SoundFX.combo(streak);
          if (eBtn) { FX.burstEl(eBtn, ['#ffd166', '#00e8ff'], 34); FX.popupEl(eBtn, `+${pts}!`, '#a3f71b', 24); }
          advanceLock();
        } else {
          streak = 0; SoundFX.softBump(); FX.shake(5);
          const df = lk.val - UI.bitsToValue(bits);
          const d = document.getElementById('d6-diag'); d.className = 'diag-bar hint';
          d.querySelector('span').innerHTML = `Your switches add up to <strong>${UI.bitsToValue(bits).toLocaleString()}</strong> (${UI.formatBreakdown(bits)}) — needs <strong>${df > 0 ? `+${df.toLocaleString()} more` : `${Math.abs(df).toLocaleString()} less`}</strong>.`;
        }
      };
      document.getElementById('d6-clear').addEventListener('click', () => { bits = new Array(lk.bitLen).fill(0); SoundFX.click(); updateRebootStage(); });
      document.getElementById('d6-submit').addEventListener('click', (e) => doSubmit(e.currentTarget));
      keyHandler = (e) => {
        if (e.key === 'Enter' && !document.querySelector('.modal-backdrop.open')) {
          e.preventDefault();
          doSubmit(document.getElementById('d6-submit'));
        }
      };
      window.addEventListener('keydown', keyHandler);
    } else {
      const targetBits = UI.valueToBits(lk.val, lk.bitLen);
      area.innerHTML = `
        <div id="d6-decode-host" style="width:100%"></div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center">
          <input id="d6-dec-in" class="cyber-input" type="number" placeholder="Denary" />
          <button type="button" id="d6-dec-go" class="btn btn-gold" style="padding:11px 18px;font-size:15px">Check Answer [Enter]</button>
        </div>
        <div id="d6-diag" class="diag-bar" style="width:100%"><span>Add the gold place values above every glowing 1 switch to decode this ${lk.bitLen}-bit number.</span></div>
      `;
      UI.renderDecodeBoard(document.getElementById('d6-decode-host'), {
        bits: targetBits, showWeights: !pro, allowTally: !pro, nibbleGroups: true, compact: true
      });
      const inp = document.getElementById('d6-dec-in');
      const go = () => {
        const g = parseInt(inp.value, 10); if (isNaN(g)) return;
        totalCount++;
        const ok = g === lk.val;
        GameState.recordSkill('largeBin', ok);
        if (ok) {
          streak++; correctCount++; pulseShock = 1.0;
          score += Math.round(380 * (pro ? 2 : 1)); SoundFX.success(); FX.burstEl(inp, '#a3f71b', 30);
          advanceLock();
        } else {
          streak = 0; SoundFX.softBump(); FX.shake(5);
          const d = document.getElementById('d6-diag'); d.className = 'diag-bar hint';
          d.innerHTML = `<span>${g} is ${g < lk.val ? 'too low' : 'too high'}. Tip: <strong>${lk.hint}</strong></span>`;
          inp.select();
        }
      };
      inp.focus();
      document.getElementById('d6-dec-go').addEventListener('click', go);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
    }
  }

  function renderVictoryHub(host) {
    host.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:14px;flex:1;padding:18px 10px">
        <img src="${window.ASSETS.d6_gigacore}" style="width:96px;height:96px;object-fit:contain" alt="Gigacore Complete" />
        <div>
          <h2 style="margin:0 0 6px;font-size:26px;color:var(--gold)">16-Bit Gigacore Rebooted!</h2>
          <p style="margin:0;font-size:15px;color:var(--text-secondary);max-width:520px">Brilliant binary work! You have mastered 4-bit, 8-bit, 10-bit, 12-bit, and 16-bit binary — and unlocked both bonus post-game modes below.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">
          <button type="button" class="btn btn-gold" onclick="App.openDossier()">Open My Final Report</button>
          <button type="button" class="btn btn-magenta" onclick="District6.setMode('endless')">Play Endless Challenge</button>
          <button type="button" class="btn btn-primary" onclick="District6.setMode('sandbox')">Open Pixel &amp; Sound Sandbox</button>
          <button type="button" class="btn" onclick="App.goHub()">Return to 3D Map</button>
        </div>
      </div>
    `;
  }

  function advanceLock() {
    const prevLen = LOCKS[lockIdx].bitLen;
    lockIdx++;
    if (lockIdx >= LOCKS.length) {
      stop3D();
      mode = 'victory';
      const extra = `<div style="margin-top:8px;padding:9px 12px;border-radius:10px;background:rgba(163,247,27,0.14);color:#d9ff8f;font-weight:700;font-size:13px;text-align:center">Unlocked: Endless Challenge &amp; Pixel/Sound Creator Sandbox!</div>`;
      App.finishDistrict('d6', score, totalCount > 0 ? correctCount / totalCount : 1, extra);
      lockIdx = 0; bits = new Array(LOCKS[0].bitLen).fill(0);
      renderShell();
      return;
    }
    const nextLen = LOCKS[lockIdx].bitLen;
    bits = new Array(nextLen).fill(0);
    if (nextLen > prevLen && prevLen >= 10) {
      SoundFX.overflowShift(false);
      FX.toast(`UPGRADED TO ${nextLen}-BIT!`, `Max capacity is now ${(Math.pow(2, nextLen) - 1).toLocaleString()}!`, '#ffd166');
    }
    updateRebootStage();
  }

  // ==================== ENDLESS CHALLENGE ====================
  function nextEndless() {
    const tiers = [4, 8, 8, 10, 12];
    endLen = tiers[Math.min(tiers.length - 1, Math.floor(endStreak / 3) + (Math.random() > 0.6 ? 1 : 0))];
    if (endLen === 4) endTarget = Math.floor(Math.random() * 16);
    else if (endLen === 8) endTarget = 16 + Math.floor(Math.random() * 239);
    else if (endLen === 10) endTarget = 256 + Math.floor(Math.random() * 760);
    else {
      const w = [2048, 1024, 512, 256, 128, 64, 32, 16, 8, 4, 2, 1];
      endTarget = 1024 + (Math.random() > 0.5 ? 2048 : 0) + w[2 + Math.floor(Math.random() * 6)] + w[6 + Math.floor(Math.random() * 6)];
    }
    endBits = new Array(endLen).fill(0);
    renderShell();
  }

  function renderEndless(host, focusIdx = -1) {
    const pro = GameState.get().proMode;
    const heatPct = Math.min(100, endStreak * 14);

    host.innerHTML = `
      <div style="text-align:center">
        <h2 style="margin:2px 0 6px;font-size:21px">Endless Challenge (${endLen}-Bit)</h2>
        <div style="max-width:360px;margin:0 auto 10px;height:10px;border-radius:99px;background:rgba(255,255,255,0.1);overflow:hidden">
          <div style="height:100%;width:${heatPct}%;background:linear-gradient(90deg,#00e8ff,#ff3b9a,#ffd166);transition:width 0.3s var(--ease-expo)"></div>
        </div>
        <div class="math-hud">
          <div class="math-chip target"><div class="math-chip-lbl">Target (${endLen}-Bit)</div><div class="math-chip-val">${endTarget.toLocaleString()}</div></div>
          <div class="math-chip current"><div class="math-chip-lbl">Your Binary</div><div class="math-chip-val" style="font-size:16px">${UI.formatNibbles(endBits.join(''))}</div></div>
        </div>
      </div>
      <div id="d6-end-bits"></div>
      <div id="d6-end-diag" class="diag-bar">
        <span>${pro ? 'PRO 2× active!' : 'Flip the switches that add up to the target, then click Check Answer!'}</span>
        <button type="button" id="d6-end-go" class="btn btn-magenta">Check Answer</button>
      </div>
    `;
    UI.renderBitBoard(document.getElementById('d6-end-bits'), {
      bits: endBits, showWeights: !pro, compact: endLen > 8, nibbleGroups: endLen >= 8, focusIdx,
      onToggle: (i) => { endBits[i] = endBits[i] ? 0 : 1; renderEndless(host, i); }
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
        FX.burstEl(e.currentTarget, ['#ff3b9a', '#ffd166', '#00e8ff'], 28); FX.popupEl(e.currentTarget, `+${pts}!`, '#a3f71b', 22);
        nextEndless();
      } else {
        endStreak = 0; SoundFX.softBump(); FX.shake(4);
        const df = endTarget - UI.bitsToValue(endBits);
        const d = document.getElementById('d6-end-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = `Your switches add up to <strong>${UI.bitsToValue(endBits).toLocaleString()}</strong> (${UI.formatBreakdown(endBits)}) — needs <strong>${df > 0 ? `+${df}` : `${df}`}</strong>.`;
      }
    });
  }

  // ==================== CREATOR SANDBOX ====================
  function renderSandbox(host) {
    host.innerHTML = `
      <div class="learn-strip" style="border-color:rgba(192,132,252,0.38);background:rgba(192,132,252,0.07)">
        <span><strong>Creator Sandbox:</strong> Experiment freely! Paint your own 8&times;8 bitmap sprite to see each row's binary byte, or compose an 8-note 4-bit melody.</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;align-items:start">
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
          <div style="font-size:14px;font-weight:700;color:var(--cyan)">8&times;8 Binary Pixel Designer</div>
          <div style="display:flex;gap:10px;align-items:center">
            <div class="pixel-grid" id="sb-pix-grid"></div>
            <div style="display:flex;flex-direction:column;gap:3px;font-family:var(--font-mono);font-size:12px">
              ${sbPixels.map(row => `<div style="height:28px;display:flex;align-items:center;gap:5px"><span style="color:var(--text-secondary)">${UI.formatNibbles(row.join(''))}</span>=<strong style="color:var(--gold)">${UI.bitsToValue(row)}</strong></div>`).join('')}
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <button type="button" class="btn btn-sm" id="sb-pix-clear">Clear</button>
            <button type="button" class="btn btn-primary btn-sm" id="sb-pix-heart">Heart Preset</button>
            <button type="button" class="btn btn-magenta btn-sm" id="sb-pix-bolt">Bolt Preset</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px">
          <div style="font-size:14px;font-weight:700;color:var(--lime)">8-Step 4-Bit Sound Composer</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">
            ${sbNotes.map((n, i) => `
              <div style="padding:8px;border-radius:11px;background:rgba(6,11,26,0.9);border:1.5px solid var(--border-subtle);text-align:center">
                <div style="font-size:12px;color:var(--text-muted)">Step ${i + 1}</div>
                <div style="font-family:var(--font-mono);font-size:14px;font-weight:700;color:var(--cyan)">${n.toString(2).padStart(4, '0')}</div>
                <div style="font-size:12px;color:var(--gold);font-weight:700">${n}</div>
                <input type="range" min="0" max="15" value="${n}" data-note="${i}" style="width:100%;accent-color:#a3f71b" />
              </div>
            `).join('')}
          </div>
          <button type="button" class="btn btn-lime" id="sb-play-seq">Play Your 4-Bit Melody</button>
        </div>
      </div>
    `;

    const grid = document.getElementById('sb-pix-grid');
    sbPixels.forEach((row, r) => row.forEach((v, c) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `pix-cell${v ? ' lit' : ''}`;
      cell.setAttribute('aria-pressed', v ? 'true' : 'false');
      cell.setAttribute('aria-label', `Sandbox row ${r + 1}, col ${c + 1}`);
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

  function onProModeChanged() {
    if (mode === 'reboot') updateRebootStage();
    else renderShell();
  }

  return { start, stop, setMode, onProModeChanged };
})();

App.registerDistrict('d6', District6);
