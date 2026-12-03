// BITRUNNER // OVERCLOCK v2.0 — Real-Time 3D Explorable Open-World Archipelago (Three.js + Blender GLB)
// Features: 3rd-person drivable 3D Hover-Bot, Jump Pads, 12 3D Shards, 4 NPC Quest Guides, Dynamic Lighting & Camera Orbit!

const HubWorld = (() => {
  let host = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let active = false;
  let rafId = null;
  let clock = null;
  let t = 0;

  // Player 3D Hover-Bot physics & state
  let botPivot = null;
  let botMesh = null;
  let loadedSkin = null;
  const bot = {
    x: -14, y: 0.4, z: 7.5,
    vx: 0, vy: 0, vz: 0,
    yaw: 0.6,
    onGround: true,
    jumpArc: null, // { sx, sy, sz, ex, ey, ez, p, dur }
    autoTarget: null, // { x, z, onArrive }
  };

  // Camera orbit state
  let camYaw = 0.0;
  let camPitch = 0.56;
  let camDist = 14.5;
  let dragging = false;
  let dragMoved = false;
  let lastMouse = { x: 0, y: 0 };

  // World interactive entities
  const ISLANDS = [
    { id: 'workshop', x: 0,    y: 0.6, z: 0,    r: 5.4, color: 0xffd166, hex: '#ffd166', label: 'Bot Workshop' },
    { id: 'd1',       x: -14,  y: 0.0, z: 7.5,  r: 5.2, color: 0x00f0ff, hex: '#00f0ff', label: '01 Switchyard',    glb: 'd1_switchyard' },
    { id: 'd2',       x: -12,  y: 0.8, z: -7.5, r: 5.2, color: 0x38bdf8, hex: '#38bdf8', label: '02 Nibble Dash',   glb: 'd2_nibble_dash' },
    { id: 'd3',       x: 0,    y: 1.5, z: -13.5,r: 5.4, color: 0xff2e93, hex: '#ff2e93', label: '03 Byte Blast',    glb: 'd3_byte_blast' },
    { id: 'd4',       x: 13.5, y: 1.0, z: -7.0, r: 5.2, color: 0x9cff00, hex: '#9cff00', label: '04 Packet Patch',  glb: 'd4_packet_patch' },
    { id: 'd5',       x: 14.5, y: 0.4, z: 7.5,  r: 5.2, color: 0xc084fc, hex: '#c084fc', label: '05 Data Foundry',  glb: 'd5_data_foundry' },
    { id: 'd6',       x: 0.5,  y: 2.2, z: 14.0, r: 6.0, color: 0xffd166, hex: '#ffd166', label: '06 Gigacore',      glb: 'd6_gigacore' },
  ];

  const BRIDGES = [
    ['d1', 'd2'], ['d2', 'd3'], ['d3', 'd4'], ['d4', 'd5'], ['d5', 'd6'],
    ['d1', 'workshop'], ['d2', 'workshop'], ['d3', 'workshop'], ['d4', 'workshop'], ['d5', 'workshop'], ['d6', 'workshop']
  ];

  // Bouncy 3D Launch Jump Pads connecting islands directly!
  const JUMP_PADS = [
    { from: 'd1', to: 'd2', ox: -1.8, oz: -3.2 },
    { from: 'd2', to: 'd3', ox: 2.8,  oz: -2.2 },
    { from: 'd3', to: 'd4', ox: 3.2,  oz: 1.4  },
    { from: 'd4', to: 'd5', ox: 1.5,  oz: 3.2  },
    { from: 'd5', to: 'd6', ox: -2.8, oz: 2.2  },
    { from: 'workshop', to: 'd6', ox: 0.2, oz: 3.8 },
  ];

  // 4 Friendly 3D NPC Cyber-Guides positioned on islands
  const NPC_SPOTS = [
    { id: 'volt',      island: 'd1',       ox: 2.6,  oz: 2.0 },
    { id: 'nova',      island: 'd3',       ox: -2.8, oz: 1.8 },
    { id: 'pixel',     island: 'd5',       ox: -2.5, oz: -2.2 },
    { id: 'archivist', island: 'workshop', ox: -2.9, oz: -2.0 },
  ];

  // 12 Floating 3D Data Shards across bridges and overlooks
  const SHARD_COORDS = [
    { id: 0,  a: 'd1', b: 'workshop', frac: 0.45 },
    { id: 1,  a: 'd1', b: 'd2',       frac: 0.50 },
    { id: 2,  a: 'd2', b: 'workshop', frac: 0.50 },
    { id: 3,  a: 'd2', b: 'd3',       frac: 0.50 },
    { id: 4,  a: 'd3', b: 'workshop', frac: 0.48 },
    { id: 5,  a: 'd3', b: 'd4',       frac: 0.50 },
    { id: 6,  a: 'd4', b: 'workshop', frac: 0.50 },
    { id: 7,  a: 'd4', b: 'd5',       frac: 0.50 },
    { id: 8,  a: 'd5', b: 'workshop', frac: 0.50 },
    { id: 9,  a: 'd5', b: 'd6',       frac: 0.50 },
    { id: 10, a: 'd6', b: 'workshop', frac: 0.52 },
    { id: 11, a: 'workshop', b: 'workshop', frac: 0, ox: 3.0, oz: 2.2 },
  ];

  let islandMap = {};
  let islandVisuals = {}; // { id: { landmark, lockDome, beacon, light, ring } }
  let bridgePulses = [];
  let shardObjs = [];
  let npcObjs = [];
  let jumpPadObjs = [];
  let trailParticles = [];
  let keys = {};
  let nearInteract = null; // { kind: 'district'|'workshop'|'npc', id, label, color }
  let clickableMeshes = [];
  let raycaster = null;

  function init() {
    host = document.getElementById('hub-3d-mount');
    if (!host || !window.THREE) return;

    ISLANDS.forEach(isl => { islandMap[isl.id] = isl; });
    clock = new THREE.Clock();
    raycaster = new THREE.Raycaster();

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a18);
    scene.fog = new THREE.FogExp2(0x060a18, 0.0155);

    camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.2, 220);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    buildLightingAndSky();
    buildArchipelago();
    buildBot();

    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', (e) => {
      if (!active) return;
      camDist = Math.max(8, Math.min(26, camDist + e.deltaY * 0.01));
    }, { passive: true });

    resize();
  }

  function buildLightingAndSky() {
    scene.add(new THREE.HemisphereLight(0x88ccff, 0x161238, 0.95));

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(18, 32, 16);
    scene.add(keyLight);

    const cyanRim = new THREE.DirectionalLight(0x00f0ff, 0.95);
    cyanRim.position.set(-24, 14, -12);
    scene.add(cyanRim);

    const magRim = new THREE.DirectionalLight(0xff2e93, 0.75);
    magRim.position.set(22, 10, -24);
    scene.add(magRim);

    // Subtle glowing cyber horizon grid far below the floating islands
    const grid = new THREE.GridHelper(130, 44, 0x00f0ff, 0x162447);
    grid.position.y = -7.5;
    grid.material.transparent = true;
    grid.material.opacity = 0.28;
    scene.add(grid);

    // 700 Twinkling 3D Cosmic Stars
    const starGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(700 * 3);
    const col = new Float32Array(700 * 3);
    const palette = [new THREE.Color(0x00f0ff), new THREE.Color(0xff2e93), new THREE.Color(0xffd166), new THREE.Color(0xe2f1ff)];
    for (let i = 0; i < 700; i++) {
      const r = 42 + Math.random() * 68;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.35) * Math.PI * 0.85;
      pos[i * 3]     = Math.cos(theta) * Math.cos(phi) * r;
      pos[i * 3 + 1] = Math.sin(phi) * r + 8;
      pos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
      const c = palette[i % palette.length];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const starMat = new THREE.PointsMaterial({ size: 0.48, vertexColors: true, transparent: true, opacity: 0.85 });
    scene.add(new THREE.Points(starGeo, starMat));
  }

  function buildArchipelago() {
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x131d38, roughness: 0.38, metalness: 0.28 });
    const deckMat  = new THREE.MeshStandardMaterial({ color: 0x1d2b4f, roughness: 0.32, metalness: 0.32 });
    const darkMat  = new THREE.MeshStandardMaterial({ color: 0x090e1d, roughness: 0.45, metalness: 0.35 });

    // 1. Build 7 Floating Sculpted Hexagonal Islands
    ISLANDS.forEach((isl) => {
      const g = new THREE.Group();
      g.position.set(isl.x, isl.y, isl.z);

      // Outer hex plateau
      const top = new THREE.Mesh(new THREE.CylinderGeometry(isl.r, isl.r * 0.92, 1.0, 6), slateMat);
      top.position.y = -0.5;
      top.userData = { clickKind: 'island', islandId: isl.id };
      g.add(top);
      clickableMeshes.push(top);

      // Inner slightly raised cyber deck
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(isl.r * 0.83, isl.r * 0.86, 0.16, 6), deckMat);
      deck.position.y = 0.08;
      g.add(deck);

      // Glowing perimeter hex ring
      const glowMat = new THREE.MeshStandardMaterial({
        color: isl.color, emissive: isl.color, emissiveIntensity: 1.5, roughness: 0.2
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(isl.r * 0.90, 0.10, 8, 6), glowMat);
      ring.rotation.x = Math.PI / 2;
      ring.rotation.z = Math.PI / 6;
      ring.position.y = 0.06;
      g.add(ring);

      // Inverted crystal floating underbelly
      const under = new THREE.Mesh(new THREE.ConeGeometry(isl.r * 0.84, 3.6, 6), darkMat);
      under.rotation.x = Math.PI;
      under.position.y = -2.8;
      g.add(under);
      const crystalTip = new THREE.Mesh(new THREE.ConeGeometry(isl.r * 0.36, 1.9, 6), glowMat);
      crystalTip.rotation.x = Math.PI;
      crystalTip.position.y = -4.9;
      g.add(crystalTip);

      // Decorative neon crystals around outer rim
      for (let k = 0; k < 3; k++) {
        const ang = k * (Math.PI * 2 / 3) + 0.4;
        const cMesh = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.3 + (k % 2) * 0.4, 5), glowMat);
        cMesh.position.set(Math.cos(ang) * (isl.r * 0.78), 0.7, Math.sin(ang) * (isl.r * 0.78));
        cMesh.rotation.z = (k - 1) * 0.18;
        g.add(cMesh);
      }

      // Soft translucent holographic sky-beacon pillar
      const beaconMat = new THREE.MeshBasicMaterial({
        color: isl.color, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false
      });
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 11, 16, 1, true), beaconMat);
      beacon.position.y = 5.6;
      g.add(beacon);

      // Subtle local point light on each island
      const ptLight = new THREE.PointLight(isl.color, 2.2, 13);
      ptLight.position.y = 2.6;
      g.add(ptLight);

      // Holo-Lock Dome (shown only when district is locked)
      const lockMat = new THREE.MeshBasicMaterial({
        color: 0xff2e93, wireframe: true, transparent: true, opacity: 0.32
      });
      const lockDome = new THREE.Mesh(new THREE.IcosahedronGeometry(2.35, 1), lockMat);
      lockDome.position.y = 1.8;
      lockDome.visible = false;
      g.add(lockDome);

      // Load real Blender 3D Landmark GLB on District pads (or Workshop Hologram Ring)
      const landmarkHolder = new THREE.Group();
      landmarkHolder.position.y = 0.18;
      g.add(landmarkHolder);

      if (isl.glb) {
        GLBStore.load(isl.glb).then((m) => {
          m.scale.setScalar(1.38);
          landmarkHolder.add(m);
        });
      } else {
        // Central Bot Workshop rotating gold holographic portal ring!
        const wRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.08, 12, 32), glowMat);
        wRing1.position.y = 2.0;
        const wRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.20, 0.06, 12, 28),
          new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.5 }));
        wRing2.position.y = 2.0;
        wRing2.rotation.y = Math.PI / 2;
        landmarkHolder.add(wRing1, wRing2);
      }

      islandVisuals[isl.id] = { group: g, landmark: landmarkHolder, lockDome, beacon, light: ptLight, ring };
      scene.add(g);
    });

    // 2. Elevated Neon Conduit Bridges + Moving Energy Orbs
    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x162244, roughness: 0.35, metalness: 0.4 });
    const bridgeRailMat = new THREE.MeshStandardMaterial({ color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.4 });
    BRIDGES.forEach(([aId, bId], idx) => {
      const A = islandMap[aId], B = islandMap[bId];
      const vA = new THREE.Vector3(A.x, A.y, A.z);
      const vB = new THREE.Vector3(B.x, B.y, B.z);
      const dir = new THREE.Vector3().subVectors(vB, vA);
      const len = dir.length();
      const mid = new THREE.Vector3().addVectors(vA, vB).multiplyScalar(0.5);

      const bridge = new THREE.Group();
      bridge.position.copy(mid);
      bridge.lookAt(vB);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, Math.max(1, len - 7.8)), bridgeDeckMat);
      deck.position.y = -0.10;
      bridge.add(deck);

      for (const rx of [-0.78, 0.78]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, Math.max(1, len - 7.8)), bridgeRailMat);
        rail.position.set(rx, 0.04, 0);
        bridge.add(rail);
      }
      scene.add(bridge);

      // Glowing traveling data orb along each bridge
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff })
      );
      scene.add(orb);
      bridgePulses.push({ aId, bId, vA, vB, orb, phase: idx * 0.21 });
    });

    // 3. Bouncy 3D Launch Jump Pads!
    const padMat = new THREE.MeshStandardMaterial({ color: 0x9cff00, emissive: 0x9cff00, emissiveIntensity: 1.8 });
    JUMP_PADS.forEach((jp) => {
      const src = islandMap[jp.from], dst = islandMap[jp.to];
      const x = src.x + jp.ox, y = src.y + 0.18, z = src.z + jp.oz;
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 0.20, 12), darkMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 20), padMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.14;
      const chevron = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.55, 4), padMat);
      chevron.position.y = 0.65;
      g.add(base, ring, chevron);
      scene.add(g);
      jumpPadObjs.push({ x, y, z, dst, ring, chevron, cooldown: 0 });
    });

    // 4. Twelve Floating 3D Blender Data Shards
    SHARD_COORDS.forEach((sc) => {
      const A = islandMap[sc.a], B = islandMap[sc.b];
      const x = sc.ox !== undefined ? A.x + sc.ox : A.x + (B.x - A.x) * sc.frac;
      const y = (A.y + (B.y - A.y) * sc.frac) + 1.05;
      const z = sc.oz !== undefined ? A.z + sc.oz : A.z + (B.z - A.z) * sc.frac;
      const holder = new THREE.Group();
      holder.position.set(x, y, z);
      GLBStore.load('shard').then(m => { m.scale.setScalar(0.85); holder.add(m); });
      scene.add(holder);
      shardObjs.push({ id: sc.id, x, y, z, holder });
    });

    // 5. Four Friendly 3D Blender NPC Cyber-Guides!
    NPC_SPOTS.forEach((spot) => {
      const isl = islandMap[spot.island];
      const npcInfo = GameState.NPCS.find(n => n.id === spot.id);
      const x = isl.x + spot.ox, y = isl.y + 0.16, z = isl.z + spot.oz;
      const holder = new THREE.Group();
      holder.position.set(x, y, z);
      holder.lookAt(isl.x, y, isl.z);

      GLBStore.load('npc_guide').then(m => {
        m.scale.setScalar(0.82);
        holder.add(m);
      });

      // Floating Quest Beacon Diamond above NPC's head
      const qMat = new THREE.MeshStandardMaterial({
        color: npcInfo.color, emissive: npcInfo.color, emissiveIntensity: 2.0
      });
      const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), qMat);
      marker.position.y = 2.35;
      holder.add(marker);

      // Clickable invisible cylinder around NPC
      const hitCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 2.5, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitCyl.position.y = 1.25;
      hitCyl.userData = { clickKind: 'npc', npcId: spot.id, x, z };
      holder.add(hitCyl);
      clickableMeshes.push(hitCyl);

      scene.add(holder);
      npcObjs.push({ id: spot.id, info: npcInfo, x, y, z, holder, marker });
    });
  }

  function buildBot() {
    botPivot = new THREE.Group();
    botPivot.position.set(bot.x, bot.y, bot.z);
    // Subtle glowing under-light on player's Hover-Bot
    const bLight = new THREE.PointLight(0x00f0ff, 2.4, 8);
    bLight.position.y = 0.6;
    botPivot.add(bLight);
    scene.add(botPivot);
    syncBotSkin();
  }

  function syncBotSkin() {
    if (!botPivot) return;
    const skin = GameState.get().skin;
    if (skin === loadedSkin && botMesh) return;
    loadedSkin = skin;
    if (botMesh) { botPivot.remove(botMesh); botMesh = null; }
    GLBStore.load(skin).then((m) => {
      if (loadedSkin !== skin) return;
      m.scale.setScalar(0.92);
      botMesh = m;
      botPivot.add(m);
    });
  }

  function spawnTrailParticle() {
    if (!scene || GameState.get().reducedMotion) return;
    const st = GameState.get();
    const tr = GameState.TRAILS.find(x => x.id === st.trail) || GameState.TRAILS[0];
    const col = tr.color === 'rainbow' ? new THREE.Color().setHSL((t * 0.4) % 1, 1, 0.55) : new THREE.Color(tr.color);
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 })
    );
    mesh.position.set(
      bot.x + (Math.random() - 0.5) * 0.25,
      bot.y + 0.25,
      bot.z + (Math.random() - 0.5) * 0.25
    );
    scene.add(mesh);
    trailParticles.push({ mesh, life: 1.0 });
    if (trailParticles.length > 42) {
      const old = trailParticles.shift();
      scene.remove(old.mesh);
    }
  }

  function getGroundHeight(x, z) {
    // Check if over any hex island
    for (const isl of ISLANDS) {
      const d = Math.hypot(x - isl.x, z - isl.z);
      if (d <= isl.r + 0.55) return { onDeck: true, y: isl.y + 0.22 };
    }
    // Check if over any connecting bridge corridor
    for (const [aId, bId] of BRIDGES) {
      const A = islandMap[aId], B = islandMap[bId];
      const abx = B.x - A.x, abz = B.z - A.z;
      const lenSq = abx * abx + abz * abz;
      let u = ((x - A.x) * abx + (z - A.z) * abz) / lenSq;
      if (u >= 0 && u <= 1) {
        const px = A.x + abx * u, pz = A.z + abz * u;
        if (Math.hypot(x - px, z - pz) <= 1.45) {
          return { onDeck: true, y: A.y + (B.y - A.y) * u + 0.16 };
        }
      }
    }
    return { onDeck: false, y: -1 };
  }

  function onKeyDown(e) {
    if (!active || document.querySelector('.modal-backdrop.open')) return;
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) {
      bot.autoTarget = null;
    }
    if (k === ' ' && bot.onGround && !bot.jumpArc) {
      e.preventDefault();
      bot.vy = 0.24;
      bot.onGround = false;
      SoundFX.click();
    }
    if ((k === 'e' || k === 'enter') && nearInteract) {
      e.preventDefault();
      triggerInteract(nearInteract);
    }
  }
  function onKeyUp(e) { keys[e.key.toLowerCase()] = false; }

  function onPointerDown(e) {
    if (!active) return;
    SoundFX.unlock();
    dragging = true;
    dragMoved = false;
    lastMouse = { x: e.clientX, y: e.clientY };
  }

  function onPointerMove(e) {
    if (!active || !dragging) return;
    const dx = e.clientX - lastMouse.x;
    const dy = e.clientY - lastMouse.y;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    camYaw -= dx * 0.007;
    camPitch = Math.max(0.28, Math.min(1.05, camPitch + dy * 0.005));
    lastMouse = { x: e.clientX, y: e.clientY };
  }

  function onPointerUp(e) {
    if (!active || !dragging) return;
    dragging = false;
    if (dragMoved || !renderer) return;
    // Raycast click to auto-pilot to clicked island or NPC!
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    if (hits.length > 0) {
      const ud = hits[0].object.userData;
      SoundFX.click();
      if (ud.clickKind === 'npc') {
        flyToPoint(ud.x, ud.z, () => App.openNPC(ud.npcId));
      } else if (ud.clickKind === 'island') {
        flyToDistrict(ud.islandId, true);
      }
    }
  }

  function flyToPoint(x, z, onArrive = null) {
    bot.autoTarget = { x, z, onArrive };
  }

  function flyToDistrict(id, launchOnArrive = false) {
    const isl = islandMap[id];
    if (!isl) return;
    // If far away, launch smoothly in a scenic hover-arc right onto the island pad!
    const dist = Math.hypot(bot.x - isl.x, bot.z - isl.z);
    if (dist < 4.5 && launchOnArrive) {
      if (id === 'workshop') App.openWorkshop();
      else if (GameState.isDistrictUnlocked(id)) App.launchDistrict(id);
      else FX.toast('Sector Locked', 'Complete the previous district to power this sector!', '#ffd166');
      return;
    }
    SoundFX.jumpPad();
    bot.jumpArc = {
      sx: bot.x, sy: bot.y, sz: bot.z,
      ex: isl.x, ey: isl.y + 0.3, ez: isl.z + (id === 'workshop' ? 2.2 : 2.3),
      p: 0, dur: Math.min(1.1, Math.max(0.45, dist * 0.04)),
      onLand: () => {
        if (launchOnArrive) {
          if (id === 'workshop') App.openWorkshop();
          else if (GameState.isDistrictUnlocked(id)) App.launchDistrict(id);
          else FX.toast('Sector Locked', 'Complete the previous district first!', '#ffd166');
        }
      }
    };
  }

  function triggerInteract(item) {
    SoundFX.click();
    if (item.kind === 'workshop') App.openWorkshop();
    else if (item.kind === 'npc') App.openNPC(item.id);
    else if (item.kind === 'district') {
      if (GameState.isDistrictUnlocked(item.id)) App.launchDistrict(item.id);
      else {
        SoundFX.softBump();
        FX.toast('Sector Locked', 'Complete the previous district to unlock this portal!', '#ffd166');
      }
    }
  }

  function update(dt) {
    t += dt;
    const reduced = GameState.get().reducedMotion;

    // Camera keyboard orbit Q/E
    if (keys['q']) camYaw += 1.6 * dt;
    if (keys['e'] && !nearInteract) camYaw -= 1.6 * dt;

    // 1. Player Bot movement (Jump Arc OR Free 3D Steering / Auto-pilot)
    if (bot.jumpArc) {
      const a = bot.jumpArc;
      a.p += dt / a.dur;
      const u = Math.min(1, a.p);
      bot.x = a.sx + (a.ex - a.sx) * u;
      bot.z = a.sz + (a.ez - a.sz) * u;
      const arcH = Math.sin(u * Math.PI) * 5.2;
      bot.y = a.sy + (a.ey - a.sy) * u + arcH;
      bot.yaw = Math.atan2(a.ex - a.sx, a.ez - a.sz);
      if (Math.random() < 0.6) spawnTrailParticle();
      if (u >= 1) {
        const cb = a.onLand;
        bot.jumpArc = null;
        bot.onGround = true;
        if (cb) cb();
      }
    } else {
      let ix = 0, iz = 0;
      if (keys['w'] || keys['arrowup']) iz -= 1;
      if (keys['s'] || keys['arrowdown']) iz += 1;
      if (keys['a'] || keys['arrowleft']) ix -= 1;
      if (keys['d'] || keys['arrowright']) ix += 1;

      const moveSpeed = 11.0;
      if (ix !== 0 || iz !== 0) {
        const len = Math.hypot(ix, iz);
        ix /= len; iz /= len;
        // Rotate movement by camera yaw
        const sinY = Math.sin(camYaw), cosY = Math.cos(camYaw);
        const wx = ix * cosY + iz * sinY;
        const wz = -ix * sinY + iz * cosY;
        bot.vx += (wx * moveSpeed - bot.vx) * Math.min(1, 10 * dt);
        bot.vz += (wz * moveSpeed - bot.vz) * Math.min(1, 10 * dt);
        bot.yaw = Math.atan2(bot.vx, bot.vz);
      } else if (bot.autoTarget) {
        const dx = bot.autoTarget.x - bot.x;
        const dz = bot.autoTarget.z - bot.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.2) {
          const cb = bot.autoTarget.onArrive;
          bot.autoTarget = null;
          bot.vx *= 0.3; bot.vz *= 0.3;
          if (cb) cb();
        } else {
          bot.vx = (dx / dist) * moveSpeed;
          bot.vz = (dz / dist) * moveSpeed;
          bot.yaw = Math.atan2(bot.vx, bot.vz);
        }
      } else {
        bot.vx *= Math.pow(0.05, dt);
        bot.vz *= Math.pow(0.05, dt);
      }

      const nx = bot.x + bot.vx * dt;
      const nz = bot.z + bot.vz * dt;
      const gnd = getGroundHeight(nx, nz);
      if (gnd.onDeck) {
        bot.x = nx;
        bot.z = nz;
        if (bot.onGround) {
          bot.y += (gnd.y - bot.y) * Math.min(1, 14 * dt);
        } else {
          bot.vy -= 0.72 * dt;
          bot.y += bot.vy;
          if (bot.y <= gnd.y) { bot.y = gnd.y; bot.vy = 0; bot.onGround = true; }
        }
      } else {
        // Gentle safety hover bumper along island/bridge edge so students never fall into void!
        bot.vx *= -0.25;
        bot.vz *= -0.25;
      }

      if (Math.hypot(bot.vx, bot.vz) > 1.2 && Math.random() < 0.45) spawnTrailParticle();
    }

    // Apply transform + 3D banking lean to Hover-Bot!
    if (botPivot) {
      const hoverBob = reduced ? 0 : Math.sin(t * 4.2) * 0.14;
      botPivot.position.set(bot.x, bot.y + hoverBob, bot.z);
      botPivot.rotation.y = bot.yaw;
      if (botMesh) {
        const speedMag = Math.min(1, Math.hypot(bot.vx, bot.vz) / 11);
        botMesh.rotation.x = speedMag * 0.22; // lean forward while boosting!
      }
    }

    // 2. Smooth 3rd-Person Chase Camera
    const targetCamX = bot.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
    const targetCamY = bot.y + Math.sin(camPitch) * camDist + 1.8;
    const targetCamZ = bot.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
    camera.position.x += (targetCamX - camera.position.x) * Math.min(1, 6.5 * dt);
    camera.position.y += (targetCamY - camera.position.y) * Math.min(1, 6.5 * dt);
    camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, 6.5 * dt);
    camera.lookAt(bot.x, bot.y + 1.2, bot.z);

    // 3. Animate Islands, Unlocked Beacons, Bridge Pulses, Shards, Jump Pads & NPCs
    const st = GameState.get();
    ISLANDS.forEach((isl) => {
      const vis = islandVisuals[isl.id];
      if (!vis) return;
      const unlocked = isl.id === 'workshop' || GameState.isDistrictUnlocked(isl.id);
      const completed = isl.id !== 'workshop' && st.districts[isl.id]?.completed;
      vis.lockDome.visible = !unlocked;
      if (!unlocked) vis.lockDome.rotation.y += 0.5 * dt;
      vis.beacon.visible = unlocked;
      vis.light.intensity = unlocked ? (completed ? 3.2 : 2.3) : 0.4;
      if (!reduced) {
        vis.landmark.rotation.y += (isl.id === 'd6' ? 0.55 : 0.35) * dt;
        if (isl.id === 'd6' || isl.id === 'workshop') {
          vis.landmark.position.y = 0.22 + Math.sin(t * 2.2) * 0.16;
        }
      }
    });

    bridgePulses.forEach((bp) => {
      const un = (bp.aId === 'workshop' || GameState.isDistrictUnlocked(bp.aId)) &&
                 (bp.bId === 'workshop' || GameState.isDistrictUnlocked(bp.bId));
      bp.orb.visible = un;
      if (un) {
        const u = (t * 0.35 + bp.phase) % 1;
        bp.orb.position.lerpVectors(bp.vA, bp.vB, u);
        bp.orb.position.y += 0.26;
      }
    });

    // Jump Pad trigger check!
    jumpPadObjs.forEach((jp) => {
      if (jp.cooldown > 0) jp.cooldown -= dt;
      if (!reduced) {
        jp.chevron.position.y = 0.6 + Math.sin(t * 5) * 0.14;
        jp.chevron.rotation.y += 2.2 * dt;
      }
      if (!bot.jumpArc && jp.cooldown <= 0 && Math.hypot(bot.x - jp.x, bot.z - jp.z) < 1.25) {
        jp.cooldown = 1.6;
        SoundFX.jumpPad();
        FX.toast('🚀 JUMP PAD LAUNCH!', `Soaring to ${jp.dst.label}!`, '#9cff00');
        bot.jumpArc = {
          sx: bot.x, sy: bot.y, sz: bot.z,
          ex: jp.dst.x, ey: jp.dst.y + 0.3, ez: jp.dst.z + 2.2,
          p: 0, dur: 0.85
        };
      }
    });

    // Collectible 3D Data Shards
    shardObjs.forEach((sh) => {
      const collected = st.collectedShards.includes(sh.id);
      sh.holder.visible = !collected;
      if (!collected) {
        if (!reduced) {
          sh.holder.rotation.y += 1.8 * dt;
          sh.holder.position.y = sh.y + Math.sin(t * 3 + sh.id) * 0.18;
        }
        if (Math.hypot(bot.x - sh.x, bot.z - sh.z) < 1.55) {
          if (GameState.collectShard(sh.id)) {
            SoundFX.shardPickup();
            FX.confetti(24);
            App.refreshTopBar();
            App.showShardFact(sh.id);
          }
        }
      }
    });

    // Friendly 3D NPCs
    npcObjs.forEach((n) => {
      const done = n.info.checkDone(st);
      const claimed = st.claimedQuests.includes(n.id);
      n.marker.visible = !claimed;
      if (!reduced) {
        n.marker.rotation.y += (done ? 4.0 : 1.5) * dt;
        n.marker.position.y = 2.35 + Math.sin(t * (done ? 6 : 3)) * 0.15;
      }
    });

    // Fade 3D trail particles
    for (let i = trailParticles.length - 1; i >= 0; i--) {
      const p = trailParticles[i];
      p.life -= 1.8 * dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
      p.mesh.material.opacity = Math.max(0, p.life * 0.8);
      if (p.life <= 0) {
        scene.remove(p.mesh);
        trailParticles.splice(i, 1);
      }
    }

    // Proximity Interaction Check (NPCs first, then Districts & Workshop)
    let found = null;
    for (const n of npcObjs) {
      if (Math.hypot(bot.x - n.x, bot.z - n.z) < 2.6) {
        found = { kind: 'npc', id: n.id, label: `Talk to ${n.info.name}`, color: n.info.color };
        break;
      }
    }
    if (!found) {
      for (const isl of ISLANDS) {
        if (Math.hypot(bot.x - isl.x, bot.z - isl.z) < isl.r * 0.78) {
          if (isl.id === 'workshop') {
            found = { kind: 'workshop', id: 'workshop', label: 'Open Bot Workshop', color: '#ffd166' };
          } else {
            const un = GameState.isDistrictUnlocked(isl.id);
            found = {
              kind: 'district', id: isl.id,
              label: un ? `Enter ${isl.label}` : `🔒 ${isl.label} (Locked)`,
              color: un ? isl.hex : '#94a9cf'
            };
          }
          break;
        }
      }
    }
    if ((found?.id || null) !== (nearInteract?.id || null) || (found?.label || null) !== (nearInteract?.label || null)) {
      nearInteract = found;
      renderActionPrompt();
    }
  }

  function renderActionPrompt() {
    const el = document.getElementById('hub-action-prompt');
    if (!el) return;
    if (!nearInteract) {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');
    el.style.borderColor = nearInteract.color;
    el.innerHTML = `
      <span class="kbd">E</span>
      <span style="font-weight:900;color:${nearInteract.color}">${nearInteract.label}</span>
    `;
    el.onclick = () => triggerInteract(nearInteract);
  }

  function renderQuickBar() {
    const bar = document.getElementById('hub-quick-strip');
    if (!bar) return;
    const st = GameState.get();
    bar.innerHTML = GameState.DISTRICTS.map(d => {
      const ds = st.districts[d.id];
      const un = GameState.isDistrictUnlocked(d.id);
      const grade = ds.grade ? `<span class="grade-pill ${ds.grade === 'S+' ? 'sp' : ''}">${ds.grade}</span>` : (un ? '' : '🔒');
      return `<button class="hub-quick-btn${!un ? ' locked' : ''}${ds.completed ? ' done' : ''}" onclick="HubWorld.flyToDistrict('${d.id}', true)">
        <span style="color:${d.color}">0${d.num}</span> ${d.name} ${grade}
      </button>`;
    }).join('') + `<button class="hub-quick-btn" style="border-color:rgba(255,209,102,0.6)" onclick="HubWorld.flyToDistrict('workshop', true)">🛠 Workshop</button>`;
  }

  function resize() {
    if (!renderer || !host) return;
    const w = Math.max(320, host.clientWidth || window.innerWidth);
    const h = Math.max(240, host.clientHeight || (window.innerHeight - 48));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function loop() {
    if (!active) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta());
    update(dt);
    renderer.render(scene, camera);
  }

  function show() {
    active = true;
    SoundFX.setMood('hub');
    syncBotSkin();
    renderQuickBar();
    renderActionPrompt();
    resize();
    setTimeout(resize, 120);
    if (!rafId) { clock.start(); loop(); }
  }

  function hide() {
    active = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  return { init, show, hide, flyToDistrict, syncBotSkin, renderQuickBar };
})();
