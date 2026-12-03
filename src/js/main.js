// BITRUNNER // OVERCLOCK v2.0 — Main App Router, Shared UI, NPC Quest System & Binary Guide

const UI = (() => {
  function renderBitBoard(container, opts) {
    const {
      bits, onToggle, showWeights = true, compact = false, keyHints = true, nibbleGroups = false
    } = opts;
    const n = bits.length;
    const swOn = window.ASSETS.switch_on;
    const swOff = window.ASSETS.switch_off;

    container.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'bit-board';

    const nibbleColors = ['#ffd166', '#ff2e93', '#c084fc', '#00f0ff'];
    for (let i = 0; i < n; i++) {
      const bitPos = n - 1 - i;
      const weight = Math.pow(2, bitPos);
      const isOn = bits[i] === 1;
      const col = document.createElement('button');
      col.type = 'button';
      const addGap = nibbleGroups && i < n - 1 && (bitPos % 4 === 0);
      col.className = `bit-col${isOn ? ' on' : ''}${compact || n > 8 ? ' compact' : ''}${addGap ? ' nibble-gap' : ''}`;
      if (nibbleGroups && !isOn) {
        const gIdx = Math.floor(bitPos / 4) % nibbleColors.length;
        col.style.borderColor = nibbleColors[gIdx] + '55';
      }
      col.innerHTML = `
        <div class="bit-weight${showWeights ? '' : ' hidden-hint'}">${showWeights ? weight.toLocaleString() : '?'}</div>
        <img src="${isOn ? swOn : swOff}" alt="${isOn ? '1' : '0'}" />
        <div class="bit-digit">${isOn ? '1' : '0'}</div>
        ${keyHints && n <= 8 ? `<div class="bit-key">[${i + 1}]</div>` : ''}
      `;
      col.addEventListener('click', () => {
        SoundFX.bitFlip(!isOn, bitPos);
        onToggle(i);
      });
      wrap.appendChild(col);
    }
    container.appendChild(wrap);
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

  return { renderBitBoard, bitsToValue, valueToBits, formatBreakdown, setMetrics };
})();


const App = (() => {
  let activeDistrictModule = null;
  let activeDistrictId = null;
  let resetArmed = false;
  const DISTRICT_REGISTRY = {};

  function registerDistrict(id, mod) { DISTRICT_REGISTRY[id] = mod; }

  function init() {
    if (window.self !== window.top) {
      document.documentElement.classList.add('in-embed');
      document.body.classList.add('in-embed');
    }
    FX.init();
    if (window.GLBStore) window.GLBStore.preloadAll();
    HubWorld.init();

    document.getElementById('hud-shard-img').src = window.ASSETS.shard;
    document.getElementById('shard-modal-img').src = window.ASSETS.shard;
    document.getElementById('onboard-bot-img').src = window.ASSETS.bot_cyan;

    const st = GameState.get();
    if (st.reducedMotion) document.body.classList.add('reduced-motion');
    refreshTopBar();

    // Start live 3D hub world IMMEDIATELY so it spins behind the onboarding overlay!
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
    document.getElementById('hud-rank-name').textContent = `${rk.code} ${rk.name}`;
    document.getElementById('hud-rank-name').style.color = rk.color;
    document.getElementById('hud-xp-text').textContent = `${st.xp.toLocaleString()} XP`;
    document.getElementById('hud-xp-fill').style.width = `${Math.round(rk.progress * 100)}%`;
    document.getElementById('hud-credits').textContent = st.credits.toLocaleString();
    document.getElementById('hud-bot-img').src = window.ASSETS[st.skin];
    document.getElementById('hud-callsign').textContent = st.callsign;
    document.getElementById('hub-shard-count').textContent = `${st.collectedShards.length}/12`;

    const proBtn = document.getElementById('btn-pro-toggle');
    if (st.proMode) {
      proBtn.textContent = '🔥 PRO ×2';
      proBtn.className = 'btn btn-sm btn-pro-on';
    } else {
      proBtn.textContent = '⚡ STD';
      proBtn.className = 'btn btn-sm';
    }
    document.getElementById('btn-music').style.opacity = SoundFX.isMusicOn() ? '1' : '0.45';
    document.getElementById('btn-mute').textContent = SoundFX.isMuted() ? '🔇' : '🔊';
    document.getElementById('btn-motion').textContent = st.reducedMotion ? '⏸' : '✨';
  }

  function toggleProMode() {
    SoundFX.unlock(); SoundFX.click();
    const st = GameState.get();
    st.proMode = !st.proMode;
    GameState.save();
    refreshTopBar();
    FX.toast(
      st.proMode ? '🔥 PRO MODE ACTIVE!' : '⚡ STANDARD HUD RESTORED',
      st.proMode ? 'Place-value hints hidden • Earn 1.5×–2× Score & S+ Medals!' : 'Place-value columns & live sums visible.',
      st.proMode ? '#ff2e93' : '#00f0ff'
    );
    if (activeDistrictModule && typeof activeDistrictModule.onProModeChanged === 'function') {
      activeDistrictModule.onProModeChanged(st.proMode);
    }
  }

  function toggleMusic() {
    SoundFX.unlock();
    SoundFX.setMusic(!SoundFX.isMusicOn());
    refreshTopBar();
    FX.toast(SoundFX.isMusicOn() ? '🎵 Synth Soundtrack ON' : '🎵 Music Paused (SFX Still ON)', '', '#00f0ff');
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
  }

  // ==================== COMPACT ONBOARDING ====================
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

  function finishOnboard() {
    SoundFX.unlock(); SoundFX.success();
    const st = GameState.get();
    st.callsign = document.getElementById('sel-prefix').value + document.getElementById('sel-noun').value;
    st.firstName = (document.getElementById('onboard-firstname').value || '').trim().slice(0, 18);
    st.onboarded = true;
    st.startTime = Date.now();
    GameState.save();
    closeModals();
    refreshTopBar();
    HubWorld.show();
    FX.confetti(40);
    setTimeout(() => SoundFX.playVoice('welcome'), 220);
    FX.toast(`Welcome, ${st.callsign}!`, 'Fly around the 3D islands, talk to Prof. Volt, or launch District 01!', '#00f0ff');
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

  function launchDistrict(id) {
    SoundFX.unlock(); SoundFX.click();
    if (!GameState.isDistrictUnlocked(id)) {
      SoundFX.softBump();
      FX.toast('Sector Locked', 'Complete the previous district to unlock this sector!', '#ffd166');
      return;
    }
    const mod = DISTRICT_REGISTRY[id];
    const info = GameState.DISTRICTS.find(d => d.id === id);
    if (!mod || !info) return;

    if (activeDistrictModule && typeof activeDistrictModule.stop === 'function') activeDistrictModule.stop();
    HubWorld.hide();
    closeModals();
    document.getElementById('screen-hub').classList.remove('active');
    document.getElementById('screen-game').classList.add('active');

    document.getElementById('game-head-img').src = window.ASSETS[info.asset];
    document.getElementById('game-head-title').textContent = `0${info.num} ${info.name}`;
    document.getElementById('game-head-sub').textContent = info.subtitle;

    const body = document.getElementById('game-body');
    body.innerHTML = '';
    activeDistrictId = id;
    activeDistrictModule = mod;
    mod.start(body);
    setTimeout(() => SoundFX.playVoice(`${id}_intro`), 180);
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
      ? `<button class="btn btn-primary" onclick="App.launchDistrict('${res.unlockedNext.id}')">▶ Next: 0${res.unlockedNext.num} ${res.unlockedNext.name}</button>`
      : (districtId === 'd6'
        ? `<button class="btn btn-gold" onclick="App.openDossier()">🏅 Open Final Mission Dossier</button>`
        : `<button class="btn btn-primary" onclick="App.goHub()">🌐 Return to 3D World</button>`);

    document.getElementById('complete-content').innerHTML = `
      <div style="text-align:center">
        <img src="${window.ASSETS[info.asset]}" style="width:84px;height:84px;object-fit:contain;filter:drop-shadow(0 6px 20px ${info.color})" alt="" />
        <div style="font-size:11px;font-weight:900;color:${info.color};letter-spacing:1.2px">DISTRICT 0${info.num} ONLINE!</div>
        <h2 style="margin:3px 0 10px;font-size:25px">${info.name} Complete</h2>
        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-bottom:12px">
          <div class="metric-box" style="min-width:98px"><div class="metric-label">Grade</div><div class="metric-val" style="font-size:26px;color:${res.grade === 'S+' ? '#ff2e93' : '#ffd166'}">${res.grade}</div></div>
          <div class="metric-box" style="min-width:98px"><div class="metric-label">Score</div><div class="metric-val" style="font-size:24px">${Math.round(score).toLocaleString()}</div></div>
          <div class="metric-box" style="min-width:98px"><div class="metric-label">Accuracy</div><div class="metric-val" style="font-size:24px;color:var(--lime)">${pct}%</div></div>
        </div>
        <div class="panel-card" style="margin-bottom:12px;text-align:left;font-size:13px">
          <div style="display:flex;justify-content:space-between;margin-bottom:3px"><span>XP Earned</span><strong style="color:var(--cyan)">+${res.xpBonus} XP</strong></div>
          <div style="display:flex;justify-content:space-between"><span>Byte Credits</span><strong style="color:var(--gold)">+${res.creditBonus} CR</strong></div>
          ${res.rankedUp ? `<div style="margin-top:7px;padding:6px;border-radius:9px;background:rgba(255,209,102,0.16);color:#ffd166;font-weight:900;text-align:center">⭐ RANK UP! ${res.rank.code} ${res.rank.name}!</div>` : ''}
          ${res.unlockedNext ? `<div style="margin-top:7px;padding:6px;border-radius:9px;background:rgba(0,240,255,0.14);color:var(--cyan);font-weight:800;text-align:center">🔓 Unlocked District 0${res.unlockedNext.num}: ${res.unlockedNext.name}!</div>` : ''}
          ${extraStatsHtml}
        </div>
        <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">
          <button class="btn" onclick="App.goHub()">🌐 3D World</button>
          <button class="btn" onclick="App.launchDistrict('${districtId}')">↻ Replay</button>
          ${nextBtn}
        </div>
      </div>
    `;
    document.getElementById('modal-complete').classList.add('open');
  }

  // ==================== NPC DIALOGUE & SIDE QUESTS ====================
  function openNPC(npcId) {
    SoundFX.unlock(); SoundFX.click();
    const npc = GameState.NPCS.find(n => n.id === npcId);
    if (!npc) return;
    const st = GameState.get();
    const done = npc.checkDone(st);
    const claimed = st.claimedQuests.includes(npc.id);

    document.getElementById('npc-modal-body').innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
        <div style="width:56px;height:56px;border-radius:16px;background:rgba(255,255,255,0.08);border:2px solid ${npc.color};display:flex;align-items:center;justify-content:center;font-size:28px">🤖</div>
        <div>
          <div style="font-size:11px;font-weight:900;color:${npc.color};letter-spacing:1px">${npc.role.toUpperCase()}</div>
          <div style="font-size:22px;font-weight:900">${npc.name}</div>
        </div>
      </div>
      <p style="font-size:14px;line-height:1.5;color:#dbeafe;margin:0 0 14px">"${npc.greeting}"</p>
      <div class="panel-card" style="border-color:${done ? 'var(--lime)' : npc.color};margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <strong style="color:var(--gold)">⭐ SIDE QUEST: ${npc.questTitle}</strong>
          <span style="font-size:11px;font-weight:900;color:var(--cyan)">+${npc.rewardXP} XP • +${npc.rewardCR} CR</span>
        </div>
        <div style="font-size:13px;color:var(--text-dim);margin-bottom:6px">${npc.questDesc}</div>
        <div style="font-size:12px;font-weight:900;color:${done ? 'var(--lime)' : 'var(--gold)'}">Progress: ${npc.progressText(st)}</div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px">
        ${claimed
          ? `<span class="mod-chip" style="border-color:var(--lime)">✅ QUEST COMPLETED</span>`
          : done
            ? `<button class="btn btn-lime" onclick="App.claimNPCQuest('${npc.id}')">🎁 CLAIM REWARD!</button>`
            : ''
        }
        <button class="btn btn-primary" onclick="App.closeModals()">Got it!</button>
      </div>
    `;
    document.getElementById('modal-npc').classList.add('open');
  }

  function claimNPCQuest(npcId) {
    const res = GameState.claimQuest(npcId);
    if (!res) return;
    SoundFX.rankUp();
    FX.confetti(55);
    refreshTopBar();
    FX.toast(`⭐ QUEST COMPLETE: ${res.npc.questTitle}!`, `+${res.npc.rewardXP} XP & +${res.npc.rewardCR} Byte Credits!`, '#9cff00');
    openNPC(npcId);
  }

  // ==================== BINARY VISUAL FIELD GUIDE ====================
  function openGuide() {
    SoundFX.unlock(); SoundFX.click();
    const pro = GameState.get().proMode;
    const body = document.getElementById('guide-modal-body');
    if (pro) {
      body.innerHTML = `
        <div class="diag-bar hint" style="margin-bottom:10px">
          <span>🔥 <strong>PRO MODE IS ACTIVE!</strong> The Binary Cheatsheet is locked while earning 2× Pro Multipliers. Switch back to Standard HUD anytime to view it!</span>
        </div>
      `;
    } else {
      body.innerHTML = `
        <div style="font-size:13px;color:var(--text-dim);margin-bottom:10px">
          Binary is <strong>base-2</strong> (only <strong>0 = OFF</strong> and <strong>1 = ON</strong>). Each place value <strong>doubles</strong> from right to left:
        </div>
        <div style="display:grid;grid-template-columns:repeat(8,1fr);gap:5px;text-align:center;font-family:monospace;font-weight:900;margin-bottom:12px">
          ${[128,64,32,16,8,4,2,1].map(w => `
            <div style="padding:8px 2px;border-radius:10px;background:rgba(0,240,255,0.12);border:1.5px solid var(--cyan)">
              <div style="color:var(--gold);font-size:14px">${w}</div>
            </div>
          `).join('')}
        </div>
        <div class="panel-card" style="font-size:13px;line-height:1.55;margin-bottom:10px">
          <div style="color:var(--lime);font-weight:900;margin-bottom:4px">Example: Convert Denary 42 → 8-Bit Binary</div>
          <div>1. Does 128 fit in 42? No (0). Does 64 fit? No (0).</div>
          <div>2. Does <strong>32</strong> fit? YES (<strong>1</strong>)! Remainder: 42 − 32 = 10.</div>
          <div>3. Does 16 fit in 10? No (0). Does <strong>8</strong> fit? YES (<strong>1</strong>)! Remainder: 10 − 8 = 2.</div>
          <div>4. Does 4 fit in 2? No (0). Does <strong>2</strong> fit? YES (<strong>1</strong>)! Remainder: 0 → 1 is 0.</div>
          <div style="margin-top:6px;color:var(--cyan);font-family:monospace;font-weight:900">Result: 00101010 = 32 + 8 + 2 = 42!</div>
        </div>
        <div style="font-size:12px;color:var(--text-dim)">
          <strong>Larger Binary:</strong> Keep doubling to the left! <code>256, 512, 1024, 2048, 4096, 8192, 16384, 32768</code>.
        </div>
      `;
    }
    document.getElementById('modal-guide').classList.add('open');
  }

  // ==================== BOT WORKSHOP ====================
  function openWorkshop() {
    SoundFX.unlock(); SoundFX.click();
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
          <div style="font-weight:900;font-size:13px;color:${sk.accent}">${sk.name}</div>
          <div style="font-size:11px;color:var(--text-dim);min-height:28px">${sk.desc}</div>
          ${eq ? `<button class="btn btn-lime btn-sm" style="width:100%" disabled>✓ Equipped</button>`
               : owned ? `<button class="btn btn-primary btn-sm" style="width:100%" onclick="App.equipSkin('${sk.id}')">Equip</button>`
               : `<button class="btn btn-gold btn-sm" style="width:100%" ${st.credits >= sk.cost ? '' : 'disabled'} onclick="App.buySkin('${sk.id}')">Unlock • ${sk.cost} CR</button>`}
        </div>
      `;
    }).join('');
    document.getElementById('shop-trails-grid').innerHTML = GameState.TRAILS.map(tr => {
      const owned = st.unlockedTrails.includes(tr.id);
      const eq = st.trail === tr.id;
      const bg = tr.color === 'rainbow' ? 'linear-gradient(90deg,#ff2e93,#ffd166,#9cff00,#00f0ff,#c084fc)' : tr.color;
      return `
        <div class="shop-card${eq ? ' equipped' : ''}">
          <div class="trail-swatch" style="background:${bg}"></div>
          <div style="font-weight:900;font-size:13px">${tr.name}</div>
          ${eq ? `<button class="btn btn-lime btn-sm" style="width:100%" disabled>✓ Equipped</button>`
               : owned ? `<button class="btn btn-primary btn-sm" style="width:100%" onclick="App.equipTrail('${tr.id}')">Equip</button>`
               : `<button class="btn btn-gold btn-sm" style="width:100%" ${st.credits >= tr.cost ? '' : 'disabled'} onclick="App.buyTrail('${tr.id}')">Unlock • ${tr.cost} CR</button>`}
        </div>
      `;
    }).join('');
  }

  function buySkin(id) {
    const st = GameState.get(), sk = GameState.BOT_SKINS.find(x => x.id === id);
    if (!sk || st.credits < sk.cost) return;
    st.credits -= sk.cost; st.unlockedSkins.push(id); st.skin = id; GameState.save();
    SoundFX.rankUp(); FX.confetti(30); refreshTopBar(); renderWorkshop(); HubWorld.syncBotSkin();
  }
  function equipSkin(id) { SoundFX.click(); GameState.get().skin = id; GameState.save(); refreshTopBar(); renderWorkshop(); HubWorld.syncBotSkin(); }
  function buyTrail(id) {
    const st = GameState.get(), tr = GameState.TRAILS.find(x => x.id === id);
    if (!tr || st.credits < tr.cost) return;
    st.credits -= tr.cost; st.unlockedTrails.push(id); st.trail = id; GameState.save();
    SoundFX.success(); refreshTopBar(); renderWorkshop();
  }
  function equipTrail(id) { SoundFX.click(); GameState.get().trail = id; GameState.save(); renderWorkshop(); }

  // ==================== LEADERBOARD & DOSSIER ====================
  function openLeaderboard() {
    SoundFX.unlock(); SoundFX.click();
    const st = GameState.get(), rk = GameState.getRank(), lb = GameState.getLeaderboard();
    const myRow = lb.find(r => r.isPlayer);
    document.getElementById('lb-rank-banner').innerHTML = `
      <img src="${window.ASSETS[rk.emblem]}" style="width:62px;height:62px;object-fit:contain" alt="" />
      <div style="flex:1">
        <div style="font-size:11px;font-weight:900;color:var(--text-dim)">STANDING #${myRow.pos} OF ${lb.length}</div>
        <div style="font-size:20px;font-weight:900;color:${rk.color}">${rk.code} ${rk.name}</div>
        <div style="font-size:11px;color:var(--text-dim)">${rk.next ? `${(rk.next.minXP - st.xp).toLocaleString()} XP to ${rk.next.name}` : 'MAX RANK!'}</div>
        <div class="xp-mini-bar" style="height:7px;margin-top:5px"><div class="xp-mini-fill" style="width:${Math.round(rk.progress * 100)}%"></div></div>
      </div>
    `;
    document.getElementById('lb-list').innerHTML = lb.map(r => `
      <div class="lb-row${r.isPlayer ? ' me' : ''}">
        <div class="lb-pos">#${r.pos}</div>
        <img src="${window.ASSETS[r.bot]}" alt="" />
        <div style="flex:1"><strong style="font-size:13px">${r.name}${r.isPlayer ? ' (YOU)' : ''}</strong><div style="font-size:10px;color:${r.rank.color};font-weight:800">${r.rank.code} ${r.rank.name}</div></div>
        <div style="font-weight:900;font-family:monospace;color:var(--gold)">${r.xp.toLocaleString()} XP</div>
      </div>
    `).join('');
    document.getElementById('modal-leaderboard').classList.add('open');
  }

  function openDossier() {
    SoundFX.unlock(); SoundFX.click();
    const st = GameState.get(), rk = GameState.getRank();
    const mins = Math.max(1, Math.round((Date.now() - st.startTime) / 60000));
    const doneCount = GameState.DISTRICTS.filter(d => st.districts[d.id].completed).length;

    const skillDefs = [
      { key: 'fundamentals', label: 'Analogue vs Digital, Switches & Bits/Bytes' },
      { key: 'bit4',         label: '4-Bit Binary ↔ Denary (0–15)' },
      { key: 'bit8',         label: '8-Bit Place Values & Conversions (0–255)' },
      { key: 'dataRep',      label: 'Data Representation (Pixels, RGB, ASCII, Sound)' },
      { key: 'largeBin',     label: 'Larger Binary Numbers (10-Bit to 16-Bit)' },
    ];
    const skillHtml = skillDefs.map(s => {
      const rec = st.skills[s.key] || { correct: 0, total: 0 };
      const pct = rec.total > 0 ? Math.round((rec.correct / rec.total) * 100) : 0;
      return `<div class="skill-row"><div class="skill-top"><span>${s.label}</span><span style="color:${rec.total ? 'var(--cyan)' : 'var(--text-dim)'}">${rec.total ? `${pct}% (${rec.correct}/${rec.total})` : '—'}</span></div><div class="skill-bar"><div class="skill-fill" style="width:${pct}%"></div></div></div>`;
    }).join('');

    const medalHtml = GameState.DISTRICTS.map(d => {
      const ds = st.districts[d.id];
      return `<div style="padding:8px;border-radius:11px;background:rgba(10,16,34,0.88);border:1.5px solid ${ds.completed ? d.color : 'rgba(255,255,255,0.1)'};text-align:center">
        <img src="${window.ASSETS[d.asset]}" style="width:36px;height:36px;object-fit:contain;${ds.completed ? '' : 'filter:grayscale(1) opacity(0.35)'}" alt="" />
        <div style="font-size:10px;font-weight:900;margin-top:3px">0${d.num} ${d.name}</div>
        <div style="font-size:13px;font-weight:900;color:${ds.grade === 'S+' ? '#ff2e93' : '#ffd166'}">${ds.grade || '—'}</div>
      </div>`;
    }).join('');

    document.getElementById('dossier-content').innerHTML = `
      <div class="panel-card" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:12px;border-color:${rk.color}">
        <img src="${window.ASSETS[st.skin]}" style="width:72px;height:72px;object-fit:contain" alt="" />
        <img src="${window.ASSETS[rk.emblem]}" style="width:58px;height:58px;object-fit:contain" alt="" />
        <div style="flex:1;min-width:170px">
          <div style="font-size:11px;font-weight:900;color:var(--cyan)">AGENT DOSSIER ${st.firstName ? `• ${st.firstName}` : ''}</div>
          <div style="font-size:24px;font-weight:900">${st.callsign}</div>
          <div style="font-size:14px;font-weight:900;color:${rk.color}">${rk.code} ${rk.name}</div>
        </div>
        <div style="text-align:right">
          <div style="font-size:10px;color:var(--text-dim);font-weight:800">TOTAL XP</div>
          <div style="font-size:24px;font-weight:900;color:var(--gold)">${st.xp.toLocaleString()}</div>
          <div style="font-size:11px;color:var(--text-dim)">Code: <strong style="color:#fff;font-family:monospace">${GameState.getVerificationCode()}</strong> • ${mins}m</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(102px,1fr));gap:7px;margin-bottom:12px">${medalHtml}</div>
      <div class="panel-card" style="margin-bottom:10px">
        <div style="font-size:12px;font-weight:900;color:var(--gold);margin-bottom:8px">SKILLS (${doneCount}/6 DISTRICTS • ${st.collectedShards.length}/12 SHARDS • ${st.claimedQuests.length}/4 QUESTS)</div>
        ${skillHtml}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:7px">
          <span style="font-size:11px;color:var(--text-dim);font-weight:700">First Name:</span>
          <input type="text" maxlength="18" value="${st.firstName || ''}" placeholder="Optional" onchange="App.updateFirstName(this.value)"
                 style="background:rgba(6,10,24,0.9);color:#fff;border:1px solid var(--border-subtle);border-radius:8px;padding:4px 8px;font-size:12px;width:125px" />
        </div>
        <span style="font-size:11px;color:var(--text-dim)">Show this Mission Dossier to your teacher!</span>
      </div>
    `;
    document.getElementById('modal-dossier').classList.add('open');
  }

  function updateFirstName(v) { GameState.get().firstName = (v || '').trim().slice(0, 18); GameState.save(); }

  function showShardFact(shardId) {
    const sh = GameState.HUB_SHARDS.find(x => x.id === shardId);
    if (!sh) return;
    document.getElementById('shard-modal-title').textContent = sh.title;
    document.getElementById('shard-modal-body').textContent = sh.body;
    document.getElementById('modal-shard').classList.add('open');
  }

  // ==================== TEACHER CONTROLS (Shift + T) ====================
  function openTeacherModal() {
    document.getElementById('teacher-jump-grid').innerHTML = GameState.DISTRICTS.map(d =>
      `<button class="btn btn-sm" onclick="App.teacherJump('${d.id}')">0${d.num} ${d.name}</button>`
    ).join('');
    document.getElementById('modal-teacher').classList.add('open');
  }
  function teacherToggleUnlockAll() {
    const st = GameState.get(); st.teacherUnlockAll = !st.teacherUnlockAll; GameState.save();
    HubWorld.renderQuickBar();
    FX.toast('Teacher Mode', st.teacherUnlockAll ? 'All 6 Districts Unlocked!' : 'Progressive Unlock Restored', '#ff2e93');
  }
  function teacherGrantCredits() { GameState.addRewards(0, 1000); refreshTopBar(); FX.toast('Teacher Mode', '+1000 Test CR added', '#ffd166'); }
  function teacherJump(id) { GameState.get().teacherUnlockAll = true; GameState.save(); launchDistrict(id); }
  function teacherResetSave() {
    if (!resetArmed) {
      resetArmed = true;
      FX.toast('Click Reset Again to Confirm', 'Clears local progress in this browser.', '#ff2e93');
      setTimeout(() => { resetArmed = false; }, 4000);
      return;
    }
    resetArmed = false;
    GameState.resetAll(); closeModals(); refreshTopBar(); openOnboard();
  }
  function closeModals() { document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open')); }

  return {
    init, registerDistrict, refreshTopBar, toggleProMode, toggleMusic, toggleMute, toggleMotion,
    randomizeCallsign, onSelectCallsign, finishOnboard,
    goHub, launchDistrict, finishDistrict,
    openNPC, claimNPCQuest, openGuide,
    openWorkshop, buySkin, equipSkin, buyTrail, equipTrail,
    openLeaderboard, openDossier, updateFirstName, showShardFact,
    openTeacherModal, teacherToggleUnlockAll, teacherGrantCredits, teacherJump, teacherResetSave, closeModals
  };
})();

window.addEventListener('DOMContentLoaded', () => App.init());
