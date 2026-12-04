// LEVEL 3: 8-BIT BYTE BLAST — Guided Biggest-First Trick + Compact Glass-Tube Reactor + Bonus Power Cards
// Calibrated for 50-minute Year 7 pacing: 8 rounds (2 guided d2b, 3 solo d2b incl. 255, 3 Tap-to-Add b2d)!

const District3 = (() => {
  let root = null;
  let cv = null, ctx = null, rafId = null;
  let rounds = [], roundIdx = 0;
  let bits = new Array(8).fill(0);
  let pillarHeights = new Array(8).fill(0);
  let tubeBubbles = Array.from({ length: 8 }, () => []);
  let crystalBursts = [];
  let attemptsThisRound = 0;
  let score = 0, streak = 0, correctCount = 0, totalCount = 0;
  let activeMods = [];
  let keyHandler = null;
  let animatingScore = false;
  let liveChips = 180, liveMult = 1.0;

  // Kid-friendly Bonus Power Cards (zero Balatro/poker/GCSE jargon!)
  const MOD_POOL = [
    { id: 'msb',   icon: '⚡', name: 'Big 128 Boost',    desc: '×1.5 Combo when the 128 switch is ON',       check: (b) => b[0] === 1, type: 'mult', val: 1.5 },
    { id: 'odd',   icon: '💎', name: 'Odd Number Spark', desc: '×1.4 Combo when the 1 switch is ON (odd)',   check: (b) => b[7] === 1, type: 'mult', val: 1.4 },
    { id: 'even',  icon: '🌊', name: 'Even Number Flow', desc: '×1.4 Combo when the 1 switch is OFF (even)', check: (b) => b[7] === 0, type: 'mult', val: 1.4 },
    { id: 'clean', icon: '🎯', name: 'First-Try Bonus',  desc: '+240 Points when solved on your 1st try',    check: (_, att) => att === 1, type: 'chips', val: 240 },
    { id: 'nib',   icon: '👑', name: 'Both Halves',      desc: '+220 Points when both 4-bit halves have 1s', check: (b) => (b[0]||b[1]||b[2]||b[3]) && (b[4]||b[5]||b[6]||b[7]), type: 'chips', val: 220 },
    { id: 'hot',   icon: '🔥', name: 'Streak Engine',    desc: '+0.3× Combo for every streak in a row',      check: () => true, type: 'streakMult', val: 0.3 },
  ];

  // Pick sensible 2-4 lit-bit 8-bit numbers for Year 7 mental-maths fairness
  function pickFairDecode(minBits, maxBits, used) {
    for (let t = 0; t < 60; t++) {
      const v = 24 + Math.floor(Math.random() * 215);
      const ones = v.toString(2).split('1').length - 1;
      if (ones >= minBits && ones <= maxBits && !used.has(v)) { used.add(v); return v; }
    }
    return 146;
  }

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
      { mode: 'd2b', val: pick(20, 44, used),          tier: 'Guided Starter Byte' },
      { mode: 'd2b', val: pick(52, 92, used),          tier: 'Guided Mid Byte' },
      { mode: 'd2b', val: pick(98, 148, used),         tier: 'Solo Practice Byte' },
      { mode: 'd2b', val: pick(156, 218, used),        tier: 'Solo Power Byte' },
      { mode: 'd2b', val: 255,                         tier: 'MAX BYTE (1111 1111)' },
      { mode: 'b2d', val: pickFairDecode(2, 3, used),  tier: 'Decode: Starter Byte' },
      { mode: 'b2d', val: pickFairDecode(3, 4, used),  tier: 'Decode: Mid Byte' },
      { mode: 'b2d', val: pickFairDecode(3, 4, used),  tier: 'Decode: Finale Byte' },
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
        SoundFX.bitFlip(bits[idx] === 1, 7 - idx);
        renderRound(idx);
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
      { label: 'Power Cards', val: `${activeMods.length}/2`, color: 'var(--gold)' },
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
    attemptsThisRound = 0;
    liveChips = 180; liveMult = +(1.0 + Math.min(2.0, streak * 0.25)).toFixed(2);
    updateMetrics();
    renderRound();
  }

  function getGuidedStep(targetVal, curBits) {
    const curVal = UI.bitsToValue(curBits);
    const diff = targetVal - curVal;
    const targetBits = UI.valueToBits(targetVal, 8);
    if (diff === 0) {
      return { idx: -1, text: `Exact match (${targetVal})! Click <strong>Lock In Byte</strong> to score.` };
    }
    if (diff > 0) {
      for (let i = 0; i < 8; i++) {
        const w = Math.pow(2, 7 - i);
        if (curBits[i] === 0 && w <= diff) {
          return {
            idx: i,
            text: `<strong>Biggest-First Step:</strong> What is the biggest column that fits inside <strong>${diff}</strong>? Click <strong>${w}</strong>!`
          };
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      if (curBits[i] === 1 && targetBits[i] === 0) {
        const w = Math.pow(2, 7 - i);
        return {
          idx: i,
          text: `<strong>Too high by ${Math.abs(diff)}:</strong> Turn OFF the <strong>${w}</strong> switch to step back down.`
        };
      }
    }
    return { idx: -1, text: 'Work left-to-right from 128 and flip ON the biggest column that fits.' };
  }

  function renderPowerRack() {
    if (!activeMods.length) return '';
    return `
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
        ${activeMods.map(m => `
          <span class="mod-chip" id="foil-${m.id}" title="${m.desc}" style="border-color:var(--gold);padding:5px 10px">
            <span>${m.icon}</span>
            <strong style="color:var(--gold)">${m.name}</strong>
            <span style="color:var(--text-secondary)">(${m.desc})</span>
          </span>
        `).join('')}
      </div>
    `;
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

  function renderRound(focusIdx = -1) {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    const r = rounds[roundIdx];
    const pro = GameState.get().proMode;
    const dots = rounds.map((_, i) => `<span class="step-dot ${i < roundIdx ? 'done' : (i === roundIdx ? 'cur' : '')}"></span>`).join('');
    const displayBits = r.mode === 'd2b' ? bits : UI.valueToBits(r.val, 8);
    const curVal = UI.bitsToValue(bits);
    const diff = r.val - curVal;
    // Gradual Scaffold Fade: Guided Rounds 1–2 show live sum + TRY arrow; Solo Rounds 3–5 hide live sum until Lock In!
    const isGuidedRound = r.mode === 'd2b' && roundIdx < 2 && !pro;
    const guide = isGuidedRound ? getGuidedStep(r.val, bits) : { idx: -1, text: '' };

    const needClass = diff === 0 ? 'need-exact' : (diff < 0 ? 'need-over' : 'need-under');
    const needLabel = diff === 0 ? 'EXACT MATCH' : (diff > 0 ? `+${diff} more` : `Over by ${Math.abs(diff)}`);

    const learnCopy = r.mode === 'd2b'
      ? (isGuidedRound
          ? guide.text
          : `<strong>Solo Practice (Biggest-First Trick):</strong> Start from <strong>128</strong> on the left and turn ON the biggest column that fits inside <strong>${r.val}</strong>. Click <strong>Lock In Byte</strong> to check your maths!`)
      : `<strong>8-Bit Decode Rule:</strong> Add up only the columns switched <strong>ON (1)</strong> — ignore every 0. ${pro ? '' : 'Click any glowing 1 below to tick it into your Tap-to-Add tally!'}`;

    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;gap:9px;flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span class="mod-chip" style="border-color:var(--magenta)">${r.mode === 'd2b' ? 'BUILD 8-BIT BYTE' : 'DECODE 8-BIT BYTE'} &middot; ${r.tier}</span>
            <div class="balatro-board" id="d3-bboard" title="Base Points multiplied by your Combo">
              <span style="font-size:12px;color:var(--text-muted)">Points</span>
              <span class="b-chips" id="d3-chips">${liveChips}</span>
              <span class="b-eq">&times;</span>
              <span style="font-size:12px;color:var(--text-muted)">Combo</span>
              <span class="b-mult" id="d3-mult">${liveMult.toFixed(2)}</span>
            </div>
          </div>
          <div class="step-dots">${dots}</div>
        </div>

        <div class="learn-strip" style="border-color:${isGuidedRound ? 'rgba(255, 209, 102, 0.45)' : 'rgba(0, 232, 255, 0.28)'};background:${isGuidedRound ? 'rgba(255, 209, 102, 0.08)' : 'rgba(0, 232, 255, 0.06)'}">
          <span>${learnCopy}</span>
          ${isGuidedRound ? `<span class="mod-chip" style="border-color:var(--gold);color:var(--gold)">Guided ${roundIdx + 1} of 2</span>` : ''}
        </div>

        ${renderPowerRack()}

        <!-- COMPACT 116px GLASS-TUBE PLASMA REACTOR (FITS CLEANLY ON 1366x768 CHROMEBOOKS!) -->
        <canvas id="d3-reactor-cv" style="width:100%;height:116px;border-radius:14px;background:#040814;border:1.5px solid var(--border-subtle)"></canvas>

        ${r.mode === 'd2b' ? `
          ${isGuidedRound ? `
            <div class="math-hud">
              <div class="math-chip target"><div class="math-chip-lbl">Target Denary</div><div class="math-chip-val">${r.val}</div></div>
              <div class="math-chip current"><div class="math-chip-lbl">Your Switches</div><div class="math-chip-val">${curVal}</div></div>
              <div class="math-chip ${needClass}"><div class="math-chip-lbl">Still Needed</div><div class="math-chip-val">${needLabel}</div></div>
            </div>
          ` : ''}
          <div id="d3-bit-host"></div>
          <div id="d3-diag" class="diag-bar">
            <span>${isGuidedRound
              ? `Equation: <strong style="color:var(--cyan);font-family:var(--font-mono)">${UI.formatBreakdown(bits)} = ${curVal}</strong>`
              : (pro ? 'PRO 2× Mode: Place values hidden — calculate mentally and Lock In!' : `Your Binary: <strong style="color:var(--cyan);font-family:var(--font-mono)">${UI.formatNibbles(bits.join(''))}</strong> — add your lit columns mentally, then Lock In!`)}</span>
            <div style="display:flex;gap:8px">
              <button type="button" class="btn btn-sm" onclick="District3.clearBits()">Reset 0s</button>
              <button type="button" id="d3-submit-btn" class="btn ${isGuidedRound && diff === 0 ? 'btn-lime' : 'btn-magenta'}">Lock In Byte [Enter]</button>
            </div>
          </div>
        ` : `
          <div id="d3-decode-host"></div>
          <div style="display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap">
            <input id="d3-dec-in" class="cyber-input" type="number" min="0" max="255" placeholder="0–255" />
            <button type="button" id="d3-dec-btn" class="btn btn-primary" style="padding:11px 20px;font-size:15px">Check Answer [Enter]</button>
          </div>
          <div id="d3-diag" class="diag-bar">
            <span>${pro ? 'PRO 2× Mode: Place values hidden — sum the ON columns!' : 'Type the Denary total (0–255) of the glowing 1 switches above.'}</span>
          </div>
        `}
      </div>
    `;

    if (r.mode === 'd2b') {
      UI.renderBitBoard(document.getElementById('d3-bit-host'), {
        bits, showWeights: !pro, compact: true, nibbleGroups: true, guideIdx: guide.idx, focusIdx,
        onToggle: (idx) => {
          if (animatingScore) return;
          bits[idx] = bits[idx] ? 0 : 1;
          renderRound(idx);
        }
      });
      document.getElementById('d3-submit-btn').addEventListener('click', submitD2B);
    } else {
      UI.renderDecodeBoard(document.getElementById('d3-decode-host'), {
        bits: displayBits, showWeights: !pro, allowTally: !pro, nibbleGroups: true, compact: true
      });
      const inp = document.getElementById('d3-dec-in');
      const go = () => submitB2D(displayBits);
      document.getElementById('d3-dec-btn').addEventListener('click', go);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      inp.focus();
    }

    // Compact 60FPS Studio Glass-Tube Plasma Reactor Renderer
    cv = document.getElementById('d3-reactor-cv');
    ctx = cv.getContext('2d');
    const colPalette = ['#ff3b9a', '#ff7b3a', '#ffd166', '#a3f71b', '#00e8ff', '#38bdf8', '#c084fc', '#f472b6'];

    function drawReactor(now = 0) {
      rafId = requestAnimationFrame(drawReactor);
      const W = cv.clientWidth || 760, H = cv.clientHeight || 116;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ctx.clearRect(0, 0, W, H);
      const calm = GameState.get().reducedMotion;

      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#070e22');
      bgGrad.addColorStop(1, '#040814');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      const curBits = r.mode === 'd2b' ? bits : displayBits;
      const leftPad = 166;
      const gridW = W - leftPad - 16;
      const colW = gridW / 8;

      // Left Target Bezel Pod (no live charge giveaway in Solo Rounds 3-5!)
      ctx.save();
      rrect(ctx, 12, 10, 140, H - 20, 11);
      ctx.fillStyle = 'rgba(10, 18, 42, 0.96)';
      ctx.fill();
      ctx.strokeStyle = isGuidedRound && curVal === r.val ? '#a3f71b' : '#ffd166';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#9db2d9';
      ctx.font = '700 12px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.mode === 'd2b' ? 'TARGET BYTE' : 'DECODE BYTE', 82, 30);

      ctx.fillStyle = '#ffd166';
      ctx.font = '700 36px "JetBrains Mono", monospace';
      ctx.fillText(r.mode === 'd2b' ? String(r.val) : '???', 82, 74);

      ctx.fillStyle = isGuidedRound ? (curVal === r.val ? '#a3f71b' : '#00e8ff') : '#9db2d9';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(
        isGuidedRound ? `NOW: ${curVal}` : (r.mode === 'b2d' ? '8-BIT SIGNAL' : (pro ? 'PRO 2×' : 'SOLO ROUND')),
        82, 97
      );
      ctx.restore();

      const tubeTop = 14;
      const tubeBottom = H - 24;
      const tubeH = tubeBottom - tubeTop;

      for (let i = 0; i < 8; i++) {
        const on = curBits[i] === 1;
        const isGuideCol = guide.idx === i;
        const targetFill = on ? (0.38 + ((7 - i) / 7) * 0.56) : 0.06;
        pillarHeights[i] += (targetFill - pillarHeights[i]) * (calm ? 1 : 0.20);

        const cx = leftPad + i * colW + colW / 2;
        const tw = Math.min(44, Math.max(24, colW - 14));
        const tx = cx - tw / 2;
        const color = colPalette[i];

        ctx.save();
        rrect(ctx, tx, tubeTop, tw, tubeH, 7);
        ctx.fillStyle = 'rgba(13, 22, 46, 0.85)';
        ctx.fill();
        ctx.strokeStyle = isGuideCol
          ? `rgba(255, 209, 102, ${calm ? 0.95 : 0.65 + 0.35 * Math.sin(now * 0.008)})`
          : (on ? color : 'rgba(148, 179, 224, 0.24)');
        ctx.lineWidth = isGuideCol ? 2.5 : (on ? 1.8 : 1.2);
        ctx.stroke();

        ctx.save();
        rrect(ctx, tx + 2, tubeTop + 2, tw - 4, tubeH - 4, 5);
        ctx.clip();

        const ph = pillarHeights[i] * (tubeH - 6);
        const py = tubeBottom - 3 - ph;

        const fluidGrad = ctx.createLinearGradient(0, py, 0, tubeBottom);
        if (on) {
          fluidGrad.addColorStop(0, '#ffffff');
          fluidGrad.addColorStop(0.14, color);
          fluidGrad.addColorStop(1, color + '55');
        } else {
          fluidGrad.addColorStop(0, 'rgba(110, 134, 175, 0.25)');
          fluidGrad.addColorStop(1, 'rgba(40, 56, 90, 0.12)');
        }
        ctx.fillStyle = fluidGrad;
        if (on && !calm) { ctx.shadowColor = color; ctx.shadowBlur = 14; }
        ctx.fillRect(tx + 2, py, tw - 4, ph + 2);
        ctx.shadowBlur = 0;

        if (on && !calm) {
          if (Math.random() < 0.08 && tubeBubbles[i].length < 4) {
            tubeBubbles[i].push({
              x: tx + 6 + Math.random() * (tw - 12),
              y: tubeBottom - 5,
              r: 1.6 + Math.random() * 2.0,
              vy: 0.4 + Math.random() * 0.55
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

        const specGrad = ctx.createLinearGradient(tx + 4, 0, tx + 10, 0);
        specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
        specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = specGrad;
        ctx.fillRect(tx + 4, tubeTop + 3, 6, tubeH - 6);
        ctx.restore();

        ctx.fillStyle = '#1b2b4e';
        rrect(ctx, tx - 2, tubeTop - 3, tw + 4, 5, 2); ctx.fill();
        rrect(ctx, tx - 2, tubeBottom - 2, tw + 4, 5, 2); ctx.fill();

        ctx.fillStyle = isGuideCol ? '#ffd166' : (on ? '#ffffff' : 'rgba(183, 200, 230, 0.55)');
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(GameState.get().proMode ? '?' : String(Math.pow(2, 7 - i)), cx, H - 6);
        ctx.restore();
      }

      if (!calm) {
        for (let i = crystalBursts.length - 1; i >= 0; i--) {
          const b = crystalBursts[i];
          b.x += b.vx; b.y += b.vy; b.vy += 0.24; b.life -= 0.03;
          if (b.life <= 0) { crystalBursts.splice(i, 1); continue; }
          ctx.save();
          ctx.globalAlpha = b.life;
          ctx.fillStyle = b.c;
          ctx.fillRect(b.x, b.y, b.s, b.s);
          ctx.restore();
        }
      } else {
        crystalBursts.length = 0;
      }
    }
    drawReactor(0);
  }

  function triggerBoardShatter() {
    if (!cv || GameState.get().reducedMotion) return;
    const cols = ['#00e8ff', '#ff3b9a', '#ffd166', '#a3f71b', '#c084fc'];
    for (let i = 0; i < 36; i++) {
      crystalBursts.push({
        x: 170 + Math.random() * ((cv.width || 720) - 190),
        y: 18 + Math.random() * 70,
        vx: (Math.random() - 0.5) * 9,
        vy: -2 - Math.random() * 5,
        s: 5 + Math.random() * 5,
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
      const d = document.getElementById('d3-diag');
      if (d) {
        d.className = 'diag-bar good';
        d.querySelector('span').innerHTML = `<strong>Spot on!</strong> ${UI.formatBreakdown(bits)} = <strong>${r.val}</strong> (<code style="font-family:var(--font-mono)">${UI.formatNibbles(bits.join(''))}</code>)`;
      }
      runComboCascade(bits);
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
      runComboCascade(targetBits);
    } else {
      streak = 0; SoundFX.softBump(); FX.shake(5);
      const d = document.getElementById('d3-diag');
      d.className = 'diag-bar hint';
      const parts = [];
      for (let i = 0; i < 8; i++) if (targetBits[i]) parts.push(Math.pow(2, 7 - i));
      d.innerHTML = `<span>${g} is ${g < r.val ? 'too low' : 'too high'}. ${GameState.get().proMode ? 'Check each 1 switch carefully.' : `Add the glowing 1 columns: <strong>${parts.join(' + ')}</strong>`}</span>`;
      inp.select(); updateMetrics();
    }
  }

  function runComboCascade(solvedBits) {
    animatingScore = true;
    triggerBoardShatter();
    const pro = GameState.get().proMode;
    let chips = 180;
    let mult = +(1.0 + Math.min(2.0, (streak - 1) * 0.25)).toFixed(2);
    const triggers = activeMods.filter(m => m.check(solvedBits, attemptsThisRound));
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
          card.style.borderColor = '#ffffff';
          FX.burstEl(card, '#ffd166', 14);
        }
        if (chipsEl) chipsEl.textContent = chips;
        if (multEl) multEl.textContent = mult.toFixed(2);
        step++;
        setTimeout(next, GameState.get().reducedMotion ? 80 : 240);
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
        FX.shake(4);
        updateMetrics();

        setTimeout(() => {
          animatingScore = false;
          roundIdx++;
          if ((roundIdx === 3 || roundIdx === 6) && activeMods.length < 2) showPowerCardPick();
          else prepareRound();
        }, 680);
      }
    };
    next();
  }

  function showPowerCardPick() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    const picks = MOD_POOL.filter(m => !activeMods.some(a => a.id === m.id)).sort(() => Math.random() - 0.5).slice(0, 3);
    SoundFX.rankUp(false);
    root.innerHTML = `
      <div class="panel-card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;flex:1;text-align:center">
        <h2 style="margin:0;font-size:24px">Pick a Bonus Power Card!</h2>
        <p style="margin:0;font-size:14px;color:var(--text-secondary)">Choose 1 Power Card to boost your <strong>Points &times; Combo</strong> whenever your 8-bit answer matches its rule.</p>
        <div class="choice-grid" style="max-width:740px;width:100%">
          ${picks.map(m => `
            <button type="button" class="foil-card" style="padding:18px;cursor:pointer" data-mod="${m.id}">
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
