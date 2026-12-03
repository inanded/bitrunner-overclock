// DISTRICT 03: BYTE BLAST v2.0 — True Balatro × Block Blast Animated 8-Bit Reactor!
// Live 60fps 8-Column Crystal Reactor Canvas, Holographic Foil Multiplier Cards, Flaming Chips×Mult Scoreboard!

const District3 = (() => {
  let root = null;
  let cv = null, ctx = null, rafId = null;
  let rounds = [], roundIdx = 0;
  let bits = new Array(8).fill(0);
  let pillarHeights = new Array(8).fill(0);
  let crystalBursts = [];
  let flipsThisRound = 0, attemptsThisRound = 0;
  let score = 0, streak = 0, correctCount = 0, totalCount = 0;
  let activeMods = [];
  let keyHandler = null;
  let animatingScore = false;
  let liveChips = 180, liveMult = 1.0;

  const MOD_POOL = [
    { id: 'msb',   icon: '⚡', name: 'MSB Surge',       desc: '×1.5 Mult when 128-bit is ON!',            check: (b) => b[0] === 1, type: 'mult', val: 1.5 },
    { id: 'odd',   icon: '💎', name: 'Odd-Bit Spark',   desc: '×1.4 Mult when 1-bit is ON (odd byte)!',   check: (b) => b[7] === 1, type: 'mult', val: 1.4 },
    { id: 'even',  icon: '🌊', name: 'Even Flow',       desc: '×1.4 Mult when 1-bit is OFF (even byte)!', check: (b) => b[7] === 0, type: 'mult', val: 1.4 },
    { id: 'clean', icon: '🎯', name: 'Zero-Waste Snap', desc: '+240 Chips when solved cleanly!',          check: (_, f, t) => f <= t.reduce((a, x) => a + x, 0) + 1, type: 'chips', val: 240 },
    { id: 'nib',   icon: '👑', name: 'Dual Nibble',     desc: '+220 Chips when BOTH halves have a 1!',    check: (b) => (b[0]||b[1]||b[2]||b[3]) && (b[4]||b[5]||b[6]||b[7]), type: 'chips', val: 220 },
    { id: 'hot',   icon: '🔥', name: 'Streak Engine',   desc: '+0.3× Mult per active streak!',            check: () => true, type: 'streakMult', val: 0.3 },
  ];

  function buildRounds() {
    const pick = (lo, hi, used) => {
      for (let i = 0; i < 40; i++) {
        const v = lo + Math.floor(Math.random() * (hi - lo + 1));
        if (!used.has(v)) { used.add(v); return v; }
      }
      return lo + 3;
    };
    const used = new Set();
    return [
      { mode: 'd2b', val: pick(18, 45, used),   tier: 'Warm-Up Byte' },
      { mode: 'd2b', val: pick(48, 95, used),   tier: 'Mid Byte' },
      { mode: 'd2b', val: pick(96, 145, used),  tier: 'High Byte' },
      { mode: 'd2b', val: pick(132, 185, used), tier: 'Power Byte' },
      { mode: 'd2b', val: pick(165, 220, used), tier: 'Turbo Byte' },
      { mode: 'd2b', val: pick(195, 248, used), tier: 'Master Byte' },
      { mode: 'd2b', val: 255,                  tier: 'MAX BYTE (11111111)' },
      { mode: 'b2d', val: pick(20, 62, used),   tier: 'Decode: Starter' },
      { mode: 'b2d', val: pick(66, 126, used),  tier: 'Decode: Mid Byte' },
      { mode: 'b2d', val: pick(130, 178, used), tier: 'Decode: High Byte' },
      { mode: 'b2d', val: pick(182, 232, used), tier: 'Decode: Power Byte' },
      { mode: 'b2d', val: pick(210, 254, used), tier: 'Decode: Overclock' },
    ];
  }

  function start(container) {
    root = container;
    SoundFX.setMood('puzzle');
    rounds = buildRounds();
    roundIdx = 0; score = 0; streak = 0; correctCount = 0; totalCount = 0;
    activeMods = []; animatingScore = false;
    pillarHeights = new Array(8).fill(0); crystalBursts = [];

    keyHandler = (e) => {
      if (animatingScore || document.querySelector('.modal-backdrop.open')) return;
      const r = rounds[roundIdx];
      if (!r || r.mode !== 'd2b') return;
      if (['1','2','3','4','5','6','7','8'].includes(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        bits[idx] = bits[idx] ? 0 : 1;
        flipsThisRound++;
        SoundFX.bitFlip(bits[idx] === 1, 7 - idx);
        renderRound();
      } else if (e.key === 'Enter') submitD2B();
    };
    window.addEventListener('keydown', keyHandler);
    prepareRound();
  }

  function stop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (keyHandler) { window.removeEventListener('keydown', keyHandler); keyHandler = null; }
  }

  function updateMetrics() {
    UI.setMetrics([
      { label: 'Byte', val: `${Math.min(roundIdx + 1, rounds.length)}/${rounds.length}`, color: 'var(--cyan)' },
      { label: 'Foil Cards', val: `${activeMods.length}/3`, color: 'var(--gold)' },
      { label: 'Streak', val: `x${Math.max(1, streak)}`, color: 'var(--magenta)' },
      { label: 'Score', val: score.toLocaleString(), color: 'var(--lime)' },
    ]);
  }

  function prepareRound() {
    if (roundIdx >= rounds.length) {
      stop();
      App.finishDistrict('d3', score, totalCount > 0 ? correctCount / totalCount : 1);
      return;
    }
    bits = new Array(8).fill(0);
    flipsThisRound = 0; attemptsThisRound = 0;
    liveChips = 180; liveMult = +(1.0 + Math.min(2.0, streak * 0.25)).toFixed(2);
    updateMetrics();
    renderRound();
  }

  function renderFoilRack() {
    if (!activeMods.length) {
      return `<div style="font-size:11px;color:var(--text-dim);text-align:center">✨ Clear 3 bytes to draft your first glowing <strong>Holographic Foil Multiplier Card</strong>!</div>`;
    }
    return `<div class="foil-rack">${activeMods.map(m => `
      <div class="foil-card" id="foil-${m.id}" title="${m.desc}">
        <div style="font-size:20px;line-height:1">${m.icon}</div>
        <div style="font-size:11px;font-weight:900;color:var(--gold);margin-top:2px">${m.name}</div>
        <div style="font-size:9px;color:var(--text-dim)">${m.desc}</div>
      </div>
    `).join('')}</div>`;
  }

  function renderRound() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    const r = rounds[roundIdx];
    const pro = GameState.get().proMode;
    const dots = rounds.map((_, i) => `<span class="step-dot ${i < roundIdx ? 'done' : (i === roundIdx ? 'cur' : '')}"></span>`).join('');
    const displayBits = r.mode === 'd2b' ? bits : UI.valueToBits(r.val, 8);
    const curVal = UI.bitsToValue(bits);

    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:10px;flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="mod-chip" style="border-color:var(--magenta)">${r.mode === 'd2b' ? 'UNTIMED 8-BIT BUILDER' : '8-BIT DECODER'} • ${r.tier}</span>
            <div class="balatro-board" id="d3-bboard">
              <span class="b-chips" id="d3-chips">${liveChips}</span>
              <span class="b-eq">×</span>
              <span class="b-mult" id="d3-mult">${liveMult.toFixed(2)}</span>
            </div>
          </div>
          <div class="step-dots">${dots}</div>
        </div>

        ${renderFoilRack()}

        <!-- LIVE 60FPS BLOCK-BLAST 8-COLUMN CRYSTAL REACTOR CANVAS -->
        <canvas id="d3-reactor-cv" style="width:100%;height:145px;border-radius:14px;background:#040814;border:2px solid var(--border-subtle)"></canvas>

        ${r.mode === 'd2b' ? `
          <div id="d3-bit-host"></div>
          <div id="d3-diag" class="diag-bar">
            <span>${pro ? '🔥 PRO MODE ×2: Calculate mentally & detonate!' : `Reactor Charge: <strong style="color:var(--cyan)">${UI.formatBreakdown(bits)} = ${curVal}</strong> / Target <strong style="color:var(--gold)">${r.val}</strong>`}</span>
            <div style="display:flex;gap:7px">
              <button class="btn btn-sm" onclick="District3.clearBits()">Reset 0s</button>
              <button id="d3-submit-btn" class="btn btn-magenta">💥 DETONATE BYTE [Enter]</button>
            </div>
          </div>
        ` : `
          <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap">
            ${displayBits.map((b, i) => `
              <div class="bit-col compact${b ? ' on' : ''}" style="cursor:default">
                <div class="bit-weight${pro ? ' hidden-hint' : ''}">${pro ? '?' : Math.pow(2, 7 - i)}</div>
                <img src="${b ? window.ASSETS.switch_on : window.ASSETS.switch_off}" alt="" />
                <div class="bit-digit">${b}</div>
              </div>
            `).join('')}
          </div>
          <div style="display:flex;justify-content:center;align-items:center;gap:10px">
            <input id="d3-dec-in" class="cyber-input" type="number" min="0" max="255" placeholder="0–255" />
            <button id="d3-dec-btn" class="btn btn-primary" style="padding:11px 20px;font-size:15px">💥 DECODE BYTE</button>
          </div>
          <div id="d3-diag" class="diag-bar">
            <span>${pro ? '🔥 PRO MODE ×2: Place values hidden!' : 'Add the glowing 1 columns to decode this 8-bit crystal charge!'}</span>
          </div>
        `}
      </div>
    `;

    if (r.mode === 'd2b') {
      UI.renderBitBoard(document.getElementById('d3-bit-host'), {
        bits, showWeights: !pro, compact: true,
        onToggle: (idx) => {
          if (animatingScore) return;
          bits[idx] = bits[idx] ? 0 : 1;
          flipsThisRound++;
          renderRound();
        }
      });
      document.getElementById('d3-submit-btn').addEventListener('click', submitD2B);
    } else {
      const inp = document.getElementById('d3-dec-in');
      const go = () => submitB2D(displayBits);
      document.getElementById('d3-dec-btn').addEventListener('click', go);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      inp.focus();
    }

    // Start 60fps Block-Blast Reactor Canvas Loop!
    cv = document.getElementById('d3-reactor-cv');
    ctx = cv.getContext('2d');
    const colPalette = ['#ff2e93', '#ff6b35', '#ffd166', '#9cff00', '#00f0ff', '#38bdf8', '#a855f7', '#f472b6'];

    function drawReactor() {
      rafId = requestAnimationFrame(drawReactor);
      const W = cv.clientWidth || 720, H = cv.clientHeight || 145;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ctx.clearRect(0, 0, W, H);

      const curBits = r.mode === 'd2b' ? bits : displayBits;
      const leftPad = 155;
      const gridW = W - leftPad - 18;
      const colW = gridW / 8;

      // Left Target Readout Pod
      ctx.save();
      ctx.fillStyle = 'rgba(12, 20, 46, 0.94)';
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
      ctx.fillRect(12, 12, 130, H - 24);
      ctx.strokeRect(12, 12, 130, H - 24);
      ctx.fillStyle = '#94a9cf'; ctx.font = "800 10px 'Segoe UI', sans-serif"; ctx.textAlign = 'center';
      ctx.fillText(r.mode === 'd2b' ? 'TARGET DENARY' : 'BINARY BYTE', 77, 34);
      ctx.fillStyle = '#ffd166'; ctx.font = "900 38px ui-monospace, monospace";
      ctx.fillText(r.mode === 'd2b' ? String(r.val) : '???', 77, 82);
      if (r.mode === 'd2b' && !GameState.get().proMode) {
        const cur = UI.bitsToValue(bits);
        ctx.fillStyle = cur === r.val ? '#9cff00' : (cur > r.val ? '#ff7b3a' : '#00f0ff');
        ctx.font = "900 13px 'Segoe UI', sans-serif";
        ctx.fillText(`NOW: ${cur}`, 77, 118);
      }
      ctx.restore();

      // 8 Spring-Animated Block-Blast Power Columns!
      for (let i = 0; i < 8; i++) {
        const on = curBits[i] === 1;
        const targetH = on ? (0.35 + ((7 - i) / 7) * 0.60) : 0.06;
        pillarHeights[i] += (targetH - pillarHeights[i]) * 0.22;

        const x = leftPad + i * colW + 4;
        const bw = colW - 8;
        const maxH = H - 30;
        const ph = pillarHeights[i] * maxH;
        const y = H - 14 - ph;

        // Background crystal slots (4 stacked blocks per column)
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(x, 14, bw, maxH);

        // Glowing stacked neon power blocks!
        ctx.save();
        ctx.fillStyle = on ? colPalette[i] : 'rgba(100,120,160,0.22)';
        if (on) { ctx.shadowColor = colPalette[i]; ctx.shadowBlur = 14; }
        ctx.fillRect(x, y, bw, ph);
        // Gloss top highlight
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(x + 2, y + 2, bw - 4, 5);
        ctx.restore();

        // Column weight label
        ctx.fillStyle = on ? '#ffffff' : 'rgba(255,255,255,0.35)';
        ctx.font = '900 11px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(GameState.get().proMode ? '?' : String(Math.pow(2, 7 - i)), x + bw / 2, H - 3);
      }

      // Rainbow Crystal Row-Shatter Explosions!
      for (let i = crystalBursts.length - 1; i >= 0; i--) {
        const b = crystalBursts[i];
        b.x += b.vx; b.y += b.vy; b.vy += 0.25; b.life -= 0.03;
        if (b.life <= 0) { crystalBursts.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.c;
        ctx.fillRect(b.x, b.y, b.s, b.s);
        ctx.restore();
      }
    }
    drawReactor();
  }

  function triggerBoardShatter() {
    if (!cv) return;
    const cols = ['#00f0ff', '#ff2e93', '#ffd166', '#9cff00', '#c084fc'];
    for (let i = 0; i < 45; i++) {
      crystalBursts.push({
        x: 160 + Math.random() * ((cv.width || 700) - 180),
        y: 25 + Math.random() * 90,
        vx: (Math.random() - 0.5) * 9,
        vy: -2 - Math.random() * 6,
        s: 6 + Math.random() * 7,
        c: cols[i % cols.length],
        life: 1.0
      });
    }
  }

  function clearBits() {
    if (animatingScore) return;
    SoundFX.click(); bits = new Array(8).fill(0); renderRound();
  }

  function submitD2B() {
    if (animatingScore) return;
    const r = rounds[roundIdx];
    const cur = UI.bitsToValue(bits);
    attemptsThisRound++; totalCount++;
    const ok = cur === r.val;
    GameState.recordSkill('bit8', ok);
    if (ok) {
      correctCount++;
      if (attemptsThisRound === 1) streak++; else streak = 1;
      runBalatroCascade(bits, UI.valueToBits(r.val, 8));
    } else {
      streak = 0; SoundFX.softBump(); FX.shake(5);
      const diff = r.val - cur;
      const d = document.getElementById('d3-diag');
      d.className = 'diag-bar hint';
      d.querySelector('span').innerHTML = `💡 Reactor = <strong>${cur}</strong> (${UI.formatBreakdown(bits)}). Need <strong>${diff > 0 ? `+${diff} more` : `${Math.abs(diff)} less`}</strong>!`;
      updateMetrics();
    }
  }

  function submitB2D(targetBits) {
    if (animatingScore) return;
    const r = rounds[roundIdx];
    const inp = document.getElementById('d3-dec-in');
    const g = parseInt(inp.value, 10);
    if (isNaN(g)) { inp.focus(); return; }
    attemptsThisRound++; totalCount++;
    const ok = g === r.val;
    GameState.recordSkill('bit8', ok);
    if (ok) {
      correctCount++;
      if (attemptsThisRound === 1) streak++; else streak = 1;
      runBalatroCascade(targetBits, targetBits);
    } else {
      streak = 0; SoundFX.softBump(); FX.shake(5);
      const d = document.getElementById('d3-diag');
      d.className = 'diag-bar hint';
      const parts = [];
      for (let i = 0; i < 8; i++) if (targetBits[i]) parts.push(Math.pow(2, 7 - i));
      d.innerHTML = `<span>💡 ${g} is ${g < r.val ? 'too low' : 'too high'}! ${GameState.get().proMode ? 'Check each 1 switch!' : `Add: <strong>${parts.join(' + ')}</strong>`}</span>`;
      inp.select(); updateMetrics();
    }
  }

  function runBalatroCascade(solvedBits, targetBits) {
    animatingScore = true;
    triggerBoardShatter();
    const pro = GameState.get().proMode;
    let chips = 180;
    let mult = +(1.0 + Math.min(2.0, (streak - 1) * 0.25)).toFixed(2);
    const triggers = [];

    for (const m of activeMods) {
      if (m.check(solvedBits, flipsThisRound, targetBits)) triggers.push(m);
    }
    const chipsEl = document.getElementById('d3-chips');
    const multEl = document.getElementById('d3-mult');
    const boardEl = document.getElementById('d3-bboard');

    let step = 0;
    const next = () => {
      if (step < triggers.length) {
        const m = triggers[step];
        if (m.type === 'chips') chips += m.val;
        else if (m.type === 'mult') mult = +(mult * m.val).toFixed(2);
        else if (m.type === 'streakMult') mult = +(mult + streak * m.val).toFixed(2);
        SoundFX.multTick(step);
        const card = document.getElementById(`foil-${m.id}`);
        if (card) {
          card.classList.add('triggered');
          FX.burstEl(card, '#ffd166', 14);
          setTimeout(() => card.classList.remove('triggered'), 380);
        }
        if (chipsEl) chipsEl.textContent = chips;
        if (multEl) multEl.textContent = mult.toFixed(2);
        step++;
        setTimeout(next, GameState.get().reducedMotion ? 80 : 280);
      } else {
        if (pro) {
          mult = +(mult * 2.0).toFixed(2);
          SoundFX.multTick(step + 2);
          if (multEl) multEl.textContent = mult.toFixed(2);
        }
        const total = Math.round(chips * mult);
        score += total;
        SoundFX.success();
        FX.burstEl(boardEl, ['#00f0ff', '#ff2e93', '#ffd166'], 36);
        FX.popupEl(boardEl, `+${total.toLocaleString()}!`, '#9cff00', 28);
        FX.shake(6);
        updateMetrics();

        setTimeout(() => {
          animatingScore = false;
          roundIdx++;
          if ((roundIdx === 3 || roundIdx === 6 || roundIdx === 9) && activeMods.length < 3) showFoilDraft();
          else prepareRound();
        }, 720);
      }
    };
    next();
  }

  function showFoilDraft() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    const picks = MOD_POOL.filter(m => !activeMods.some(a => a.id === m.id)).sort(() => Math.random() - 0.5).slice(0, 3);
    SoundFX.rankUp();
    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;flex:1;text-align:center">
        <h2 style="margin:0;font-size:24px">Draft a Holographic Foil Multiplier Card</h2>
        <p style="margin:0;font-size:14px;color:var(--text-secondary)">Stack cards to multiply your score on every matching 8-bit solve.</p>
        <div class="choice-grid" style="max-width:720px;width:100%">
          ${picks.map(m => `
            <button class="foil-card" style="padding:18px;cursor:pointer" data-mod="${m.id}">
              <div style="font-size:36px;margin-bottom:6px">${m.icon}</div>
              <div style="font-size:16px;font-weight:900;color:var(--gold);margin-bottom:5px">${m.name}</div>
              <div style="font-size:12px;color:#dbeafe">${m.desc}</div>
            </button>
          `).join('')}
        </div>
      </div>
    `;
    root.querySelectorAll('[data-mod]').forEach(btn => {
      btn.addEventListener('click', () => {
        const mod = MOD_POOL.find(x => x.id === btn.dataset.mod);
        if (mod) activeMods.push(mod);
        SoundFX.success(); FX.burstEl(btn, '#ffd166', 28);
        prepareRound();
      });
    });
  }

  function onProModeChanged() { if (!animatingScore && rounds[roundIdx]) renderRound(); }

  return { start, stop, clearBits, onProModeChanged };
})();

App.registerDistrict('d3', District3);
