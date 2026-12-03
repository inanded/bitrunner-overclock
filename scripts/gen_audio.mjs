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
  { id: 'welcome',        text: 'Welcome to Sector 256, Bitrunner! Power up the islands!' },
  { id: 'd1_intro',       text: 'The Switchyard! Quantize the signal and sort analogue from digital.' },
  { id: 'd2_intro',       text: 'Nibble Dash! Match four-bit binary to smash every gate!' },
  { id: 'd3_intro',       text: 'Byte Blast! Build eight-bit bytes and stack massive multipliers!' },
  { id: 'd4_intro',       text: 'Packet Patch! Lock on and stabilize incoming eight-bit signals!' },
  { id: 'd5_intro',       text: 'The Data Foundry! Pixels, colours, text, and sound, all powered by binary.' },
  { id: 'd6_intro',       text: 'Gigacore Reboot! Time to push past eight bits!' },
  { id: 'overdrive',      text: 'Overdrive!' },
  { id: 'district_clear', text: 'District online! Awesome engineering!' },
  { id: 'rank_up',        text: 'Rank up! New cyber tier unlocked!' },
  { id: 'overflow',       text: 'Eight-bit overflow detected! Expanding to ten-bit bus!' },
  { id: 'gigacore_win',   text: 'Gigacore rebooted! Sector 256 is fully online!' },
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
