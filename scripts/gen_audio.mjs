import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const ENV_PATH = path.join(ROOT, '.env');
const OUT_DIR = path.join(ROOT, 'assets', 'audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Read ELEVENLABS_API_KEY safely from .env without ever printing it
function loadApiKey() {
  if (!fs.existsSync(ENV_PATH)) throw new Error('.env file not found');
  const lines = fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('ELEVENLABS_API_KEY=')) {
      const val = trimmed.slice('ELEVENLABS_API_KEY='.length).trim().replace(/^["']|["']$/g, '');
      if (val) return val;
    }
  }
  throw new Error('ELEVENLABS_API_KEY is empty in .env');
}

const API_KEY = loadApiKey();
const HEADERS = { 'xi-api-key': API_KEY, 'Content-Type': 'application/json' };

// Pick a crisp, energetic, British/modern voice if available (fallback to standard premade voice ID)
async function pickVoiceId() {
  // Known popular ElevenLabs premade IDs (Alice - crisp British, Charlie, George, Sarah, Jessica)
  const preferredNames = ['alice', 'charlie', 'jessica', 'george', 'aria', 'sarah', 'liam', 'callum'];
  try {
    const res = await fetch('https://api.elevenlabs.io/v1/voices', { headers: { 'xi-api-key': API_KEY } });
    if (res.ok) {
      const data = await res.json();
      const voices = data.voices || [];
      for (const pref of preferredNames) {
        const hit = voices.find(v => (v.name || '').toLowerCase().includes(pref));
        if (hit) {
          console.log(`Selected voice: ${hit.name} (${hit.voice_id})`);
          return hit.voice_id;
        }
      }
      if (voices.length > 0) {
        console.log(`Selected voice: ${voices[0].name} (${voices[0].voice_id})`);
        return voices[0].voice_id;
      }
    } else {
      console.log(`Voices list returned HTTP ${res.status}; using default Alice premade voice ID.`);
    }
  } catch {
    console.log('Could not list voices; using default Alice premade voice ID.');
  }
  return 'Xb7hH8MSUJpSbSDYk0k2'; // Alice (clear British narrator)
}

const VOICE_LINES = [
  { id: 'welcome',        text: 'Welcome to Bitrunner! Click Level 1, or explore the islands to collect binary fact shards.' },
  { id: 'd1_intro',       text: 'Level 1: Switches and Waves! Spot analogue and digital signals, then build numbers with binary switches.' },
  { id: 'd2_intro',       text: 'Level 2: Four-Bit Hover Dash! Convert four-bit binary to smash straight through every gate.' },
  { id: 'd3_intro',       text: 'Level 3: Eight-Bit Byte Blast! Take your time building eight-bit numbers and collect bonus power cards.' },
  { id: 'd4_intro',       text: 'Level 4: Eight-Bit Signal Defense! Lock onto glitched packets and fix their binary bytes before they hit your server.' },
  { id: 'd5_intro',       text: 'Level 5: Pixels, Colours, Text and Sound! Discover how binary builds everything on your screen.' },
  { id: 'd6_intro',       text: 'Level 6: The Gigacore! Eight bits only reach 255 — time to unlock ten, twelve, and sixteen bits!' },
  { id: 'overdrive',      text: 'Brilliant streak! Overdrive!' },
  { id: 'district_clear', text: 'Level complete! Brilliant binary work!' },
  { id: 'rank_up',        text: 'Rank up! You just unlocked a new badge!' },
  { id: 'overflow',       text: 'Eight-bit overflow! Time to add extra bits!' },
  { id: 'gigacore_win',   text: 'You did it! You mastered sixteen-bit binary and powered up every island!' },
];

const SFX_PROMPTS = [
  { id: 'sfx_jump_pad',  prompt: 'Futuristic sci-fi anti-gravity jump pad whoosh upward boost, clean bright arcade game sound effect', dur: 0.9 },
  { id: 'sfx_gate_smash',prompt: 'Crisp holographic crystal glass shatter with uplifting arcade synth sparkle, bright game sound effect', dur: 0.9 },
  { id: 'sfx_overflow',  prompt: 'Epic futuristic sci-fi reactor power surge bass sweep rising into triumphant digital chime', dur: 1.5 },
];

async function generateTTS(voiceId, item) {
  const outFile = path.join(OUT_DIR, `${item.id}.mp3`);
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_22050_32`;
  const res = await fetch(url, {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify({
      text: item.text,
      model_id: 'eleven_turbo_v2_5',
      voice_settings: { stability: 0.48, similarity_boost: 0.78, style: 0.35, use_speaker_boost: true }
    })
  });
  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`TTS failed for ${item.id} (HTTP ${res.status}): ${errTxt.slice(0, 180)}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outFile, buf);
  console.log(`  [TTS] ${item.id}.mp3 (${(buf.length / 1024).toFixed(1)} KB)`);
}

async function generateSFX(item) {
  const outFile = path.join(OUT_DIR, `${item.id}.mp3`);
  if (fs.existsSync(outFile)) {
    console.log(`  [SFX] Kept existing ${item.id}.mp3`);
    return;
  }
  const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_22050_32', {
    method: 'POST',
    headers: HEADERS,
    body: JSON.stringify({
      text: item.prompt,
      duration_seconds: item.dur,
      prompt_influence: 0.45
    })
  });
  if (!res.ok) {
    console.log(`  [SFX] Skipped ${item.id} (HTTP ${res.status} — Sound Generation permission may not be enabled)`);
    return;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outFile, buf);
  console.log(`  [SFX] ${item.id}.mp3 (${(buf.length / 1024).toFixed(1)} KB)`);
}

async function main() {
  console.log('=== ELEVENLABS STUDIO AUDIO PACK GENERATOR ===');
  const voiceId = await pickVoiceId();
  for (const item of VOICE_LINES) {
    await generateTTS(voiceId, item);
  }
  for (const sfx of SFX_PROMPTS) {
    await generateSFX(sfx);
  }
  const all = fs.readdirSync(OUT_DIR).filter(f => f.endsWith('.mp3'));
  const totalKB = all.reduce((s, f) => s + fs.statSync(path.join(OUT_DIR, f)).size, 0) / 1024;
  console.log(`=== COMPLETE: ${all.length} MP3 clips (${totalKB.toFixed(1)} KB total) ===`);
}

main().catch(err => {
  console.error('ERROR:', err.message);
  process.exit(1);
});
