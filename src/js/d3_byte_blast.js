// LEVEL 3: BYTE BLAST — Guided 8-Bit Greedy Method + Studio Glass-Tube Reactor
// Teaches 8-bit conversions (0-255) both ways with a live Greedy Subtraction guide, glass plasma cylinders & Foil Multipliers!

const District3 = (() => {
  let root = null;
  let cv = null, ctx = null, rafId = null;
  let rounds = [], roundIdx = 0;
  let bits = new Array(8).fill(0);
  let pillarHeights = new Array(8).fill(0);
  let tubeBubbles = Array.from({ length: 8 }, () => []);
  let crystalBursts = [];
  let flipsThisRound = 0, attemptsThisRound = 0;
  let score = 0, streak = 0, correctCount = 0, totalCount = 0;
  let activeMods = [];
  let keyHandler = null;
  let animatingScore = false;
  let liveChips = 180, liveMult = 1.0;

  const MOD_POOL = [
    { id: 'msb',   icon: '⚡', name: 'MSB Surge',       desc: '×1.5 Mult when 128-bit is ON',          check: (b) => b[0] === 1, type: 'mult', val: 1.5 },
    { id: 'odd',   icon: '💎', name: 'Odd-Bit Spark',   desc: '×1.4 Mult when 1-bit is ON (odd)',      check: (b) => b[7] === 1, type: 'mult', val: 1.4 },
    { id: 'even',  icon: '🌊', name: 'Even Flow',       desc: '×1.4 Mult when 1-bit is OFF (even)',    check: (b) => b[7] === 0, type: 'mult', val: 1.4 },
    { id: 'clean', icon: '🎯', name: 'Zero-Waste Snap', desc: '+240 Chips for a clean solve',          check: (_, f, t) => f <= t.reduce((a, x) => a + x, 0) + 1, type: 'chips', val: 240 },
    { id: 'nib',   icon: '👑', name: 'Dual Nibble',     desc: '+220 Chips when both halves have a 1',  check: (b) => (b[0]||b[1]||b[2]||b[3]) && (b[4]||b[5]||b[6]||b[7]), type: 'chips', val: 220 },
    { id: 'hot',   icon: '🔥', name: 'Streak Engine',   desc: '+0.3× Mult per active streak',          check: () => true, type: 'streakMult', val: 0.3 },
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
      { mode: 'd2b', val: pick(20, 44, used),   tier: 'Guided Starter Byte' },
      { mode: 'd2b', val: pick(52, 92, used),   tier: 'Guided Mid Byte' },
      { mode: 'd2b', val: pick(98, 142, used),  tier: 'Solo High Byte' },
      { mode: 'd2b', val: pick(135, 184, used), tier: 'Solo Power Byte' },
      { mode: 'd2b', val: pick(168, 218, used), tier: 'Turbo Byte' },
      { mode: 'd2b', val: pick(198, 246, used), tier: 'Master Byte' },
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
    pillarHeights = new Array(8).fill(0);
    tubeBubbles = Array.from({ length: 8 }, () => []);
    crystalBursts = [];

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

  function getGuidedStep(targetVal, curBits) {
    const curVal = UI.bitsToValue(curBits);
    const diff = targetVal - curVal;
    const targetBits = UI.valueToBits(targetVal, 8);
    if (diff === 0) {
      return { idx: -1, text: `Exact match (${targetVal})! Click <strong>Detonate Byte</strong> to score.` };
    }
    if (diff > 0) {
      for (let i = 0; i < 8; i++) {
        const w = Math.pow(2, 7 - i);
        if (curBits[i] === 0 && w <= diff) {
          return {
            idx: i,
            text: `<strong>Guided Tip:</strong> What is the biggest column that fits inside <strong>${diff}</strong>? Click <strong>${w}</strong>!`
          };
        }
      }
    }
    // Over target or wrong bit on: point to highest extra bit to turn off
    for (let i = 0; i < 8; i++) {
      if (curBits[i] === 1 && targetBits[i] === 0) {
        const w = Math.pow(2, 7 - i);
        return {
          idx: i,
          text: `<strong>Too high by ${Math.abs(diff)}:</strong> Turn OFF the <strong>${w}</strong> switch to step back down.`
        };
      }
    }
    return { idx: -1, text: 'Work left-to-right from 128 and turn ON the biggest column that fits inside Still Needed.' };
  }

  function renderFoilRack() {
    if (!activeMods.length) {
      return `<div style="font-size:12px;color:var(--text-muted);text-align:center">Clear 3 bytes to draft your first <strong>Holographic Foil Multiplier Card</strong>.</div>`;
    }
    return `<div class="foil-rack">${activeMods.map(m => `
      <div class="foil-card" id="foil-${m.id}" title="${m.desc}">
        <div style="font-size:20px;line-height:1">${m.icon}</div>
        <div style="font-size:12px;font-weight:700;color:var(--gold);margin-top:2px">${m.name}</div>
        <div style="font-size:12px;color:var(--text-secondary)">${m.desc}</div>
      </div>
    `).join('')}</div>`;
  }

  function rrect(c, x, y, w, h, rad) {
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function renderRound() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    const r = rounds[roundIdx];
    const pro = GameState.get().proMode;
    const dots = rounds.map((_, i) => `<span class="step-dot ${i < roundIdx ? 'done' : (i === roundIdx ? 'cur' : '')}"></span>`).join('');
    const displayBits = r.mode === 'd2b' ? bits : UI.valueToBits(r.val, 8);
    const curVal = UI.bitsToValue(bits);
    const diff = r.val - curVal;
    const isGuidedRound = r.mode === 'd2b' && roundIdx < 2 && !pro;
    const guide = isGuidedRound ? getGuidedStep(r.val, bits) : { idx: -1, text: '' };

    const needClass = diff === 0 ? 'need-exact' : (diff < 0 ? 'need-over' : 'need-under');
    const needLabel = diff === 0 ? 'EXACT MATCH' : (diff > 0 ? `+${diff} more` : `Over by ${Math.abs(diff)}`);

    const learnCopy = r.mode === 'd2b'
      ? (isGuidedRound
          ? guide.text
          : `<strong>8-Bit Greedy Method:</strong> Start from <strong>128</strong> on the left and turn ON the biggest column that fits inside <strong>Still Needed</strong>.`)
      : `<strong>8-Bit Decode Rule:</strong> Add up only the columns switched <strong>ON (1)</strong> — ignore every column showing 0.`;

    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:10px;flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="mod-chip" style="border-color:var(--magenta)">${r.mode === 'd2b' ? 'BUILD 8-BIT BYTE' : 'DECODE 8-BIT BYTE'} &middot; ${r.tier}</span>
            <div class="balatro-board" id="d3-bboard">
              <span class="b-chips" id="d3-chips">${liveChips}</span>
              <span class="b-eq">&times;</span>
              <span class="b-mult" id="d3-mult">${liveMult.toFixed(2)}</span>
            </div>
          </div>
          <div class="step-dots">${dots}</div>
        </div>

        <div class="learn-strip" style="border-color:${isGuidedRound ? 'rgba(255, 209, 102, 0.45)' : 'rgba(0, 232, 255, 0.28)'};background:${isGuidedRound ? 'rgba(255, 209, 102, 0.08)' : 'rgba(0, 232, 255, 0.06)'}">
          <span>${learnCopy}</span>
          ${isGuidedRound ? `<span class="mod-chip" style="border-color:var(--gold);color:var(--gold)">Guided Round ${roundIdx + 1} of 2</span>` : ''}
        </div>

        ${renderFoilRack()}

        <!-- 60FPS STUDIO GLASS-TUBE 8-COLUMN REACTOR CANVAS -->
        <canvas id="d3-reactor-cv" style="width:100%;height:158px;border-radius:14px;background:#040814;border:1.5px solid var(--border-subtle)"></canvas>

        ${r.mode === 'd2b' ? `
          ${!pro ? `
            <div class="math-hud">
              <div class="math-chip target">
                <div class="math-chip-lbl">Target Denary</div>
                <div class="math-chip-val">${r.val}</div>
              </div>
              <div class="math-chip current">
                <div class="math-chip-lbl">Your Switches</div>
                <div class="math-chip-val">${curVal}</div>
              </div>
              <div class="math-chip ${needClass}">
                <div class="math-chip-lbl">Still Needed</div>
                <div class="math-chip-val">${needLabel}</div>
              </div>
            </div>
          ` : ''}
          <div id="d3-bit-host"></div>
          <div id="d3-diag" class="diag-bar">
            <span>${pro ? 'PRO MODE ×2: Place values hidden — calculate mentally and detonate!' : `Equation: <strong style="color:var(--cyan);font-family:var(--font-mono)">${UI.formatBreakdown(bits)} = ${curVal}</strong>`}</span>
            <div style="display:flex;gap:8px">
              <button class="btn btn-sm" onclick="District3.clearBits()">Reset 0s</button>
              <button id="d3-submit-btn" class="btn ${diff === 0 && !pro ? 'btn-lime' : 'btn-magenta'}">Detonate Byte [Enter]</button>
            </div>
          </div>
        ` : `
          <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap">
            ${displayBits.map((b, i) => `
              <div class="bit-col compact${b ? ' on' : ''}" style="cursor:default">
                <div class="bit-weight${pro ? ' hidden-hint' : ''}">${pro ? '?' : Math.pow(2, 7 - i)}</div>
                <img src="${b ? window.ASSETS.switch_on : window.ASSETS.switch_off}" alt="${b ? '1' : '0'}" />
                <div class="bit-digit">${b}</div>
              </div>
            `).join('')}
          </div>
          <div style="display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap">
            <input id="d3-dec-in" class="cyber-input" type="number" min="0" max="255" placeholder="0–255" />
            <button id="d3-dec-btn" class="btn btn-primary" style="padding:11px 20px;font-size:15px">Decode Byte [Enter]</button>
          </div>
          <div id="d3-diag" class="diag-bar">
            <span>${pro ? 'PRO MODE ×2: Place values hidden — sum the ON columns!' : 'Add the gold place values above every glowing 1 switch.'}</span>
          </div>
        `}
      </div>
    `;

    if (r.mode === 'd2b') {
      UI.renderBitBoard(document.getElementById('d3-bit-host'), {
        bits, showWeights: !pro, compact: true, guideIdx: guide.idx,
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

    // 60FPS Studio Glass-Tube Plasma Reactor Renderer
    cv = document.getElementById('d3-reactor-cv');
    ctx = cv.getContext('2d');
    const colPalette = ['#ff3b9a', '#ff7b3a', '#ffd166', '#a3f71b', '#00e8ff', '#38bdf8', '#c084fc', '#f472b6'];

    function drawReactor(now = 0) {
      rafId = requestAnimationFrame(drawReactor);
      const W = cv.clientWidth || 760, H = cv.clientHeight || 158;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ctx.clearRect(0, 0, W, H);

      // Subtle laboratory backdrop grid
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#070e22');
      bgGrad.addColorStop(1, '#040814');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(0, 232, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let gx = 160; gx < W; gx += 32) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
      }

      const curBits = r.mode === 'd2b' ? bits : displayBits;
      const leftPad = 166;
      const gridW = W - leftPad - 16;
      const colW = gridW / 8;

      // Left Target Readout Bezel Pod
      ctx.save();
      rrect(ctx, 12, 12, 140, H - 24, 12);
      ctx.fillStyle = 'rgba(10, 18, 42, 0.96)';
      ctx.fill();
      ctx.strokeStyle = r.mode === 'd2b' && curVal === r.val ? '#a3f71b' : '#ffd166';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#9db2d9';
      ctx.font = '700 12px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.mode === 'd2b' ? 'TARGET BYTE' : 'DECODE BYTE', 82, 34);

      ctx.fillStyle = '#ffd166';
      ctx.font = '700 40px "JetBrains Mono", monospace';
      ctx.fillText(r.mode === 'd2b' ? String(r.val) : '???', 82, 86);

      if (r.mode === 'd2b' && !GameState.get().proMode) {
        const cur = UI.bitsToValue(bits);
        const pct = Math.min(1, cur / Math.max(1, r.val));
        rrect(ctx, 26, 102, 112, 10, 5);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
        if (pct > 0) {
          rrect(ctx, 26, 102, Math.max(10, 112 * pct), 10, 5);
          ctx.fillStyle = cur === r.val ? '#a3f71b' : (cur > r.val ? '#ff7b3a' : '#00e8ff');
          ctx.fill();
        }
        ctx.fillStyle = cur === r.val ? '#a3f71b' : (cur > r.val ? '#ff7b3a' : '#00e8ff');
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.fillText(`CHARGE: ${cur}`, 82, 130);
      } else {
        ctx.fillStyle = '#7f95be';
        ctx.font = '600 12px "Space Grotesk", sans-serif';
        ctx.fillText(r.mode === 'b2d' ? '8-BIT SIGNAL' : 'PRO MODE', 82, 126);
      }
      ctx.restore();

      // 8 Glass-Encased Neon Plasma Cylinders
      const tubeTop = 20;
      const tubeBottom = H - 28;
      const tubeH = tubeBottom - tubeTop;
      const reduced = GameState.get().reducedMotion;

      for (let i = 0; i < 8; i++) {
        const on = curBits[i] === 1;
        const isGuideCol = guide.idx === i;
        const targetFill = on ? (0.36 + ((7 - i) / 7) * 0.58) : 0.05;
        pillarHeights[i] += (targetFill - pillarHeights[i]) * 0.20;

        const cx = leftPad + i * colW + colW / 2;
        const tw = Math.min(48, Math.max(24, colW - 14));
        const tx = cx - tw / 2;
        const color = colPalette[i];

        // Outer glass cylinder shell
        ctx.save();
        rrect(ctx, tx, tubeTop, tw, tubeH, 8);
        ctx.fillStyle = 'rgba(13, 22, 46, 0.85)';
        ctx.fill();
        ctx.strokeStyle = isGuideCol
          ? `rgba(255, 209, 102, ${0.65 + 0.35 * Math.sin(now * 0.008)})`
          : (on ? color : 'rgba(148, 179, 224, 0.24)');
        ctx.lineWidth = isGuideCol ? 2.5 : (on ? 1.8 : 1.2);
        ctx.stroke();

        // Clip inside glass tube for glowing plasma liquid + bubbles
        ctx.save();
        rrect(ctx, tx + 2, tubeTop + 2, tw - 4, tubeH - 4, 6);
        ctx.clip();

        const ph = pillarHeights[i] * (tubeH - 6);
        const py = tubeBottom - 3 - ph;

        // Plasma fluid vertical gradient
        const fluidGrad = ctx.createLinearGradient(0, py, 0, tubeBottom);
        if (on) {
          fluidGrad.addColorStop(0, '#ffffff');
          fluidGrad.addColorStop(0.12, color);
          fluidGrad.addColorStop(1, color + '55');
        } else {
          fluidGrad.addColorStop(0, 'rgba(110, 134, 175, 0.25)');
          fluidGrad.addColorStop(1, 'rgba(40, 56, 90, 0.12)');
        }
        ctx.fillStyle = fluidGrad;
        if (on) { ctx.shadowColor = color; ctx.shadowBlur = 16; }
        ctx.fillRect(tx + 2, py, tw - 4, ph + 2);
        ctx.shadowBlur = 0;

        // Rising plasma bubbles inside lit cylinders
        if (on && !reduced) {
          if (Math.random() < 0.09 && tubeBubbles[i].length < 5) {
            tubeBubbles[i].push({
              x: tx + 6 + Math.random() * (tw - 12),
              y: tubeBottom - 6,
              r: 1.8 + Math.random() * 2.2,
              vy: 0.45 + Math.random() * 0.65
            });
          }
          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          for (let bi = tubeBubbles[i].length - 1; bi >= 0; bi--) {
            const b = tubeBubbles[i][bi];
            b.y -= b.vy;
            if (b.y < py + 4) { tubeBubbles[i].splice(bi, 1); continue; }
            ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          tubeBubbles[i].length = 0;
        }

        // Graduation measurement ticks on right glass wall
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1;
        for (let t = 1; t <= 4; t++) {
          const ty = tubeTop + (tubeH / 5) * t;
          ctx.beginPath(); ctx.moveTo(tx + tw - 8, ty); ctx.lineTo(tx + tw - 3, ty); ctx.stroke();
        }

        // Specular vertical glass highlight streak
        const specGrad = ctx.createLinearGradient(tx + 4, 0, tx + 11, 0);
        specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
        specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = specGrad;
        ctx.fillRect(tx + 4, tubeTop + 4, 7, tubeH - 8);
        ctx.restore();

        // Metallic endcaps (top & bottom)
        ctx.fillStyle = '#1b2b4e';
        rrect(ctx, tx - 2, tubeTop - 4, tw + 4, 6, 3); ctx.fill();
        rrect(ctx, tx - 2, tubeBottom - 2, tw + 4, 6, 3); ctx.fill();

        // Place-value weight label underneath
        ctx.fillStyle = isGuideCol ? '#ffd166' : (on ? '#ffffff' : 'rgba(183, 200, 230, 0.52)');
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(GameState.get().proMode ? '?' : String(Math.pow(2, 7 - i)), cx, H - 7);
        ctx.restore();
      }

      // Celebratory Plasma Shards
      for (let i = crystalBursts.length - 1; i >= 0; i--) {
        const b = crystalBursts[i];
        b.x += b.vx; b.y += b.vy; b.vy += 0.24; b.life -= 0.028;
        if (b.life <= 0) { crystalBursts.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.c;
        ctx.fillRect(b.x, b.y, b.s, b.s);
        ctx.restore();
      }
    }
    drawReactor(0);
  }

  function triggerBoardShatter() {
    if (!cv) return;
    const cols = ['#00e8ff', '#ff3b9a', '#ffd166', '#a3f71b', '#c084fc'];
    for (let i = 0; i < 42; i++) {
      crystalBursts.push({
        x: 170 + Math.random() * ((cv.width || 720) - 190),
        y: 25 + Math.random() * 95,
        vx: (Math.random() - 0.5) * 9,
        vy: -2 - Math.random() * 6,
        s: 5 + Math.random() * 6,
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
      d.querySelector('span').innerHTML = `Your switches add up to <strong>${cur}</strong> (${UI.formatBreakdown(bits)}). You need <strong>${diff > 0 ? `+${diff} more` : `${Math.abs(diff)} less`}</strong>.`;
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
      d.innerHTML = `<span>${g} is ${g < r.val ? 'too low' : 'too high'}. ${GameState.get().proMode ? 'Check each 1 switch carefully.' : `Add the ON columns: <strong>${parts.join(' + ')}</strong>`}</span>`;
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
        FX.burstEl(boardEl, ['#00e8ff', '#ff3b9a', '#ffd166'], 36);
        FX.popupEl(boardEl, `+${total.toLocaleString()}!`, '#a3f71b', 28);
        FX.shake(5);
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
        <p style="margin:0;font-size:14px;color:var(--text-secondary)">Stack cards to boost your score every time an 8-bit solve matches their rule.</p>
        <div class="choice-grid" style="max-width:740px;width:100%">
          ${picks.map(m => `
            <button class="foil-card" style="padding:18px;cursor:pointer" data-mod="${m.id}">
              <div style="font-size:34px;margin-bottom:6px">${m.icon}</div>
              <div style="font-size:16px;font-weight:700;color:var(--gold);margin-bottom:5px">${m.name}</div>
              <div style="font-size:13px;color:var(--text-main)">${m.desc}</div>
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
