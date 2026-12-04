// BITRUNNER // OVERCLOCK v2.0 — Game State, Ranks, NPC Side Quests, 12 Data Shards & School-Safe Callsigns

const GameState = (() => {
  const SAVE_KEY = 'bitrunner_overclock_v3';
  let sessionTeacherUnlockAll = false;

  const CALLSIGN_PREFIXES = [
    'Neon', 'Cyber', 'Hyper', 'Pixel', 'Turbo', 'Quantum', 'Pulse', 'Nova',
    'Solar', 'Astro', 'Prism', 'Logic', 'Vector', 'Sonic', 'Spark', 'Cobalt'
  ];
  const CALLSIGN_NOUNS = [
    'Falcon', 'Byte', 'Nibble', 'Fox', 'Comet', 'Runner', 'Spark', 'Nova',
    'Volt', 'Circuit', 'Prism', 'Orbit', 'Matrix', 'Beacon', 'Swift', 'Core'
  ];

  const RANKS = [
    { id: 0, code: '0x00', name: 'Spark',              minXP: 0,     emblem: 'rank_bronze', color: '#ff8a4c' },
    { id: 1, code: '0x01', name: 'Nibble Cadet',       minXP: 600,   emblem: 'rank_bronze', color: '#ffad42' },
    { id: 2, code: '0x04', name: 'Bit Scout',          minXP: 1600,  emblem: 'rank_silver', color: '#7dd3fc' },
    { id: 3, code: '0x08', name: 'Byte Runner',        minXP: 3200,  emblem: 'rank_silver', color: '#00f0ff' },
    { id: 4, code: '0x10', name: 'Kilobyte Ace',       minXP: 5600,  emblem: 'rank_gold',   color: '#ff2e93' },
    { id: 5, code: '0x40', name: 'Megabyte Phantom',   minXP: 8800,  emblem: 'rank_gold',   color: '#c084fc' },
    { id: 6, code: '0x80', name: 'Gigabyte Architect', minXP: 13000, emblem: 'rank_prism',  color: '#a8ff00' },
    { id: 7, code: '0xFF', name: 'Terabyte Architect', minXP: 18500, emblem: 'rank_prism',  color: '#ffd166' },
  ];

  const AI_RIVALS = [
    { name: 'MiniBit-01', xp: 550,   bot: 'bot_cyan' },
    { name: 'GlitchFox',  xp: 1450,  bot: 'bot_magenta' },
    { name: 'NanoOwl',    xp: 2700,  bot: 'bot_lime' },
    { name: 'PulseBot',   xp: 4300,  bot: 'bot_cyan' },
    { name: 'ByteKite',   xp: 6200,  bot: 'bot_magenta' },
    { name: 'HexSpark',   xp: 8400,  bot: 'bot_lime' },
    { name: 'VoltLynx',   xp: 10900, bot: 'bot_magenta' },
    { name: 'PrismCore',  xp: 13800, bot: 'bot_gold' },
    { name: 'NovaByte',   xp: 16900, bot: 'bot_gold' },
    { name: 'GigaPrime',  xp: 20500, bot: 'bot_gold' },
  ];

  const BOT_SKINS = [
    { id: 'bot_cyan',    name: 'Aero-01',        desc: 'Standard issue 3D hover-bot with cyan thrusters.',  cost: 0,    accent: '#00f0ff' },
    { id: 'bot_magenta', name: 'Neon Pulse',     desc: 'Obsidian cyber-racer with swept magenta fins.',     cost: 450,  accent: '#ff2e93' },
    { id: 'bot_lime',    name: 'Volt Vector',    desc: 'Hex-armored scout with rotating lime gyro-ring.',   cost: 900,  accent: '#9cff00' },
    { id: 'bot_gold',    name: 'Giga Sovereign', desc: 'Prestige gold master droid with crown halo.',       cost: 1650, accent: '#ffd166' },
  ];

  const TRAILS = [
    { id: 'cyan',    name: 'Ion Cyan',    color: '#00f0ff', cost: 0 },
    { id: 'magenta', name: 'Plasma Pink', color: '#ff2e93', cost: 250 },
    { id: 'lime',    name: 'Volt Lime',   color: '#9cff00', cost: 350 },
    { id: 'gold',    name: 'Solar Gold',  color: '#ffd166', cost: 500 },
    { id: 'rainbow', name: 'RGB Prism',   color: 'rainbow', cost: 800 },
  ];

  const DISTRICTS = [
    {
      id: 'd1', num: 1, name: 'Switches & Waves',
      subtitle: 'Analogue vs Digital • Switches • Bits & Bytes',
      genre: 'Signal & Switch Lab',
      asset: 'd1_switchyard', color: '#00e8ff', estTime: '5 min',
      desc: 'Snap a continuous analogue wave into digital steps, sort analogue vs. digital items on a factory belt, and flip 3D binary switches.',
      steps: [
        'Part 1: Drag the slider right to turn the smooth pink analogue wave into digital binary steps, then click Lock Signal.',
        'Part 2: Click the Analogue (top) or Digital (bottom) chute to sort each rolling crate.',
        'Part 3: Complete the doubling columns (1, 2, 4, 8...) and flip 3D switches ON (1) to match the target number.'
      ]
    },
    {
      id: 'd2', num: 2, name: '4-Bit Hover Dash',
      subtitle: '4-Bit Binary ↔ Denary (0–15)',
      genre: '3D Neon Runner',
      asset: 'd2_nibble_dash', color: '#38bdf8', estTime: '7 min',
      desc: 'Race through 12 glowing gates by converting 4-bit binary (8, 4, 2, 1) and denary numbers.',
      steps: [
        'For Number Gates: Click the 4 switches (8, 4, 2, 1) — or press keys 1–4 — until they add up to the target number.',
        'For Binary Gates (like 1011): Add the 1s together and click the matching Lane (or press A / W / D).',
        'Press Space (or click Boost) to smash through early for extra speed points!'
      ]
    },
    {
      id: 'd3', num: 3, name: '8-Bit Byte Blast',
      subtitle: '8-Bit Place Values (128..1) & Conversions',
      genre: 'Untimed Combo Puzzle',
      asset: 'd3_byte_blast', color: '#ff3b9a', estTime: '10 min',
      desc: 'No timer! Take your time mastering 8-bit binary (0–255) and stack glowing Foil Multiplier Cards.',
      steps: [
        'Rounds 1–7: Click the 8 switches (128 down to 1) so the lit values add up to the gold Target number, then click Detonate Byte.',
        'Rounds 8–12: Add up the lit 1 switches, type the Denary total, and click Decode Byte.',
        'Every 3 solves, draft a Foil Multiplier Card to explode your score!'
      ]
    },
    {
      id: 'd4', num: 4, name: '8-Bit Signal Defense',
      subtitle: 'Fast 8-Bit Conversions (0–255)',
      genre: 'Turret Defense',
      asset: 'd4_packet_patch', color: '#a3f71b', estTime: '8 min',
      desc: 'Stop glitched packets from reaching your Server Hub by converting their 8-bit or Denary IDs across 4 waves.',
      steps: [
        'Click any drifting Glitch Packet to aim your turret (the closest packet locks automatically).',
        'Convert its number using the 8 switches (or type the Denary value), then click Fire Patch Lightning.',
        'Between waves, spend Wave Energy on upgrades like Time Dilator or Chain Lightning!'
      ]
    },
    {
      id: 'd5', num: 5, name: 'Pixels, Colours, Text & Sound',
      subtitle: 'How Computers Represent Data in Binary',
      genre: '4 Interactive Mini-Labs',
      asset: 'd5_data_foundry', color: '#c084fc', estTime: '8 min',
      desc: 'Complete 4 short hands-on labs to see how binary builds images, RGB colours, ASCII letters, and digital sound.',
      steps: [
        'Lab 1 (Pixel Forge): Click cells in the highlighted row to convert the Denary number into 8 pixels.',
        'Lab 2 (RGB Orb) & Lab 3 (ASCII): Mix Red/Green/Blue bytes to match the orb, then decode a 3-letter ASCII passkey.',
        'Lab 4 (Wave Synth): Flip 4-bit binary notes to match 4 → 7 → 11 → 15 and play your beat live!'
      ]
    },
    {
      id: 'd6', num: 6, name: '10–16 Bit Gigacore',
      subtitle: 'Larger Binary Numbers (256 → 32,768) + Sandbox',
      genre: '3D Mainframe Finale',
      asset: 'd6_gigacore', color: '#ffd166', estTime: '9+ min',
      desc: 'Discover why 8 bits max out at 255, expand up to 16 bits (65,535), and unlock Endless Overclock & Sandbox.',
      steps: [
        'First, try filling all 8 switches (255) against lock 300 to trigger the 10-bit bus upgrade (+256 and +512).',
        'Use the colour-grouped 10-bit, 12-bit, and 16-bit switches to unlock all 10 Gigacore seals.',
        'Beat Level 6 to unlock Endless Overclock and the Free Pixel & Synth Creator Sandbox!'
      ]
    }
  ];

  // 12 Collectible 3D Data Shards across the Floating Archipelago!
  const HUB_SHARDS = [
    { id: 0,  title: 'Electronic Switches', body: 'Inside every CPU are billions of microscopic switches called transistors. Each switch has two states: OFF (0) or ON (1).' },
    { id: 1,  title: 'Base-2 vs Base-10',   body: 'Humans use Denary (base-10: digits 0–9, columns ×10). Computers use Binary (base-2: only 0 and 1, columns ×2).' },
    { id: 2,  title: 'Analogue vs Digital', body: 'Analogue signals are smooth and continuous (like sound in air). Digital signals snap onto exact discrete values.' },
    { id: 3,  title: 'What Is a Bit?',      body: 'Bit stands for "Binary Digit"—a single 0 or 1. It is the smallest unit of data in computing.' },
    { id: 4,  title: 'The 4-Bit Nibble',    body: '4 bits together make 1 Nibble (place values 8, 4, 2, 1), storing numbers from 0 (0000) to 15 (1111).' },
    { id: 5,  title: 'The 8-Bit Byte',      body: '8 bits make 1 Byte! Place values double right-to-left: 128, 64, 32, 16, 8, 4, 2, 1 — up to 255!' },
    { id: 6,  title: 'The Doubling Rule',   body: 'Adding just ONE extra bit to the left always DOUBLES the range of numbers a computer can represent!' },
    { id: 7,  title: 'Zero Counts Too!',    body: 'An 8-bit byte has 256 possible patterns (2⁸ = 256), representing numbers 0 through 255 because 00000000 is zero!' },
    { id: 8,  title: 'Binary Images',       body: 'Every digital image is a grid of pixels. In a black-and-white bitmap, 0 = dark pixel and 1 = bright pixel!' },
    { id: 9,  title: 'RGB Byte Colours',    body: 'Full-colour pixels mix three 8-bit bytes: Red (0–255), Green (0–255), and Blue (0–255) = 16.7 million colours!' },
    { id: 10, title: 'ASCII Text Codes',    body: 'Text is stored as binary numbers using ASCII: A = 65 (01000001), B = 66 (01000010), and so on!' },
    { id: 11, title: 'Digital Sound Waves', body: 'Microphones sample continuous analogue sound thousands of times per second, storing each wave height in binary!' },
  ];

  // 4 Interactive 3D NPC Cyber-Guides with real side quests!
  const NPCS = [
    {
      id: 'volt', name: 'Prof. Volt', role: 'Archipelago Engineer', color: '#00f0ff',
      greeting: 'Welcome to Sector 256! Fly your Hover-Bot across bridges or hit glowing Jump Pads to leap between islands!',
      questTitle: 'Shard Explorer',
      questDesc: 'Collect 5 glowing 3D Data Shards floating around the archipelago.',
      checkDone: (s) => s.collectedShards.length >= 5,
      progressText: (s) => `${Math.min(5, s.collectedShards.length)} / 5 Shards Collected`,
      rewardXP: 400, rewardCR: 350
    },
    {
      id: 'nova', name: 'Nova-8', role: 'Overclock Specialist', color: '#ff2e93',
      greeting: 'Think you know 128, 64, 32, 16, 8, 4, 2, 1 by heart? Flip PRO MODE on in the top bar for 2× Score & S+ Medals!',
      questTitle: 'Pro Mode Dare',
      questDesc: 'Complete ANY District while PRO MODE is turned on.',
      checkDone: (s) => Object.values(s.districts).some(d => d.proBest),
      progressText: (s) => Object.values(s.districts).some(d => d.proBest) ? '1 / 1 Pro Clear!' : '0 / 1 Pro Clear',
      rewardXP: 600, rewardCR: 500
    },
    {
      id: 'pixel', name: 'Pixel-Bot', role: 'Foundry Artist', color: '#c084fc',
      greeting: 'Every game sprite, neon colour, text message, and synth beat on your screen is secretly pure 0s and 1s!',
      questTitle: 'Byte Master',
      questDesc: 'Complete Districts 01, 02, and 03 to master 4-bit and 8-bit conversions.',
      checkDone: (s) => s.districts.d1.completed && s.districts.d2.completed && s.districts.d3.completed,
      progressText: (s) => `${['d1','d2','d3'].filter(k => s.districts[k].completed).length} / 3 Core Districts`,
      rewardXP: 500, rewardCR: 400
    },
    {
      id: 'archivist', name: 'Archivist 0xFF', role: 'Quantum Keeper', color: '#ffd166',
      greeting: 'An 8-bit byte caps out at 255. Power up all sectors and reboot the 16-bit Gigacore to become a Terabyte Architect!',
      questTitle: 'Archipelago Legend',
      questDesc: 'Collect all 12 Data Shards OR reboot the District 06 Gigacore.',
      checkDone: (s) => s.collectedShards.length >= 12 || s.districts.d6.completed,
      progressText: (s) => s.districts.d6.completed ? 'Gigacore Rebooted!' : `${s.collectedShards.length} / 12 Shards`,
      rewardXP: 900, rewardCR: 700
    }
  ];

  const DEFAULT_STATE = () => ({
    onboarded: false,
    callsign: 'NeonFalcon',
    firstName: '',
    xp: 0,
    credits: 150,
    skin: 'bot_cyan',
    unlockedSkins: ['bot_cyan'],
    trail: 'cyan',
    unlockedTrails: ['cyan'],
    proMode: false,
    reducedMotion: false,
    teacherUnlockAll: false,
    collectedShards: [],
    claimedQuests: [],
    startTime: Date.now(),
    districts: {
      d1: { unlocked: true,  completed: false, bestScore: 0, grade: null, proBest: false },
      d2: { unlocked: false, completed: false, bestScore: 0, grade: null, proBest: false },
      d3: { unlocked: false, completed: false, bestScore: 0, grade: null, proBest: false },
      d4: { unlocked: false, completed: false, bestScore: 0, grade: null, proBest: false },
      d5: { unlocked: false, completed: false, bestScore: 0, grade: null, proBest: false },
      d6: { unlocked: false, completed: false, bestScore: 0, grade: null, proBest: false },
    },
    skills: {
      fundamentals: { correct: 0, total: 0 },
      bit4:         { correct: 0, total: 0 },
      bit8:         { correct: 0, total: 0 },
      dataRep:      { correct: 0, total: 0 },
      largeBin:     { correct: 0, total: 0 },
    },
    endlessBest: 0,
  });

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return DEFAULT_STATE();
      const parsed = JSON.parse(raw);
      const base = DEFAULT_STATE();
      return {
        ...base, ...parsed,
        districts: { ...base.districts, ...(parsed.districts || {}) },
        skills: { ...base.skills, ...(parsed.skills || {}) },
        claimedQuests: parsed.claimedQuests || [],
      };
    } catch {
      return DEFAULT_STATE();
    }
  }

  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {} }
  function resetAll() {
    state = DEFAULT_STATE();
    try { localStorage.removeItem(SAVE_KEY); } catch {}
    save();
  }
  function get() { return state; }

  function getRank(xp = state.xp) {
    let cur = RANKS[0];
    for (const r of RANKS) if (xp >= r.minXP) cur = r;
    const next = RANKS[cur.id + 1] || null;
    const progress = next ? Math.min(1, (xp - cur.minXP) / (next.minXP - cur.minXP)) : 1;
    return { ...cur, next, progress };
  }

  function addRewards(xpGain, creditGain) {
    const oldRank = getRank().id;
    state.xp += Math.round(xpGain);
    state.credits += Math.round(creditGain);
    const newRank = getRank();
    save();
    return { rankedUp: newRank.id > oldRank, rank: newRank };
  }

  function recordSkill(skillKey, isCorrect) {
    if (!state.skills[skillKey]) return;
    state.skills[skillKey].total += 1;
    if (isCorrect) state.skills[skillKey].correct += 1;
    save();
  }

  function computeGrade(accuracy, proUsed) {
    if (accuracy >= 0.90 && proUsed) return 'S+';
    if (accuracy >= 0.88) return 'S';
    if (accuracy >= 0.76) return 'A';
    if (accuracy >= 0.60) return 'B';
    return 'C';
  }
  const GRADE_ORDER = { null: 0, C: 1, B: 2, A: 3, S: 4, 'S+': 5 };

  function completeDistrict(districtId, score, accuracy, proUsed) {
    const d = state.districts[districtId];
    if (!d) return { rankedUp: false, unlockedNext: null, grade: 'B' };
    const firstClear = !d.completed;
    d.completed = true;
    const grade = computeGrade(accuracy, proUsed);
    if (score > d.bestScore) d.bestScore = Math.round(score);
    if (GRADE_ORDER[grade] > GRADE_ORDER[d.grade]) d.grade = grade;
    if (proUsed) d.proBest = true;

    const idx = DISTRICTS.findIndex(x => x.id === districtId);
    let unlockedNext = null;
    if (idx >= 0 && idx < DISTRICTS.length - 1) {
      const nextId = DISTRICTS[idx + 1].id;
      if (!state.districts[nextId].unlocked) {
        state.districts[nextId].unlocked = true;
        unlockedNext = DISTRICTS[idx + 1];
      }
    }

    const xpBonus = Math.round(score + (firstClear ? 550 : 140));
    const creditBonus = Math.round((score * 0.15) + (firstClear ? 240 : 70));
    const res = addRewards(xpBonus, creditBonus);
    save();
    return { ...res, grade, firstClear, xpBonus, creditBonus, unlockedNext };
  }

  function collectShard(shardId) {
    if (state.collectedShards.includes(shardId)) return false;
    state.collectedShards.push(shardId);
    addRewards(180, 95);
    save();
    return true;
  }

  function claimQuest(npcId) {
    if (state.claimedQuests.includes(npcId)) return null;
    const npc = NPCS.find(n => n.id === npcId);
    if (!npc || !npc.checkDone(state)) return null;
    state.claimedQuests.push(npcId);
    const res = addRewards(npc.rewardXP, npc.rewardCR);
    save();
    return { ...res, npc };
  }

  function isDistrictUnlocked(id) {
    return sessionTeacherUnlockAll || !!(state.districts[id] && state.districts[id].unlocked);
  }

  function setTeacherUnlockAll(val) {
    sessionTeacherUnlockAll = !!val;
  }
  function isTeacherUnlockAll() {
    return sessionTeacherUnlockAll;
  }

  function getLeaderboard() {
    const entries = AI_RIVALS.map(r => ({ ...r, isPlayer: false }));
    entries.push({ name: state.callsign, xp: state.xp, bot: state.skin, isPlayer: true });
    entries.sort((a, b) => b.xp - a.xp);
    return entries.map((e, i) => ({ ...e, pos: i + 1, rank: getRank(e.xp) }));
  }

  function getVerificationCode() {
    const doneMask = DISTRICTS.reduce((acc, d, i) => acc | (state.districts[d.id].completed ? (1 << i) : 0), 0);
    const tot = Object.values(state.skills).reduce((s, v) => s + v.total, 0);
    const cor = Object.values(state.skills).reduce((s, v) => s + v.correct, 0);
    const pct = tot > 0 ? Math.round((cor / tot) * 100) : 0;
    const rankCode = getRank().code.replace('0x', '');
    return `BR2-${doneMask.toString(16).toUpperCase().padStart(2, '0')}-${pct.toString().padStart(2, '0')}P-${rankCode}`;
  }

  return {
    CALLSIGN_PREFIXES, CALLSIGN_NOUNS, RANKS, BOT_SKINS, TRAILS, DISTRICTS, HUB_SHARDS, NPCS,
    get, save, resetAll, getRank, addRewards, recordSkill, completeDistrict,
    collectShard, claimQuest, isDistrictUnlocked, setTeacherUnlockAll, isTeacherUnlockAll, getLeaderboard, getVerificationCode
  };
})();
