// LEVEL 4: 8-BIT SIGNAL DEFENSE — Delta-Time Physics, 3-Wave 50-Min Pacing, Pause/Untimed & Tap-to-Add Decoding
// Fixes 120Hz double-speed bug, Bit Scanner bug, non-selected packet bit wipe, and "8-bit packets" wording!

const District4 = (() => {
  let root = null, canvas = null, ctx = null, rafId = null, running = false, paused = false;
  let lastTs = 0;
  let wave = 1;
  const MAX_WAVES = 3;
  let coreHP = 5, maxHP = 5, score = 0, energy = 0, streak = 0, correctCount = 0, totalCount = 0;
  let tech = { slow: false, chain: false, scanner: false };
  let chainCounter = 0;

  let packets = [], spawnQueue = [], spawnTimer = 0, selectedId = null;
  let bolts = [], ripples = [];
  let nextPacketId = 1, bits = new Array(8).fill(0), keyHandler = null, shopOpen = false;
  let turretAngle = Math.PI;
  let turretRecoil = 0;
  let gridScroll = 0;
  let radarAngle = 0;

  let imgGlitch = null, imgClean = null, imgBeacon = null;

  function pickFairByte(minBits, maxBits) {
    for (let t = 0; t < 50; t++) {
      const v = 20 + Math.floor(Math.random() * 224);
      const ones = v.toString(2).split('1').length - 1;
      if (ones >= minBits && ones <= maxBits) return v;
    }
    return 138;
  }

  // Speeds in fraction-of-lane per SECOND (frame-rate independent via dt!)
  function makeWavePackets(w) {
    const list = [];
    const pick = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
    if (w === 1) {
      [20, 54, 132].forEach((v, i) => list.push({ mode: 'd2b', val: v + pick(0, 6), lane: i % 3, speed: 0.025 }));
    } else if (w === 2) {
      list.push({ mode: 'd2b', val: pick(40, 118), lane: 0, speed: 0.027 });
      list.push({ mode: 'b2d', val: pickFairByte(2, 3), lane: 1, speed: 0.025 });
      list.push({ mode: 'd2b', val: pick(130, 210), lane: 2, speed: 0.027 });
      list.push({ mode: 'b2d', val: pickFairByte(3, 4), lane: 0, speed: 0.025 });
    } else {
      list.push({ mode: 'b2d', val: pickFairByte(3, 4), lane: 0, speed: 0.025 });
      list.push({
        mode: 'd2b', val: 170, lane: 1, speed: 0.019, mega: true,
        shields: 3, maxShields: 3, stages: [170, 240, 255]
      });
    }
    return list;
  }

  function start(container) {
    root = container;
    SoundFX.setMood('action');
    wave = 1; coreHP = 5; maxHP = 5; score = 0; energy = 0;
    streak = 0; correctCount = 0; totalCount = 0;
    tech = { slow: false, chain: false, scanner: false };
    chainCounter = 0; packets = []; bolts = []; ripples = []; shopOpen = false; paused = false;
    turretRecoil = 0; radarAngle = 0;
    bits = new Array(8).fill(0);

    imgGlitch = new Image(); imgGlitch.src = window.ASSETS.packet_glitch;
    imgClean = new Image();  imgClean.src  = window.ASSETS.packet_clean;
    imgBeacon = new Image(); imgBeacon.src = window.ASSETS.d4_packet_patch;

    root.innerHTML = `
      <div class="panel-card" style="padding:12px 14px;display:flex;flex-direction:column;gap:9px;flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div class="learn-strip" style="flex:1;min-width:260px;padding:8px 12px;border-color:rgba(163,247,27,0.34);background:rgba(163,247,27,0.06)">
            <span><strong>Network Signal Defense:</strong> Computers send data as <strong>8-bit bytes (0–255)</strong> packaged inside network packets. Click any packet (or press <span class="kbd">Q</span>), convert its byte, and fire <strong>Patch Lightning</strong>!</span>
          </div>
          <div style="display:flex;gap:7px;align-items:center;flex-shrink:0">
            <button type="button" id="d4-untimed-btn" class="btn btn-sm ${GameState.get().untimedMode ? 'btn-lime' : ''}" onclick="App.toggleUntimedPace()">
              ${GameState.get().untimedMode ? 'Untimed Pace: ON' : 'Untimed Pace: OFF'}
            </button>
            <button type="button" id="d4-pause-btn" class="btn btn-sm">${Icons.svg('pause')} Pause [P]</button>
          </div>
        </div>
        <div style="position:relative">
          <canvas id="d4-canvas" style="width:100%;height:226px;border-radius:14px;background:#040815;border:1.5px solid var(--border-subtle);cursor:pointer;display:block"></canvas>
          <div id="d4-pause-overlay" style="display:none;position:absolute;inset:0;border-radius:14px;background:rgba(4,8,20,0.80);align-items:center;justify-content:center;flex-direction:column;gap:10px">
            <div style="font-size:22px;font-weight:700;color:var(--gold)">Defense Paused</div>
            <button type="button" id="d4-resume-btn" class="btn btn-primary">Resume [P]</button>
          </div>
        </div>
        <div id="d4-console" style="display:flex;flex-direction:column;gap:8px;align-items:center"></div>
        <div id="d4-diag" class="diag-bar">
          <span>Click any drifting Glitch Packet (or press <span class="kbd">Q</span>) to lock your Shield Turret, convert its 8-bit byte, and press <span class="kbd">Enter</span> to fire.</span>
        </div>
      </div>
    `;

    canvas = document.getElementById('d4-canvas');
    ctx = canvas.getContext('2d');
    canvas.addEventListener('pointerdown', onCanvasClick);

    const togglePause = () => {
      if (shopOpen) return;
      paused = !paused;
      SoundFX.click();
      document.getElementById('d4-pause-overlay').style.display = paused ? 'flex' : 'none';
      document.getElementById('d4-pause-btn').innerHTML = paused ? `${Icons.svg('play')} Resume [P]` : `${Icons.svg('pause')} Pause [P]`;
    };
    document.getElementById('d4-pause-btn').addEventListener('click', togglePause);
    document.getElementById('d4-resume-btn').addEventListener('click', togglePause);

    keyHandler = (e) => {
      if (!running || shopOpen || document.querySelector('.modal-backdrop.open')) return;
      const inInput = document.activeElement && document.activeElement.tagName === 'INPUT';
      if (!inInput && e.key.toLowerCase() === 'p') { e.preventDefault(); togglePause(); return; }
      if (paused) return;
      if (!inInput && e.key.toLowerCase() === 'q') { e.preventDefault(); cyclePacket(); return; }
      const pkt = getSelectedPacket();
      if (!pkt || pkt.mode !== 'd2b') return;
      if (['1','2','3','4','5','6','7','8'].includes(e.key)) {
        const i = parseInt(e.key, 10) - 1;
        bits[i] = bits[i] ? 0 : 1;
        SoundFX.bitFlip(bits[i] === 1, 7 - i);
        renderConsole(i);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        firePatchD2B();
      }
    };
    window.addEventListener('keydown', keyHandler);

    running = true;
    lastTs = performance.now();
    startWave(1);
    loop(lastTs);
  }

  function stop() {
    running = false; paused = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (keyHandler) { window.removeEventListener('keydown', keyHandler); keyHandler = null; }
  }

  function startWave(w) {
    wave = w; shopOpen = false;
    spawnQueue = makeWavePackets(w);
    spawnTimer = 0.4; packets = []; selectedId = null;
    bits = new Array(8).fill(0);
    updateMetrics(); renderConsole();
    FX.toast(`WAVE ${w} / ${MAX_WAVES}`, w === MAX_WAVES ? '3-SHIELD MEGA-PACKET INCOMING (170 → 240 → 255)!' : 'Fix all glitched 8-bit packets!', '#a3f71b');
  }

  function updateMetrics() {
    UI.setMetrics([
      { label: 'Wave', val: `${wave}/${MAX_WAVES}`, color: 'var(--lime)' },
      { label: 'Shield', val: `${coreHP}/${maxHP}`, color: 'var(--cyan)' },
      { label: 'Energy', val: `${energy}⚡`, color: 'var(--gold)' },
      { label: 'Score', val: score.toLocaleString(), color: 'var(--magenta)' },
    ]);
  }

  function getSelectedPacket() {
    const active = packets.filter(p => !p.patched);
    if (!active.length) return null;
    let found = active.find(p => p.id === selectedId);
    if (!found) {
      active.sort((a, b) => b.x - a.x);
      found = active[0];
      selectedId = found.id;
      bits = new Array(8).fill(0);
    }
    return found;
  }

  function cyclePacket() {
    const active = packets.filter(p => !p.patched);
    if (active.length < 2) return;
    const idx = active.findIndex(p => p.id === selectedId);
    const next = active[(idx + 1) % active.length];
    selectedId = next.id;
    bits = new Array(8).fill(0);
    SoundFX.click();
    renderConsole();
  }

  function onCanvasClick(e) {
    if (shopOpen || paused) return;
    const br = canvas.getBoundingClientRect();
    const mx = e.clientX - br.left, my = e.clientY - br.top;
    const W = canvas.clientWidth || 760, H = canvas.clientHeight || 226;
    for (const p of packets) {
      if (p.patched) continue;
      const px = p.x * (W - 155) + 48;
      const py = (p.lane + 0.5) * (H / 3);
      if (Math.hypot(mx - px, my - py) < 46) {
        selectedId = p.id; bits = new Array(8).fill(0);
        SoundFX.click(); renderConsole(); return;
      }
    }
  }

  // Fixed Bit Scanner logic: never recommends a bit that is already ON!
  function getScannerTip(targetVal, curBits) {
    const cur = UI.bitsToValue(curBits);
    const diff = targetVal - cur;
    const targBits = UI.valueToBits(targetVal, 8);
    if (diff === 0) return 'Exact match — fire now!';
    if (diff > 0) {
      for (let i = 0; i < 8; i++) {
        const w = Math.pow(2, 7 - i);
        if (curBits[i] === 0 && w <= diff) return `Flip ${w} ON`;
      }
    }
    for (let i = 0; i < 8; i++) {
      if (curBits[i] === 1 && targBits[i] === 0) return `Flip ${Math.pow(2, 7 - i)} OFF`;
    }
    return '';
  }

  function renderConsole(focusIdx = -1) {
    const host = document.getElementById('d4-console');
    const uBtn = document.getElementById('d4-untimed-btn');
    if (uBtn) {
      uBtn.textContent = GameState.get().untimedMode ? 'Untimed Pace: ON' : 'Untimed Pace: OFF';
      uBtn.className = `btn btn-sm${GameState.get().untimedMode ? ' btn-lime' : ''}`;
    }
    if (!host || shopOpen) return;
    const pkt = getSelectedPacket();
    if (!pkt) {
      host.innerHTML = `<div style="padding:18px;color:var(--cyan);font-weight:700;font-size:14px">Scanning fibre lanes for incoming packets...</div>`;
      return;
    }
    const pro = GameState.get().proMode;
    const activeCount = packets.filter(p => !p.patched).length;
    const binSpaced = UI.formatNibbles(pkt.val.toString(2).padStart(8, '0'));

    if (pkt.mode === 'd2b') {
      const scanTxt = tech.scanner ? getScannerTip(pkt.val, bits) : '';
      host.innerHTML = `
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="mod-chip" style="border-color:${pkt.mega ? 'var(--gold)' : 'var(--lime)'}">
              ${pkt.mega ? `MEGA-PACKET SHIELD ${pkt.shields}/${pkt.maxShields}` : 'BUILD 8-BIT BYTE'}: <strong style="font-size:18px;font-family:var(--font-mono);color:var(--gold)">${pkt.val}</strong>
            </span>
            ${scanTxt ? `<span class="mod-chip" style="border-color:var(--gold);color:var(--gold)">Scanner: ${scanTxt}</span>` : ''}
            ${pro ? '<span class="mod-chip" style="border-color:var(--orange)">PRO 2&times;</span>' : ''}
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            ${activeCount > 1 ? `<button type="button" id="d4-next-pkt" class="btn btn-sm">Next Packet [Q]</button>` : ''}
            <button type="button" id="d4-clear-btn" class="btn btn-sm">Reset 0s</button>
            <button type="button" id="d4-fire-btn" class="btn btn-primary btn-sm">Fire Patch Lightning [Enter]</button>
          </div>
        </div>
        <div id="d4-bit-host"></div>
      `;
      UI.renderBitBoard(document.getElementById('d4-bit-host'), {
        bits, showWeights: !pro, compact: true, nibbleGroups: true, focusIdx,
        onToggle: (idx) => { bits[idx] = bits[idx] ? 0 : 1; renderConsole(idx); }
      });
      document.getElementById('d4-next-pkt')?.addEventListener('click', cyclePacket);
      document.getElementById('d4-clear-btn').addEventListener('click', () => { SoundFX.click(); bits = new Array(8).fill(0); renderConsole(); });
      document.getElementById('d4-fire-btn').addEventListener('click', firePatchD2B);
    } else {
      const targetBits = UI.valueToBits(pkt.val, 8);
      host.innerHTML = `
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="mod-chip" style="border-color:var(--cyan)">DECODE 8-BIT BYTE &rarr; DENARY</span>
            <span style="font-family:var(--font-mono);font-size:18px;font-weight:700;color:var(--cyan);letter-spacing:1.5px">${binSpaced}</span>
          </div>
          ${activeCount > 1 ? `<button type="button" id="d4-next-pkt" class="btn btn-sm">Next Packet [Q]</button>` : ''}
        </div>
        <div id="d4-decode-host"></div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center">
          <input id="d4-dec-in" class="cyber-input" type="number" min="0" max="255" placeholder="0–255" style="width:140px;font-size:20px;padding:7px" />
          <button type="button" id="d4-dec-fire" class="btn btn-lime">Fire Patch Lightning [Enter]</button>
        </div>
      `;
      document.getElementById('d4-next-pkt')?.addEventListener('click', cyclePacket);
      UI.renderDecodeBoard(document.getElementById('d4-decode-host'), {
        bits: targetBits, showWeights: !pro, allowTally: !pro, nibbleGroups: true, compact: true
      });
      const inp = document.getElementById('d4-dec-in');
      const go = () => firePatchB2D(inp);
      document.getElementById('d4-dec-fire').addEventListener('click', go);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      inp.focus();
    }
  }

  function spawnLightning(x1, y1, x2, y2, color = '#a3f71b') {
    const pts = [{ x: x1, y: y1 }];
    const segs = 8;
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * f + (Math.random() - 0.5) * 16,
        y: y1 + (y2 - y1) * f + (Math.random() - 0.5) * 22
      });
    }
    pts.push({ x: x2, y: y2 });
    bolts.push({ pts, color, life: 1.0 });
    ripples.push({ x: x2, y: y2, r: 8, color, life: 1.0 });
  }

  function patchPacket(pkt, fromX = null, fromY = null, fullyPatch = true) {
    if (fullyPatch) { pkt.patched = true; pkt.patchAnim = 1.0; }
    const W = canvas.clientWidth || 760, H = canvas.clientHeight || 226;
    const px = pkt.x * (W - 155) + 48, py = (pkt.lane + 0.5) * (H / 3);
    const sx = fromX ?? (W - 62);
    const sy = fromY ?? (H / 2);
    turretRecoil = 1.0;
    spawnLightning(sx, sy, px, py, fromX ? '#00e8ff' : (pkt.mega ? '#ffd166' : '#a3f71b'));
    const br = canvas.getBoundingClientRect();
    FX.burst(br.left + px, br.top + py, ['#a3f71b', '#00e8ff', '#ffd166'], pkt.mega ? 42 : 24);
    return { px, py };
  }

  function handleSuccess(pkt) {
    streak++; correctCount++; chainCounter++;
    const pro = GameState.get().proMode;
    const solvedVal = pkt.val;
    const solvedBin = UI.formatNibbles(solvedVal.toString(2).padStart(8, '0'));

    if (pkt.mega && pkt.shields > 1) {
      pkt.shields--;
      const stageIdx = pkt.maxShields - pkt.shields;
      pkt.val = pkt.stages[stageIdx];
      pkt.x = Math.max(0.12, pkt.x - 0.22);
      const pts = Math.round((240 + streak * 25) * (pro ? 2 : 1));
      score += pts; energy += 80;
      SoundFX.patchBeam(); SoundFX.combo(streak);
      patchPacket(pkt, null, null, false);
      FX.shake(5);
      const diag = document.getElementById('d4-diag');
      diag.className = 'diag-bar good';
      diag.innerHTML = `<span>Shield cracked! <strong>${solvedVal}</strong> = <strong>${solvedBin}</strong> (+${pts}). Next Mega-Shield layer: <strong>${pkt.val}</strong>!</span>`;
      bits = new Array(8).fill(0);
      updateMetrics(); renderConsole();
      return;
    }

    const pts = Math.round(((pkt.mega ? 520 : 195) + streak * 25) * (pro ? 2 : 1));
    score += pts; energy += pkt.mega ? 180 : 85;
    SoundFX.patchBeam(); SoundFX.combo(streak);
    const { px, py } = patchPacket(pkt, null, null, true);
    FX.shake(4);

    let chainNote = '';
    if (tech.chain && chainCounter % 3 === 0) {
      const other = packets.find(p => !p.patched && !p.mega && p.id !== pkt.id);
      if (other) {
        patchPacket(other, px, py, true);
        score += 140;
        chainNote = ' Chain Lightning jumped to a 2nd packet!';
      }
    }
    const diag = document.getElementById('d4-diag');
    diag.className = 'diag-bar good';
    diag.innerHTML = `<span>Fixed! <strong>${solvedVal}</strong> = <strong>${solvedBin}</strong> (+${pts}).${chainNote}</span>`;
    selectedId = null; bits = new Array(8).fill(0);
    updateMetrics(); renderConsole();
  }

  function firePatchD2B() {
    if (paused) return;
    const pkt = getSelectedPacket(); if (!pkt) return;
    totalCount++;
    const cur = UI.bitsToValue(bits);
    const ok = cur === pkt.val;
    GameState.recordSkill('bit8', ok);
    if (ok) handleSuccess(pkt);
    else {
      streak = 0; SoundFX.softBump(); FX.shake(4);
      const diff = pkt.val - cur;
      const d = document.getElementById('d4-diag');
      d.className = 'diag-bar hint';
      d.innerHTML = `<span>Not quite: your switches add up to <strong>${cur}</strong> (${UI.formatBreakdown(bits)}), packet needs <strong>${pkt.val}</strong> (${diff > 0 ? `+${diff} more` : `${Math.abs(diff)} less`}).</span>`;
      updateMetrics();
    }
  }

  function firePatchB2D(inp) {
    if (paused) return;
    const pkt = getSelectedPacket(); if (!pkt) return;
    const guess = parseInt(inp.value, 10); if (isNaN(guess)) { inp.focus(); return; }
    totalCount++;
    const ok = guess === pkt.val;
    GameState.recordSkill('bit8', ok);
    if (ok) handleSuccess(pkt);
    else {
      streak = 0; SoundFX.softBump(); FX.shake(4);
      const d = document.getElementById('d4-diag');
      d.className = 'diag-bar hint';
      d.innerHTML = `<span>${guess} is ${guess < pkt.val ? 'too low' : 'too high'}. Add the gold place values above every glowing 1 in <strong>${UI.formatNibbles(pkt.val.toString(2).padStart(8, '0'))}</strong>.</span>`;
      inp.select(); updateMetrics();
    }
  }

  function openWaveShop() {
    shopOpen = true; SoundFX.rankUp(false);
    const host = document.getElementById('d4-console');
    host.innerHTML = `
      <div style="width:100%;text-align:center">
        <div style="font-size:14px;font-weight:700;color:var(--lime)">Wave ${wave} Cleared &middot; Upgrade Station (${energy}⚡ Energy)</div>
        <div class="choice-grid" style="margin:10px 0">
          <button type="button" class="choice-card" id="u-slow" ${tech.slow || energy < 100 ? 'disabled' : ''}>
            <div style="font-size:24px">❄️</div>
            <div style="color:var(--cyan);font-size:14px">Slow-Mo Field</div>
            <div style="font-size:12px;color:var(--text-secondary)">Slows packets by 30%</div>
            <div style="color:var(--gold);font-size:13px">${tech.slow ? 'ACTIVE' : '100⚡'}</div>
          </button>
          <button type="button" class="choice-card" id="u-scan" ${tech.scanner || energy < 100 ? 'disabled' : ''}>
            <div style="font-size:24px">📡</div>
            <div style="color:var(--gold);font-size:14px">Bit Scanner</div>
            <div style="font-size:12px;color:var(--text-secondary)">Shows the next bit to flip</div>
            <div style="color:var(--gold);font-size:13px">${tech.scanner ? 'ACTIVE' : '100⚡'}</div>
          </button>
          <button type="button" class="choice-card" id="u-chain" ${tech.chain || energy < 140 ? 'disabled' : ''}>
            <div style="font-size:24px">⚡</div>
            <div style="color:var(--magenta);font-size:14px">Chain Lightning</div>
            <div style="font-size:12px;color:var(--text-secondary)">Every 3rd fix zaps 2</div>
            <div style="color:var(--gold);font-size:13px">${tech.chain ? 'ACTIVE' : '140⚡'}</div>
          </button>
          <button type="button" class="choice-card" id="u-heal" ${coreHP >= maxHP || energy < 80 ? 'disabled' : ''}>
            <div style="font-size:24px">🛡️</div>
            <div style="color:var(--lime);font-size:14px">Shield +2</div>
            <div style="font-size:12px;color:var(--text-secondary)">Repair Server Hub</div>
            <div style="color:var(--gold);font-size:13px">${coreHP >= maxHP ? 'FULL' : '80⚡'}</div>
          </button>
        </div>
        <button type="button" id="d4-next-wave" class="btn btn-primary">Launch Wave ${wave + 1} of ${MAX_WAVES}</button>
      </div>
    `;
    const buy = (id, cost, fn) => {
      const b = document.getElementById(id);
      if (!b || b.disabled) return;
      b.addEventListener('click', () => { if (energy < cost) return; energy -= cost; fn(); SoundFX.success(); updateMetrics(); openWaveShop(); });
    };
    buy('u-slow', 100, () => { tech.slow = true; });
    buy('u-scan', 100, () => { tech.scanner = true; });
    buy('u-chain', 140, () => { tech.chain = true; });
    buy('u-heal', 80, () => { coreHP = Math.min(maxHP, coreHP + 2); });
    document.getElementById('d4-next-wave').addEventListener('click', () => startWave(wave + 1));
  }

  function loop(now) {
    if (!running) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    const W = canvas.clientWidth || 760, H = canvas.clientHeight || 226;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }

    // Auto-pause whenever ANY modal (like Binary Guide) is open or player pressed Pause!
    if (paused || document.querySelector('.modal-backdrop.open')) {
      drawArena(W, H);
      return;
    }

    const calm = GameState.get().reducedMotion;
    const untimed = GameState.get().untimedMode;
    if (!calm) {
      gridScroll = (gridScroll + 56 * dt) % 44;
      radarAngle = (radarAngle + 1.45 * dt) % (Math.PI * 2);
    }
    if (turretRecoil > 0) turretRecoil = Math.max(0, turretRecoil - 4.8 * dt);

    if (!shopOpen) {
      const activeCount = packets.filter(p => !p.patched).length;
      if (spawnQueue.length > 0 && activeCount < 3) {
        spawnTimer -= dt;
        if (spawnTimer <= 0 || activeCount === 0) {
          packets.push({ ...spawnQueue.shift(), id: nextPacketId++, x: 0.0, patched: false, patchAnim: 0 });
          spawnTimer = 3.8;
          if (!selectedId) renderConsole();
        }
      }
      const slowFactor = (tech.slow ? 0.68 : 1.0) * (calm ? 0.78 : 1.0);
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        if (p.patched) {
          p.x += 1.4 * dt; p.patchAnim -= 2.1 * dt;
          if (p.patchAnim <= 0 || p.x > 1.05) packets.splice(i, 1);
          continue;
        }
        if (untimed) {
          // Hold packets safely at 0.72 so students have infinite time to solve!
          if (p.x < 0.72) p.x = Math.min(0.72, p.x + p.speed * slowFactor * dt);
        } else {
          p.x += p.speed * slowFactor * dt;
        }
        if (p.x >= 0.95) {
          coreHP = Math.max(1, coreHP - 1); streak = 0;
          totalCount++; GameState.recordSkill('bit8', false);
          SoundFX.softBump(); FX.shake(5);
          if (p.mega) p.x = 0.22; else packets.splice(i, 1);
          // Only reset selectedId & bits if the breached packet was the one currently selected!
          if (p.id === selectedId) {
            selectedId = null;
            bits = new Array(8).fill(0);
            renderConsole();
          }
          updateMetrics();
        }
      }
      if (spawnQueue.length === 0 && packets.length === 0) {
        if (wave >= MAX_WAVES) {
          stop(); App.finishDistrict('d4', score + coreHP * 80, totalCount > 0 ? correctCount / totalCount : 1); return;
        } else openWaveShop();
      }
    }

    for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].life -= 3.9 * dt; if (bolts[i].life <= 0) bolts.splice(i, 1); }
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].r += 180 * dt; ripples[i].life -= 2.6 * dt; if (ripples[i].life <= 0) ripples.splice(i, 1); }

    drawArena(W, H);
  }

  function drawHexGrid(W, H) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 232, 255, 0.055)';
    ctx.lineWidth = 1;
    const size = 22;
    const dx = size * 1.5;
    const dy = size * Math.sqrt(3);
    for (let gx = -dx + (gridScroll % dx); gx < W - 108; gx += dx) {
      for (let gy = -dy; gy < H + dy; gy += dy) {
        const oy = Math.round(gx / dx) % 2 === 0 ? 0 : dy / 2;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k;
          const hx = gx + size * Math.cos(a);
          const hy = gy + oy + size * Math.sin(a);
          if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawArena(W, H) {
    ctx.clearRect(0, 0, W, H);
    const laneH = H / 3;
    const hubX = W - 112;
    const calm = GameState.get().reducedMotion;

    ctx.fillStyle = '#050a18';
    ctx.fillRect(0, 0, W, H);
    drawHexGrid(W, H);

    const laneLabels = ['LANE A', 'LANE B', 'LANE C'];
    for (let l = 0; l < 3; l++) {
      const y = l * laneH;
      const midY = y + laneH / 2;
      ctx.fillStyle = l % 2 === 0 ? 'rgba(13, 22, 46, 0.55)' : 'rgba(7, 13, 28, 0.55)';
      ctx.fillRect(0, y, hubX, laneH);
      ctx.strokeStyle = 'rgba(0, 232, 255, 0.16)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, midY - 6); ctx.lineTo(hubX, midY - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, midY + 6); ctx.lineTo(hubX, midY + 6); ctx.stroke();
      ctx.strokeStyle = 'rgba(0, 232, 255, 0.26)'; ctx.lineWidth = 1.6;
      for (let x = gridScroll; x < hubX - 10; x += 44) {
        ctx.beginPath(); ctx.moveTo(x - 6, midY - 5); ctx.lineTo(x, midY); ctx.lineTo(x - 6, midY + 5); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(157, 178, 217, 0.45)';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(laneLabels[l], 10, y + 6);
    }

    const tx = W - 56, ty = H / 2;
    const pkt = getSelectedPacket();
    const chargeGlow = '#00e8ff'; // No pre-fire green cheat glow — genuine retrieval!
    if (pkt) {
      const px = pkt.x * (W - 155) + 48, py = (pkt.lane + 0.5) * laneH;
      const desiredAng = Math.atan2(py - ty, px - tx);
      turretAngle += (desiredAng - turretAngle) * 0.18;
      ctx.save();
      ctx.strokeStyle = chargeGlow; ctx.globalAlpha = 0.28; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(px, py); ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(10, 20, 44, 0.9)';
    ctx.fillRect(hubX, 0, W - hubX, H);
    ctx.strokeStyle = chargeGlow; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(hubX, 0); ctx.lineTo(hubX, H); ctx.stroke();

    ctx.save();
    for (let r = 28; r <= 76; r += 24) {
      ctx.strokeStyle = 'rgba(0, 232, 255, 0.14)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2); ctx.stroke();
    }
    if (!calm) {
      ctx.fillStyle = 'rgba(0, 232, 255, 0.08)';
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.arc(tx, ty, 76, radarAngle, radarAngle + 0.55); ctx.closePath(); ctx.fill();
    }
    const hpFrac = coreHP / maxHP;
    ctx.strokeStyle = coreHP <= 2 ? '#ff7b3a' : '#a3f71b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(tx, ty, 42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpFrac);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(turretAngle);
    const kick = -turretRecoil * 9;
    ctx.fillStyle = '#1b2c52';
    ctx.strokeStyle = chargeGlow; ctx.lineWidth = 1.8;
    ctx.fillRect(10 + kick, -13, 34, 6);
    ctx.strokeRect(10 + kick, -13, 34, 6);
    ctx.fillRect(10 + kick, 7, 34, 6);
    ctx.strokeRect(10 + kick, 7, 34, 6);
    ctx.fillStyle = chargeGlow;
    if (!calm) { ctx.shadowColor = chargeGlow; ctx.shadowBlur = 14; }
    ctx.fillRect(14 + kick, -3, 28, 6);
    ctx.restore();

    if (imgBeacon && imgBeacon.complete) {
      ctx.save();
      if (!calm) { ctx.shadowColor = chargeGlow; ctx.shadowBlur = 16; }
      ctx.drawImage(imgBeacon, tx - 30, ty - 30, 60, 60);
      ctx.restore();
    }

    for (const rp of ripples) {
      ctx.save(); ctx.globalAlpha = rp.life; ctx.strokeStyle = rp.color; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    for (const b of bolts) {
      ctx.save(); ctx.globalAlpha = b.life;
      ctx.strokeStyle = b.color; ctx.lineWidth = 6.5 * b.life;
      if (!calm) { ctx.shadowColor = b.color; ctx.shadowBlur = 16; }
      ctx.beginPath();
      b.pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * b.life; ctx.stroke();
      ctx.restore();
    }

    for (const p of packets) {
      const px = p.x * (W - 155) + 48, py = (p.lane + 0.5) * laneH;
      const isSel = !p.patched && p.id === selectedId;
      const sz = p.mega ? 60 : 44;

      if (isSel) {
        ctx.save(); ctx.strokeStyle = '#00e8ff'; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.arc(px, py, sz * 0.72, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      const im = p.patched ? imgClean : imgGlitch;
      if (im && im.complete) {
        ctx.save();
        if (!calm) { ctx.shadowColor = p.patched ? '#a3f71b' : (p.mega ? '#ffd166' : '#ff3b9a'); ctx.shadowBlur = isSel ? 18 : 8; }
        ctx.drawImage(im, px - sz / 2, py - sz / 2, sz, sz);
        ctx.restore();
      }
      if (!p.patched) {
        const label = p.mode === 'd2b' ? String(p.val) : UI.formatNibbles(p.val.toString(2).padStart(8, '0'));
        ctx.save();
        ctx.font = p.mode === 'd2b' ? '700 15px "JetBrains Mono", monospace' : '700 12px "JetBrains Mono", monospace';
        const tw = ctx.measureText(label).width + 16;
        ctx.fillStyle = isSel ? 'rgba(0, 232, 255, 0.96)' : 'rgba(8, 13, 30, 0.94)';
        ctx.strokeStyle = p.mega ? '#ffd166' : (isSel ? '#ffffff' : '#ff3b9a'); ctx.lineWidth = 2;
        ctx.fillRect(px - tw / 2, py - sz / 2 - 23, tw, 22);
        ctx.strokeRect(px - tw / 2, py - sz / 2 - 23, tw, 22);
        ctx.fillStyle = isSel ? '#041020' : '#ffffff';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, px, py - sz / 2 - 12);

        if (p.mega) {
          const barW = 54, segW = 16, gap = 3;
          const bx = px - barW / 2, by = py + sz / 2 + 4;
          for (let s = 0; s < p.maxShields; s++) {
            ctx.fillStyle = s < p.shields ? '#ffd166' : 'rgba(255,255,255,0.16)';
            ctx.fillRect(bx + s * (segW + gap), by, segW, 6);
          }
        }
        ctx.restore();
      }
    }
  }

  function onProModeChanged() { if (!shopOpen) renderConsole(); }

  return { start, stop, onProModeChanged };
})();

App.registerDistrict('d4', District4);
