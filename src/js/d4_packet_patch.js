// DISTRICT 04: PACKET PATCH v2.0 — Turret Signal Defense Arena with Branching Patch Lightning & Shockwaves!
// 4 escalating waves + Gimkit-style Tech Upgrades + Rotating Tracking Emitter + 255 Mega-Packet Finale!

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
  let gridScroll = 0;

  let imgGlitch = null, imgClean = null, imgBeacon = null;

  function makeWavePackets(w) {
    const list = [];
    const pick = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
    if (w === 1) {
      [18, 36, 72, 130].forEach((v, i) => list.push({ mode: 'd2b', val: v + pick(0, 5), lane: i % 3, speed: 0.00056 }));
    } else if (w === 2) {
      for (let i = 0; i < 5; i++) list.push({ mode: i % 2 === 0 ? 'd2b' : 'b2d', val: pick(25, 190), lane: i % 3, speed: 0.00062 });
    } else if (w === 3) {
      for (let i = 0; i < 5; i++) list.push({ mode: i % 2 === 1 ? 'b2d' : 'd2b', val: pick(65, 246), lane: i % 3, speed: 0.00068 });
    } else {
      list.push({ mode: 'd2b', val: pick(129, 210), lane: 0, speed: 0.00064 });
      list.push({ mode: 'b2d', val: pick(140, 235), lane: 2, speed: 0.00064 });
      list.push({ mode: 'd2b', val: 255, lane: 1, speed: 0.00046, mega: true });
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
    bits = new Array(8).fill(0);

    imgGlitch = new Image(); imgGlitch.src = window.ASSETS.packet_glitch;
    imgClean = new Image();  imgClean.src  = window.ASSETS.packet_clean;
    imgBeacon = new Image(); imgBeacon.src = window.ASSETS.d4_packet_patch;

    root.innerHTML = `
      <div class="panel-card" style="padding:10px;display:flex;flex-direction:column;gap:8px;flex:1">
        <canvas id="d4-canvas" style="width:100%;height:240px;border-radius:15px;background:#040815;border:2px solid var(--border-subtle);cursor:pointer"></canvas>
        <div id="d4-console" style="display:flex;flex-direction:column;gap:8px;align-items:center"></div>
        <div id="d4-diag" class="diag-bar">
          <span>Click any drifting Glitch Packet to aim your Shield Turret, convert its ID, and fire branching <strong>Patch Lightning</strong>!</span>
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
    FX.toast(`WAVE ${w} / ${MAX_WAVES}`, w === 4 ? '255 (11111111) MEGA-PACKET INCOMING!' : 'Stabilize all glitched packets!', '#9cff00');
  }

  function updateMetrics() {
    UI.setMetrics([
      { label: 'Wave', val: `${wave}/${MAX_WAVES}`, color: 'var(--lime)' },
      { label: 'Shield', val: '🛡️'.repeat(Math.max(0, coreHP)), color: 'var(--cyan)' },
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
    const W = canvas.clientWidth || 760, H = canvas.clientHeight || 240;
    for (const p of packets) {
      if (p.patched) continue;
      const px = p.x * (W - 135) + 42;
      const py = (p.lane + 0.5) * (H / 3);
      if (Math.hypot(mx - px, my - py) < 42) {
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
      host.innerHTML = `<div style="padding:18px;color:var(--cyan);font-weight:800">📡 Scanning cyber lanes for incoming packets...</div>`;
      return;
    }
    const pro = GameState.get().proMode;
    const binStr = pkt.val.toString(2).padStart(8, '0');

    if (pkt.mode === 'd2b') {
      const cur = UI.bitsToValue(bits);
      let scanHint = '';
      if (tech.scanner && cur < pkt.val) {
        let topBit = 128;
        while (topBit > (pkt.val - cur) && topBit > 1) topBit >>= 1;
        scanHint = `<span class="mod-chip">📡 Scanner: Turn on <strong>${topBit}</strong>!</span>`;
      }
      host.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap">
          <span class="mod-chip" style="border-color:${pkt.mega ? '#ffd166' : '#9cff00'}">
            ${pkt.mega ? '👑 255 MEGA-PACKET' : '🎯 LOCKED PACKET'}: <strong style="font-size:17px;color:var(--gold)">${pkt.val}</strong> (Denary → 8-Bit)
          </span>
          ${pro ? '<span class="mod-chip">🔥 PRO ×1.75</span>' : `<span style="font-size:13px;font-weight:900;color:${cur === pkt.val ? 'var(--lime)' : 'var(--cyan)'}">Your Byte: ${cur}</span>`}
          ${scanHint}
          <button id="d4-fire-btn" class="btn btn-lime btn-sm">⚡ FIRE PATCH LIGHTNING [Enter]</button>
        </div>
        <div id="d4-bit-host"></div>
      `;
      UI.renderBitBoard(document.getElementById('d4-bit-host'), {
        bits, showWeights: !pro, compact: true,
        onToggle: (idx) => { bits[idx] = bits[idx] ? 0 : 1; renderConsole(); }
      });
      document.getElementById('d4-fire-btn').addEventListener('click', firePatchD2B);
    } else {
      const targetBits = UI.valueToBits(pkt.val, 8);
      host.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap">
          <span class="mod-chip" style="border-color:var(--cyan)">🎯 DECODE 8-BIT → DENARY</span>
          <span style="font-family:monospace;font-size:19px;font-weight:900;color:var(--cyan);letter-spacing:2px">${binStr}</span>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:center">
          ${targetBits.map((b, i) => `
            <div style="padding:3px 7px;border-radius:8px;text-align:center;font-family:monospace;font-weight:900;
              background:${b ? 'rgba(0,240,255,0.22)' : 'rgba(255,255,255,0.05)'};border:1.5px solid ${b ? 'var(--cyan)' : 'rgba(255,255,255,0.12)'}">
              <div style="font-size:9px;color:${pro ? 'rgba(255,255,255,0.2)' : 'var(--gold)'}">${pro ? '?' : Math.pow(2, 7 - i)}</div>
              <div style="font-size:15px;color:${b ? '#fff' : 'var(--text-dim)'}">${b}</div>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:10px;align-items:center">
          <input id="d4-dec-in" class="cyber-input" type="number" min="0" max="255" placeholder="0–255" style="width:130px;font-size:19px;padding:6px" />
          <button id="d4-dec-fire" class="btn btn-lime">⚡ FIRE PATCH LIGHTNING</button>
        </div>
      `;
      const inp = document.getElementById('d4-dec-in');
      const go = () => firePatchB2D(inp);
      document.getElementById('d4-dec-fire').addEventListener('click', go);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      inp.focus();
    }
  }

  function spawnLightning(x1, y1, x2, y2, color = '#9cff00') {
    const pts = [{ x: x1, y: y1 }];
    const segs = 7;
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * f + (Math.random() - 0.5) * 18,
        y: y1 + (y2 - y1) * f + (Math.random() - 0.5) * 24
      });
    }
    pts.push({ x: x2, y: y2 });
    bolts.push({ pts, color, life: 1.0 });
    ripples.push({ x: x2, y: y2, r: 8, color, life: 1.0 });
  }

  function patchPacket(pkt, fromX = null, fromY = null) {
    pkt.patched = true; pkt.patchAnim = 1.0;
    const W = canvas.clientWidth || 760, H = canvas.clientHeight || 240;
    const px = pkt.x * (W - 135) + 42, py = (pkt.lane + 0.5) * (H / 3);
    spawnLightning(fromX ?? (W - 60), fromY ?? (H / 2), px, py, fromX ? '#00f0ff' : '#9cff00');
    const br = canvas.getBoundingClientRect();
    FX.burst(br.left + px, br.top + py, ['#9cff00', '#00f0ff', '#ffd166'], pkt.mega ? 46 : 24);
    return { px, py };
  }

  function handleSuccess(pkt) {
    streak++; correctCount++; chainCounter++;
    const pro = GameState.get().proMode;
    const pts = Math.round(((pkt.mega ? 480 : 195) + streak * 25) * (pro ? 1.75 : 1));
    score += pts; energy += pkt.mega ? 160 : 70;
    SoundFX.patchBeam(); SoundFX.combo(streak);
    const { px, py } = patchPacket(pkt);
    FX.shake(4);

    let chainNote = '';
    if (tech.chain && chainCounter % 3 === 0) {
      const other = packets.find(p => !p.patched && p.id !== pkt.id);
      if (other) {
        patchPacket(other, px, py);
        score += 140;
        chainNote = ' ⚡ CHAIN LIGHTNING JUMPED TO A 2ND PACKET!';
      }
    }
    const diag = document.getElementById('d4-diag');
    diag.className = 'diag-bar good';
    diag.innerHTML = `<span>✅ Patched! <strong>${pkt.val}</strong> = <strong>${pkt.val.toString(2).padStart(8, '0')}</strong> (+${pts})${chainNote}</span>`;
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
      d.innerHTML = `<span>💡 Signal mismatch! Your byte = <strong>${cur}</strong>, packet needs <strong>${pkt.val}</strong> (${diff > 0 ? `+${diff} more` : `${Math.abs(diff)} less`}).</span>`;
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
      d.innerHTML = `<span>💡 ${guess} is ${guess < pkt.val ? 'too low' : 'too high'}! Re-add the glowing 1s in <strong>${pkt.val.toString(2).padStart(8, '0')}</strong>.</span>`;
      inp.select(); updateMetrics();
    }
  }

  function openWaveShop() {
    shopOpen = true; SoundFX.rankUp();
    const host = document.getElementById('d4-console');
    host.innerHTML = `
      <div style="width:100%;text-align:center">
        <div style="font-size:12px;font-weight:900;color:var(--lime);letter-spacing:1px">WAVE ${wave} CLEARED! • UPGRADE STATION (${energy}⚡)</div>
        <div class="choice-grid" style="margin:8px 0">
          <button class="choice-card" id="u-slow" ${tech.slow || energy < 100 ? 'disabled' : ''}><div>❄️</div><div style="color:var(--cyan)">Time Dilator</div><div style="font-size:10px;color:var(--text-dim)">Slows packets 30%</div><div style="color:var(--gold);font-size:12px">${tech.slow ? '✓ ON' : '100⚡'}</div></button>
          <button class="choice-card" id="u-scan" ${tech.scanner || energy < 100 ? 'disabled' : ''}><div>📡</div><div style="color:var(--gold)">Bit Scanner</div><div style="font-size:10px;color:var(--text-dim)">Shows top bit hint</div><div style="color:var(--gold);font-size:12px">${tech.scanner ? '✓ ON' : '100⚡'}</div></button>
          <button class="choice-card" id="u-chain" ${tech.chain || energy < 140 ? 'disabled' : ''}><div>⚡</div><div style="color:var(--magenta)">Chain Lightning</div><div style="font-size:10px;color:var(--text-dim)">3rd solve zaps 2!</div><div style="color:var(--gold);font-size:12px">${tech.chain ? '✓ ON' : '140⚡'}</div></button>
          <button class="choice-card" id="u-heal" ${coreHP >= maxHP || energy < 80 ? 'disabled' : ''}><div>🛡️</div><div style="color:var(--lime)">Shield +2</div><div style="font-size:10px;color:var(--text-dim)">Repair Hub Core</div><div style="color:var(--gold);font-size:12px">${coreHP >= maxHP ? 'FULL' : '80⚡'}</div></button>
        </div>
        <button id="d4-next-wave" class="btn btn-primary">▶ LAUNCH WAVE ${wave + 1} / ${MAX_WAVES}</button>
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
    const W = canvas.clientWidth || 760, H = canvas.clientHeight || 240;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gridScroll = (gridScroll + 1.2) % 36;

    if (!shopOpen) {
      const activeCount = packets.filter(p => !p.patched).length;
      if (spawnQueue.length > 0 && activeCount < 3) {
        spawnCooldown--;
        if (spawnCooldown <= 0 || activeCount === 0) {
          packets.push({ ...spawnQueue.shift(), id: nextPacketId++, x: 0.0, patched: false, patchAnim: 0 });
          spawnCooldown = 190;
          if (!selectedId) renderConsole();
        }
      }
      const slowFactor = (tech.slow ? 0.68 : 1.0) * (GameState.get().reducedMotion ? 0.78 : 1.0);
      for (let i = packets.length - 1; i >= 0; i--) {
        const p = packets[i];
        if (p.patched) {
          p.x += 0.026; p.patchAnim -= 0.035;
          if (p.patchAnim <= 0 || p.x > 1.05) packets.splice(i, 1);
          continue;
        }
        p.x += p.speed * slowFactor;
        if (p.x >= 0.96) {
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

    for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].life -= 0.07; if (bolts[i].life <= 0) bolts.splice(i, 1); }
    for (let i = ripples.length - 1; i >= 0; i--) { ripples[i].r += 3.5; ripples[i].life -= 0.05; if (ripples[i].life <= 0) ripples.splice(i, 1); }

    drawArena(W, H);
  }

  function drawArena(W, H) {
    ctx.clearRect(0, 0, W, H);
    const laneH = H / 3;

    // 3 Animated Circuit Data Buses
    for (let l = 0; l < 3; l++) {
      const y = l * laneH;
      ctx.fillStyle = l % 2 === 0 ? 'rgba(12, 20, 44, 0.9)' : 'rgba(8, 14, 32, 0.9)';
      ctx.fillRect(0, y, W - 96, laneH);
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.16)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y + laneH / 2); ctx.lineTo(W - 96, y + laneH / 2); ctx.stroke();
      // Animated flowing data chevrons
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.24)';
      for (let x = gridScroll; x < W - 104; x += 48) {
        ctx.beginPath(); ctx.moveTo(x - 6, y + laneH / 2 - 5); ctx.lineTo(x, y + laneH / 2); ctx.lineTo(x - 6, y + laneH / 2 + 5); ctx.stroke();
      }
    }

    // Server Shield Turret Base + Live Proximity Charge Ring
    const tx = W - 52, ty = H / 2;
    const pkt = getSelectedPacket();
    let chargeGlow = '#00f0ff';
    if (pkt && pkt.mode === 'd2b') {
      const px = pkt.x * (W - 135) + 42, py = (pkt.lane + 0.5) * laneH;
      const desiredAng = Math.atan2(py - ty, px - tx);
      turretAngle += (desiredAng - turretAngle) * 0.18;
      if (!GameState.get().proMode) {
        const diff = Math.abs(UI.bitsToValue(bits) - pkt.val);
        chargeGlow = diff === 0 ? '#9cff00' : (diff <= 16 ? '#ffd166' : '#00f0ff');
      }
    }

    ctx.fillStyle = 'rgba(156,255,0,0.08)';
    ctx.fillRect(W - 96, 0, 96, H);
    ctx.strokeStyle = chargeGlow; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W - 96, 0); ctx.lineTo(W - 96, H); ctx.stroke();

    // Rotating Turret Emitter barrel
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(turretAngle);
    ctx.fillStyle = chargeGlow; ctx.shadowColor = chargeGlow; ctx.shadowBlur = 16;
    ctx.fillRect(0, -6, 44, 12);
    ctx.restore();

    if (imgBeacon && imgBeacon.complete) {
      ctx.save(); ctx.shadowColor = chargeGlow; ctx.shadowBlur = 20;
      ctx.drawImage(imgBeacon, tx - 38, ty - 38, 76, 76);
      ctx.restore();
    }

    // Shockwave Ripples
    for (const rp of ripples) {
      ctx.save(); ctx.globalAlpha = rp.life; ctx.strokeStyle = rp.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Branching Jagged Patch Lightning Bolts!
    for (const b of bolts) {
      ctx.save(); ctx.globalAlpha = b.life;
      ctx.strokeStyle = b.color; ctx.lineWidth = 7 * b.life;
      ctx.shadowColor = b.color; ctx.shadowBlur = 20;
      ctx.beginPath();
      b.pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * b.life; ctx.stroke();
      ctx.restore();
    }

    // Drifting Packets
    for (const p of packets) {
      const px = p.x * (W - 135) + 42, py = (p.lane + 0.5) * laneH;
      const isSel = !p.patched && p.id === selectedId;
      const sz = p.mega ? 66 : 48;

      if (isSel) {
        ctx.save(); ctx.strokeStyle = '#00f0ff'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.arc(px, py, sz * 0.70, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      const im = p.patched ? imgClean : imgGlitch;
      if (im && im.complete) {
        ctx.save(); ctx.shadowColor = p.patched ? '#9cff00' : (p.mega ? '#ffd166' : '#ff2e93'); ctx.shadowBlur = isSel ? 20 : 10;
        ctx.drawImage(im, px - sz / 2, py - sz / 2, sz, sz);
        ctx.restore();
      }
      if (!p.patched) {
        const label = p.mode === 'd2b' ? String(p.val) : p.val.toString(2).padStart(8, '0');
        ctx.save();
        ctx.font = p.mode === 'd2b' ? "900 15px 'Segoe UI', sans-serif" : '900 11px ui-monospace, monospace';
        const tw = ctx.measureText(label).width + 14;
        ctx.fillStyle = isSel ? 'rgba(0,240,255,0.96)' : 'rgba(8,13,30,0.92)';
        ctx.strokeStyle = p.mega ? '#ffd166' : (isSel ? '#fff' : '#ff2e93'); ctx.lineWidth = 2;
        ctx.fillRect(px - tw / 2, py - sz / 2 - 21, tw, 21);
        ctx.strokeRect(px - tw / 2, py - sz / 2 - 21, tw, 21);
        ctx.fillStyle = isSel ? '#041020' : '#ffffff';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, px, py - sz / 2 - 10.5);
        ctx.restore();
      }
    }
  }

  function onProModeChanged() { if (!shopOpen) renderConsole(); }

  return { start, stop, onProModeChanged };
})();

App.registerDistrict('d4', District4);
