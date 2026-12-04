// LEVEL 2: 4-BIT HOVER DASH — Guided 4-Bit Interactive Warm-Up + Real-Time 3D Three.js Neon Runner!
// Teaches 4-Bit Binary ↔ Denary (0–15) clearly BEFORE launching into the 3D synthwave highway!

const District2 = (() => {
  let root = null, mount = null;
  let renderer = null, scene = null, camera = null;
  let rafId = null, running = false, clock = null, keyHandler = null;

  let phase = 'warmup'; // 'warmup' (2 guided interactive checks) -> 'race' (10 3D gates)
  let warmStep = 0;     // 0 = build 6 (d2b), 1 = decode 1011 (b2d)

  const TOTAL_GATES = 10;
  let gates = [], gateIdx = 0;
  let bits = [0, 0, 0, 0];
  let selectedLane = 1;
  const LANE_X = [-3.3, 0, 3.3];

  let score = 0, streak = 0, correctCount = 0, totalCount = 0;
  let gateZ = -60, boostVel = 0, hitStop = 0;
  let botPivot = null, gateGroup = null, lanePillars = [], roadStripes = [], arches3D = [], shards3D = [], botX = 0;

  function makeGatePlan() {
    const used = new Set();
    const pickVal = (min, max) => {
      for (let i = 0; i < 25; i++) {
        const v = min + Math.floor(Math.random() * (max - min + 1));
        if (!used.has(v) || i > 15) { used.add(v); return v; }
      }
      return 9;
    };
    const list = [];
    // Gates 1..4: Denary -> 4-Bit
    for (let i = 0; i < 4; i++) list.push({ mode: 'd2b', val: pickVal(i === 0 ? 3 : 2, i === 0 ? 10 : 15) });
    // Gates 5..7: 4-Bit -> Denary (3 lanes)
    for (let i = 0; i < 3; i++) {
      const val = pickVal(3, 15);
      const opts = new Set([val]);
      while (opts.size < 3) opts.add(1 + Math.floor(Math.random() * 15));
      list.push({ mode: 'b2d', val, bin: val.toString(2).padStart(4, '0'), lanes: Array.from(opts).sort(() => Math.random() - 0.5) });
    }
    // Gates 8..10: Mixed Finale
    for (let i = 0; i < 3; i++) {
      const val = pickVal(5, 15);
      if (i % 2 === 0) list.push({ mode: 'd2b', val });
      else {
        const opts = new Set([val]);
        while (opts.size < 3) opts.add(1 + Math.floor(Math.random() * 15));
        list.push({ mode: 'b2d', val, bin: val.toString(2).padStart(4, '0'), lanes: Array.from(opts).sort(() => Math.random() - 0.5) });
      }
    }
    return list;
  }

  function start(container) {
    root = container;
    SoundFX.setMood('puzzle');
    phase = 'warmup'; warmStep = 0;
    bits = [0, 0, 0, 0]; selectedLane = 1;
    score = 0; streak = 0; correctCount = 0; totalCount = 0;
    renderWarmup();
  }

  // ==================== GUIDED INTERACTIVE 4-BIT WARM-UP (UNTIMED!) ====================
  function renderWarmup() {
    UI.setMetrics([
      { label: 'Stage', val: `Trainer ${warmStep + 1}/2`, color: 'var(--gold)' },
      { label: 'Score', val: score.toLocaleString(), color: 'var(--lime)' },
    ]);

    if (warmStep === 0) {
      const cur = UI.bitsToValue(bits);
      const diff = 6 - cur;
      root.innerHTML = `
        <div class="panel-card" style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center;align-items:center">
          <div style="width:100%;padding-bottom:10px;border-bottom:1px solid var(--border-subtle)">
            <h2 style="margin:0 0 4px;font-size:20px">Quick Trainer (1 of 2): Convert a Number into 4-Bit Binary</h2>
            <p style="margin:0;font-size:14px;color:var(--text-secondary)">A 4-bit binary number uses columns <strong>8, 4, 2, 1</strong>. Flip switches ON (<strong>1</strong>) so the active columns add up to <strong>6</strong>!</p>
          </div>

          <div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:center">
            <div class="metric-box" style="min-width:130px;border-color:var(--gold)"><div class="metric-label">Target Denary</div><div class="metric-val" style="font-size:32px;color:var(--gold)">6</div></div>
            <div class="metric-box" style="min-width:130px;border-color:var(--cyan)"><div class="metric-label">Your Total</div><div class="metric-val" style="font-size:32px">${cur}</div></div>
            <div class="metric-box" style="min-width:150px;border-color:${diff === 0 ? 'var(--lime)' : 'var(--border-strong)'}">
              <div class="metric-label">Still Needed</div>
              <div class="metric-val" style="font-size:24px;color:${diff === 0 ? 'var(--lime)' : 'var(--text-main)'}">${diff === 0 ? 'EXACT!' : (diff > 0 ? `+${diff}` : `${diff}`)}</div>
            </div>
          </div>

          <div id="d2-warm-bits"></div>

          <div class="diag-bar ${diff === 0 ? 'good' : ''}" style="width:100%">
            <span>${diff === 0 ? '<strong>Perfect!</strong> 4 + 2 = 6, so 6 in 4-bit binary is <strong>0110</strong>!' : `Tip: Turn ON <strong>4</strong> and <strong>2</strong> (leave 8 and 1 OFF). Current sum: <strong>${UI.formatBreakdown(bits)} = ${cur}</strong>.`}</span>
            <button type="button" id="d2-warm-go" class="btn ${diff === 0 ? 'btn-lime' : 'btn-primary'}">Check &amp; Continue</button>
          </div>
        </div>
      `;
      UI.renderBitBoard(document.getElementById('d2-warm-bits'), {
        bits, showWeights: true,
        onToggle: (i) => { bits[i] = bits[i] ? 0 : 1; renderWarmup(); }
      });
      document.getElementById('d2-warm-go').addEventListener('click', (e) => {
        totalCount++;
        const ok = UI.bitsToValue(bits) === 6;
        GameState.recordSkill('bit4', ok);
        if (ok) {
          correctCount++; score += 120; SoundFX.success(); FX.burstEl(e.currentTarget, '#a3f71b', 24);
          warmStep = 1; setTimeout(renderWarmup, 450);
        } else {
          SoundFX.softBump(); FX.shake(4);
        }
      });
    } else {
      // Warmup 2: Decode 1011 -> 11
      const targetBits = [1, 0, 1, 1];
      root.innerHTML = `
        <div class="panel-card" style="display:flex;flex-direction:column;gap:14px;flex:1;justify-content:center;align-items:center">
          <div style="width:100%;padding-bottom:10px;border-bottom:1px solid var(--border-subtle)">
            <h2 style="margin:0 0 4px;font-size:20px">Quick Trainer (2 of 2): Read a 4-Bit Binary Number</h2>
            <p style="margin:0;font-size:14px;color:var(--text-secondary)">When a gate shows binary like <strong>1011</strong>, add every column where the switch is <strong>1 (ON)</strong>, then steer into that Denary lane!</p>
          </div>

          <div class="bit-board">
            ${targetBits.map((b, i) => `
              <div class="bit-col${b ? ' on' : ''}" style="cursor:default">
                <div class="bit-weight">${Math.pow(2, 3 - i)}</div>
                <img src="${b ? window.ASSETS.switch_on : window.ASSETS.switch_off}" alt="" />
                <div class="bit-digit">${b}</div>
              </div>
            `).join('')}
          </div>

          <div style="font-family:var(--font-mono);font-size:16px;color:var(--gold);font-weight:700">Lit columns: 8 + 2 + 1 = ?</div>

          <div class="choice-grid" style="max-width:480px;width:100%">
            ${[9, 11, 13].map(v => `<button type="button" class="choice-card" style="font-size:24px;font-family:var(--font-mono);color:var(--cyan)" data-wans="${v}">${v}</button>`).join('')}
          </div>

          <div id="d2-w2-diag" class="diag-bar" style="width:100%"><span>Click the Denary total of <strong>1011</strong> to launch onto the 3D Neon Highway!</span></div>
        </div>
      `;
      root.querySelectorAll('[data-wans]').forEach(btn => {
        btn.addEventListener('click', () => {
          const v = parseInt(btn.dataset.wans, 10);
          totalCount++;
          const ok = v === 11;
          GameState.recordSkill('bit4', ok);
          if (ok) {
            correctCount++; score += 120; SoundFX.success(); FX.burstEl(btn, '#a3f71b', 28);
            setTimeout(start3DRace, 500);
          } else {
            SoundFX.softBump(); FX.shake(4);
            const d = document.getElementById('d2-w2-diag'); d.className = 'diag-bar hint';
            d.innerHTML = '<span><strong>Hint:</strong> Look at the lit switches: <strong>8 + 2 + 1</strong>!</span>';
          }
        });
      });
    }
  }

  // ==================== REAL-TIME 3D NEON HOVER-RUNNER ====================
  function makeTextTexture(text, bgColor, textColor = '#ffffff', subText = '') {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    const c = cv.getContext('2d');
    c.fillStyle = bgColor; c.fillRect(0, 0, 512, 256);
    c.strokeStyle = '#ffffff'; c.lineWidth = 10; c.strokeRect(10, 10, 492, 236);
    c.fillStyle = textColor; c.font = '700 124px "Space Grotesk", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 256, subText ? 102 : 128);
    if (subText) {
      c.font = '700 30px "Space Grotesk", sans-serif'; c.fillStyle = '#ffd166';
      c.fillText(subText, 256, 204);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  function start3DRace() {
    phase = 'race';
    SoundFX.setMood('action');
    gates = makeGatePlan();
    gateIdx = 0; bits = [0, 0, 0, 0]; selectedLane = 1; botX = 0;
    gateZ = -60; boostVel = 0; hitStop = 0; shards3D = [];

    root.innerHTML = `
      <div class="panel-card" style="padding:12px;display:flex;flex-direction:column;gap:10px;flex:1">
        <div style="position:relative;width:100%;height:280px;border-radius:14px;overflow:hidden;border:1.5px solid var(--border-subtle);background:#050817">
          <div id="d2-3d-mount" style="width:100%;height:100%"></div>
          <div id="d2-hud-banner" style="position:absolute;top:12px;left:50%;transform:translateX(-50%);padding:7px 20px;border-radius:999px;background:rgba(6,11,26,0.92);border:2px solid var(--cyan);font-weight:700;font-size:17px;white-space:nowrap;pointer-events:none"></div>
        </div>
        <div id="d2-controls" style="display:flex;flex-direction:column;gap:8px;align-items:center"></div>
        <div id="d2-diag" class="diag-bar">
          <span>Match the approaching gate! Use <span class="kbd">1–4</span> for switches, <span class="kbd">A/W/D</span> for lanes, and <span class="kbd">Space</span> to boost!</span>
        </div>
      </div>
    `;

    mount = document.getElementById('d2-3d-mount');
    init3D();

    keyHandler = (e) => {
      if (!running || document.querySelector('.modal-backdrop.open')) return;
      const g = gates[gateIdx]; if (!g) return;
      if (g.mode === 'd2b') {
        if (['1','2','3','4'].includes(e.key)) {
          const i = parseInt(e.key, 10) - 1;
          bits[i] = bits[i] ? 0 : 1;
          SoundFX.bitFlip(bits[i] === 1, 3 - i);
          refreshGateVisual(); renderControls();
        } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); triggerBoost(); }
      } else {
        const k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a' || k === '1')  { selectedLane = 0; SoundFX.click(); renderControls(); }
        if (k === 'arrowup' || k === 'w' || k === '2')    { selectedLane = 1; SoundFX.click(); renderControls(); }
        if (k === 'arrowright' || k === 'd' || k === '3') { selectedLane = 2; SoundFX.click(); renderControls(); }
        if (k === ' ' || k === 'enter') { e.preventDefault(); triggerBoost(); }
      }
    };
    window.addEventListener('keydown', keyHandler);

    running = true;
    spawnCurrentGate();
    updateMetrics();
    renderControls();
    clock = new THREE.Clock();
    loop();
  }

  function init3D() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a18);
    scene.fog = new THREE.FogExp2(0x080c22, 0.015);

    camera = new THREE.PerspectiveCamera(60, (mount.clientWidth || 760) / 280, 0.2, 160);
    camera.position.set(0, 4.3, 7.6);
    camera.lookAt(0, 1.5, -18);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth || 760, 280, false);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    renderer.domElement.addEventListener('pointerdown', (e) => {
      const g = gates[gateIdx]; if (!g || g.mode !== 'b2d') return;
      const r = renderer.domElement.getBoundingClientRect();
      const f = (e.clientX - r.left) / r.width;
      selectedLane = f < 0.36 ? 0 : (f > 0.64 ? 2 : 1);
      SoundFX.click(); renderControls();
    });

    scene.add(new THREE.HemisphereLight(0x99e4ff, 0x201040, 1.1));
    const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(8, 16, 10); scene.add(dl);

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 150),
      new THREE.MeshStandardMaterial({ color: 0x0c1430, roughness: 0.35, metalness: 0.45 })
    );
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -55); scene.add(road);

    const railMat = new THREE.MeshBasicMaterial({ color: 0x00e8ff });
    for (const rx of [-5.5, -1.75, 1.75, 5.5]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 150), railMat);
      rail.position.set(rx, 0.05, -55); scene.add(rail);
    }

    roadStripes = []; lanePillars = []; arches3D = [];
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xff3b9a, transparent: true, opacity: 0.48 });
    const cityMat = new THREE.MeshStandardMaterial({ color: 0x111c3e, roughness: 0.4, metalness: 0.5 });
    const trimMats = [
      new THREE.MeshBasicMaterial({ color: 0x00e8ff }),
      new THREE.MeshBasicMaterial({ color: 0xff3b9a }),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    ];
    for (let i = 0; i < 16; i++) {
      const z = -i * 6.5;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.05, 0.22), stripeMat);
      bar.position.set(0, 0.03, z); scene.add(bar); roadStripes.push(bar);

      if (i % 3 === 0) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.09, 8, 28, Math.PI), trimMats[i % 3]);
        arch.position.set(0, 0, z); scene.add(arch); arches3D.push(arch);
      }

      for (const side of [-1, 1]) {
        const h = 4.5 + ((i * 7) % 10);
        const bldg = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, 2.6), cityMat); box.position.y = h / 2;
        const trim = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.22, 2.75), trimMats[i % 3]); trim.position.y = h;
        bldg.add(box, trim); bldg.position.set(side * (9.3 + (i % 3) * 1.4), 0, z);
        scene.add(bldg); lanePillars.push(bldg);
      }
    }

    botPivot = new THREE.Group();
    botPivot.position.set(0, 0.35, 0.5);
    const botGlow = new THREE.PointLight(0x00e8ff, 2.5, 9); botGlow.position.y = 1.2; botPivot.add(botGlow);
    GLBStore.load(GameState.get().skin).then(m => { m.scale.setScalar(1.05); botPivot.add(m); });
    scene.add(botPivot);
  }

  function spawnCurrentGate() {
    if (gateGroup) { scene.remove(gateGroup); gateGroup = null; }
    const g = gates[gateIdx]; if (!g) return;
    gateZ = -60; boostVel = 0;
    gateGroup = new THREE.Group(); gateGroup.position.set(0, 0, gateZ);

    if (g.mode === 'd2b') {
      const tex = makeTextTexture(String(g.val), 'rgba(220, 24, 110, 0.88)', '#ffffff', 'MAKE THIS IN 4-BIT BINARY');
      const panel = new THREE.Mesh(new THREE.BoxGeometry(10.6, 3.6, 0.45), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.94 }));
      panel.position.y = 2.0; panel.name = 'mainPanel';
      gateGroup.add(panel);
    } else {
      g.lanes.forEach((lv, li) => {
        const tex = makeTextTexture(String(lv), 'rgba(14, 34, 78, 0.94)', '#00e8ff', `LANE ${li + 1}`);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.3, 0.4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.95 }));
        panel.position.set(LANE_X[li], 1.85, 0);
        gateGroup.add(panel);
      });
    }
    scene.add(gateGroup);
    updateBanner();
  }

  function refreshGateVisual() {
    const g = gates[gateIdx];
    if (!g || g.mode !== 'd2b' || !gateGroup) return;
    const matched = UI.bitsToValue(bits) === g.val;
    const panel = gateGroup.getObjectByName('mainPanel');
    if (panel) {
      panel.material.map = makeTextTexture(String(g.val), matched ? 'rgba(92, 200, 0, 0.94)' : 'rgba(220, 24, 110, 0.88)', '#ffffff', matched ? 'MATCHED — PRESS SPACE!' : 'MAKE THIS IN 4-BIT BINARY');
      panel.material.needsUpdate = true;
    }
    updateBanner();
  }

  function updateBanner() {
    const el = document.getElementById('d2-hud-banner');
    const g = gates[gateIdx]; if (!el || !g) return;
    const pro = GameState.get().proMode;
    if (g.mode === 'd2b') {
      const cur = UI.bitsToValue(bits), diff = g.val - cur, ok = diff === 0;
      el.style.borderColor = ok ? 'var(--lime)' : 'var(--magenta)';
      el.innerHTML = ok
        ? `<span style="color:var(--lime)">MATCHED (${bits.join('')}) &mdash; BOOST NOW!</span>`
        : `TARGET: <span style="color:var(--gold);font-family:var(--font-mono)">${g.val}</span>${pro ? ' &middot; PRO 1.5&times;' : ` &middot; Your Total: <span style="color:var(--cyan);font-family:var(--font-mono)">${cur}</span> (${diff > 0 ? `need +${diff}` : `${diff}`})`}`;
    } else {
      el.style.borderColor = 'var(--cyan)';
      el.innerHTML = `DECODE 4-BIT: <span style="font-family:var(--font-mono);color:var(--cyan);letter-spacing:3px">${g.bin}</span> ${pro ? '' : '<span style="font-size:13px;color:var(--gold)">(8 &middot; 4 &middot; 2 &middot; 1)</span>'}`;
    }
  }

  function spawnGateShatter3D(colorHex) {
    if (GameState.get().reducedMotion) return;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), mat);
      m.position.set((Math.random() - 0.5) * 7, 0.8 + Math.random() * 2.5, -1.5);
      scene.add(m);
      shards3D.push({ m, vx: (Math.random() - 0.5) * 14, vy: 3 + Math.random() * 8, vz: 4 + Math.random() * 10, life: 1.0 });
    }
  }

  function triggerBoost() {
    const g = gates[gateIdx]; if (!g) return;
    const match = g.mode === 'd2b' ? (UI.bitsToValue(bits) === g.val) : (g.lanes[selectedLane] === g.val);
    if (match) { boostVel = 78; SoundFX.patchBeam(); }
    else resolveGate();
  }

  function resolveGate() {
    const g = gates[gateIdx]; if (!g) return;
    totalCount++;
    const pro = GameState.get().proMode;
    const ok = g.mode === 'd2b' ? (UI.bitsToValue(bits) === g.val) : (g.lanes[selectedLane] === g.val);
    GameState.recordSkill('bit4', ok);
    const diag = document.getElementById('d2-diag');

    if (ok) {
      streak++; correctCount++;
      const mult = Math.min(5, 1 + Math.floor(streak / 2));
      const pts = Math.round((165 * mult + (gateZ < -20 ? 75 : 0)) * (pro ? 1.5 : 1));
      score += pts;
      hitStop = GameState.get().reducedMotion ? 0 : 0.055;
      SoundFX.gateSmash(streak);
      spawnGateShatter3D(streak >= 3 ? 0xffd166 : 0xa3f71b);
      FX.shake(5);
      const br = mount.getBoundingClientRect();
      FX.popup(br.left + br.width / 2, br.top + br.height * 0.45, streak >= 3 ? `OVERDRIVE x${mult}! +${pts}` : `SMASH! +${pts}`, '#a3f71b', 24);
      diag.className = 'diag-bar good';
      diag.innerHTML = `<span><strong>Clean Smash!</strong> <code style="font-family:var(--font-mono)">${g.val.toString(2).padStart(4, '0')}</code> = <strong>${g.val}</strong> (${UI.formatBreakdown(UI.valueToBits(g.val, 4))})</span>`;

      gateIdx++; bits = [0, 0, 0, 0]; selectedLane = 1;
      updateMetrics();
      if (gateIdx >= TOTAL_GATES) {
        stop();
        setTimeout(() => App.finishDistrict('d2', score, correctCount / totalCount), 650);
        return;
      }
      spawnCurrentGate(); renderControls();
    } else {
      streak = 0; SoundFX.softBump(); FX.shake(6);
      gateZ = Math.min(gateZ, -38); boostVel = 0;
      diag.className = 'diag-bar hint';
      if (g.mode === 'd2b') {
        const cur = UI.bitsToValue(bits), diff = g.val - cur;
        diag.innerHTML = `<span><strong>Check math:</strong> Your switches = <strong>${cur}</strong> (${UI.formatBreakdown(bits)}), target is <strong>${g.val}</strong> (${diff > 0 ? `add +${diff}` : `remove ${Math.abs(diff)}`})!</span>`;
      } else {
        diag.innerHTML = `<span><strong>Check math:</strong> Add the active <strong>8, 4, 2, 1</strong> bits in <strong style="font-family:var(--font-mono)">${g.bin}</strong> and pick that lane!</span>`;
      }
      updateMetrics();
    }
  }

  function updateMetrics() {
    const mult = Math.min(5, 1 + Math.floor(streak / 2));
    UI.setMetrics([
      { label: 'Gate', val: `${Math.min(gateIdx + 1, TOTAL_GATES)}/${TOTAL_GATES}`, color: 'var(--cyan)' },
      { label: 'Overdrive', val: `x${mult}`, color: streak >= 4 ? 'var(--magenta)' : 'var(--gold)' },
      { label: 'Score', val: score.toLocaleString(), color: 'var(--lime)' },
    ]);
  }

  function renderControls() {
    const host = document.getElementById('d2-controls');
    const g = gates[gateIdx]; if (!host || !g) return;
    const pro = GameState.get().proMode;

    if (g.mode === 'd2b') {
      const ready = UI.bitsToValue(bits) === g.val;
      host.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center">
          <div id="d2-bit-host"></div>
          <button type="button" id="d2-boost-btn" class="btn ${ready ? 'btn-lime' : 'btn-primary'}" style="padding:14px 18px">
            ${ready ? `${Icons.svg('bolt')} Turbo Smash [Space]` : 'Check Shield [Space]'}
          </button>
        </div>
      `;
      UI.renderBitBoard(document.getElementById('d2-bit-host'), {
        bits, showWeights: !pro,
        onToggle: (idx) => { bits[idx] = bits[idx] ? 0 : 1; refreshGateVisual(); renderControls(); }
      });
      document.getElementById('d2-boost-btn').addEventListener('click', triggerBoost);
    } else {
      host.innerHTML = `
        <div style="display:flex;gap:10px;justify-content:center;width:100%;max-width:640px;flex-wrap:wrap">
          ${g.lanes.map((lv, li) => `
            <button type="button" class="btn ${selectedLane === li ? 'btn-primary' : ''}" style="flex:1;min-width:130px;padding:13px;font-size:19px;font-family:var(--font-mono)" data-lane="${li}">
              Lane ${li + 1}: <strong>${lv}</strong>
            </button>
          `).join('')}
          <button type="button" id="d2-boost-btn" class="btn btn-lime" style="padding:13px 18px">${Icons.svg('bolt')} Boost [Space]</button>
        </div>
      `;
      host.querySelectorAll('[data-lane]').forEach(b => b.addEventListener('click', () => {
        selectedLane = parseInt(b.dataset.lane, 10); SoundFX.click(); renderControls();
      }));
      document.getElementById('d2-boost-btn').addEventListener('click', triggerBoost);
    }
  }

  function loop() {
    if (!running) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta());
    if (hitStop > 0) { hitStop -= dt; renderer.render(scene, camera); return; }

    const reduced = GameState.get().reducedMotion;
    const baseSpd = (6.0 + gateIdx * 0.38 + boostVel) * (reduced ? 0.72 : 1);
    const worldSpd = baseSpd * 1.65;
    roadStripes.forEach(s => { s.position.z += worldSpd * dt; if (s.position.z > 8) s.position.z -= 16 * 6.5; });
    lanePillars.forEach(p => { p.position.z += worldSpd * dt; if (p.position.z > 8) p.position.z -= 16 * 6.5; });
    arches3D.forEach(a => { a.position.z += worldSpd * dt; if (a.position.z > 8) a.position.z -= 16 * 6.5; });

    gateZ += baseSpd * dt;
    if (gateGroup) gateGroup.position.z = gateZ;
    if (gateZ >= -1.2) resolveGate();

    const g = gates[gateIdx];
    const targetX = (g && g.mode === 'b2d') ? LANE_X[selectedLane] : 0;
    const dx = targetX - botX;
    botX += dx * Math.min(1, 12 * dt);
    if (botPivot) {
      botPivot.position.x = botX;
      botPivot.position.y = 0.4 + (reduced ? 0 : Math.sin(performance.now() * 0.008) * 0.12);
      botPivot.rotation.z = -dx * 0.14;
    }

    for (let i = shards3D.length - 1; i >= 0; i--) {
      const s = shards3D[i];
      s.m.position.x += s.vx * dt; s.m.position.y += s.vy * dt; s.m.position.z += s.vz * dt;
      s.vy -= 18 * dt; s.m.rotation.x += 6 * dt; s.m.rotation.y += 5 * dt;
      s.life -= 1.6 * dt; s.m.scale.setScalar(Math.max(0.01, s.life));
      if (s.life <= 0) { scene.remove(s.m); shards3D.splice(i, 1); }
    }

    const w = mount.clientWidth || 760;
    if (renderer.domElement.width !== w) { camera.aspect = w / 280; camera.updateProjectionMatrix(); renderer.setSize(w, 280, false); }
    renderer.render(scene, camera);
  }

  function stop() {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (keyHandler) { window.removeEventListener('keydown', keyHandler); keyHandler = null; }
    if (renderer) { renderer.dispose(); renderer = null; }
  }

  function onProModeChanged() { if (phase === 'race') { updateBanner(); renderControls(); } }

  return { start, stop, onProModeChanged };
})();

App.registerDistrict('d2', District2);
