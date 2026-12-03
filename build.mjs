import fs from 'fs';
import path from 'path';
import * as esbuild from 'esbuild';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'assets', 'rendered');
const GLB_DIR = path.join(ROOT, 'assets', 'glb');
const AUDIO_DIR = path.join(ROOT, 'assets', 'audio');
const SRC_DIR = path.join(ROOT, 'src');

const OUT_MAIN = path.join(ROOT, 'BitRunner_Overclock.html');
const OUT_INDEX = path.join(ROOT, 'index.html');
const OUT_ARTIFACT = 'C:\\Users\\AdminM\\.gemini\\antigravity\\brain\\86545424-72e2-4810-b4f2-d345b762c070\\BitRunner_Overclock.html';

// 1. Bundle & minify Three.js + GLTFLoader + GLBStore offline via esbuild
const threeBuild = await esbuild.build({
  entryPoints: [path.join(SRC_DIR, 'js', 'three_bundle_entry.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  write: false,
});
const threeJs = threeBuild.outputFiles[0].text;

// 2. Embed Blender-rendered 2D UI WebP icons (exclude old hub_island since hub is now real-time 3D!)
const assets = {};
for (const file of fs.readdirSync(ASSETS_DIR).filter(f => f.endsWith('.webp') && !f.startsWith('_test') && f !== 'hub_island.webp')) {
  const key = path.basename(file, '.webp');
  assets[key] = `data:image/webp;base64,${fs.readFileSync(path.join(ASSETS_DIR, file)).toString('base64')}`;
}

// 3. Embed 12 real Blender 3.6 GLB 3D binary models as base64
const glbAssets = {};
for (const file of fs.readdirSync(GLB_DIR).filter(f => f.endsWith('.glb'))) {
  const key = path.basename(file, '.glb');
  glbAssets[key] = fs.readFileSync(path.join(GLB_DIR, file)).toString('base64');
}

// 4. Optional ElevenLabs MP3 clips if present
const voiceClips = {};
if (fs.existsSync(AUDIO_DIR)) {
  for (const file of fs.readdirSync(AUDIO_DIR).filter(f => f.endsWith('.mp3'))) {
    voiceClips[path.basename(file, '.mp3')] = `data:audio/mpeg;base64,${fs.readFileSync(path.join(AUDIO_DIR, file)).toString('base64')}`;
  }
}

const inlineAssetsJs =
  `window.ASSETS = ${JSON.stringify(assets)};\n` +
  `window.GLB_ASSETS = ${JSON.stringify(glbAssets)};\n` +
  `window.VOICE_CLIPS = ${JSON.stringify(voiceClips)};\n`;

// 5. Load CSS & modular game JS
const css = fs.readFileSync(path.join(SRC_DIR, 'styles.css'), 'utf8');
const jsOrder = [
  'audio.js', 'state.js', 'particles.js', 'hub.js', 'main.js',
  'd1_switchyard.js', 'd2_nibble_dash.js', 'd3_byte_blast.js',
  'd4_packet_patch.js', 'd5_data_foundry.js', 'd6_gigacore.js',
];
const rawGameJs = jsOrder.map(f => `\n/* ===== ${f} ===== */\n` + fs.readFileSync(path.join(SRC_DIR, 'js', f), 'utf8')).join('\n');

// Minify game JS cleanly too so file stays super lean & fast!
const gameMin = await esbuild.transform(rawGameJs, { minify: true, target: 'es2020' });
const inlineGameJs = gameMin.code;

// 6. Assemble single 100% offline standalone HTML
let html = fs.readFileSync(path.join(SRC_DIR, 'index.template.html'), 'utf8');
html = html.replace('/*__INLINE_CSS__*/', () => css);
html = html.replace('/*__INLINE_THREE__*/', () => threeJs);
html = html.replace('/*__INLINE_ASSETS__*/', () => inlineAssetsJs);
html = html.replace('/*__INLINE_JS__*/', () => inlineGameJs);

fs.writeFileSync(OUT_MAIN, html, 'utf8');
fs.writeFileSync(OUT_INDEX, html, 'utf8');
if (fs.existsSync(path.dirname(OUT_ARTIFACT))) {
  fs.writeFileSync(OUT_ARTIFACT, html, 'utf8');
}

const sizeKB = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built BITRUNNER // OVERCLOCK v2.0!`);
console.log(`  Three.js + GLTFLoader bundle: ${(threeJs.length / 1024).toFixed(1)} KB`);
console.log(`  Real 3D Blender GLB models:   ${Object.keys(glbAssets).length}`);
console.log(`  2D Blender WebP UI icons:     ${Object.keys(assets).length}`);
console.log(`  ElevenLabs MP3 audio clips:   ${Object.keys(voiceClips).length}`);
console.log(`  Final standalone HTML size:   ${sizeKB} KB`);
