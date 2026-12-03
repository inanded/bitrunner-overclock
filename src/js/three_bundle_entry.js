import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

window.THREE = THREE;

// Base64 GLB loader & cache — 100% offline zero-CORS Blender 3D models!
const loader = new GLTFLoader();
const cache = {};
const pending = {};

function base64ToArrayBuffer(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

window.GLBStore = {
  load(key) {
    if (cache[key]) return Promise.resolve(cache[key].clone(true));
    if (pending[key]) return pending[key].then(g => g.clone(true));
    const b64 = window.GLB_ASSETS && window.GLB_ASSETS[key];
    if (!b64) return Promise.resolve(new THREE.Group());
    pending[key] = new Promise((resolve) => {
      try {
        const ab = base64ToArrayBuffer(b64);
        loader.parse(ab, '', (gltf) => {
          const scene = gltf.scene || new THREE.Group();
          scene.traverse((obj) => {
            if (obj.isMesh && obj.material) {
              const m = obj.material;
              if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) {
                m.emissiveIntensity = Math.min(2.2, Math.max(1.1, m.emissiveIntensity || 1.4));
              }
            }
          });
          cache[key] = scene;
          resolve(scene);
        }, () => resolve(new THREE.Group()));
      } catch {
        resolve(new THREE.Group());
      }
    });
    return pending[key].then(g => g.clone(true));
  },
  preloadAll() {
    if (!window.GLB_ASSETS) return Promise.resolve();
    return Promise.all(Object.keys(window.GLB_ASSETS).map(k => this.load(k)));
  }
};
