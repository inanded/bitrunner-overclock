// BITRUNNER 3D — Year 7 Calibrated Game State, Ranks, NPC Quests, 12 Fact Shards & School-Safe Bot Names

const GameState = (() => {
  const SAVE_KEY = 'bitrunner_overclock_v4';
  let sessionTeacherUnlockAll = false;
  let sessionTeacherAuthed = false;

  const CALLSIGN_PREFIXES = [
    'Neon', 'Cyber', 'Hyper', 'Pixel', 'Turbo', 'Rocket', 'Pulse', 'Nova',
    'Solar', 'Astro', 'Prism', 'Logic', 'Vector', 'Sonic', 'Spark', 'Cobalt'
  ];
  const CALLSIGN_NOUNS = [
    'Falcon', 'Byte', 'Nibble', 'Fox', 'Comet', 'Runner', 'Spark', 'Nova',
    'Volt', 'Circuit', 'Prism', 'Orbit', 'Matrix', 'Beacon', 'Swift', 'Core'
  ];

  // Fixed KS3 Units Hierarchy: Spark -> Bit (1) -> Nibble (4) -> Byte (8) -> KB -> MB -> GB -> TB
  const RANKS = [
    { id: 0, code: 'Rank 1', name: 'Spark',           minXP: 0,     emblem: 'rank_bronze', color: '#ff8a4c' },
    { id: 1, code: 'Rank 2', name: 'Bit Scout',       minXP: 600,   emblem: 'rank_bronze', color: '#ffad42' },
    { id: 2, code: 'Rank 3', name: 'Nibble Cadet',    minXP: 1600,  emblem: 'rank_silver', color: '#7dd3fc' },
    { id: 3, code: 'Rank 4', name: 'Byte Runner',     minXP: 3200,  emblem: 'rank_silver', color: '#00e8ff' },
    { id: 4, code: 'Rank 5', name: 'Kilobyte Ace',    minXP: 5600,  emblem: 'rank_gold',   color: '#ff3b9a' },
    { id: 5, code: 'Rank 6', name: 'Megabyte Star',   minXP: 8800,  emblem: 'rank_gold',   color: '#c084fc' },
    { id: 6, code: 'Rank 7', name: 'Gigabyte Pro',    minXP: 13000, emblem: 'rank_prism',  color: '#a3f71b' },
    { id: 7, code: 'Rank 8', name: 'Terabyte Legend', minXP: 18500, emblem: 'rank_prism',  color: '#ffd166' },
  ];

  const AI_RIVALS = [
    { name: 'MiniBit-01', xp: 550,   bot: 'bot_cyan' },
    { name: 'GlitchFox',  xp: 1450,  bot: 'bot_magenta' },
    { name: 'NanoOwl',    xp: 2700,  bot: 'bot_lime' },
    { name: 'PulseBot',   xp: 4300,  bot: 'bot_cyan' },
    { name: 'ByteKite',   xp: 6200,  bot: 'bot_magenta' },
    { name: 'BitSpark',   xp: 8400,  bot: 'bot_lime' },
    { name: 'VoltLynx',   xp: 10900, bot: 'bot_magenta' },
    { name: 'PrismCore',  xp: 13800, bot: 'bot_gold' },
    { name: 'NovaByte',   xp: 16900, bot: 'bot_gold' },
    { name: 'GigaPrime',  xp: 20500, bot: 'bot_gold' },
  ];

  const BOT_SKINS = [
    { id: 'bot_cyan',    name: 'Aero-01',     desc: 'Starter cyan hover-bot with glowing thrusters.',      cost: 0,    accent: '#00e8ff' },
    { id: 'bot_magenta', name: 'Neon Pulse',  desc: 'Sleek black racer with bright pink wings.',           cost: 450,  accent: '#ff3b9a' },
    { id: 'bot_lime',    name: 'Volt Vector', desc: 'Green armoured scout with a spinning power ring.',    cost: 900,  accent: '#a3f71b' },
    { id: 'bot_gold',    name: 'Giga Crown',  desc: 'Champion gold bot with a glowing halo ring.',         cost: 1650, accent: '#ffd166' },
  ];

  const TRAILS = [
    { id: 'cyan',    name: 'Ion Cyan',    color: '#00e8ff', cost: 0 },
    { id: 'magenta', name: 'Plasma Pink', color: '#ff3b9a', cost: 250 },
    { id: 'lime',    name: 'Volt Lime',   color: '#a3f71b', cost: 350 },
    { id: 'gold',    name: 'Solar Gold',  color: '#ffd166', cost: 500 },
    { id: 'rainbow', name: 'RGB Prism',   color: 'rainbow', cost: 800 },
  ];

  const DISTRICTS = [
    {
      id: 'd1', num: 1, name: 'Switches & Waves',
      subtitle: 'Analogue vs Digital · Bits & Bytes · Sampling',
      genre: '4 Interactive Mini-Lessons',
      asset: 'd1_switchyard', color: '#00e8ff', estTime: '6 min',
      desc: 'Compare smooth analogue dials with digital 0/1 switches, scan 6 everyday gadgets, build 4-bit numbers with dot cards, and sample a sound wave.',
      steps: [
        'Parts 1 & 2: Test a smooth dimmer vs. a 0/1 light switch, then scan 6 everyday devices to sort Analogue from Digital.',
        'Part 3: Spot the ×2 binary doubling rule and flip visual dot-card switches to build 4-bit numbers.',
        'Part 4: Click 5 probes along a sound wave to save it as digital binary numbers.'
      ]
    },
    {
      id: 'd2', num: 2, name: '4-Bit Hover Dash',
      subtitle: '4-Bit Binary ↔ Denary (0–15)',
      genre: '3D Neon Runner',
      asset: 'd2_nibble_dash', color: '#38bdf8', estTime: '5 min',
      desc: 'Complete 2 untimed warm-ups, then race through 10 glowing gates using 4-bit binary (8, 4, 2, 1).',
      steps: [
        'Number Gates: Flip the 4 switches (8, 4, 2, 1) so the lit place values add up to the target number.',
        'Binary Gates (like 1011): Add the glowing 1 columns and click the matching Lane (or press A / W / D).',
        'Press Space (or click Boost) to smash through early — or use Pause / Calm Pace anytime!'
      ]
    },
    {
      id: 'd3', num: 3, name: '8-Bit Byte Blast',
      subtitle: '8-Bit Place Values (128..1) & Conversions',
      genre: 'Untimed Combo Puzzle',
      asset: 'd3_byte_blast', color: '#ff3b9a', estTime: '7 min',
      desc: 'No timer! Master 8-bit binary (0–255) across 8 rounds with a guided Biggest-First trick and Bonus Power Cards.',
      steps: [
        'Rounds 1–2 (Guided): Follow the gold TRY arrows to learn the left-to-right Biggest-First trick.',
        'Rounds 3–5 (Solo): Build 8-bit bytes yourself, including the max byte 255 (1111 1111), and click Lock In Byte.',
        'Rounds 6–8 (Decode): Tap glowing 1 columns to add them up, then pick Bonus Power Cards to multiply your score!'
      ]
    },
    {
      id: 'd4', num: 4, name: '8-Bit Signal Defense',
      subtitle: 'Fast 8-Bit Conversions (0–255)',
      genre: 'Turret Defense',
      asset: 'd4_packet_patch', color: '#a3f71b', estTime: '6 min',
      desc: 'Fix glitched 8-bit data bytes before they reach your Server Hub across 3 action waves!',
      steps: [
        'Click any drifting Glitch Packet (or press Q for Next Packet) to aim your Shield Turret.',
        'Build the 8-bit byte — or decode the binary into Denary — then click Fire Patch Lightning.',
        'Between waves, spend Energy on upgrades like Slow-Mo Field or Chain Lightning!'
      ]
    },
    {
      id: 'd5', num: 5, name: 'Pixels, Colours, Text & Sound',
      subtitle: 'How Computers Store Data in Binary',
      genre: '4 Interactive Studios',
      asset: 'd5_data_foundry', color: '#c084fc', estTime: '8 min',
      desc: 'Complete 4 short hands-on studios to see how 0s and 1s build images, RGB colours, ASCII letters, and digital sound.',
      steps: [
        '1. Images & 2. Colours: Paint 8-pixel rows from binary bytes, then mix Red, Green & Blue light spotlights.',
        '3. Text (ASCII): Convert 3 binary bytes into Denary numbers and look up each letter in the ASCII table.',
        '4. Sound: Set 4-bit binary wave heights and compare Low vs. High sample detail!'
      ]
    },
    {
      id: 'd6', num: 6, name: '10–16 Bit Gigacore',
      subtitle: 'Larger Binary Numbers (256 → 32,768) + Sandbox',
      genre: '3D Mainframe Finale',
      asset: 'd6_gigacore', color: '#ffd166', estTime: '6 min',
      desc: 'Prove why 8 bits stop at 255, unlock 10-bit, 12-bit, and 16-bit columns (up to 65,535), and open the Creator Sandbox!',
      steps: [
        'First, turn all 8 switches ON (255) against target 300 to prove an 8-Bit Overflow and unlock extra bits.',
        'Use the colour-grouped 4-bit nibbles to solve 10-bit, 12-bit, and 16-bit Gigacore locks.',
        'Complete Level 6 to unlock Endless Overclock and the Free Pixel & Sound Creator Sandbox!'
      ]
    }
  ];

  // 12 Collectible 3D Fact Shards across the Floating Islands
  const HUB_SHARDS = [
    { id: 0,  title: 'Electronic Switches', body: 'Inside every CPU are billions of microscopic switches called transistors. Each switch has two states: OFF (0) or ON (1).' },
    { id: 1,  title: 'Base-2 vs Base-10',   body: 'Humans use Denary (base-10: digits 0–9, columns ×10). Computers use Binary (base-2: only 0 and 1, columns ×2).' },
    { id: 2,  title: 'Analogue vs Digital', body: 'Analogue signals change smoothly with infinite in-between values. Digital signals jump between separate fixed steps.' },
    { id: 3,  title: 'What Is a Bit?',      body: 'Bit stands for "Binary Digit" — a single 0 or 1. It is the smallest unit of data in computing.' },
    { id: 4,  title: 'The 4-Bit Nibble',    body: '4 bits together make 1 Nibble (place values 8, 4, 2, 1), storing 16 numbers from 0 (0000) to 15 (1111).' },
    { id: 5,  title: 'The 8-Bit Byte',      body: '8 bits make 1 Byte! Place values double right-to-left: 128, 64, 32, 16, 8, 4, 2, 1 — up to 255!' },
    { id: 6,  title: 'The Doubling Rule',   body: 'Adding just ONE extra bit to the left always DOUBLES how many numbers a computer can represent!' },
    { id: 7,  title: 'Zero Counts Too!',    body: 'An 8-bit byte has 256 possible patterns (0 through 255) because 0000 0000 is zero!' },
    { id: 8,  title: 'Binary Images',       body: 'Every digital image is a grid of pixels. In a black-and-white bitmap, 0 = dark pixel and 1 = lit pixel!' },
    { id: 9,  title: 'RGB Byte Colours',    body: 'Screen pixels mix three 8-bit bytes of light: Red (0–255), Green (0–255), and Blue (0–255) = 16.7 million colours!' },
    { id: 10, title: 'ASCII Text Codes',    body: 'Standard ASCII assigns every letter a 7-bit code stored in an 8-bit byte: A = 65 (0100 0001), B = 66 (0100 0010).' },
    { id: 11, title: 'Digital Sound Waves', body: 'Microphones sample continuous sound waves thousands of times per second, storing each wave height in binary!' },
  ];

  // 4 Interactive 3D NPC Guides with classroom side quests
  const NPCS = [
    {
      id: 'volt', name: 'Prof. Volt', role: 'Island Engineer', color: '#00e8ff',
      greeting: 'Welcome to Bitrunner! Fly your hover-bot across the glowing bridges, or click any Level badge to jump straight there!',
      questTitle: 'Fact Shard Explorer',
      questDesc: 'Collect 5 glowing 3D Fact Shards floating around the islands.',
      checkDone: (s) => s.collectedShards.length >= 5,
      progressText: (s) => `${Math.min(5, s.collectedShards.length)} / 5 Shards Collected`,
      rewardXP: 400, rewardCR: 350
    },
    {
      id: 'nova', name: 'Nova-8', role: 'Pro Challenge Coach', color: '#ff3b9a',
      greeting: 'Know 128, 64, 32, 16, 8, 4, 2, 1 by heart? Flip Hints: ON to PRO 2× in the top bar for double score and S+ Medals!',
      questTitle: 'Pro Mode Dare',
      questDesc: 'Complete ANY Level while PRO 2× mode is turned on.',
      checkDone: (s) => Object.values(s.districts).some(d => d.proBest),
      progressText: (s) => Object.values(s.districts).some(d => d.proBest) ? '1 / 1 Pro Clear!' : '0 / 1 Pro Clear',
      rewardXP: 600, rewardCR: 500
    },
    {
      id: 'pixel', name: 'Pixel-Bot', role: 'Studio Artist', color: '#c084fc',
      greeting: 'Every game sprite, screen colour, text message, and sound wave on your computer is stored as 0s and 1s!',
      questTitle: 'Core Binary Master',
      questDesc: 'Complete Levels 1, 2, and 3 to master 4-bit and 8-bit binary.',
      checkDone: (s) => s.districts.d1.completed && s.districts.d2.completed && s.districts.d3.completed,
      progressText: (s) => `${['d1','d2','d3'].filter(k => s.districts[k].completed).length} / 3 Core Levels`,
      rewardXP: 500, rewardCR: 400
    },
    {
      id: 'archivist', name: 'Keeper Max', role: 'Gigacore Guide', color: '#ffd166',
      greeting: 'An 8-bit byte can only count up to 255. Power up all 6 islands and reboot the 16-bit Gigacore to become a Terabyte Legend!',
      questTitle: 'Island Legend',
      questDesc: 'Collect all 12 Fact Shards OR complete Level 6 (10–16 Bit Gigacore).',
      checkDone: (s) => s.collectedShards.length >= 12 || s.districts.d6.completed,
      progressText: (s) => s.districts.d6.completed ? 'Level 6 Complete!' : `${s.collectedShards.length} / 12 Shards`,
      rewardXP: 900, rewardCR: 700
    }
  ];

  const prefersReduced = () => {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch { return false; }
  };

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
    reducedMotion: prefersReduced(),
    untimedMode: false,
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
    sessionTeacherUnlockAll = false;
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

  function setTeacherUnlockAll(val) { sessionTeacherUnlockAll = !!val; }
  function isTeacherUnlockAll() { return sessionTeacherUnlockAll; }
  function setTeacherAuthed(val) { sessionTeacherAuthed = !!val; }
  function isTeacherAuthed() { return sessionTeacherAuthed; }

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
    const rankNum = (getRank().id + 1).toString().padStart(2, '0');
    return `BR3-${doneMask.toString(16).toUpperCase().padStart(2, '0')}-${pct.toString().padStart(2, '0')}P-R${rankNum}`;
  }

  return {
    CALLSIGN_PREFIXES, CALLSIGN_NOUNS, RANKS, BOT_SKINS, TRAILS, DISTRICTS, HUB_SHARDS, NPCS,
    get, save, resetAll, getRank, addRewards, recordSkill, completeDistrict,
    collectShard, claimQuest, isDistrictUnlocked, setTeacherUnlockAll, isTeacherUnlockAll,
    setTeacherAuthed, isTeacherAuthed, getLeaderboard, getVerificationCode
  };
})();
