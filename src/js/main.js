// BITRUNNER 3D — Year 7 Calibrated UI Toolkit, Tap-to-Add Scratchpad, App Router & PIN-Gated Teacher Controls

const Icons = (() => {
  const PATHS = {
    volOn:   '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    volOff:  '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
    bolt:    '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    lock:    '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    wrench:  '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    check:   '<polyline points="20 6 9 17 4 12"/>',
    spark:   '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>',
    pause:   '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>',
    play:    '<polygon points="6 3 20 12 6 21 6 3"/>',
    star:    '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  };
  function svg(name, cls = 'ico') {
    return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name] || ''}</svg>`;
  }
  return { svg };
})();

const UI = (() => {
  function formatNibbles(binStr) {
    const s = String(binStr);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 4 === 0) out += ' ';
      out += s[i];
    }
    return out;
  }

  function renderBitBoard(container, opts) {
    const {
      bits, onToggle, showWeights = true, compact = false, nibbleGroups = false, guideIdx = -1, focusIdx = -1
    } = opts;
    const n = bits.length;
    const swOn = window.ASSETS.switch_on;
    const swOff = window.ASSETS.switch_off;

    container.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'bit-board';

    const nibbleColors = ['#ffd166', '#ff3b9a', '#c084fc', '#00e8ff'];
    for (let i = 0; i < n; i++) {
      const bitPos = n - 1 - i;
      const weight = Math.pow(2, bitPos);
      const isOn = bits[i] === 1;
      const isGuided = guideIdx === i;
      const col = document.createElement('button');
      col.type = 'button';
      const addGap = nibbleGroups && i < n - 1 && (bitPos % 4 === 0);
      col.className = `bit-col${isOn ? ' on' : ''}${isGuided ? ' guided' : ''}${compact || n > 8 ? ' compact' : ''}${addGap ? ' nibble-gap' : ''}`;
      col.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      col.setAttribute('aria-label', `${showWeights ? `Place value ${weight.toLocaleString()}` : `Bit ${i + 1}`}: ${isOn ? 'ON (1)' : 'OFF (0)'}`);
      if (nibbleGroups && !isOn && !isGuided) {
        const gIdx = Math.floor(bitPos / 4) % nibbleColors.length;
        col.style.borderColor = nibbleColors[gIdx] + '55';
      }
      col.innerHTML = `
        <div class="bit-weight${showWeights ? '' : ' hidden-hint'}">${showWeights ? weight.toLocaleString() : '?'}</div>
        <img src="${isOn ? swOn : swOff}" alt="" />
        <div class="bit-digit">${isOn ? '1' : '0'}</div>
        ${isGuided ? `<div class="bit-guide-tag">TRY</div>` : ''}
      `;
      col.addEventListener('click', () => {
        SoundFX.bitFlip(!isOn, bitPos);
        onToggle(i);
      });
      wrap.appendChild(col);
      if (focusIdx === i) requestAnimationFrame(() => col.focus());
    }
    container.appendChild(wrap);
  }

  // Accessible Tap-to-Add Scratchpad for Binary -> Denary decode rounds (hidden in Pro 2x Mode)
  function renderDecodeBoard(container, opts) {
    const { bits, showWeights = true, allowTally = true, nibbleGroups = true, compact = true } = opts;
    const n = bits.length;
    const tallied = new Array(n).fill(false);
    const swOn = window.ASSETS.switch_on;
    const swOff = window.ASSETS.switch_off;

    function draw() {
      container.innerHTML = '';
      const board = document.createElement('div');
      board.className = 'bit-board';
      const nibbleColors = ['#ffd166', '#ff3b9a', '#c084fc', '#00e8ff'];

      for (let i = 0; i < n; i++) {
        const bitPos = n - 1 - i;
        const weight = Math.pow(2, bitPos);
        const isOn = bits[i] === 1;
        const isTallied = tallied[i];
        const addGap = nibbleGroups && i < n - 1 && (bitPos % 4 === 0);

        const el = document.createElement(isOn && allowTally ? 'button' : 'div');
        if (el.tagName === 'BUTTON') {
          el.type = 'button';
          el.setAttribute('aria-pressed', isTallied ? 'true' : 'false');
          el.title = `Tap to ${isTallied ? 'remove' : 'add'} ${weight.toLocaleString()} in your running tally`;
        }
        el.className = `bit-col${isOn ? ' on' : ''}${isTallied ? ' tallied' : ''}${compact || n > 8 ? ' compact' : ''}${addGap ? ' nibble-gap' : ''}`;
        if (!(isOn && allowTally)) el.style.cursor = 'default';
        if (nibbleGroups && !isOn) {
          const gIdx = Math.floor(bitPos / 4) % nibbleColors.length;
          el.style.borderColor = nibbleColors[gIdx] + '44';
        }
        el.innerHTML = `
          <div class="bit-weight${showWeights ? '' : ' hidden-hint'}">${showWeights ? weight.toLocaleString() : '?'}</div>
          <img src="${isOn ? swOn : swOff}" alt="" />
          <div class="bit-digit">${isOn ? '1' : '0'}</div>
          ${isOn && allowTally ? `<div class="bit-key" style="color:${isTallied ? 'var(--lime)' : 'var(--text-muted)'}">${isTallied ? '✓ added' : 'tap +'}</div>` : ''}
        `;
        if (isOn && allowTally) {
          el.addEventListener('click', () => {
            tallied[i] = !tallied[i];
            SoundFX.click();
            draw();
          });
        }
        board.appendChild(el);
      }
      container.appendChild(board);

      if (allowTally) {
        const parts = [];
        let sum = 0;
        for (let i = 0; i < n; i++) {
          if (bits[i] && tallied[i]) {
            const w = Math.pow(2, n - 1 - i);
            parts.push(w.toLocaleString());
            sum += w;
          }
        }
        const totalOnes = bits.filter(Boolean).length;
        const tappedOnes = tallied.filter(Boolean).length;
        const bar = document.createElement('div');
        bar.style.cssText = 'display:flex;justify-content:center;margin-top:8px';
        bar.innerHTML = `
          <div class="tap-tally">
            <span>Tap-to-Add Helper:</span>
            ${parts.length
              ? `<strong style="color:var(--lime);font-family:var(--font-mono)">${parts.join(' + ')} = ${sum.toLocaleString()}</strong> <span style="color:var(--text-muted)">(${tappedOnes}/${totalOnes} glowing 1s ticked)</span>`
              : `<span>Click any glowing <strong>1</strong> column above to keep a running total, or type straight in!</span>`}
          </div>
        `;
        container.appendChild(bar);
      }
    }
    draw();
  }

  function bitsToValue(bits) {
    let val = 0;
    for (let i = 0; i < bits.length; i++) val = (val * 2) + (bits[i] ? 1 : 0);
    return val;
  }

  function valueToBits(val, len) {
    const out = [];
    for (let i = len - 1; i >= 0; i--) out.push((val >> i) & 1);
    return out;
  }

  function formatBreakdown(bits) {
    const n = bits.length;
    const parts = [];
    for (let i = 0; i < n; i++) if (bits[i]) parts.push(Math.pow(2, n - 1 - i).toLocaleString());
    return parts.length ? parts.join(' + ') : '0';
  }

  function setMetrics(items) {
    const host = document.getElementById('game-metrics');
    if (!host) return;
    host.innerHTML = items.map(it => `
      <div class="metric-box">
        <div class="metric-label">${it.label}</div>
        <div class="metric-val" style="color:${it.color || 'var(--cyan)'}">${it.val}</div>
      </div>
    `).join('');
  }

  return { formatNibbles, renderBitBoard, renderDecodeBoard, bitsToValue, valueToBits, formatBreakdown, setMetrics };
})();


const App = (() => {
  let activeDistrictModule = null;
  let activeDistrictId = null;
  let resetArmed = false;
  let shardBannerRaf = null;
  let shardBannerRemain = 0;
  let shardBannerLastTs = 0;
  let shardBannerPaused = false;
  const SHARD_BANNER_MS = 7200;
  const DISTRICT_REGISTRY = {};
  const TEACHER_PIN = '256';

  function registerDistrict(id, mod) { DISTRICT_REGISTRY[id] = mod; }

  function init() {
    if (window.self !== window.top) {
      document.documentElement.classList.add('in-embed');
      document.body.classList.add('in-embed');
    }
    FX.init();
    if (window.GLBStore) window.GLBStore.preloadAll();
    HubWorld.init();

    document.getElementById('shard-banner-img').src = window.ASSETS.shard;
    document.getElementById('onboard-bot-img').src = window.ASSETS.bot_cyan;

    // Pause the Fact Shard slide-in auto-dismiss while hovering over it
    const sb = document.getElementById('shard-banner');
    if (sb) {
      sb.addEventListener('mouseenter', () => { shardBannerPaused = true; });
      sb.addEventListener('mouseleave', () => { shardBannerPaused = false; });
    }

    const st = GameState.get();
    if (st.reducedMotion) document.body.classList.add('reduced-motion');
    refreshTopBar();
    HubWorld.show();

    window.addEventListener('keydown', (e) => {
      if (e.shiftKey && e.key.toLowerCase() === 't' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
        openTeacherModal();
      }
      if (e.key === 'Escape') {
        const openModal = document.querySelector('.modal-backdrop.open');
        if (openModal && openModal.id !== 'modal-onboard') closeModals();
      }
    });

    if (!st.onboarded) openOnboard();
  }

  function refreshTopBar() {
    const st = GameState.get();
    const rk = GameState.getRank();
    document.getElementById('hud-rank-img').src = window.ASSETS[rk.emblem];
    document.getElementById('hud-rank-name').textContent = `${rk.code}: ${rk.name}`;
    document.getElementById('hud-rank-name').style.color = rk.color;
    document.getElementById('hud-xp-text').textContent = `${st.xp.toLocaleString()} XP`;
    document.getElementById('hud-xp-fill').style.width = `${Math.round(rk.progress * 100)}%`;
    document.getElementById('hud-credits').textContent = st.credits.toLocaleString();
    document.getElementById('hud-bot-img').src = window.ASSETS[st.skin];
    document.getElementById('hud-callsign').textContent = st.callsign;
    document.getElementById('hub-shard-count').textContent = `${st.collectedShards.length}/12`;

    const proBtn = document.getElementById('btn-pro-toggle');
    if (st.proMode) {
      proBtn.innerHTML = `${Icons.svg('bolt')} PRO 2&times;`;
      proBtn.className = 'btn btn-sm btn-pro-on';
    } else {
      proBtn.innerHTML = `${Icons.svg('bolt')} Hints: ON`;
      proBtn.className = 'btn btn-sm';
    }
    document.getElementById('btn-music').style.opacity = SoundFX.isMusicOn() ? '1' : '0.45';
    document.getElementById('btn-mute').innerHTML = Icons.svg(SoundFX.isMuted() ? 'volOff' : 'volOn');

    const calmBtn = document.getElementById('btn-motion');
    if (calmBtn) {
      calmBtn.className = `btn btn-sm${st.reducedMotion ? ' btn-lime' : ''}`;
      calmBtn.textContent = st.reducedMotion ? 'Calm: ON' : 'Calm';
    }
    syncTeacherPresetLabels();
  }

  function toggleProMode() {
    SoundFX.unlock(); SoundFX.click();
    const st = GameState.get();
    st.proMode = !st.proMode;
    GameState.save();
    refreshTopBar();
    FX.toast(
      st.proMode ? 'Pro 2× Mode Active' : 'Hints Restored',
      st.proMode ? 'Place-value hints hidden for 2× Score and S+ Medals across all levels!' : 'Place-value column headers and guides are visible again.',
      st.proMode ? '#ff3b9a' : '#00e8ff'
    );
    if (activeDistrictModule && typeof activeDistrictModule.onProModeChanged === 'function') {
      activeDistrictModule.onProModeChanged(st.proMode);
    }
  }

  function toggleMusic() {
    SoundFX.unlock();
    SoundFX.setMusic(!SoundFX.isMusicOn());
    refreshTopBar();
    FX.toast(SoundFX.isMusicOn() ? 'Background Music On' : 'Background Music Off', SoundFX.isMusicOn() ? '' : 'Sound effects and voice remain active.', '#00e8ff');
  }

  function toggleMute() {
    SoundFX.unlock();
    SoundFX.setMuted(!SoundFX.isMuted());
    refreshTopBar();
  }

  function toggleMotion() {
    const st = GameState.get();
    st.reducedMotion = !st.reducedMotion;
    GameState.save();
    document.body.classList.toggle('reduced-motion', st.reducedMotion);
    refreshTopBar();
    FX.toast(
      st.reducedMotion ? 'Calm Mode Active' : 'Standard Visuals Restored',
      st.reducedMotion ? 'Softer glare, zero screen shake, and gentler motion.' : 'Full arcade motion and visual bursts enabled.',
      st.reducedMotion ? '#a3f71b' : '#00e8ff'
    );
  }

  function toggleUntimedPace() {
    const st = GameState.get();
    st.untimedMode = !st.untimedMode;
    GameState.save();
    refreshTopBar();
    FX.toast(
      st.untimedMode ? 'Untimed Pace ON' : 'Timed Pace Restored',
      st.untimedMode ? 'Gates and packets wait patiently until you fire in Levels 2 and 4.' : 'Standard arcade movement restored in Levels 2 and 4.',
      st.untimedMode ? '#a3f71b' : '#00e8ff'
    );
    if (activeDistrictModule && typeof activeDistrictModule.onProModeChanged === 'function') {
      activeDistrictModule.onProModeChanged(st.proMode);
    }
  }

  // ==================== ONBOARDING ====================
  function openOnboard() {
    const selP = document.getElementById('sel-prefix');
    const selN = document.getElementById('sel-noun');
    selP.innerHTML = GameState.CALLSIGN_PREFIXES.map(w => `<option value="${w}">${w}</option>`).join('');
    selN.innerHTML = GameState.CALLSIGN_NOUNS.map(w => `<option value="${w}">${w}</option>`).join('');
    randomizeCallsign(true);
    document.getElementById('onboard-firstname').value = GameState.get().firstName || '';
    document.getElementById('modal-onboard').classList.add('open');
  }

  function randomizeCallsign(silent = false) {
    if (!silent) { SoundFX.unlock(); SoundFX.click(); }
    const p = GameState.CALLSIGN_PREFIXES[Math.floor(Math.random() * GameState.CALLSIGN_PREFIXES.length)];
    const n = GameState.CALLSIGN_NOUNS[Math.floor(Math.random() * GameState.CALLSIGN_NOUNS.length)];
    document.getElementById('sel-prefix').value = p;
    document.getElementById('sel-noun').value = n;
  }

  function onSelectCallsign() { SoundFX.unlock(); SoundFX.click(); }

  function finishOnboard(startLevel1 = true) {
    SoundFX.unlock(); SoundFX.success();
    const st = GameState.get();
    st.callsign = document.getElementById('sel-prefix').value + document.getElementById('sel-noun').value;
    st.firstName = (document.getElementById('onboard-firstname').value || '').trim().slice(0, 18);
    st.onboarded = true;
    st.startTime = Date.now();
    GameState.save();
    closeModals();
    refreshTopBar();
    FX.confetti(40);
    if (startLevel1) {
      launchDistrict('d1');
    } else {
      HubWorld.show();
      setTimeout(() => SoundFX.playVoice('welcome'), 220);
      FX.toast(`Welcome, ${st.callsign}`, 'Click Level 1 on the 3D map or hit Play Level 1 to begin.', '#00e8ff');
    }
  }

  // ==================== NAVIGATION ====================
  function goHub() {
    SoundFX.stopVoice();
    if (activeDistrictModule && typeof activeDistrictModule.stop === 'function') activeDistrictModule.stop();
    activeDistrictModule = null;
    activeDistrictId = null;
    closeModals();
    document.getElementById('screen-game').classList.remove('active');
    document.getElementById('screen-hub').classList.add('active');
    refreshTopBar();
    HubWorld.show();
  }

  function launchDistrict(id, skipBriefing = false) {
    SoundFX.unlock(); SoundFX.click();
    if (!GameState.isDistrictUnlocked(id)) {
      SoundFX.softBump();
      FX.toast('Level Locked', 'Complete the previous level to unlock this one.', '#ffd166');
      return;
    }
    const mod = DISTRICT_REGISTRY[id];
    const info = GameState.DISTRICTS.find(d => d.id === id);
    if (!mod || !info) return;

    if (activeDistrictModule && typeof activeDistrictModule.stop === 'function') activeDistrictModule.stop();
    hideShardBanner();
    HubWorld.hide();
    closeModals();
    document.getElementById('screen-hub').classList.remove('active');
    document.getElementById('screen-game').classList.add('active');

    document.getElementById('game-head-img').src = window.ASSETS[info.asset];
    document.getElementById('game-head-title').textContent = `Level ${info.num}: ${info.name}`;
    document.getElementById('game-head-sub').textContent = info.subtitle;

    const body = document.getElementById('game-body');
    body.innerHTML = '';
    activeDistrictId = id;

    if (!skipBriefing && info.steps) {
      activeDistrictModule = null;
      UI.setMetrics([{ label: 'Level', val: `${info.num} / 6`, color: info.color }]);
      body.innerHTML = `
        <div class="level-briefing">
          <img src="${window.ASSETS[info.asset]}" style="width:92px;height:92px;object-fit:contain" alt="${info.name}" />
          <div>
            <h1 style="margin:0 0 6px;font-size:26px">Level ${info.num}: ${info.name}</h1>
            <p style="margin:0;font-size:15px;color:var(--text-secondary)">${info.desc}</p>
          </div>
          <div class="brief-steps">
            ${info.steps.map((stepTxt, idx) => `
              <div class="brief-step">
                <span class="brief-num">${idx + 1}</span>
                <span>${stepTxt}</span>
              </div>
            `).join('')}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;width:100%">
            <button type="button" class="btn" onclick="App.goHub()">Back to 3D Map</button>
            <button type="button" class="btn btn-primary" style="padding:12px 28px;font-size:16px" onclick="App.beginDistrictNow('${id}')">
              ${Icons.svg('play')} Start Level ${info.num}
            </button>
          </div>
        </div>
      `;
      setTimeout(() => SoundFX.playVoice(`${id}_intro`), 160);
      return;
    }

    beginDistrictNow(id);
  }

  function beginDistrictNow(id) {
    SoundFX.unlock(); SoundFX.click();
    const mod = DISTRICT_REGISTRY[id];
    if (!mod) return;
    const body = document.getElementById('game-body');
    body.innerHTML = '';
    activeDistrictId = id;
    activeDistrictModule = mod;
    mod.start(body);
  }

  function finishDistrict(districtId, score, accuracy, extraStatsHtml = '') {
    const st = GameState.get();
    const res = GameState.completeDistrict(districtId, score, accuracy, st.proMode);
    refreshTopBar();
    SoundFX.rankUp(false);
    setTimeout(() => {
      if (districtId === 'd6') SoundFX.playVoice('gigacore_win');
      else if (res.rankedUp) SoundFX.playVoice('rank_up');
      else SoundFX.playVoice('district_clear');
    }, 260);
    FX.confetti(85);

    const info = GameState.DISTRICTS.find(d => d.id === districtId);
    const pct = Math.round(accuracy * 100);
    const nextBtn = res.unlockedNext
      ? `<button type="button" class="btn btn-primary" onclick="App.goHubWithUnlock('${districtId}','${res.unlockedNext.id}')">${Icons.svg('play')} Unlock Level ${res.unlockedNext.num} in 3D</button>`
      : (districtId === 'd6'
        ? `<button type="button" class="btn btn-gold" onclick="App.openDossier()">Open My Final Report</button>`
        : `<button type="button" class="btn btn-primary" onclick="App.goHub()">Return to 3D Map</button>`);

    document.getElementById('complete-content').innerHTML = `
      <div style="text-align:center">
        <img src="${window.ASSETS[info.asset]}" style="width:84px;height:84px;object-fit:contain" alt="${info.name}" />
        <h2 style="margin:6px 0 14px;font-size:24px">Level ${info.num} Complete!</h2>
        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-bottom:14px">
          <div class="metric-box" style="min-width:104px"><div class="metric-label">Grade</div><div class="metric-val" style="font-size:26px;color:${res.grade === 'S+' ? 'var(--magenta)' : 'var(--gold)'}">${res.grade}</div></div>
          <div class="metric-box" style="min-width:104px"><div class="metric-label">Score</div><div class="metric-val" style="font-size:24px">${Math.round(score).toLocaleString()}</div></div>
          <div class="metric-box" style="min-width:104px"><div class="metric-label">Accuracy</div><div class="metric-val" style="font-size:24px;color:var(--lime)">${pct}%</div></div>
        </div>
        <div class="modal-band" style="margin-bottom:16px;text-align:left;font-size:14px">
          <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>XP Earned</span><strong style="color:var(--cyan);font-family:var(--font-mono)">+${res.xpBonus} XP</strong></div>
          <div style="display:flex;justify-content:space-between"><span>Byte Credits</span><strong style="color:var(--gold);font-family:var(--font-mono)">+${res.creditBonus} CR</strong></div>
          ${res.rankedUp ? `<div style="margin-top:10px;padding:8px 10px;border-radius:9px;background:rgba(255,209,102,0.16);color:#ffd166;font-weight:700;text-align:center">Rank Up: ${res.rank.code} &mdash; ${res.rank.name}</div>` : ''}
          ${res.unlockedNext ? `<div style="margin-top:10px;padding:8px 10px;border-radius:9px;background:rgba(0,232,255,0.14);color:var(--cyan);font-weight:700;text-align:center">Unlocked Level ${res.unlockedNext.num}: ${res.unlockedNext.name}</div>` : ''}
          ${extraStatsHtml}
        </div>
        <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn" onclick="App.goHub()">3D Map</button>
          <button type="button" class="btn" onclick="App.launchDistrict('${districtId}')">Replay</button>
          ${nextBtn}
        </div>
      </div>
    `;
    document.getElementById('modal-complete').classList.add('open');
  }

  // ==================== NPC DIALOGUE & SIDE QUESTS ====================
  function openNPC(npcId) {
    SoundFX.unlock(); SoundFX.click();
    closeModals();
    const npc = GameState.NPCS.find(n => n.id === npcId);
    if (!npc) return;
    const st = GameState.get();
    const done = npc.checkDone(st);
    const claimed = st.claimedQuests.includes(npc.id);

    document.getElementById('npc-modal-body').innerHTML = `
      <div class="modal-head">
        <div>
          <h2 class="modal-title" style="color:${npc.color}">${npc.name}</h2>
          <div style="font-size:13px;color:var(--text-muted)">${npc.role}</div>
        </div>
        <button type="button" class="btn btn-sm" onclick="App.closeModals()">Close</button>
      </div>
      <p style="font-size:15px;line-height:1.55;color:var(--text-main);margin:0 0 16px">&ldquo;${npc.greeting}&rdquo;</p>
      <div class="modal-band" style="border-color:${done ? 'var(--lime)' : npc.color};margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px">
          <strong style="color:var(--gold);font-size:14px">${Icons.svg('star')} Side Quest: ${npc.questTitle}</strong>
          <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--cyan)">+${npc.rewardXP} XP &middot; +${npc.rewardCR} CR</span>
        </div>
        <div style="font-size:14px;color:var(--text-secondary);margin-bottom:6px">${npc.questDesc}</div>
        <div style="font-size:13px;font-weight:700;color:${done ? 'var(--lime)' : 'var(--gold)'}">Progress: ${npc.progressText(st)}</div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;align-items:center">
        ${claimed
          ? `<span class="mod-chip" style="border-color:var(--lime);color:var(--lime)">${Icons.svg('check')} Quest Completed</span>`
          : done
            ? `<button type="button" class="btn btn-lime" onclick="App.claimNPCQuest('${npc.id}')">Claim Quest Reward</button>`
            : ''
        }
        <button type="button" class="btn btn-primary" onclick="App.closeModals()">Got it</button>
      </div>
    `;
    document.getElementById('modal-npc').classList.add('open');
  }

  function claimNPCQuest(npcId) {
    const res = GameState.claimQuest(npcId);
    if (!res) return;
    SoundFX.rankUp(); FX.confetti(55); refreshTopBar();
    FX.toast(`Quest Complete: ${res.npc.questTitle}`, `+${res.npc.rewardXP} XP and +${res.npc.rewardCR} Byte Credits earned.`, '#a3f71b');
    openNPC(npcId);
  }

  // ==================== BINARY PLACE-VALUE GUIDE (BOTH DIRECTIONS!) ====================
  function openGuide() {
    SoundFX.unlock(); SoundFX.click();
    closeModals();
    const pro = GameState.get().proMode;
    const body = document.getElementById('guide-modal-body');
    if (pro) {
      body.innerHTML = `
        <div class="diag-bar hint">
          <span><strong>Pro 2&times; Mode is active.</strong> The place-value guide is hidden while you earn double score. Switch back to <strong>Hints: ON</strong> in the top bar anytime to review it.</span>
        </div>
      `;
    } else {
      body.innerHTML = `
        <p style="font-size:14px;color:var(--text-secondary);margin:0 0 10px">
          Binary is <strong>base-2</strong> using only <strong>0 (OFF)</strong> and <strong>1 (ON)</strong>. Each column <strong>doubles</strong> from right to left:
        </p>
        <div style="display:grid;grid-template-columns:repeat(8,1fr);gap:6px;text-align:center;font-family:var(--font-mono);font-weight:700;margin-bottom:12px">
          ${[128,64,32,16,8,4,2,1].map(w => `
            <div style="padding:8px 2px;border-radius:10px;background:rgba(0,232,255,0.10);border:1.5px solid var(--cyan)">
              <div style="color:var(--gold);font-size:15px">${w}</div>
            </div>
          `).join('')}
        </div>
        <div class="modal-band" style="font-size:14px;line-height:1.55;margin-bottom:10px">
          <div style="color:var(--lime);font-weight:700;margin-bottom:4px">1. Denary &rarr; Binary (Biggest-First Trick): Convert 42</div>
          <div>&bull; Does 128 or 64 fit in 42? No (0, 0).</div>
          <div>&bull; Does <strong>32</strong> fit? Yes (<strong>1</strong>). Left over: 42 &minus; 32 = 10.</div>
          <div>&bull; Does 16 fit in 10? No (0). Does <strong>8</strong> fit? Yes (<strong>1</strong>). Left over: 10 &minus; 8 = 2.</div>
          <div>&bull; Does 4 fit? No (0). Does <strong>2</strong> fit? Yes (<strong>1</strong>). Left over: 0 &rarr; 1 is 0.</div>
          <div style="margin-top:6px;color:var(--cyan);font-family:var(--font-mono);font-weight:700">Answer: 0010 1010 (32 + 8 + 2 = 42)</div>
        </div>
        <div class="modal-band" style="font-size:14px;line-height:1.55;margin-bottom:10px">
          <div style="color:var(--gold);font-weight:700;margin-bottom:4px">2. Binary &rarr; Denary (Add the 1s): Convert 0101 0011</div>
          <div>&bull; Look at every column with a <strong>1</strong>: that's <strong>64</strong>, <strong>16</strong>, <strong>2</strong>, and <strong>1</strong>.</div>
          <div>&bull; Ignore all the 0s and add them up: 64 + 16 = 80, then + 2 + 1 = <strong>83</strong>!</div>
        </div>
        <p style="font-size:13px;color:var(--text-muted);margin:0">
          <strong>Larger Binary (10–16 Bit):</strong> Keep doubling left &mdash; <code style="font-family:var(--font-mono);color:var(--text-main)">256, 512, 1024, 2048, 4096, 8192, 16384, 32768</code>.
        </p>
      `;
    }
    document.getElementById('modal-guide').classList.add('open');
  }

  // ==================== BOT WORKSHOP ====================
  function openWorkshop() {
    SoundFX.unlock(); SoundFX.click();
    closeModals();
    renderWorkshop();
    document.getElementById('modal-workshop').classList.add('open');
  }

  function renderWorkshop() {
    const st = GameState.get();
    document.getElementById('shop-credits').textContent = st.credits.toLocaleString();
    document.getElementById('shop-skins-grid').innerHTML = GameState.BOT_SKINS.map(sk => {
      const owned = st.unlockedSkins.includes(sk.id);
      const eq = st.skin === sk.id;
      return `
        <div class="shop-card${eq ? ' equipped' : ''}">
          <img src="${window.ASSETS[sk.id]}" alt="${sk.name}" />
          <div style="font-weight:700;font-size:14px;color:${sk.accent}">${sk.name}</div>
          <div style="font-size:12px;color:var(--text-secondary);min-height:32px">${sk.desc}</div>
          ${eq ? `<button type="button" class="btn btn-lime btn-sm" style="width:100%" disabled>${Icons.svg('check')} Equipped</button>`
               : owned ? `<button type="button" class="btn btn-primary btn-sm" style="width:100%" onclick="App.equipSkin('${sk.id}')">Equip</button>`
               : `<button type="button" class="btn btn-gold btn-sm" style="width:100%" ${st.credits >= sk.cost ? '' : 'disabled'} onclick="App.buySkin('${sk.id}')">Unlock &middot; ${sk.cost} CR</button>`}
        </div>
      `;
    }).join('');
    document.getElementById('shop-trails-grid').innerHTML = GameState.TRAILS.map(tr => {
      const owned = st.unlockedTrails.includes(tr.id);
      const eq = st.trail === tr.id;
      const bg = tr.color === 'rainbow' ? 'linear-gradient(90deg,#ff3b9a,#ffd166,#a3f71b,#00e8ff,#c084fc)' : tr.color;
      return `
        <div class="shop-card${eq ? ' equipped' : ''}">
          <div class="trail-swatch" style="background:${bg}"></div>
          <div style="font-weight:700;font-size:14px">${tr.name}</div>
          ${eq ? `<button type="button" class="btn btn-lime btn-sm" style="width:100%" disabled>${Icons.svg('check')} Equipped</button>`
               : owned ? `<button type="button" class="btn btn-primary btn-sm" style="width:100%" onclick="App.equipTrail('${tr.id}')">Equip</button>`
               : `<button type="button" class="btn btn-gold btn-sm" style="width:100%" ${st.credits >= tr.cost ? '' : 'disabled'} onclick="App.buyTrail('${tr.id}')">Unlock &middot; ${tr.cost} CR</button>`}
        </div>
      `;
    }).join('');
  }

  function buySkin(id) {
    const st = GameState.get(), sk = GameState.BOT_SKINS.find(x => x.id === id);
    if (!sk || st.credits < sk.cost) return;
    st.credits -= sk.cost; st.unlockedSkins.push(id); st.skin = id; GameState.save();
    SoundFX.rankUp(false); FX.confetti(30); refreshTopBar(); renderWorkshop(); HubWorld.syncBotSkin();
  }
  function equipSkin(id) { SoundFX.click(); GameState.get().skin = id; GameState.save(); refreshTopBar(); renderWorkshop(); HubWorld.syncBotSkin(); }
  function buyTrail(id) {
    const st = GameState.get(), tr = GameState.TRAILS.find(x => x.id === id);
    if (!tr || st.credits < tr.cost) return;
    st.credits -= tr.cost; st.unlockedTrails.push(id); st.trail = id; GameState.save();
    SoundFX.success(); refreshTopBar(); renderWorkshop();
  }
  function equipTrail(id) { SoundFX.click(); GameState.get().trail = id; GameState.save(); renderWorkshop(); }

  // ==================== RANK LADDER & PROGRESS REPORT ====================
  function openLeaderboard() {
    SoundFX.unlock(); SoundFX.click();
    closeModals();
    const st = GameState.get(), rk = GameState.getRank(), lb = GameState.getLeaderboard();
    const myRow = lb.find(r => r.isPlayer);
    document.getElementById('lb-rank-banner').innerHTML = `
      <img src="${window.ASSETS[rk.emblem]}" style="width:60px;height:60px;object-fit:contain" alt="${rk.name}" />
      <div style="flex:1">
        <div style="font-size:12px;font-weight:700;color:var(--text-muted)">Your Place: #${myRow.pos} of ${lb.length}</div>
        <div style="font-size:20px;font-weight:700;color:${rk.color}">${rk.code}: ${rk.name}</div>
        <div style="font-size:13px;color:var(--text-secondary)">${rk.next ? `${(rk.next.minXP - st.xp).toLocaleString()} XP to ${rk.next.name}` : 'Top Rank Reached!'}</div>
        <div class="xp-mini-bar" style="height:6px;margin-top:6px"><div class="xp-mini-fill" style="width:${Math.round(rk.progress * 100)}%"></div></div>
      </div>
    `;
    document.getElementById('lb-list').innerHTML = lb.map(r => `
      <div class="lb-row${r.isPlayer ? ' me' : ''}">
        <div class="lb-pos">#${r.pos}</div>
        <img src="${window.ASSETS[r.bot]}" alt="" />
        <div style="flex:1"><strong style="font-size:14px">${r.name}${r.isPlayer ? ' (You)' : ''}</strong><div style="font-size:12px;color:${r.rank.color};font-weight:600">${r.rank.code}: ${r.rank.name}</div></div>
        <div style="font-weight:700;font-family:var(--font-mono);color:var(--gold)">${r.xp.toLocaleString()} XP</div>
      </div>
    `).join('');
    document.getElementById('modal-leaderboard').classList.add('open');
  }

  function openDossier() {
    SoundFX.unlock(); SoundFX.click();
    closeModals();
    const st = GameState.get(), rk = GameState.getRank();
    const mins = Math.max(1, Math.round((Date.now() - st.startTime) / 60000));
    const doneCount = GameState.DISTRICTS.filter(d => st.districts[d.id].completed).length;

    const skillDefs = [
      { key: 'fundamentals', label: 'Analogue vs Digital, Switches & Bits/Bytes' },
      { key: 'bit4',         label: '4-Bit Binary ↔ Denary (0–15)' },
      { key: 'bit8',         label: '8-Bit Place Values & Conversions (0–255)' },
      { key: 'dataRep',      label: 'Data Representation (Images, RGB, ASCII, Sound)' },
      { key: 'largeBin',     label: 'Larger Binary Numbers (10-Bit to 16-Bit)' },
    ];
    const skillHtml = skillDefs.map(s => {
      const rec = st.skills[s.key] || { correct: 0, total: 0 };
      const pct = rec.total > 0 ? Math.round((rec.correct / rec.total) * 100) : 0;
      return `<div class="skill-row"><div class="skill-top"><span>${s.label}</span><span style="font-family:var(--font-mono);color:${rec.total ? 'var(--cyan)' : 'var(--text-muted)'}">${rec.total ? `${pct}% (${rec.correct}/${rec.total})` : 'Not started yet'}</span></div><div class="skill-bar"><div class="skill-fill" style="width:${pct}%"></div></div></div>`;
    }).join('');

    const medalHtml = GameState.DISTRICTS.map(d => {
      const ds = st.districts[d.id];
      return `<div style="padding:10px 8px;border-radius:11px;background:rgba(7,11,24,0.62);border:1.5px solid ${ds.completed ? d.color : 'var(--border-subtle)'};text-align:center">
        <img src="${window.ASSETS[d.asset]}" style="width:38px;height:38px;object-fit:contain;${ds.completed ? '' : 'filter:grayscale(1) opacity(0.35)'}" alt="${d.name}" />
        <div style="font-size:12px;font-weight:700;margin-top:4px">Lvl ${d.num}: ${d.name}</div>
        <div style="font-family:var(--font-mono);font-size:14px;font-weight:700;color:${ds.grade === 'S+' ? 'var(--magenta)' : 'var(--gold)'}">${ds.grade || '—'}</div>
      </div>`;
    }).join('');

    document.getElementById('dossier-content').innerHTML = `
      <div class="modal-band" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:14px;border-color:${rk.color}">
        <img src="${window.ASSETS[st.skin]}" style="width:72px;height:72px;object-fit:contain" alt="" />
        <img src="${window.ASSETS[rk.emblem]}" style="width:58px;height:58px;object-fit:contain" alt="" />
        <div style="flex:1;min-width:170px">
          <div style="font-size:24px;font-weight:700">${st.callsign}${st.firstName ? ` <span style="font-size:15px;color:var(--text-secondary)">(${st.firstName})</span>` : ''}</div>
          <div style="font-size:15px;font-weight:700;color:${rk.color}">${rk.code}: ${rk.name}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:12px;color:var(--text-muted);font-weight:600">Total XP</div>
          <div style="font-family:var(--font-mono);font-size:24px;font-weight:700;color:var(--gold)">${st.xp.toLocaleString()}</div>
          <div style="font-size:12px;color:var(--text-muted)">Check Code: <strong style="color:var(--text-main);font-family:var(--font-mono)">${GameState.getVerificationCode()}</strong> &middot; ${mins}m</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(122px,1fr));gap:8px;margin-bottom:14px">${medalHtml}</div>
      <div class="modal-band" style="margin-bottom:14px">
        <div style="font-size:13px;font-weight:700;color:var(--gold);margin-bottom:10px">Levels Completed: ${doneCount}/6 &middot; Fact Shards: ${st.collectedShards.length}/12 &middot; Side Quests: ${st.claimedQuests.length}/4</div>
        ${skillHtml}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:8px">
          <label for="dossier-fn" style="font-size:13px;color:var(--text-secondary);font-weight:600">First name:</label>
          <input id="dossier-fn" type="text" maxlength="18" value="${st.firstName || ''}" placeholder="Optional" onchange="App.updateFirstName(this.value)"
                 style="background:rgba(6,10,24,0.94);color:#fff;border:1px solid var(--border-subtle);border-radius:8px;padding:5px 9px;font-family:var(--font-display);font-size:13px;width:145px" />
        </div>
        <span style="font-size:12px;color:var(--text-muted)">Show this screen to your teacher at the end of the lesson!</span>
      </div>
    `;
    document.getElementById('modal-dossier').classList.add('open');
  }

  function updateFirstName(v) { GameState.get().firstName = (v || '').trim().slice(0, 18); GameState.save(); }

  function hideShardBanner() {
    if (shardBannerRaf) { cancelAnimationFrame(shardBannerRaf); shardBannerRaf = null; }
    shardBannerRemain = 0;
    const el = document.getElementById('shard-banner');
    if (el) el.classList.remove('show');
  }

  function showShardFact(shardId) {
    const sh = GameState.HUB_SHARDS.find(x => x.id === shardId);
    if (!sh) return;
    const st = GameState.get();
    document.getElementById('shard-banner-count').textContent = `Shard ${st.collectedShards.length}/12`;
    document.getElementById('shard-banner-title').textContent = sh.title;
    document.getElementById('shard-banner-body').textContent = sh.body;
    const el = document.getElementById('shard-banner');
    const fill = document.getElementById('shard-timer-fill');
    if (el) el.classList.add('show');
    if (fill) fill.style.transform = 'scaleX(1)';

    if (shardBannerRaf) cancelAnimationFrame(shardBannerRaf);
    shardBannerRemain = SHARD_BANNER_MS;
    shardBannerLastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min(100, now - shardBannerLastTs);
      shardBannerLastTs = now;
      if (!shardBannerPaused) shardBannerRemain -= dt;
      if (fill) fill.style.transform = `scaleX(${Math.max(0, shardBannerRemain / SHARD_BANNER_MS)})`;
      if (shardBannerRemain <= 0) {
        hideShardBanner();
      } else {
        shardBannerRaf = requestAnimationFrame(tick);
      }
    };
    shardBannerRaf = requestAnimationFrame(tick);
  }

  function openShardCodex() {
    SoundFX.unlock(); SoundFX.click();
    closeModals();
    hideShardBanner();
    const st = GameState.get();
    document.getElementById('codex-count').textContent = `${st.collectedShards.length}/12`;
    document.getElementById('codex-grid').innerHTML = GameState.HUB_SHARDS.map((sh) => {
      const got = st.collectedShards.includes(sh.id);
      return `
        <div class="modal-band" style="padding:11px 12px;border-color:${got ? 'rgba(0,232,255,0.45)' : 'var(--border-subtle)'};opacity:${got ? '1' : '0.58'}">
          <div style="display:flex;align-items:center;gap:7px;margin-bottom:5px">
            <img src="${window.ASSETS.shard}" style="width:20px;height:20px;object-fit:contain;${got ? '' : 'filter:grayscale(1) opacity(0.4)'}" alt="" />
            <strong style="font-size:13px;color:${got ? 'var(--cyan)' : 'var(--text-muted)'}">${got ? sh.title : `Locked Shard #${sh.id + 1}`}</strong>
          </div>
          <p class="shard-fact" style="margin:0;font-size:12px;line-height:1.45;color:${got ? 'var(--text-secondary)' : 'var(--text-muted)'}">
            ${got ? sh.body : 'Glide through glowing cyan crystals on the 3D islands to unlock this fact!'}
          </p>
        </div>
      `;
    }).join('');
    document.getElementById('modal-shard').classList.add('open');
  }

  function goHubWithUnlock(fromId, toId) {
    goHub();
    HubWorld.playUnlockCinematic(fromId, toId);
  }

  // ==================== PIN-GATED TEACHER CONTROLS ====================
  function syncTeacherPresetLabels() {
    const st = GameState.get();
    const uBtn = document.getElementById('t-untimed-btn');
    const cBtn = document.getElementById('t-calm-btn');
    if (uBtn) uBtn.textContent = `Untimed Pace (L2 & L4): ${st.untimedMode ? 'ON' : 'OFF'}`;
    if (cBtn) cBtn.textContent = `Calm Visuals: ${st.reducedMotion ? 'ON' : 'OFF'}`;
  }

  function openTeacherModal() {
    closeModals();
    document.getElementById('teacher-jump-grid').innerHTML = GameState.DISTRICTS.map(d =>
      `<button type="button" class="btn btn-sm" onclick="App.teacherJump('${d.id}')">Level ${d.num}: ${d.name}</button>`
    ).join('');
    syncTeacherPresetLabels();
    const authed = GameState.isTeacherAuthed();
    document.getElementById('teacher-pin-gate').style.display = authed ? 'none' : 'block';
    document.getElementById('teacher-panel-body').style.display = authed ? 'block' : 'none';
    document.getElementById('teacher-pin-err').textContent = '';
    const pinIn = document.getElementById('teacher-pin-input');
    if (pinIn) pinIn.value = '';
    document.getElementById('modal-teacher').classList.add('open');
    if (!authed && pinIn) setTimeout(() => pinIn.focus(), 60);
  }

  function verifyTeacherPin() {
    const pinIn = document.getElementById('teacher-pin-input');
    if (pinIn && pinIn.value.trim() === TEACHER_PIN) {
      SoundFX.success();
      GameState.setTeacherAuthed(true);
      document.getElementById('teacher-pin-gate').style.display = 'none';
      document.getElementById('teacher-panel-body').style.display = 'block';
    } else {
      SoundFX.softBump();
      document.getElementById('teacher-pin-err').textContent = 'Incorrect PIN. Ask your teacher!';
      if (pinIn) { pinIn.value = ''; pinIn.focus(); }
    }
  }

  function teacherToggleUnlockAll() {
    const next = !GameState.isTeacherUnlockAll();
    GameState.setTeacherUnlockAll(next);
    HubWorld.renderQuickBar();
    FX.toast('Teacher Controls (Session Only)', next ? 'All 6 levels unlocked for this session.' : 'Strict Level 1→6 progression restored.', '#ff3b9a');
  }
  function teacherGrantCredits() { GameState.addRewards(0, 1000); refreshTopBar(); FX.toast('Teacher Controls', '+1,000 test credits added.', '#ffd166'); }
  function teacherJump(id) { GameState.setTeacherUnlockAll(true); launchDistrict(id); }
  function teacherResetSave() {
    if (!resetArmed) {
      resetArmed = true;
      FX.toast('Click Reset Again to Confirm', 'Clears saved progress in this browser.', '#ff3b9a');
      setTimeout(() => { resetArmed = false; }, 4000);
      return;
    }
    resetArmed = false;
    GameState.resetAll(); closeModals(); refreshTopBar(); openOnboard();
  }
  function closeModals() { document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open')); }

  return {
    init, registerDistrict, refreshTopBar, toggleProMode, toggleMusic, toggleMute, toggleMotion, toggleUntimedPace,
    randomizeCallsign, onSelectCallsign, finishOnboard,
    goHub, goHubWithUnlock, launchDistrict, beginDistrictNow, finishDistrict,
    openNPC, claimNPCQuest, openGuide,
    openWorkshop, buySkin, equipSkin, buyTrail, equipTrail,
    openLeaderboard, openDossier, updateFirstName, showShardFact, hideShardBanner, openShardCodex,
    openTeacherModal, verifyTeacherPin, teacherToggleUnlockAll, teacherGrantCredits, teacherJump, teacherResetSave, closeModals
  };
})();

window.addEventListener('DOMContentLoaded', () => App.init());

