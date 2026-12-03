import fs from 'fs';
import path from 'path';
import * as esbuild from 'esbuild';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'assets', 'rendered');
const GLB_DIR = path.join(ROOT, 'assets', 'glb');
const AUDIO_DIR = path.join(ROOT, 'assets', 'audio');
const FONTS_DIR = path.join(ROOT, 'assets', 'fonts');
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

// 2. Self-host Space Grotesk & JetBrains Mono variable WOFF2 fonts inline (100% offline!)
let inlineFontsCss = '';
if (fs.existsSync(FONTS_DIR)) {
  const fontSpecs = [
    { family: 'Space Grotesk', file: 'space-grotesk-latin.woff2', weight: '300 700' },
    { family: 'JetBrains Mono', file: 'jetbrains-mono-latin.woff2', weight: '400 800' },
  ];
  for (const f of fontSpecs) {
    const p = path.join(FONTS_DIR, f.file);
    if (fs.existsSync(p)) {
      const b64 = fs.readFileSync(p).toString('base64');
      inlineFontsCss += `@font-face{font-family:"${f.family}";font-style:normal;font-weight:${f.weight};font-display:swap;src:url("data:font/woff2;base64,${b64}") format("woff2");}\n`;
    }
  }
}

// 3. Embed Blender-rendered 2D UI WebP icons
const assets = {};
for (const file of fs.readdirSync(ASSETS_DIR).filter(f => f.endsWith('.webp') && !f.startsWith('_test') && f !== 'hub_island.webp')) {
  const key = path.basename(file, '.webp');
  assets[key] = `data:image/webp;base64,${fs.readFileSync(path.join(ASSETS_DIR, file)).toString('base64')}`;
}

// 4. Embed 12 real Blender 3.6 GLB 3D binary models as base64
const glbAssets = {};
for (const file of fs.readdirSync(GLB_DIR).filter(f => f.endsWith('.glb'))) {
  const key = path.basename(file, '.glb');
  glbAssets[key] = fs.readFileSync(path.join(GLB_DIR, file)).toString('base64');
}

// 5. Embed ElevenLabs MP3 clips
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

// 6. Load CSS & modular game JS
const css = fs.readFileSync(path.join(SRC_DIR, 'styles.css'), 'utf8');
const jsOrder = [
  'audio.js', 'state.js', 'particles.js', 'hub.js', 'main.js',
  'd1_switchyard.js', 'd2_nibble_dash.js', 'd3_byte_blast.js',
  'd4_packet_patch.js', 'd5_data_foundry.js', 'd6_gigacore.js',
];
const rawGameJs = jsOrder.map(f => `\n/* ===== ${f} ===== */\n` + fs.readFileSync(path.join(SRC_DIR, 'js', f), 'utf8')).join('\n');
const gameMin = await esbuild.transform(rawGameJs, { minify: true, target: 'es2020' });
const inlineGameJs = gameMin.code;

// 7. Assemble single 100% offline standalone HTML
let html = fs.readFileSync(path.join(SRC_DIR, 'index.template.html'), 'utf8');
html = html.replace('/*__INLINE_FONTS__*/', () => inlineFontsCss);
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
console.log(`Built BITRUNNER // OVERCLOCK 3D (Impeccable Polish)!`);
console.log(`  Self-hosted WOFF2 fonts:      ${(inlineFontsCss.length / 1024).toFixed(1)} KB`);
console.log(`  Three.js + GLTFLoader bundle: ${(threeJs.length / 1024).toFixed(1)} KB`);
console.log(`  Real 3D Blender GLB models:   ${Object.keys(glbAssets).length}`);
console.log(`  2D Blender WebP UI icons:     ${Object.keys(assets).length}`);
console.log(`  ElevenLabs MP3 audio clips:   ${Object.keys(voiceClips).length}`);
console.log(`  Final standalone HTML size:   ${sizeKB} KB`);
