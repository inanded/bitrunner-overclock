// LEVEL 6: GIGACORE REBOOT — Real-Time 3D Three.js Quantum Mainframe + 10/12/16-Bit Capacity Lesson
// Teaches why adding bits doubles capacity (8-bit overflow -> 10-bit -> 12-bit -> 16-bit) + Endless Arena & Creator Sandbox!

const District6 = (() => {
  let root = null;
  let mode = 'reboot'; // 'reboot' | 'endless' | 'sandbox'
  let score = 0, streak = 0, correctCount = 0, totalCount = 0;

  // Real-time Three.js 3D Gigacore stage
  let renderer = null, scene = null, camera = null, rafId = null, clock = null;
  let corePivot = null, rings3D = [], pulseShock = 0;

  const CAPACITY_STEPS = [
    { bits: 4,  max: '15' },
    { bits: 8,  max: '255' },
    { bits: 10, max: '1,023' },
    { bits: 12, max: '4,095' },
    { bits: 16, max: '65,535' },
  ];

  const LOCKS = [
    { phase: 1, bitLen: 8,  val: 300,   kind: 'overflow', title: '8-Bit Bus Overflow Check (Can 8 Bits Hold 300?)', hint: 'Turn all 8 bits ON (128+64+32+16+8+4+2+1 = 255). Notice 255 is still less than 300!' },
    { phase: 1, bitLen: 10, val: 300,   kind: 'd2b', title: 'Phase 1 · 10-Bit Ring (256 & 512 Online)', hint: '300 = 256 + 32 + 8 + 4' },
    { phase: 1, bitLen: 10, val: 515,   kind: 'd2b', title: 'Phase 1 · 10-Bit Ring', hint: '515 = 512 + 2 + 1' },
    { phase: 1, bitLen: 10, val: 768,   kind: 'b2d', title: 'Phase 1 · Decode 10-Bit Signal', hint: 'Add 512 + 256' },
    { phase: 2, bitLen: 12, val: 1028,  kind: 'd2b', title: 'Phase 2 · 12-Bit Ring (1,024 & 2,048 Online)', hint: '1,028 = 1,024 + 4' },
    { phase: 2, bitLen: 12, val: 2304,  kind: 'd2b', title: 'Phase 2 · 12-Bit Ring', hint: '2,304 = 2,048 + 256' },
    { phase: 2, bitLen: 12, val: 3073,  kind: 'b2d', title: 'Phase 2 · Decode 12-Bit Signal', hint: '2,048 + 1,024 + 1' },
    { phase: 3, bitLen: 16, val: 4608,  kind: 'd2b', title: 'Phase 3 · 16-Bit Overclock (Max 65,535)', hint: '4,608 = 4,096 + 512' },
    { phase: 3, bitLen: 16, val: 17408, kind: 'd2b', title: 'Phase 3 · 16-Bit Overclock', hint: '17,408 = 16,384 + 1,024' },
    { phase: 3, bitLen: 16, val: 33025, kind: 'd2b', title: 'Final Lock · 16-Bit Quantum Reboot', hint: '33,025 = 32,768 + 256 + 1' },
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
    camera = new THREE.PerspectiveCamera(45, (mountEl.clientWidth || 720) / 160, 0.1, 100);
    camera.position.set(0, 1.5, 6.2);
    camera.lookAt(0, 1.45, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mountEl.clientWidth || 720, 160, false);
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x99ddff, 0x220c44, 1.0));
    const p1 = new THREE.PointLight(phase === 3 ? 0xffd166 : (phase === 2 ? 0xff3b9a : 0x00e8ff), 4, 22);
    p1.position.set(4, 5, 5);
    scene.add(p1);

    corePivot = new THREE.Group();
    GLBStore.load('d6_gigacore').then(m => {
      m.scale.setScalar(1.05);
      corePivot.add(m);
    });
    scene.add(corePivot);

    // 3 Orbiting Neon Containment Rings representing 10-bit, 12-bit, 16-bit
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
        camera.aspect = w / 160;
        camera.updateProjectionMatrix();
        renderer.setSize(w, 160, false);
      }
      renderer.render(scene, camera);
    }
    animate();
  }

  function renderCapacityStrip(activeBits) {
    return `
      <div style="display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap">
        ${CAPACITY_STEPS.map((st, idx) => {
          const isCur = st.bits === activeBits;
          const isPast = st.bits < activeBits;
          return `
            ${idx > 0 ? `<span style="color:var(--text-muted);font-weight:700">&rarr;</span>` : ''}
            <div style="padding:5px 10px;border-radius:9px;font-family:var(--font-mono);font-size:12px;font-weight:700;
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
        <button class="btn btn-sm ${mode === 'reboot' ? 'btn-gold' : ''}" onclick="District6.setMode('reboot')">3D Gigacore Reboot (10–16 Bit)</button>
        <button class="btn btn-sm ${mode === 'endless' ? 'btn-magenta' : ''}" ${d6Done ? '' : 'disabled'} onclick="District6.setMode('endless')">
          ${d6Done ? 'Endless Overclock Arena' : '🔒 Endless Arena (Complete Reboot)'}
        </button>
        <button class="btn btn-sm ${mode === 'sandbox' ? 'btn-primary' : ''}" ${d6Done ? '' : 'disabled'} onclick="District6.setMode('sandbox')">
          ${d6Done ? 'Pixel &amp; Synth Sandbox' : '🔒 Creator Sandbox (Complete Reboot)'}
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
    const diff = lk.val - curVal;
    const pct = Math.round((lockIdx / LOCKS.length) * 100);
    const needClass = diff === 0 ? 'need-exact' : (diff < 0 ? 'need-over' : 'need-under');
    const needLabel = diff === 0 ? 'EXACT MATCH' : (diff > 0 ? `+${diff.toLocaleString()} more` : `Over by ${Math.abs(diff).toLocaleString()}`);

    host.innerHTML = `
      <div style="position:relative;width:100%;height:160px;border-radius:14px;overflow:hidden;border:1.5px solid ${lk.phase === 3 ? 'var(--gold)' : 'var(--border-subtle)'};background:#050816">
        <div id="d6-3d-mount" style="width:100%;height:100%"></div>
        <div style="position:absolute;top:12px;left:14px;pointer-events:none">
          <div style="font-size:18px;font-weight:700">0xFFFF // Quantum Gigacore</div>
          <div style="font-size:13px;font-weight:600;color:var(--gold)">${lk.title}</div>
        </div>
        <div style="position:absolute;top:12px;right:14px;text-align:right;pointer-events:none;font-family:var(--font-mono)">
          <div style="font-size:13px;font-weight:700;color:var(--cyan)">${lk.bitLen}-BIT BUS &middot; MAX ${maxCap.toLocaleString()}</div>
          <div style="font-size:13px;font-weight:700;color:var(--lime)">REBOOT ${pct}%</div>
        </div>
      </div>

      ${renderCapacityStrip(lk.bitLen)}

      <div class="learn-strip" style="border-color:rgba(255, 209, 102, 0.38);background:rgba(255, 209, 102, 0.06)">
        <span>${lk.kind === 'overflow'
          ? '<strong>Why 8 Bits Isn\'t Enough:</strong> Adding every column in 1 byte (128+64+32+16+8+4+2+1) only reaches <strong>255</strong>. Try filling all 8 switches to witness an <strong>8-Bit Overflow</strong> — then expand the bus!'
          : '<strong>Why More Bits Matter:</strong> Every extra binary switch <strong>doubles</strong> the biggest number a computer can hold! Use the colour-coded 4-bit nibble groups and the same left-to-right Greedy Method.'}</span>
      </div>

      <div id="d6-stage-area" style="display:flex;flex-direction:column;align-items:center;gap:10px"></div>
    `;

    init3DGigacore(document.getElementById('d6-3d-mount'), lk.phase, lk.bitLen);
    const area = document.getElementById('d6-stage-area');

    if (lk.kind === 'overflow') {
      const allOn = curVal === 255;
      area.innerHTML = `
        <div class="math-hud" style="width:100%">
          <div class="math-chip target">
            <div class="math-chip-lbl">Gigacore Lock Needed</div>
            <div class="math-chip-val">300</div>
          </div>
          <div class="math-chip current">
            <div class="math-chip-lbl">Your 8-Bit Bus (Max 255)</div>
            <div class="math-chip-val">${curVal}</div>
          </div>
          <div class="math-chip ${allOn ? 'need-over' : 'need-under'}">
            <div class="math-chip-lbl">Gap Left</div>
            <div class="math-chip-val">${allOn ? 'STILL 45 SHORT!' : `+${300 - curVal} short`}</div>
          </div>
        </div>
        <div id="d6-bits"></div>
        <div class="diag-bar ${allOn ? 'good' : 'hint'}" style="width:100%">
          <span>${allOn ? '<strong>8-Bit Overflow Proven!</strong> Even with all 8 switches ON (11111111 = 255), you cannot reach 300. Expand the bus to unlock the <strong>256</strong> and <strong>512</strong> columns!' : 'Turn all 8 switches ON to prove that 8 bits top out at 255 (less than 300).'}</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${!allOn ? `<button id="d6-max8" class="btn btn-sm">Fill All 8 Bits (255)</button>` : ''}
            <button id="d6-expand-btn" class="btn btn-gold" ${allOn ? '' : 'disabled'}>Expand to 10-Bit Bus</button>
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
        FX.burstEl(e.currentTarget, ['#ffd166', '#00e8ff', '#ff3b9a'], 42); FX.shake(6);
        score += 250; correctCount++; totalCount++; GameState.recordSkill('largeBin', true);
        FX.toast('10-BIT BUS ONLINE!', 'Columns 256 & 512 unlocked — max jumped from 255 to 1,023!', '#ffd166');
        advanceLock();
      });
      return;
    }

    if (lk.kind === 'd2b') {
      area.innerHTML = `
        <div class="math-hud" style="width:100%">
          <div class="math-chip target">
            <div class="math-chip-lbl">Target (${lk.bitLen}-Bit)</div>
            <div class="math-chip-val">${lk.val.toLocaleString()}</div>
          </div>
          <div class="math-chip current">
            <div class="math-chip-lbl">Your Output</div>
            <div class="math-chip-val">${pro ? '???' : curVal.toLocaleString()}</div>
          </div>
          ${!pro ? `
            <div class="math-chip ${needClass}">
              <div class="math-chip-lbl">Still Needed</div>
              <div class="math-chip-val">${needLabel}</div>
            </div>
          ` : ''}
        </div>
        <div id="d6-bits" style="width:100%"></div>
        <div id="d6-diag" class="diag-bar" style="width:100%">
          <span>${pro ? 'Pro Mode ×1.75: Calculate mentally and fire!' : `Active Sum: <strong style="font-family:var(--font-mono);color:var(--cyan)">${UI.formatBreakdown(bits)} = ${curVal.toLocaleString()}</strong>`}</span>
          <div style="display:flex;gap:8px">
            <button class="btn btn-sm" id="d6-clear">Reset 0s</button>
            <button class="btn ${diff === 0 && !pro ? 'btn-lime' : 'btn-gold'}" id="d6-submit">Fire ${lk.bitLen}-Bit Pulse</button>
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
          score += pts; SoundFX.combo(streak); FX.burstEl(e.currentTarget, ['#ffd166', '#00e8ff'], 34);
          FX.popupEl(e.currentTarget, `+${pts}!`, '#a3f71b', 24);
          advanceLock();
        } else {
          streak = 0; SoundFX.softBump(); FX.shake(5);
          const df = lk.val - UI.bitsToValue(bits);
          const d = document.getElementById('d6-diag'); d.className = 'diag-bar hint';
          d.querySelector('span').innerHTML = `Output = <strong>${UI.bitsToValue(bits).toLocaleString()}</strong> — needs <strong>${df > 0 ? `+${df.toLocaleString()} more` : `${Math.abs(df).toLocaleString()} less`}</strong> (Tip: ${lk.hint}).`;
        }
      });
    } else {
      const targetBits = UI.valueToBits(lk.val, lk.bitLen);
      area.innerHTML = `
        <div class="bit-board">
          ${targetBits.map((b, i) => `
            <div class="bit-col compact${b ? ' on' : ''}" style="cursor:default">
              <div class="bit-weight${pro ? ' hidden-hint' : ''}">${pro ? '?' : Math.pow(2, lk.bitLen - 1 - i).toLocaleString()}</div>
              <img src="${b ? window.ASSETS.switch_on : window.ASSETS.switch_off}" alt="${b ? '1' : '0'}" />
              <div class="bit-digit">${b}</div>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center">
          <input id="d6-dec-in" class="cyber-input" type="number" placeholder="Denary" />
          <button id="d6-dec-go" class="btn btn-gold" style="padding:11px 18px;font-size:15px">Decode Signal [Enter]</button>
        </div>
        <div id="d6-diag" class="diag-bar" style="width:100%"><span>Add the gold place values above every glowing 1 switch to decode this ${lk.bitLen}-bit number.</span></div>
      `;
      const inp = document.getElementById('d6-dec-in');
      const go = () => {
        const g = parseInt(inp.value, 10); if (isNaN(g)) return;
        totalCount++;
        const ok = g === lk.val;
        GameState.recordSkill('largeBin', ok);
        if (ok) {
          streak++; correctCount++; pulseShock = 1.0;
          score += Math.round(380 * (pro ? 1.75 : 1)); SoundFX.success(); FX.burstEl(inp, '#a3f71b', 30);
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

  function advanceLock() {
    const prevLen = LOCKS[lockIdx].bitLen;
    lockIdx++;
    if (lockIdx >= LOCKS.length) {
      stop3D();
      const extra = `<div style="margin-top:8px;padding:9px 12px;border-radius:10px;background:rgba(163,247,27,0.14);color:#d9ff8f;font-weight:700;font-size:13px;text-align:center">Unlocked: Endless Overclock Arena &amp; Pixel/Synth Creator Sandbox!</div>`;
      App.finishDistrict('d6', score, totalCount > 0 ? correctCount / totalCount : 1, extra);
      lockIdx = 0; bits = new Array(LOCKS[0].bitLen).fill(0);
      return;
    }
    const nextLen = LOCKS[lockIdx].bitLen;
    bits = new Array(nextLen).fill(0);
    if (nextLen > prevLen) {
      SoundFX.overflowShift();
      FX.toast(`BUS UPGRADED TO ${nextLen}-BIT!`, `Max capacity is now ${(Math.pow(2, nextLen) - 1).toLocaleString()}!`, '#ffd166');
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
    const diff = endTarget - cur;
    const needClass = diff === 0 ? 'need-exact' : (diff < 0 ? 'need-over' : 'need-under');
    const needLabel = diff === 0 ? 'EXACT MATCH' : (diff > 0 ? `+${diff.toLocaleString()} more` : `Over by ${Math.abs(diff).toLocaleString()}`);
    const heatPct = Math.min(100, endStreak * 14);

    host.innerHTML = `
      <div style="text-align:center">
        <h2 style="margin:2px 0 6px;font-size:21px">Endless Overclock (${endLen}-Bit Challenge)</h2>
        <div style="max-width:360px;margin:0 auto 10px;height:10px;border-radius:99px;background:rgba(255,255,255,0.1);overflow:hidden">
          <div style="height:100%;width:${heatPct}%;background:linear-gradient(90deg,#00e8ff,#ff3b9a,#ffd166);transition:width 0.3s var(--ease-expo)"></div>
        </div>
        <div class="math-hud">
          <div class="math-chip target">
            <div class="math-chip-lbl">Target (${endLen}-Bit)</div>
            <div class="math-chip-val">${endTarget.toLocaleString()}</div>
          </div>
          <div class="math-chip current">
            <div class="math-chip-lbl">Your Switches</div>
            <div class="math-chip-val">${pro ? '???' : cur.toLocaleString()}</div>
          </div>
          ${!pro ? `
            <div class="math-chip ${needClass}">
              <div class="math-chip-lbl">Still Needed</div>
              <div class="math-chip-val">${needLabel}</div>
            </div>
          ` : ''}
        </div>
      </div>
      <div id="d6-end-bits"></div>
      <div id="d6-end-diag" class="diag-bar">
        <span>${pro ? 'Pro Mode 2× active!' : `Equation: <strong style="font-family:var(--font-mono)">${UI.formatBreakdown(endBits)} = ${cur.toLocaleString()}</strong>`}</span>
        <button id="d6-end-go" class="btn ${diff === 0 && !pro ? 'btn-lime' : 'btn-magenta'}">Submit Overclock</button>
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
        FX.burstEl(e.currentTarget, ['#ff3b9a', '#ffd166', '#00e8ff'], 28); FX.popupEl(e.currentTarget, `+${pts}!`, '#a3f71b', 22);
        nextEndless();
      } else {
        endStreak = 0; SoundFX.softBump(); FX.shake(4);
        const df = endTarget - UI.bitsToValue(endBits);
        const d = document.getElementById('d6-end-diag'); d.className = 'diag-bar hint';
        d.querySelector('span').innerHTML = `Current = <strong>${UI.bitsToValue(endBits).toLocaleString()}</strong> — needs <strong>${df > 0 ? `+${df}` : `${df}`}</strong>.`;
      }
    });
  }

  // ==================== CREATOR SANDBOX ====================
  function renderSandbox(host) {
    host.innerHTML = `
      <div class="learn-strip" style="border-color:rgba(192, 132, 252, 0.38);background:rgba(192, 132, 252, 0.07)">
        <span><strong>Creator Sandbox:</strong> Experiment freely! Paint your own 8&times;8 bitmap sprite to see each row's binary byte, or compose an 8-note 4-bit digital melody.</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;align-items:start">
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px">
          <div style="font-size:14px;font-weight:700;color:var(--cyan)">8&times;8 Binary Pixel Designer</div>
          <div style="display:flex;gap:10px;align-items:center">
            <div class="pixel-grid" id="sb-pix-grid"></div>
            <div style="display:flex;flex-direction:column;gap:3px;font-family:var(--font-mono);font-size:12px">
              ${sbPixels.map(row => `<div style="height:26px;display:flex;align-items:center;gap:5px"><span style="color:var(--text-secondary)">${row.join('')}</span>=<strong style="color:var(--gold)">${UI.bitsToValue(row)}</strong></div>`).join('')}
            </div>
          </div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-sm" id="sb-pix-clear">Clear</button>
            <button class="btn btn-primary btn-sm" id="sb-pix-heart">Heart Preset</button>
            <button class="btn btn-magenta btn-sm" id="sb-pix-bolt">Bolt Preset</button>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px">
          <div style="font-size:14px;font-weight:700;color:var(--lime)">8-Step 4-Bit Binary Synth Composer</div>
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
          <button class="btn btn-lime" id="sb-play-seq">Play Your 4-Bit Binary Melody</button>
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
