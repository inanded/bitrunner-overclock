// DISTRICT 02: NIBBLE DASH v2.0 — REAL-TIME 3D THREE.JS NEON HOVER-RUNNER! (4-Bit Binary ↔ Denary, 0–15)
// Real 3D Blender Hover-Bot, 3D Synthwave Skyscraper City, 3D Shattering Hologram Gates & Coin Lanes!

const District2 = (() => {
  let root = null;
  let mount = null;
  let renderer = null, scene = null, camera = null;
  let rafId = null, running = false, clock = null;
  let keyHandler = null;

  const TOTAL_GATES = 12;
  let gates = [], gateIdx = 0;
  let bits = [0, 0, 0, 0];
  let selectedLane = 1; // 0 (-3.2), 1 (0), 2 (+3.2)
  const LANE_X = [-3.3, 0, 3.3];

  let score = 0, streak = 0, correctCount = 0, totalCount = 0;
  let gateZ = -58; // moves toward player at Z = 0
  let boostVel = 0;
  let hitStop = 0;

  // 3D objects
  let botPivot = null;
  let gateGroup = null;
  let lanePillars = [];
  let roadStripes = [];
  let shards3D = []; // flying shattering gate cubes!
  let botX = 0;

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
    for (let i = 0; i < 4; i++) list.push({ mode: 'd2b', val: pickVal(i === 0 ? 3 : 2, i === 0 ? 9 : 15) });
    for (let i = 0; i < 4; i++) {
      const val = pickVal(2, 15);
      const opts = new Set([val]);
      while (opts.size < 3) {
        const d = 1 + Math.floor(Math.random() * 15);
        opts.add(d);
      }
      list.push({ mode: 'b2d', val, bin: val.toString(2).padStart(4, '0'), lanes: Array.from(opts).sort(() => Math.random() - 0.5) });
    }
    for (let i = 0; i < 4; i++) {
      const val = pickVal(4, 15);
      if (i % 2 === 0) list.push({ mode: 'd2b', val });
      else {
        const opts = new Set([val]);
        while (opts.size < 3) opts.add(1 + Math.floor(Math.random() * 15));
        list.push({ mode: 'b2d', val, bin: val.toString(2).padStart(4, '0'), lanes: Array.from(opts).sort(() => Math.random() - 0.5) });
      }
    }
    return list;
  }

  function makeTextTexture(text, bgColor, textColor = '#ffffff', subText = '') {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    const c = cv.getContext('2d');
    c.fillStyle = bgColor;
    c.fillRect(0, 0, 512, 256);
    c.strokeStyle = '#ffffff'; c.lineWidth = 10;
    c.strokeRect(10, 10, 492, 236);
    c.fillStyle = textColor;
    c.font = "900 128px 'Segoe UI', sans-serif";
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 256, subText ? 105 : 130);
    if (subText) {
      c.font = "800 32px 'Segoe UI', sans-serif";
      c.fillStyle = '#ffd166';
      c.fillText(subText, 256, 206);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  function start(container) {
    root = container;
    SoundFX.setMood('action');
    gates = makeGatePlan();
    gateIdx = 0; bits = [0, 0, 0, 0]; selectedLane = 1; botX = 0;
    score = 0; streak = 0; correctCount = 0; totalCount = 0;
    gateZ = -58; boostVel = 0; hitStop = 0; shards3D = [];

    root.innerHTML = `
      <div class="panel-card" style="padding:10px;display:flex;flex-direction:column;gap:8px;flex:1">
        <div style="position:relative;width:100%;height:290px;border-radius:15px;overflow:hidden;border:2px solid var(--border-subtle);background:#050817">
          <div id="d2-3d-mount" style="width:100%;height:100%"></div>
          <div id="d2-hud-banner" style="position:absolute;top:10px;left:50%;transform:translateX(-50%);padding:6px 18px;border-radius:12px;background:rgba(6,11,26,0.9);border:2px solid var(--cyan);font-weight:900;font-size:18px;white-space:nowrap;pointer-events:none"></div>
        </div>
        <div id="d2-controls" style="display:flex;flex-direction:column;gap:8px;align-items:center"></div>
        <div id="d2-diag" class="diag-bar">
          <span>Flip <span class="kbd">1–4</span> to match Denary gates, or steer <span class="kbd">A/D</span> into matching Denary tunnels! Hit <span class="kbd">Space</span> to Turbo-Smash early!</span>
        </div>
      </div>
    `;

    mount = document.getElementById('d2-3d-mount');
    init3D();

    keyHandler = (e) => {
      if (!running || document.querySelector('.modal-backdrop.open')) return;
      const g = gates[gateIdx];
      if (!g) return;
      if (g.mode === 'd2b') {
        if (['1','2','3','4'].includes(e.key)) {
          const i = parseInt(e.key, 10) - 1;
          bits[i] = bits[i] ? 0 : 1;
          SoundFX.bitFlip(bits[i] === 1, 3 - i);
          refreshGateVisual();
          renderControls();
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          triggerBoost();
        }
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
    scene.background = new THREE.Color(0x06091a);
    scene.fog = new THREE.FogExp2(0x090b24, 0.017);

    camera = new THREE.PerspectiveCamera(62, (mount.clientWidth || 760) / 290, 0.2, 160);
    camera.position.set(0, 4.4, 7.6);
    camera.lookAt(0, 1.5, -18);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth || 760, 290, false);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    // Click left/center/right of 3D track to steer lanes!
    renderer.domElement.addEventListener('pointerdown', (e) => {
      const g = gates[gateIdx];
      if (!g || g.mode !== 'b2d') return;
      const r = renderer.domElement.getBoundingClientRect();
      const f = (e.clientX - r.left) / r.width;
      selectedLane = f < 0.36 ? 0 : (f > 0.64 ? 2 : 1);
      SoundFX.click(); renderControls();
    });

    scene.add(new THREE.HemisphereLight(0x88e0ff, 0x201040, 1.0));
    const dl = new THREE.DirectionalLight(0xffffff, 1.5);
    dl.position.set(8, 16, 10);
    scene.add(dl);

    // Glowing Synthwave Road Deck
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 150),
      new THREE.MeshStandardMaterial({ color: 0x0b122b, roughness: 0.35, metalness: 0.45 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -55);
    scene.add(road);

    // Glowing lane rails
    const railMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    for (const rx of [-5.5, -1.75, 1.75, 5.5]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 150), railMat);
      rail.position.set(rx, 0.05, -55);
      scene.add(rail);
    }

    // Scrolling neon road chevron bars + Synthwave 3D City Skyscrapers!
    roadStripes = [];
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xff2e93, transparent: true, opacity: 0.5 });
    const cityMat = new THREE.MeshStandardMaterial({ color: 0x111a3b, roughness: 0.4, metalness: 0.5 });
    const winMats = [
      new THREE.MeshBasicMaterial({ color: 0x00f0ff }),
      new THREE.MeshBasicMaterial({ color: 0xff2e93 }),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    ];
    lanePillars = [];
    for (let i = 0; i < 16; i++) {
      const z = -i * 6.5;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.05, 0.22), stripeMat);
      bar.position.set(0, 0.03, z);
      scene.add(bar);
      roadStripes.push(bar);

      for (const side of [-1, 1]) {
        const h = 4 + (i * 7 % 10);
        const bldg = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, h, 2.6), cityMat);
        box.position.y = h / 2;
        const trim = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.22, 2.75), winMats[i % 3]);
        trim.position.y = h;
        bldg.add(box, trim);
        bldg.position.set(side * (9.2 + (i % 3) * 1.4), 0, z);
        scene.add(bldg);
        lanePillars.push(bldg);
      }
    }

    // Player's real Blender 3D Hover-Bot!
    botPivot = new THREE.Group();
    botPivot.position.set(0, 0.35, 0.5);
    const botGlow = new THREE.PointLight(0x00f0ff, 2.5, 9);
    botGlow.position.y = 1.2;
    botPivot.add(botGlow);
    GLBStore.load(GameState.get().skin).then(m => {
      m.scale.setScalar(1.05);
      // Face forward along -Z (in Blender +Y exported to Three -Z, rotate PI if needed -> our bots face +Y -> -Z!)
      m.rotation.y = Math.PI;
      botPivot.add(m);
    });
    scene.add(botPivot);
  }

  function spawnCurrentGate() {
    if (gateGroup) { scene.remove(gateGroup); gateGroup = null; }
    const g = gates[gateIdx];
    if (!g) return;
    gateZ = -58;
    boostVel = 0;
    gateGroup = new THREE.Group();
    gateGroup.position.set(0, 0, gateZ);

    if (g.mode === 'd2b') {
      const tex = makeTextTexture(String(g.val), 'rgba(255, 24, 118, 0.86)', '#ffffff', 'MATCH 4-BIT BINARY');
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(10.6, 3.6, 0.45),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92 })
      );
      panel.position.y = 2.0;
      panel.name = 'mainPanel';
      gateGroup.add(panel);
    } else {
      // 3 Glowing Denary Tunnel Gates + Spinning 3D Gold Coin in right lane!
      g.lanes.forEach((lv, li) => {
        const tex = makeTextTexture(String(lv), 'rgba(14, 34, 78, 0.92)', '#00f0ff', `LANE ${li + 1}`);
        const panel = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 3.3, 0.4),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.94 })
        );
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
      panel.material.map = makeTextTexture(
        String(g.val),
        matched ? 'rgba(90, 200, 0, 0.92)' : 'rgba(255, 24, 118, 0.86)',
        '#ffffff',
        matched ? '⚡ MATCHED — HIT SPACE TO SMASH!' : 'MATCH 4-BIT BINARY'
      );
      panel.material.needsUpdate = true;
    }
    updateBanner();
  }

  function updateBanner() {
    const el = document.getElementById('d2-hud-banner');
    const g = gates[gateIdx];
    if (!el || !g) return;
    const pro = GameState.get().proMode;
    if (g.mode === 'd2b') {
      const ok = UI.bitsToValue(bits) === g.val;
      el.style.borderColor = ok ? 'var(--lime)' : 'var(--magenta)';
      el.innerHTML = ok
        ? `<span style="color:var(--lime)">⚡ SHIELD READY (${bits.join('')}) — BOOST!</span>`
        : `TARGET: <span style="color:var(--gold)">${g.val}</span> ${pro ? '(PRO ×1.5)' : `• Shield: <span style="color:var(--cyan)">${UI.bitsToValue(bits)}</span>`}`;
    } else {
      el.style.borderColor = 'var(--cyan)';
      el.innerHTML = `DECODE 4-BIT: <span style="font-family:monospace;color:var(--cyan);letter-spacing:3px">${g.bin}</span> ${pro ? '' : '<span style="font-size:12px;color:var(--gold)">(8 • 4 • 2 • 1)</span>'}`;
    }
  }

  function spawnGateShatter3D(colorHex) {
    if (GameState.get().reducedMotion) return;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < 22; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), mat);
      m.position.set((Math.random() - 0.5) * 7, 0.8 + Math.random() * 2.5, -1.5);
      scene.add(m);
      shards3D.push({
        m,
        vx: (Math.random() - 0.5) * 14,
        vy: 3 + Math.random() * 8,
        vz: 4 + Math.random() * 10,
        life: 1.0
      });
    }
  }

  function triggerBoost() {
    const g = gates[gateIdx];
    if (!g) return;
    const match = g.mode === 'd2b' ? (UI.bitsToValue(bits) === g.val) : (g.lanes[selectedLane] === g.val);
    if (match) {
      boostVel = 78;
      SoundFX.patchBeam();
    } else {
      resolveGate();
    }
  }

  function resolveGate() {
    const g = gates[gateIdx];
    if (!g) return;
    totalCount++;
    const pro = GameState.get().proMode;
    const ok = g.mode === 'd2b' ? (UI.bitsToValue(bits) === g.val) : (g.lanes[selectedLane] === g.val);
    GameState.recordSkill('bit4', ok);
    const diag = document.getElementById('d2-diag');

    if (ok) {
      streak++; correctCount++;
      const mult = Math.min(5, 1 + Math.floor(streak / 2));
      const pts = Math.round((160 * mult + (gateZ < -20 ? 70 : 0)) * (pro ? 1.5 : 1));
      score += pts;
      hitStop = GameState.get().reducedMotion ? 0 : 0.055; // crisp Geometry-Dash hit-stop punch!
      SoundFX.gateSmash(streak);
      spawnGateShatter3D(streak >= 3 ? 0xffd166 : 0x9cff00);
      FX.shake(5);
      const br = mount.getBoundingClientRect();
      FX.popup(br.left + br.width / 2, br.top + br.height * 0.45, streak >= 3 ? `OVERDRIVE x${mult}! +${pts}` : `SMASH! +${pts}`, '#9cff00', 24);
      diag.className = 'diag-bar good';
      diag.innerHTML = `<span>⚡ SMASHED! <strong>${g.val.toString(2).padStart(4, '0')}</strong> = <strong>${g.val}</strong> (${UI.formatBreakdown(UI.valueToBits(g.val, 4))})</span>`;

      gateIdx++; bits = [0, 0, 0, 0]; selectedLane = 1;
      updateMetrics();
      if (gateIdx >= TOTAL_GATES) {
        stop();
        setTimeout(() => App.finishDistrict('d2', score, correctCount / totalCount), 650);
        return;
      }
      spawnCurrentGate();
      renderControls();
    } else {
      streak = 0; SoundFX.softBump(); FX.shake(6);
      gateZ = Math.min(gateZ, -32); // push gate back cleanly!
      boostVel = 0;
      diag.className = 'diag-bar hint';
      if (g.mode === 'd2b') {
        const cur = UI.bitsToValue(bits), diff = g.val - cur;
        diag.innerHTML = `<span>💡 Shield was <strong>${cur}</strong> (${UI.formatBreakdown(bits)}) — gate needs <strong>${g.val}</strong> (${diff > 0 ? `+${diff} more` : `${Math.abs(diff)} less`})!</span>`;
      } else {
        diag.innerHTML = `<span>💡 Add the active <strong>8, 4, 2, 1</strong> bits in <strong>${g.bin}</strong> and bank into that Denary lane!</span>`;
      }
      updateMetrics();
    }
  }

  function updateMetrics() {
    const mult = Math.min(5, 1 + Math.floor(streak / 2));
    UI.setMetrics([
      { label: 'Gate', val: `${Math.min(gateIdx + 1, TOTAL_GATES)}/${TOTAL_GATES}`, color: 'var(--cyan)' },
      { label: 'Overdrive', val: `x${mult}${streak >= 4 ? ' 🔥' : ''}`, color: streak >= 4 ? 'var(--magenta)' : 'var(--gold)' },
      { label: 'Score', val: score.toLocaleString(), color: 'var(--lime)' },
    ]);
  }

  function renderControls() {
    const host = document.getElementById('d2-controls');
    const g = gates[gateIdx];
    if (!host || !g) return;
    const pro = GameState.get().proMode;

    if (g.mode === 'd2b') {
      const ready = UI.bitsToValue(bits) === g.val;
      host.innerHTML = `
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:center">
          <div id="d2-bit-host"></div>
          <button id="d2-boost-btn" class="btn ${ready ? 'btn-lime' : 'btn-primary'}" style="padding:14px 18px">
            ${ready ? '⚡ TURBO SMASH! [Space]' : '▶ Test Shield [Space]'}
          </button>
        </div>
      `;
      UI.renderBitBoard(document.getElementById('d2-bit-host'), {
        bits, showWeights: !pro,
        onToggle: (idx) => {
          bits[idx] = bits[idx] ? 0 : 1;
          refreshGateVisual();
          renderControls();
        }
      });
      document.getElementById('d2-boost-btn').addEventListener('click', triggerBoost);
    } else {
      host.innerHTML = `
        <div style="display:flex;gap:10px;justify-content:center;width:100%;max-width:640px;flex-wrap:wrap">
          ${g.lanes.map((lv, li) => `
            <button class="btn ${selectedLane === li ? 'btn-primary' : ''}" style="flex:1;min-width:130px;padding:13px;font-size:20px" data-lane="${li}">
              Lane ${li + 1}: <strong>${lv}</strong>
            </button>
          `).join('')}
          <button id="d2-boost-btn" class="btn btn-lime" style="padding:13px 18px">⚡ BOOST [Space]</button>
        </div>
      `;
      host.querySelectorAll('[data-lane]').forEach(b => {
        b.addEventListener('click', () => {
          selectedLane = parseInt(b.dataset.lane, 10);
          SoundFX.click(); renderControls();
        });
      });
      document.getElementById('d2-boost-btn').addEventListener('click', triggerBoost);
    }
  }

  function loop() {
    if (!running) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta());
    if (hitStop > 0) { hitStop -= dt; renderer.render(scene, camera); return; }

    const reduced = GameState.get().reducedMotion;
    const baseSpd = (8.8 + gateIdx * 0.45 + boostVel) * (reduced ? 0.72 : 1);

    // Move road stripes & synthwave skyscrapers
    const worldSpd = baseSpd * 1.5;
    roadStripes.forEach(s => { s.position.z += worldSpd * dt; if (s.position.z > 8) s.position.z -= 16 * 6.5; });
    lanePillars.forEach(p => { p.position.z += worldSpd * dt; if (p.position.z > 8) p.position.z -= 16 * 6.5; });

    // Move approaching 3D gate
    gateZ += baseSpd * dt;
    if (gateGroup) gateGroup.position.z = gateZ;
    if (gateZ >= -1.2) resolveGate();

    // Smooth 3D Bot lane banking & hover bob!
    const g = gates[gateIdx];
    const targetX = (g && g.mode === 'b2d') ? LANE_X[selectedLane] : 0;
    const dx = targetX - botX;
    botX += dx * Math.min(1, 12 * dt);
    if (botPivot) {
      botPivot.position.x = botX;
      botPivot.position.y = 0.4 + (reduced ? 0 : Math.sin(performance.now() * 0.008) * 0.12);
      botPivot.rotation.z = -dx * 0.14; // real 3D bank into turn!
    }

    // Update flying 3D shattered cubes
    for (let i = shards3D.length - 1; i >= 0; i--) {
      const s = shards3D[i];
      s.m.position.x += s.vx * dt;
      s.m.position.y += s.vy * dt;
      s.m.position.z += s.vz * dt;
      s.vy -= 18 * dt;
      s.m.rotation.x += 6 * dt; s.m.rotation.y += 5 * dt;
      s.life -= 1.6 * dt;
      s.m.scale.setScalar(Math.max(0.01, s.life));
      if (s.life <= 0) { scene.remove(s.m); shards3D.splice(i, 1); }
    }

    const w = mount.clientWidth || 760;
    if (renderer.domElement.width !== w) {
      camera.aspect = w / 290;
      camera.updateProjectionMatrix();
      renderer.setSize(w, 290, false);
    }
    renderer.render(scene, camera);
  }

  function stop() {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (keyHandler) { window.removeEventListener('keydown', keyHandler); keyHandler = null; }
    if (renderer) { renderer.dispose(); renderer = null; }
  }

  function onProModeChanged() { updateBanner(); renderControls(); }

  return { start, stop, onProModeChanged };
})();

App.registerDistrict('d2', District2);
