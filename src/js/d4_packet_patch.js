// LEVEL 4: PACKET PATCH — High-Craft Signal Defense Grid & 8-Bit Live HUD
// 4 escalating waves + Tech Upgrade Station + Articulated Dual-Prong Shield Turret + 3-Shield Mega-Packet Finale!

const District4 = (() => {
  let root = null, canvas = null, ctx = null, rafId = null, running = false;
  let wave = 1;
  const MAX_WAVES = 4;
  let coreHP = 5, maxHP = 5, score = 0, energy = 0, streak = 0, correctCount = 0, totalCount = 0;
  let tech = { slow: false, chain: false, scanner: false };
  let chainCounter = 0;

  let packets = [], spawnQueue = [], spawnCooldown = 0, selectedId = null;
  let bolts = [], ripples = [];
  let nextPacketId = 1, bits = new Array(8).fill(0), keyHandler = null, shopOpen = false;
  let turretAngle = Math.PI;
  let turretRecoil = 0;
  let gridScroll = 0;
  let radarAngle = 0;

  let imgGlitch = null, imgClean = null, imgBeacon = null;

  function makeWavePackets(w) {
    const list = [];
    const pick = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
    if (w === 1) {
      [18, 36, 72, 130].forEach((v, i) => list.push({ mode: 'd2b', val: v + pick(0, 5), lane: i % 3, speed: 0.00044 }));
    } else if (w === 2) {
      for (let i = 0; i < 5; i++) list.push({ mode: i % 2 === 0 ? 'd2b' : 'b2d', val: pick(25, 185), lane: i % 3, speed: 0.00049 });
    } else if (w === 3) {
      for (let i = 0; i < 5; i++) list.push({ mode: i % 2 === 1 ? 'b2d' : 'd2b', val: pick(65, 244), lane: i % 3, speed: 0.00053 });
    } else {
      list.push({ mode: 'd2b', val: pick(129, 208), lane: 0, speed: 0.00050 });
      list.push({ mode: 'b2d', val: pick(140, 232), lane: 2, speed: 0.00050 });
      list.push({
        mode: 'd2b', val: 170, lane: 1, speed: 0.00034, mega: true,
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
    chainCounter = 0; packets = []; bolts = []; ripples = []; shopOpen = false;
    turretRecoil = 0; radarAngle = 0;
    bits = new Array(8).fill(0);

    imgGlitch = new Image(); imgGlitch.src = window.ASSETS.packet_glitch;
    imgClean = new Image();  imgClean.src  = window.ASSETS.packet_clean;
    imgBeacon = new Image(); imgBeacon.src = window.ASSETS.d4_packet_patch;

    root.innerHTML = `
      <div class="panel-card" style="padding:12px 14px;display:flex;flex-direction:column;gap:9px;flex:1">
        <div class="learn-strip" style="border-color:rgba(163, 247, 27, 0.34);background:rgba(163, 247, 27, 0.06)">
          <span><strong>Network Packet Defense:</strong> Computers send data in 8-bit packets (0–255). Click any packet to lock on, match its binary or denary ID, and fire <strong>Patch Lightning</strong> before it reaches the Server Hub.</span>
        </div>
        <canvas id="d4-canvas" style="width:100%;height:244px;border-radius:14px;background:#040815;border:1.5px solid var(--border-subtle);cursor:pointer"></canvas>
        <div id="d4-console" style="display:flex;flex-direction:column;gap:8px;align-items:center"></div>
        <div id="d4-diag" class="diag-bar">
          <span>Click any drifting Glitch Packet to aim your Shield Turret, convert its 8-bit ID, and press Enter to fire.</span>
        </div>
      </div>
    `;

    canvas = document.getElementById('d4-canvas');
    ctx = canvas.getContext('2d');
    canvas.addEventListener('pointerdown', onCanvasClick);

    keyHandler = (e) => {
      if (!running || shopOpen || document.querySelector('.modal-backdrop.open')) return;
      const pkt = getSelectedPacket();
      if (!pkt || pkt.mode !== 'd2b') return;
      if (['1','2','3','4','5','6','7','8'].includes(e.key)) {
        const i = parseInt(e.key, 10) - 1;
        bits[i] = bits[i] ? 0 : 1;
        SoundFX.bitFlip(bits[i] === 1, 7 - i);
        renderConsole();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        firePatchD2B();
      }
    };
    window.addEventListener('keydown', keyHandler);

    running = true;
    startWave(1);
    loop();
  }

  function stop() {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (keyHandler) { window.removeEventListener('keydown', keyHandler); keyHandler = null; }
  }

  function startWave(w) {
    wave = w; shopOpen = false;
    spawnQueue = makeWavePackets(w);
    spawnCooldown = 18; packets = []; selectedId = null;
    bits = new Array(8).fill(0);
    updateMetrics(); renderConsole();
    FX.toast(`WAVE ${w} / ${MAX_WAVES}`, w === 4 ? '3-SHIELD MEGA-PACKET INCOMING (170 → 240 → 255)!' : 'Stabilize all glitched 8-bit packets!', '#a3f71b');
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

  function onCanvasClick(e) {
    if (shopOpen) return;
    const br = canvas.getBoundingClientRect();
    const mx = e.clientX - br.left, my = e.clientY - br.top;
    const W = canvas.clientWidth || 760, H = canvas.clientHeight || 244;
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

  function renderConsole() {
    const host = document.getElementById('d4-console');
    if (!host || shopOpen) return;
    const pkt = getSelectedPacket();
    if (!pkt) {
      host.innerHTML = `<div style="padding:18px;color:var(--cyan);font-weight:700;font-size:14px">Scanning fiber lanes for incoming packets...</div>`;
      return;
    }
    const pro = GameState.get().proMode;
    const binStr = pkt.val.toString(2).padStart(8, '0');

    if (pkt.mode === 'd2b') {
      const cur = UI.bitsToValue(bits);
      const diff = pkt.val - cur;
      const needClass = diff === 0 ? 'need-exact' : (diff < 0 ? 'need-over' : 'need-under');
      const needLabel = diff === 0 ? 'LOCKED ON' : (diff > 0 ? `+${diff} more` : `Over by ${Math.abs(diff)}`);
      let scanHint = '';
      if (tech.scanner && cur < pkt.val) {
        let topBit = 128;
        while (topBit > (pkt.val - cur) && topBit > 1) topBit >>= 1;
        scanHint = `<span class="mod-chip" style="border-color:var(--gold);color:var(--gold)">Scanner Tip: Turn ON ${topBit}</span>`;
      }
      host.innerHTML = `
        <div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="mod-chip" style="border-color:${pkt.mega ? 'var(--gold)' : 'var(--lime)'}">
              ${pkt.mega ? `MEGA-PACKET SHIELD ${pkt.shields}/${pkt.maxShields}` : 'BUILD 8-BIT PACKET ID'}
            </span>
            ${scanHint}
            ${pro ? '<span class="mod-chip" style="border-color:var(--orange)">PRO ×1.75</span>' : ''}
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <button id="d4-clear-btn" class="btn btn-sm">Reset 0s</button>
            <button id="d4-fire-btn" class="btn ${diff === 0 && !pro ? 'btn-lime' : 'btn-primary'} btn-sm">Fire Patch Lightning [Enter]</button>
          </div>
        </div>
        ${!pro ? `
          <div class="math-hud" style="width:100%">
            <div class="math-chip target">
              <div class="math-chip-lbl">Packet Target</div>
              <div class="math-chip-val">${pkt.val}</div>
            </div>
            <div class="math-chip current">
              <div class="math-chip-lbl">Your Byte</div>
              <div class="math-chip-val">${cur}</div>
            </div>
            <div class="math-chip ${needClass}">
              <div class="math-chip-lbl">Still Needed</div>
              <div class="math-chip-val">${needLabel}</div>
            </div>
          </div>
        ` : `<div style="font-size:15px;font-weight:700">Target Packet: <span style="color:var(--gold);font-family:var(--font-mono);font-size:22px">${pkt.val}</span></div>`}
        <div id="d4-bit-host"></div>
      `;
      UI.renderBitBoard(document.getElementById('d4-bit-host'), {
        bits, showWeights: !pro, compact: true,
        onToggle: (idx) => { bits[idx] = bits[idx] ? 0 : 1; renderConsole(); }
      });
      document.getElementById('d4-clear-btn').addEventListener('click', () => { SoundFX.click(); bits = new Array(8).fill(0); renderConsole(); });
      document.getElementById('d4-fire-btn').addEventListener('click', firePatchD2B);
    } else {
      const targetBits = UI.valueToBits(pkt.val, 8);
      host.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap">
          <span class="mod-chip" style="border-color:var(--cyan)">DECODE 8-BIT PACKET &rarr; DENARY</span>
          <span style="font-family:var(--font-mono);font-size:19px;font-weight:700;color:var(--cyan);letter-spacing:2px">${binStr}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">
          ${targetBits.map((b, i) => `
            <div style="min-width:44px;padding:5px 7px;border-radius:10px;text-align:center;font-family:var(--font-mono);font-weight:700;
              background:${b ? 'rgba(0,232,255,0.20)' : 'rgba(255,255,255,0.04)'};border:1.5px solid ${b ? 'var(--cyan)' : 'rgba(255,255,255,0.14)'}">
              <div style="font-size:12px;color:${pro ? 'rgba(255,255,255,0.25)' : 'var(--gold)'}">${pro ? '?' : Math.pow(2, 7 - i)}</div>
              <div style="font-size:17px;color:${b ? '#fff' : 'var(--text-muted)'}">${b}</div>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center">
          <input id="d4-dec-in" class="cyber-input" type="number" min="0" max="255" placeholder="0–255" style="width:140px;font-size:20px;padding:7px" />
          <button id="d4-dec-fire" class="btn btn-lime">Fire Patch Lightning [Enter]</button>
        </div>
      `;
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
    const W = canvas.clientWidth || 760, H = canvas.clientHeight || 244;
    const px = pkt.x * (W - 155) + 48, py = (pkt.lane + 0.5) * (H / 3);
    const sx = fromX ?? (W - 62);
    const sy = fromY ?? (H / 2);
    turretRecoil = 1.0;
    spawnLightning(sx, sy, px, py, fromX ? '#00e8ff' : (pkt.mega ? '#ffd166' : '#a3f71b'));
    const br = canvas.getBoundingClientRect();
    FX.burst(br.left + px, br.top + py, ['#a3f71b', '#00e8ff', '#ffd166'], pkt.mega ? 44 : 24);
    return { px, py };
  }

  function handleSuccess(pkt) {
    streak++; correctCount++; chainCounter++;
    const pro = GameState.get().proMode;
    const solvedVal = pkt.val;

    // 3-Shield Mega-Packet progression: 170 -> 240 -> 255!
    if (pkt.mega && pkt.shields > 1) {
      pkt.shields--;
      const stageIdx = pkt.maxShields - pkt.shields;
      pkt.val = pkt.stages[stageIdx];
      pkt.x = Math.max(0.12, pkt.x - 0.22); // Knockback on shield shatter
      const pts = Math.round((240 + streak * 25) * (pro ? 1.75 : 1));
      score += pts; energy += 80;
      SoundFX.patchBeam(); SoundFX.combo(streak);
      patchPacket(pkt, null, null, false);
      FX.shake(5);
      const diag = document.getElementById('d4-diag');
      diag.className = 'diag-bar good';
      diag.innerHTML = `<span>Shield cracked! <strong>${solvedVal}</strong> = <strong>${solvedVal.toString(2).padStart(8, '0')}</strong> (+${pts}). Next Mega-Shield layer: <strong>${pkt.val}</strong>!</span>`;
      bits = new Array(8).fill(0);
      updateMetrics(); renderConsole();
      return;
    }

    const pts = Math.round(((pkt.mega ? 520 : 195) + streak * 25) * (pro ? 1.75 : 1));
    score += pts; energy += pkt.mega ? 180 : 75;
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
    diag.innerHTML = `<span>Patched! <strong>${solvedVal}</strong> = <strong>${solvedVal.toString(2).padStart(8, '0')}</strong> (+${pts}).${chainNote}</span>`;
    selectedId = null; bits = new Array(8).fill(0);
    updateMetrics(); renderConsole();
  }

  function firePatchD2B() {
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
      d.innerHTML = `<span>Signal mismatch: your byte is <strong>${cur}</strong>, packet needs <strong>${pkt.val}</strong> (${diff > 0 ? `+${diff} more` : `${Math.abs(diff)} less`}).</span>`;
      updateMetrics();
    }
  }

  function firePatchB2D(inp) {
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
      d.innerHTML = `<span>${guess} is ${guess < pkt.val ? 'too low' : 'too high'}. Re-add the gold weights above every 1 in <strong>${pkt.val.toString(2).padStart(8, '0')}</strong>.</span>`;
      inp.select(); updateMetrics();
    }
  }

  function openWaveShop() {
    shopOpen = true; SoundFX.rankUp();
    const host = document.getElementById('d4-console');
    host.innerHTML = `
      <div style="width:100%;text-align:center">
        <div style="font-size:14px;font-weight:700;color:var(--lime)">Wave ${wave} Cleared &middot; Upgrade Station (${energy}⚡ Energy)</div>
        <div class="choice-grid" style="margin:10px 0">
          <button class="choice-card" id="u-slow" ${tech.slow || energy < 100 ? 'disabled' : ''}>
            <div style="font-size:24px">❄️</div>
            <div style="color:var(--cyan);font-size:14px">Time Dilator</div>
            <div style="font-size:12px;color:var(--text-secondary)">Slows packets by 30%</div>
            <div style="color:var(--gold);font-size:13px">${tech.slow ? 'ACTIVE' : '100⚡'}</div>
          </button>
          <button class="choice-card" id="u-scan" ${tech.scanner || energy < 100 ? 'disabled' : ''}>
            <div style="font-size:24px">📡</div>
            <div style="color:var(--gold);font-size:14px">Bit Scanner</div>
            <div style="font-size:12px;color:var(--text-secondary)">Shows next Greedy bit</div>
            <div style="color:var(--gold);font-size:13px">${tech.scanner ? 'ACTIVE' : '100⚡'}</div>
          </button>
          <button class="choice-card" id="u-chain" ${tech.chain || energy < 140 ? 'disabled' : ''}>
            <div style="font-size:24px">⚡</div>
            <div style="color:var(--magenta);font-size:14px">Chain Lightning</div>
            <div style="font-size:12px;color:var(--text-secondary)">Every 3rd solve zaps 2</div>
            <div style="color:var(--gold);font-size:13px">${tech.chain ? 'ACTIVE' : '140⚡'}</div>
          </button>
          <button class="choice-card" id="u-heal" ${coreHP >= maxHP || energy < 80 ? 'disabled' : ''}>
            <div style="font-size:24px">🛡️</div>
            <div style="color:var(--lime);font-size:14px">Shield +2</div>
            <div style="font-size:12px;color:var(--text-secondary)">Repair Server Hub</div>
            <div style="color:var(--gold);font-size:13px">${coreHP >= maxHP ? 'FULL' : '80⚡'}</div>
          </button>
        </div>
        <button id="d4-next-wave" class="btn btn-primary">Launch Wave ${wave + 1} of ${MAX_WAVES}</button>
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

  function loop() {
    if (!running) return;
    rafId = requestAnimationFrame(loop);
    const W = canvas.clientWidth || 760, H = canvas.clientHeight || 244;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gridScroll = (gridScroll + 1.0) % 44;
    radarAngle = (radarAngle + 0.024) % (Math.PI * 2);
    if (turretRecoil > 0) turretRecoil = Math.max(0, turretRecoil - 0.08);

    if (!shopOpen) {
      const activeCount = packets.filter(p => !p.patched).length;
      if (spawnQueue.length > 0 && activeCount < 3) {
        spawnCooldown--;
        if (spawnCooldown <= 0 || activeCount === 0) {
          packets.push({ ...spawnQueue.shift(), id: nextPacketId++, x: 0.0, patched: false, patchAnim: 0 });
          spawnCooldown = 210;
          if (!selectedId) renderConsole();
        }
      }
      const slowFactor = (tech.slow ? 0.68 : 1.0) * (GameState.get().reducedMotion ? 0.78 : 1.0);
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        if (p.patched) {
          p.x += 0.025; p.patchAnim -= 0.035;
          if (p.patchAnim <= 0 || p.x > 1.05) packets.splice(i, 1);
          continue;
        }
        p.x += p.speed * slowFactor;
        if (p.x >= 0.95) {
          coreHP = Math.max(1, coreHP - 1); streak = 0;
          SoundFX.softBump(); FX.shake(6);
          if (p.mega) p.x = 0.22; else packets.splice(i, 1);
          if (p.id === selectedId) selectedId = null;
          updateMetrics(); renderConsole();
        }
      }
      if (spawnQueue.length === 0 && packets.length === 0) {
        if (wave >= MAX_WAVES) {
          stop(); App.finishDistrict('d4', score + coreHP * 80, totalCount > 0 ? correctCount / totalCount : 1); return;
        } else openWaveShop();
      }
    }

    for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].life -= 0.065; if (bolts[i].life <= 0) bolts.splice(i, 1); }
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].r += 3.2; ripples[i].life -= 0.045; if (ripples[i].life <= 0) ripples.splice(i, 1); }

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

    // Deep slate arena base + Hex tech-grid floor
    ctx.fillStyle = '#050a18';
    ctx.fillRect(0, 0, W, H);
    drawHexGrid(W, H);

    // 3 Illuminated Fiber-Optic Data Lanes
    const laneLabels = ['BUS A', 'BUS B', 'BUS C'];
    for (let l = 0; l < 3; l++) {
      const y = l * laneH;
      const midY = y + laneH / 2;
      ctx.fillStyle = l % 2 === 0 ? 'rgba(13, 22, 46, 0.55)' : 'rgba(7, 13, 28, 0.55)';
      ctx.fillRect(0, y, hubX, laneH);
      // Glowing dual data rails
      ctx.strokeStyle = 'rgba(0, 232, 255, 0.16)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, midY - 6); ctx.lineTo(hubX, midY - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, midY + 6); ctx.lineTo(hubX, midY + 6); ctx.stroke();
      // Animated data chevrons
      ctx.strokeStyle = 'rgba(0, 232, 255, 0.28)'; ctx.lineWidth = 1.6;
      for (let x = gridScroll; x < hubX - 10; x += 44) {
        ctx.beginPath(); ctx.moveTo(x - 6, midY - 5); ctx.lineTo(x, midY); ctx.lineTo(x - 6, midY + 5); ctx.stroke();
      }
      // Subtle lane identifier
      ctx.fillStyle = 'rgba(157, 178, 217, 0.38)';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(laneLabels[l], 10, y + 6);
    }

    // Server Hub Zone + Animated Radar Sweep Rings
    const tx = W - 56, ty = H / 2;
    const pkt = getSelectedPacket();
    let chargeGlow = '#00e8ff';
    if (pkt) {
      const px = pkt.x * (W - 155) + 48, py = (pkt.lane + 0.5) * laneH;
      const desiredAng = Math.atan2(py - ty, px - tx);
      turretAngle += (desiredAng - turretAngle) * 0.18;
      if (pkt.mode === 'd2b' && !GameState.get().proMode) {
        const diff = Math.abs(UI.bitsToValue(bits) - pkt.val);
        chargeGlow = diff === 0 ? '#a3f71b' : (diff <= 16 ? '#ffd166' : '#00e8ff');
      }
      // Dashed laser targeting sightline to locked packet
      ctx.save();
      ctx.strokeStyle = chargeGlow; ctx.globalAlpha = 0.28; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(px, py); ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(10, 20, 44, 0.9)';
    ctx.fillRect(hubX, 0, W - hubX, H);
    ctx.strokeStyle = chargeGlow; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(hubX, 0); ctx.lineTo(hubX, H); ctx.stroke();

    // Animated Radar Sweep Rings around Server Hub
    ctx.save();
    for (let r = 28; r <= 78; r += 25) {
      ctx.strokeStyle = 'rgba(0, 232, 255, 0.14)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0, 232, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.arc(tx, ty, 78, radarAngle, radarAngle + 0.55);
    ctx.closePath();
    ctx.fill();
    // Shield HP Arc
    const hpFrac = coreHP / maxHP;
    ctx.strokeStyle = coreHP <= 2 ? '#ff7b3a' : '#a3f71b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(tx, ty, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpFrac);
    ctx.stroke();
    ctx.restore();

    // Articulated Dual-Prong Vector Shield Turret (with recoil!)
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(turretAngle);
    const kick = -turretRecoil * 9;
    ctx.fillStyle = '#1b2c52';
    ctx.strokeStyle = chargeGlow; ctx.lineWidth = 1.8;
    // Upper & lower emitter prongs
    ctx.fillRect(10 + kick, -13, 34, 6);
    ctx.strokeRect(10 + kick, -13, 34, 6);
    ctx.fillRect(10 + kick, 7, 34, 6);
    ctx.strokeRect(10 + kick, 7, 34, 6);
    // Glowing inner energy rail
    ctx.fillStyle = chargeGlow; ctx.shadowColor = chargeGlow; ctx.shadowBlur = 16;
    ctx.fillRect(14 + kick, -3, 28, 6);
    ctx.restore();

    if (imgBeacon && imgBeacon.complete) {
      ctx.save(); ctx.shadowColor = chargeGlow; ctx.shadowBlur = 18;
      ctx.drawImage(imgBeacon, tx - 32, ty - 32, 64, 64);
      ctx.restore();
    }

    // Shockwave Ripples
    for (const rp of ripples) {
      ctx.save(); ctx.globalAlpha = rp.life; ctx.strokeStyle = rp.color; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Branching Patch Lightning Bolts
    for (const b of bolts) {
      ctx.save(); ctx.globalAlpha = b.life;
      ctx.strokeStyle = b.color; ctx.lineWidth = 6.5 * b.life;
      ctx.shadowColor = b.color; ctx.shadowBlur = 18;
      ctx.beginPath();
      b.pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * b.life; ctx.stroke();
      ctx.restore();
    }

    // Drifting Glitch Packets
    for (const p of packets) {
      const px = p.x * (W - 155) + 48, py = (p.lane + 0.5) * laneH;
      const isSel = !p.patched && p.id === selectedId;
      const sz = p.mega ? 62 : 46;

      if (isSel) {
        ctx.save(); ctx.strokeStyle = '#00e8ff'; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.arc(px, py, sz * 0.72, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      const im = p.patched ? imgClean : imgGlitch;
      if (im && im.complete) {
        ctx.save(); ctx.shadowColor = p.patched ? '#a3f71b' : (p.mega ? '#ffd166' : '#ff3b9a'); ctx.shadowBlur = isSel ? 20 : 10;
        ctx.drawImage(im, px - sz / 2, py - sz / 2, sz, sz);
        ctx.restore();
      }
      if (!p.patched) {
        const label = p.mode === 'd2b' ? String(p.val) : p.val.toString(2).padStart(8, '0');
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

        // 3-Hit Layered Shield Bar above Mega-Packet!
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
