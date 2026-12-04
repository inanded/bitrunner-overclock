// BITRUNNER // OVERCLOCK 3D — Super-Clear 3D Open-World Level Map (Three.js + Blender GLB)
// Zero bouncing, crystal-clear floating 3D "LEVEL 1".."LEVEL 6" badges, Next-Level Play Card, and effortless Click-to-Play!

const HubWorld = (() => {
  let host = null;
  let labelLayer = null;
  let renderer = null, scene = null, camera = null;
  let active = false, rafId = null, clock = null, t = 0;

  let botPivot = null, botMesh = null, loadedSkin = null;
  const bot = {
    x: -14, y: 0.4, z: 7.5,
    vx: 0, vy: 0, vz: 0,
    yaw: 0.6,
    onGround: true,
    jumpArc: null,
    autoTarget: null,
  };

  // Gentle scenic default angle showing ALL 6 numbered islands clearly!
  let camYaw = 0.0;
  let camPitch = 0.66;
  let camDist = 20.5;
  let dragging = false, dragMoved = false;
  let lastMouse = { x: 0, y: 0 };

  const ISLANDS = [
    { id: 'workshop', x: 0,    y: 0.6, z: 0,     r: 5.4, color: 0xffd166, hex: '#ffd166', shortTag: 'WORKSHOP', label: 'Bot Workshop' },
    { id: 'd1',       x: -14,  y: 0.0, z: 7.5,   r: 5.4, color: 0x00e8ff, hex: '#00e8ff', shortTag: 'LEVEL 1',  label: 'Switches & Waves',  glb: 'd1_switchyard' },
    { id: 'd2',       x: -12,  y: 0.8, z: -7.5,  r: 5.4, color: 0x38bdf8, hex: '#38bdf8', shortTag: 'LEVEL 2',  label: '4-Bit Hover Dash',  glb: 'd2_nibble_dash' },
    { id: 'd3',       x: 0,    y: 1.5, z: -13.5, r: 5.6, color: 0xff3b9a, hex: '#ff3b9a', shortTag: 'LEVEL 3',  label: '8-Bit Byte Blast',  glb: 'd3_byte_blast' },
    { id: 'd4',       x: 13.5, y: 1.0, z: -7.0,  r: 5.4, color: 0xa3f71b, hex: '#a3f71b', shortTag: 'LEVEL 4',  label: '8-Bit Defense',     glb: 'd4_packet_patch' },
    { id: 'd5',       x: 14.5, y: 0.4, z: 7.5,   r: 5.4, color: 0xc084fc, hex: '#c084fc', shortTag: 'LEVEL 5',  label: 'Pixels, RGB & Sound', glb: 'd5_data_foundry' },
    { id: 'd6',       x: 0.5,  y: 2.2, z: 14.0,  r: 6.2, color: 0xffd166, hex: '#ffd166', shortTag: 'LEVEL 6',  label: '10–16 Bit Gigacore', glb: 'd6_gigacore' },
  ];

  const BRIDGES = [
    ['d1', 'd2'], ['d2', 'd3'], ['d3', 'd4'], ['d4', 'd5'], ['d5', 'd6'],
    ['d1', 'workshop'], ['d2', 'workshop'], ['d3', 'workshop'], ['d4', 'workshop'], ['d5', 'workshop'], ['d6', 'workshop']
  ];

  const NPC_SPOTS = [
    { id: 'volt',      island: 'd1',       ox: 2.9,  oz: 2.2 },
    { id: 'nova',      island: 'd3',       ox: -2.9, oz: 2.0 },
    { id: 'pixel',     island: 'd5',       ox: -2.7, oz: -2.3 },
    { id: 'archivist', island: 'workshop', ox: -3.0, oz: -2.1 },
  ];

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
    { id: 11, a: 'workshop', b: 'workshop', frac: 0, ox: 3.1, oz: 2.3 },
  ];

  let islandMap = {};
  let islandVisuals = {};
  let labelEls = {};
  let nextArrowMesh = null;
  let bridgePulses = [];
  let shardObjs = [];
  let npcObjs = [];
  let trailParticles = [];
  let keys = {};
  let nearInteract = null;
  let clickableMeshes = [];
  let raycaster = null;
  const projVec = new THREE.Vector3();
  let unlockAnim = null; // { fromIsl, toIsl, p, beamOrb, shattered, shards: [] }

  function getNextLevelId() {
    const st = GameState.get();
    for (const d of GameState.DISTRICTS) {
      if (!st.districts[d.id].completed) return d.id;
    }
    return 'd6';
  }

  function init() {
    host = document.getElementById('hub-3d-mount');
    labelLayer = document.getElementById('hub-3d-labels');
    if (!host || !window.THREE) return;

    ISLANDS.forEach(isl => { islandMap[isl.id] = isl; });
    clock = new THREE.Clock();
    raycaster = new THREE.Raycaster();

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a16);
    scene.fog = new THREE.FogExp2(0x060a16, 0.012);

    camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.2, 240);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    buildLightingAndSky();
    buildArchipelago();
    buildFloatingLabels();
    buildBot();

    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const dom = renderer.domElement;
    dom.addEventListener('webglcontextlost', (e) => { e.preventDefault(); }, false);
    dom.addEventListener('webglcontextrestored', () => { resize(); }, false);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', (e) => {
      if (!active) return;
      camDist = Math.max(12, Math.min(30, camDist + e.deltaY * 0.012));
    }, { passive: true });

    resize();
  }

  function buildLightingAndSky() {
    scene.add(new THREE.HemisphereLight(0x99dcff, 0x18143a, 1.05));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(18, 34, 16);
    scene.add(keyLight);

    const cyanRim = new THREE.DirectionalLight(0x00e8ff, 0.9);
    cyanRim.position.set(-24, 14, -12);
    scene.add(cyanRim);

    const magRim = new THREE.DirectionalLight(0xff3b9a, 0.72);
    magRim.position.set(22, 10, -24);
    scene.add(magRim);

    const grid = new THREE.GridHelper(130, 44, 0x00e8ff, 0x162447);
    grid.position.y = -7.5;
    grid.material.transparent = true;
    grid.material.opacity = 0.24;
    scene.add(grid);

    const starGeo = new THREE.BufferGeometry();
    const pos = new Float32Array(600 * 3);
    const col = new Float32Array(600 * 3);
    const pal = [new THREE.Color(0x00e8ff), new THREE.Color(0xff3b9a), new THREE.Color(0xffd166), new THREE.Color(0xe2f1ff)];
    for (let i = 0; i < 600; i++) {
      const r = 46 + Math.random() * 64;
      const th = Math.random() * Math.PI * 2;
      const ph = (Math.random() - 0.35) * Math.PI * 0.85;
      pos[i * 3] = Math.cos(th) * Math.cos(ph) * r;
      pos[i * 3 + 1] = Math.sin(ph) * r + 8;
      pos[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * r;
      const c = pal[i % pal.length];
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.46, vertexColors: true, transparent: true, opacity: 0.8 })));
  }

  function buildArchipelago() {
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x131d38, roughness: 0.38, metalness: 0.28 });
    const deckMat  = new THREE.MeshStandardMaterial({ color: 0x1d2b4f, roughness: 0.32, metalness: 0.32 });
    const darkMat  = new THREE.MeshStandardMaterial({ color: 0x090e1d, roughness: 0.45, metalness: 0.35 });

    ISLANDS.forEach((isl) => {
      const g = new THREE.Group();
      g.position.set(isl.x, isl.y, isl.z);

      const top = new THREE.Mesh(new THREE.CylinderGeometry(isl.r, isl.r * 0.92, 1.0, 6), slateMat);
      top.position.y = -0.5;
      top.userData = { clickKind: 'island', islandId: isl.id };
      g.add(top);
      clickableMeshes.push(top);

      const deck = new THREE.Mesh(new THREE.CylinderGeometry(isl.r * 0.84, isl.r * 0.87, 0.16, 6), deckMat);
      deck.position.y = 0.08;
      g.add(deck);

      const glowMat = new THREE.MeshStandardMaterial({ color: isl.color, emissive: isl.color, emissiveIntensity: 1.45, roughness: 0.2 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(isl.r * 0.91, 0.10, 8, 6), glowMat);
      ring.rotation.x = Math.PI / 2; ring.rotation.z = Math.PI / 6; ring.position.y = 0.07;
      g.add(ring);

      const under = new THREE.Mesh(new THREE.ConeGeometry(isl.r * 0.84, 3.5, 6), darkMat);
      under.rotation.x = Math.PI; under.position.y = -2.75; g.add(under);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(isl.r * 0.34, 1.8, 6), glowMat);
      tip.rotation.x = Math.PI; tip.position.y = -4.8; g.add(tip);

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.55, 10, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: isl.color, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false })
      );
      beacon.position.y = 5.2; g.add(beacon);

      const ptLight = new THREE.PointLight(isl.color, 2.2, 14);
      ptLight.position.y = 2.6; g.add(ptLight);

      const lockDome = new THREE.Mesh(
        new THREE.IcosahedronGeometry(2.35, 1),
        new THREE.MeshBasicMaterial({ color: 0xff3b9a, wireframe: true, transparent: true, opacity: 0.28 })
      );
      lockDome.position.y = 1.8; lockDome.visible = false; g.add(lockDome);

      const landmarkHolder = new THREE.Group();
      landmarkHolder.position.y = 0.18; g.add(landmarkHolder);

      if (isl.glb) {
        GLBStore.load(isl.glb).then((m) => { m.scale.setScalar(1.38); landmarkHolder.add(m); });
      } else {
        const w1 = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.08, 12, 32), glowMat); w1.position.y = 2.0;
        const w2 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.06, 12, 28), new THREE.MeshStandardMaterial({ color: 0x00e8ff, emissive: 0x00e8ff, emissiveIntensity: 1.4 }));
        w2.position.y = 2.0; w2.rotation.y = Math.PI / 2;
        landmarkHolder.add(w1, w2);
      }

      islandVisuals[isl.id] = { group: g, landmark: landmarkHolder, lockDome, beacon, light: ptLight, ring };
      scene.add(g);
    });

    // Big Golden Down-Arrow Marker hovering above your current NEXT LEVEL!
    nextArrowMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 1.5, 4),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xffd166, emissiveIntensity: 1.9 })
    );
    nextArrowMesh.rotation.x = Math.PI;
    scene.add(nextArrowMesh);

    // Wide, comfortable Glowing Conduit Bridges (2.6 units wide so driving feels effortless!)
    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x172448, roughness: 0.35, metalness: 0.4 });
    const bridgeRailMat = new THREE.MeshStandardMaterial({ color: 0x00e8ff, emissive: 0x00e8ff, emissiveIntensity: 1.25 });
    BRIDGES.forEach(([aId, bId], idx) => {
      const A = islandMap[aId], B = islandMap[bId];
      const vA = new THREE.Vector3(A.x, A.y, A.z);
      const vB = new THREE.Vector3(B.x, B.y, B.z);
      const len = vA.distanceTo(vB);
      const mid = new THREE.Vector3().addVectors(vA, vB).multiplyScalar(0.5);

      const bridge = new THREE.Group();
      bridge.position.copy(mid); bridge.lookAt(vB);
      const bLen = Math.max(1, len - 7.4);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, bLen), bridgeDeckMat);
      deck.position.y = -0.10; bridge.add(deck);

      for (const rx of [-1.22, 1.22]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, bLen), bridgeRailMat);
        rail.position.set(rx, 0.04, 0); bridge.add(rail);
      }
      scene.add(bridge);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshBasicMaterial({ color: 0x00e8ff }));
      scene.add(orb);
      bridgePulses.push({ aId, bId, vA, vB, orb, phase: idx * 0.21 });
    });

    // 12 Floating Data Shards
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

    // 4 Friendly 3D NPC Guides
    NPC_SPOTS.forEach((spot) => {
      const isl = islandMap[spot.island];
      const npcInfo = GameState.NPCS.find(n => n.id === spot.id);
      const x = isl.x + spot.ox, y = isl.y + 0.16, z = isl.z + spot.oz;
      const holder = new THREE.Group();
      holder.position.set(x, y, z); holder.lookAt(isl.x, y, isl.z);
      GLBStore.load('npc_guide').then(m => { m.scale.setScalar(0.82); holder.add(m); });

      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: npcInfo.color, emissive: npcInfo.color, emissiveIntensity: 1.9 })
      );
      marker.position.y = 2.35; holder.add(marker);

      const hitCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hitCyl.position.y = 1.3; hitCyl.userData = { clickKind: 'npc', npcId: spot.id, x, z };
      holder.add(hitCyl); clickableMeshes.push(hitCyl);

      scene.add(holder);
      npcObjs.push({ id: spot.id, info: npcInfo, x, y, z, holder, marker });
    });
  }

  // CRYSTAL-CLEAR CLICKABLE 3D FLOATING LEVEL LABELS OVER EVERY ISLAND!
  function buildFloatingLabels() {
    if (!labelLayer) return;
    labelLayer.innerHTML = '';
    labelEls = {};
    ISLANDS.forEach((isl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'world-badge';
      btn.addEventListener('click', () => {
        SoundFX.unlock(); SoundFX.click();
        if (isl.id === 'workshop') App.openWorkshop();
        else if (GameState.isDistrictUnlocked(isl.id)) App.launchDistrict(isl.id);
        else {
          SoundFX.softBump();
          FX.toast('Level Locked', `Finish Level ${parseInt(isl.id.slice(1), 10) - 1} first to unlock ${isl.shortTag}.`, '#ffd166');
        }
      });
      labelLayer.appendChild(btn);
      labelEls[isl.id] = btn;
    });
    refreshLabelStates();
  }

  function refreshLabelStates() {
    const st = GameState.get();
    const nextId = getNextLevelId();
    ISLANDS.forEach((isl) => {
      const el = labelEls[isl.id];
      if (!el) return;
      if (isl.id === 'workshop') {
        el.className = 'world-badge workshop';
        el.innerHTML = `<span class="wb-tag" style="color:var(--gold)">SHOP</span><span class="wb-name">Bot Workshop</span>`;
        return;
      }
      const ds = st.districts[isl.id];
      const un = GameState.isDistrictUnlocked(isl.id);
      const isNext = isl.id === nextId && un;
      el.className = `world-badge${isNext ? ' is-next' : ''}${ds.completed ? ' is-done' : ''}${!un ? ' is-locked' : ''}`;
      el.style.borderColor = isNext ? '#ffd166' : (ds.completed ? '#a3f71b' : (un ? isl.hex : 'rgba(148,179,224,0.28)'));
      const status = ds.grade ? `<span class="grade-pill ${ds.grade === 'S+' ? 'sp' : ''}">${ds.grade}</span>` : (isNext ? `<span class="wb-play">PLAY</span>` : (!un ? Icons.svg('lock') : ''));
      el.innerHTML = `<span class="wb-tag" style="color:${un ? isl.hex : 'var(--text-muted)'}">${isl.shortTag}</span><span class="wb-name">${isl.label}</span>${status}`;
    });
    renderNextMissionCard();
  }

  // UNMISTAKABLE "NEXT LEVEL" HERO LAUNCH CARD (ZERO GUESSWORK!)
  function renderNextMissionCard() {
    const card = document.getElementById('hub-next-card');
    if (!card) return;
    const st = GameState.get();
    const nextId = getNextLevelId();
    const d = GameState.DISTRICTS.find(x => x.id === nextId) || GameState.DISTRICTS[0];
    const allDone = GameState.DISTRICTS.every(x => st.districts[x.id].completed);
    const doneCount = GameState.DISTRICTS.filter(x => st.districts[x.id].completed).length;

    card.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
        <img src="${window.ASSETS[d.asset]}" style="width:52px;height:52px;object-fit:contain" alt="${d.name}" />
        <div style="flex:1;min-width:0">
          <div style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:${d.color}">${allDone ? 'ALL 6 LEVELS COMPLETE' : `NEXT UP &middot; LEVEL ${d.num} OF 6`}</div>
          <div style="font-size:17px;font-weight:700;color:var(--text-main)">${d.name}</div>
          <div style="font-size:12px;color:var(--text-secondary)">${d.subtitle}</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <button type="button" class="btn btn-primary" style="flex:1;padding:10px 14px;font-size:15px" onclick="App.launchDistrict('${d.id}')">
          ${Icons.svg('play')} ${allDone ? 'Play Level 6 / Sandbox' : `Play Level ${d.num}`}
        </button>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-muted);margin-top:8px">
        <span>Progress: <strong style="color:var(--text-main)">${doneCount}/6 Levels</strong></span>
        <span>Click any glowing island label to jump in</span>
      </div>
    `;
  }

  function buildBot() {
    botPivot = new THREE.Group();
    botPivot.position.set(bot.x, bot.y, bot.z);
    const bLight = new THREE.PointLight(0x00e8ff, 2.4, 8);
    bLight.position.y = 0.6; botPivot.add(bLight);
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
      m.scale.setScalar(0.95);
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
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 })
    );
    mesh.position.set(bot.x, bot.y + 0.25, bot.z);
    scene.add(mesh);
    trailParticles.push({ mesh, life: 1.0 });
    if (trailParticles.length > 36) scene.remove(trailParticles.shift().mesh);
  }

  function getGroundHeight(x, z) {
    for (const isl of ISLANDS) {
      if (Math.hypot(x - isl.x, z - isl.z) <= isl.r + 0.65) return { onDeck: true, y: isl.y + 0.22 };
    }
    for (const [aId, bId] of BRIDGES) {
      const A = islandMap[aId], B = islandMap[bId];
      const abx = B.x - A.x, abz = B.z - A.z;
      const u = ((x - A.x) * abx + (z - A.z) * abz) / (abx * abx + abz * abz);
      if (u >= 0 && u <= 1) {
        const px = A.x + abx * u, pz = A.z + abz * u;
        if (Math.hypot(x - px, z - pz) <= 1.9) return { onDeck: true, y: A.y + (B.y - A.y) * u + 0.16 };
      }
    }
    return { onDeck: false, y: -1 };
  }

  function onKeyDown(e) {
    if (!active || document.querySelector('.modal-backdrop.open')) return;
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) bot.autoTarget = null;
    if (k === ' ' && bot.onGround && !bot.jumpArc) {
      e.preventDefault(); bot.vy = 0.22; bot.onGround = false; SoundFX.click();
    }
    if ((k === 'e' || k === 'enter') && nearInteract) {
      e.preventDefault(); triggerInteract(nearInteract);
    }
  }
  function onKeyUp(e) { keys[e.key.toLowerCase()] = false; }

  function onPointerDown(e) {
    if (!active) return;
    SoundFX.unlock(); dragging = true; dragMoved = false; lastMouse = { x: e.clientX, y: e.clientY };
  }
  function onPointerMove(e) {
    if (!active || !dragging) return;
    const dx = e.clientX - lastMouse.x, dy = e.clientY - lastMouse.y;
    if (Math.hypot(dx, dy) > 4) dragMoved = true;
    camYaw -= dx * 0.0065;
    camPitch = Math.max(0.32, Math.min(1.08, camPitch + dy * 0.005));
    lastMouse = { x: e.clientX, y: e.clientY };
  }
  function onPointerUp(e) {
    if (!active || !dragging) return;
    dragging = false;
    if (dragMoved || !renderer) return;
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
      if (ud.clickKind === 'npc') App.openNPC(ud.npcId);
      else if (ud.clickKind === 'island') flyToDistrict(ud.islandId, true);
    }
  }

  function flyToDistrict(id, launchOnArrive = false) {
    const isl = islandMap[id];
    if (!isl) return;
    if (launchOnArrive && id !== 'workshop' && !GameState.isDistrictUnlocked(id)) {
      SoundFX.softBump();
      FX.toast('Level Locked', `Finish Level ${parseInt(id.slice(1), 10) - 1} first!`, '#ffd166');
      return;
    }
    const dist = Math.hypot(bot.x - isl.x, bot.z - isl.z);
    if (dist < 4.8 && launchOnArrive) {
      if (id === 'workshop') App.openWorkshop();
      else App.launchDistrict(id);
      return;
    }
    SoundFX.jumpPad();
    bot.jumpArc = {
      sx: bot.x, sy: bot.y, sz: bot.z,
      ex: isl.x, ey: isl.y + 0.3, ez: isl.z + 2.3,
      p: 0, dur: Math.min(0.85, Math.max(0.38, dist * 0.032)),
      onLand: () => {
        if (launchOnArrive) {
          if (id === 'workshop') App.openWorkshop();
          else App.launchDistrict(id);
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
      else { SoundFX.softBump(); FX.toast('Level Locked', 'Complete the previous level first!', '#ffd166'); }
    }
  }

  function update(dt) {
    t += dt;
    const reduced = GameState.get().reducedMotion;

    if (bot.jumpArc) {
      const a = bot.jumpArc;
      a.p += dt / a.dur;
      const u = Math.min(1, a.p);
      bot.x = a.sx + (a.ex - a.sx) * u;
      bot.z = a.sz + (a.ez - a.sz) * u;
      bot.y = a.sy + (a.ey - a.sy) * u + Math.sin(u * Math.PI) * 4.2;
      bot.yaw = Math.atan2(a.ex - a.sx, a.ez - a.sz);
      if (Math.random() < 0.5) spawnTrailParticle();
      if (u >= 1) { const cb = a.onLand; bot.jumpArc = null; bot.onGround = true; if (cb) cb(); }
    } else {
      let ix = 0, iz = 0;
      if (keys['w'] || keys['arrowup']) iz -= 1;
      if (keys['s'] || keys['arrowdown']) iz += 1;
      if (keys['a'] || keys['arrowleft']) ix -= 1;
      if (keys['d'] || keys['arrowright']) ix += 1;

      const moveSpeed = 10.5;
      if (ix !== 0 || iz !== 0) {
        const len = Math.hypot(ix, iz); ix /= len; iz /= len;
        const sinY = Math.sin(camYaw), cosY = Math.cos(camYaw);
        const wx = ix * cosY + iz * sinY;
        const wz = -ix * sinY + iz * cosY;
        bot.vx += (wx * moveSpeed - bot.vx) * Math.min(1, 11 * dt);
        bot.vz += (wz * moveSpeed - bot.vz) * Math.min(1, 11 * dt);
        bot.yaw = Math.atan2(bot.vx, bot.vz);
      } else {
        bot.vx *= Math.pow(0.02, dt);
        bot.vz *= Math.pow(0.02, dt);
      }

      // Smooth slide-along-edge collision (ZERO bouncing!)
      const nx = bot.x + bot.vx * dt;
      const nz = bot.z + bot.vz * dt;
      const gBoth = getGroundHeight(nx, nz);
      if (gBoth.onDeck) {
        bot.x = nx; bot.z = nz;
        if (bot.onGround) bot.y += (gBoth.y - bot.y) * Math.min(1, 14 * dt);
      } else {
        // Try X-only or Z-only slide cleanly without bouncing back!
        const gX = getGroundHeight(nx, bot.z);
        const gZ = getGroundHeight(bot.x, nz);
        if (gX.onDeck) { bot.x = nx; bot.vz = 0; }
        else if (gZ.onDeck) { bot.z = nz; bot.vx = 0; }
        else { bot.vx = 0; bot.vz = 0; }
      }

      if (!bot.onGround) {
        const curG = getGroundHeight(bot.x, bot.z);
        bot.vy -= 0.70 * dt;
        bot.y += bot.vy;
        if (bot.y <= curG.y) { bot.y = curG.y; bot.vy = 0; bot.onGround = true; }
      }
      if (Math.hypot(bot.vx, bot.vz) > 1.4 && Math.random() < 0.35) spawnTrailParticle();
    }

    if (botPivot) {
      botPivot.position.set(bot.x, bot.y + (reduced ? 0 : Math.sin(t * 4) * 0.12), bot.z);
      botPivot.rotation.y = bot.yaw;
      if (botMesh) botMesh.rotation.x = Math.min(1, Math.hypot(bot.vx, bot.vz) / 11) * 0.18;
    }

    // Smooth 3rd-person camera (or Cinematic Bridge Unlock camera!)
    if (unlockAnim) {
      const a = unlockAnim;
      a.p += dt;
      const midX = (a.fromIsl.x + a.toIsl.x) * 0.5;
      const midY = (a.fromIsl.y + a.toIsl.y) * 0.5 + 1.5;
      const midZ = (a.fromIsl.z + a.toIsl.z) * 0.5;
      const focusX = a.p < 1.25 ? midX : a.toIsl.x;
      const focusY = a.p < 1.25 ? midY : a.toIsl.y + 1.6;
      const focusZ = a.p < 1.25 ? midZ : a.toIsl.z;
      camera.position.x += ((focusX + 10) - camera.position.x) * Math.min(1, 4.5 * dt);
      camera.position.y += ((focusY + 11) - camera.position.y) * Math.min(1, 4.5 * dt);
      camera.position.z += ((focusZ + 12) - camera.position.z) * Math.min(1, 4.5 * dt);
      camera.lookAt(focusX, focusY, focusZ);

      // Phase 1 (0..1.15s): Golden energy comet surges from completed island to newly unlocked island!
      if (a.p <= 1.15) {
        const u = Math.min(1, a.p / 1.15);
        a.beamOrb.position.set(
          a.fromIsl.x + (a.toIsl.x - a.fromIsl.x) * u,
          a.fromIsl.y + (a.toIsl.y - a.fromIsl.y) * u + 0.9 + Math.sin(u * Math.PI) * 1.4,
          a.fromIsl.z + (a.toIsl.z - a.fromIsl.z) * u
        );
      } else if (!a.shattered) {
        // Phase 2: Impact! Shatter lock dome into 28 flying 3D neon shards!
        a.shattered = true;
        scene.remove(a.beamOrb);
        SoundFX.gateSmash(5);
        FX.confetti(60);
        FX.toast(`${a.toIsl.shortTag} UNLOCKED!`, `${a.toIsl.label} is now online — click to launch!`, a.toIsl.hex);
        const sm = new THREE.MeshBasicMaterial({ color: a.toIsl.color });
        for (let i = 0; i < 28; i++) {
          const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), sm);
          s.position.set(a.toIsl.x, a.toIsl.y + 1.8, a.toIsl.z);
          scene.add(s);
          a.shards.push({
            m: s,
            vx: (Math.random() - 0.5) * 14,
            vy: 3 + Math.random() * 9,
            vz: (Math.random() - 0.5) * 14,
            life: 1.0
          });
        }
        // Smoothly hop player bot over to the newly unlocked island!
        flyToDistrict(a.toIsl.id, false);
      }

      for (let i = a.shards.length - 1; i >= 0; i--) {
        const sh = a.shards[i];
        sh.m.position.x += sh.vx * dt; sh.m.position.y += sh.vy * dt; sh.m.position.z += sh.vz * dt;
        sh.vy -= 14 * dt; sh.m.rotation.x += 5 * dt; sh.m.rotation.y += 5 * dt;
        sh.life -= 0.9 * dt; sh.m.scale.setScalar(Math.max(0.01, sh.life));
        if (sh.life <= 0) { scene.remove(sh.m); a.shards.splice(i, 1); }
      }
      if (a.p > 2.6) {
        a.shards.forEach(s => scene.remove(s.m));
        unlockAnim = null;
        refreshLabelStates();
      }
    } else {
      const tcx = bot.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
      const tcy = bot.y + Math.sin(camPitch) * camDist + 2.2;
      const tcz = bot.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;
      camera.position.x += (tcx - camera.position.x) * Math.min(1, 6 * dt);
      camera.position.y += (tcy - camera.position.y) * Math.min(1, 6 * dt);
      camera.position.z += (tcz - camera.position.z) * Math.min(1, 6 * dt);
      camera.lookAt(bot.x * 0.82, bot.y + 1.0, bot.z * 0.82);
    }

    // Animate Next-Level Golden Down-Arrow Marker
    const nextIsl = islandMap[getNextLevelId()];
    if (nextArrowMesh && nextIsl) {
      nextArrowMesh.position.set(nextIsl.x, nextIsl.y + 5.2 + (reduced ? 0 : Math.sin(t * 4.5) * 0.45), nextIsl.z);
      if (!reduced) nextArrowMesh.rotation.y += 2.2 * dt;
    }

    // Update Islands, Bridge Orbs, Shards, NPCs
    const st = GameState.get();
    ISLANDS.forEach((isl) => {
      const vis = islandVisuals[isl.id]; if (!vis) return;
      const un = isl.id === 'workshop' || (GameState.isDistrictUnlocked(isl.id) && !(unlockAnim && !unlockAnim.shattered && unlockAnim.toIsl.id === isl.id));
      const done = isl.id !== 'workshop' && st.districts[isl.id]?.completed;
      vis.lockDome.visible = !un;
      if (!un && !reduced) vis.lockDome.rotation.y += 0.45 * dt;
      vis.beacon.visible = un;
      vis.light.intensity = un ? (done ? 3.0 : 2.3) : 0.4;
      if (!reduced) vis.landmark.rotation.y += (isl.id === 'd6' ? 0.5 : 0.32) * dt;
    });

    bridgePulses.forEach((bp) => {
      const un = (bp.aId === 'workshop' || GameState.isDistrictUnlocked(bp.aId)) &&
                 (bp.bId === 'workshop' || GameState.isDistrictUnlocked(bp.bId));
      bp.orb.visible = un && !reduced;
      if (un && !reduced) {
        bp.orb.position.lerpVectors(bp.vA, bp.vB, (t * 0.34 + bp.phase) % 1);
        bp.orb.position.y += 0.26;
      }
    });

    shardObjs.forEach((sh) => {
      const col = st.collectedShards.includes(sh.id);
      sh.holder.visible = !col;
      if (!col) {
        if (!reduced) { sh.holder.rotation.y += 1.6 * dt; sh.holder.position.y = sh.y + Math.sin(t * 3 + sh.id) * 0.16; }
        if (Math.hypot(bot.x - sh.x, bot.z - sh.z) < 1.65) {
          if (GameState.collectShard(sh.id)) {
            SoundFX.shardPickup(); App.refreshTopBar(); App.showShardFact(sh.id);
          }
        }
      }
    });

    npcObjs.forEach((n) => {
      const done = n.info.checkDone(st), claimed = st.claimedQuests.includes(n.id);
      n.marker.visible = !claimed;
      if (!reduced) {
        n.marker.rotation.y += (done ? 3.8 : 1.4) * dt;
        n.marker.position.y = 2.35 + Math.sin(t * (done ? 6 : 3)) * 0.14;
      }
    });

    for (let i = trailParticles.length - 1; i >= 0; i--) {
      const p = trailParticles[i];
      p.life -= 1.8 * dt;
      p.mesh.scale.setScalar(Math.max(0.01, p.life));
      p.mesh.material.opacity = Math.max(0, p.life * 0.8);
      if (p.life <= 0) { scene.remove(p.mesh); trailParticles.splice(i, 1); }
    }

    // Update 3D-Projected Floating HTML Badges over every Island!
    const W = host.clientWidth || window.innerWidth;
    const H = host.clientHeight || (window.innerHeight - 52);
    ISLANDS.forEach((isl) => {
      const el = labelEls[isl.id]; if (!el) return;
      projVec.set(isl.x, isl.y + 3.55, isl.z);
      projVec.project(camera);
      if (projVec.z > 1) { el.style.display = 'none'; return; }
      const sx = (projVec.x * 0.5 + 0.5) * W;
      const sy = (-projVec.y * 0.5 + 0.5) * H;
      if (sx < -60 || sx > W + 60 || sy < 48 || sy > H - 72) { el.style.display = 'none'; return; }
      el.style.display = 'inline-flex';
      el.style.transform = `translate(-50%, -50%) translate(${Math.round(sx)}px, ${Math.round(sy)}px)`;
    });

    // Proximity prompt
    let found = null;
    for (const n of npcObjs) {
      if (Math.hypot(bot.x - n.x, bot.z - n.z) < 2.7) {
        found = { kind: 'npc', id: n.id, label: `Talk to ${n.info.name}`, color: n.info.color }; break;
      }
    }
    if (!found) {
      for (const isl of ISLANDS) {
        if (Math.hypot(bot.x - isl.x, bot.z - isl.z) < isl.r * 0.8) {
          if (isl.id === 'workshop') found = { kind: 'workshop', id: 'workshop', label: 'Open Bot Workshop', color: '#ffd166' };
          else {
            const un = GameState.isDistrictUnlocked(isl.id);
            found = { kind: 'district', id: isl.id, label: un ? `Play ${isl.shortTag}: ${isl.label}` : `${isl.shortTag} (Locked)`, locked: !un, color: un ? isl.hex : '#8ea5cc' };
          }
          break;
        }
      }
    }
    if ((found?.id || null) !== (nearInteract?.id || null) || (found?.label || null) !== (nearInteract?.label || null)) {
      nearInteract = found; renderActionPrompt();
    }
  }

  function renderActionPrompt() {
    const el = document.getElementById('hub-action-prompt');
    if (!el) return;
    if (!nearInteract) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    el.style.borderColor = nearInteract.color;
    el.innerHTML = `<span class="kbd">E</span> ${nearInteract.locked ? Icons.svg('lock') : Icons.svg('play')} <span style="font-weight:700;color:${nearInteract.color}">${nearInteract.label}</span>`;
    el.onclick = () => triggerInteract(nearInteract);
  }

  function renderQuickBar() {
    const bar = document.getElementById('hub-quick-strip');
    if (!bar) return;
    const st = GameState.get();
    bar.innerHTML = GameState.DISTRICTS.map(d => {
      const ds = st.districts[d.id];
      const un = GameState.isDistrictUnlocked(d.id);
      const grade = ds.grade ? `<span class="grade-pill ${ds.grade === 'S+' ? 'sp' : ''}">${ds.grade}</span>` : (un ? '' : Icons.svg('lock'));
      return `<button type="button" class="hub-quick-btn${!un ? ' locked' : ''}${ds.completed ? ' done' : ''}" onclick="HubWorld.flyToDistrict('${d.id}', true)">
        <span style="color:${d.color};font-family:var(--font-mono)">LVL ${d.num}</span> ${d.name} ${grade}
      </button>`;
    }).join('') + `<button type="button" class="hub-quick-btn" style="border-color:rgba(255,209,102,0.52)" onclick="App.openWorkshop()">${Icons.svg('wrench')} Workshop</button>`;
    refreshLabelStates();
  }

  function resize() {
    if (!renderer || !host) return;
    const w = Math.max(320, host.clientWidth || window.innerWidth);
    const h = Math.max(240, host.clientHeight || (window.innerHeight - 52));
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function loop() {
    if (!active) return;
    rafId = requestAnimationFrame(loop);
    update(Math.min(0.05, clock.getDelta()));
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

  function playUnlockCinematic(fromId, toId) {
    const fromIsl = islandMap[fromId], toIsl = islandMap[toId];
    if (!fromIsl || !toIsl || !scene) return;
    if (GameState.get().reducedMotion) {
      SoundFX.success();
      FX.toast(`${toIsl.shortTag} UNLOCKED!`, `${toIsl.label} is now ready — click to play!`, toIsl.hex);
      flyToDistrict(toIsl.id, false);
      refreshLabelStates();
      return;
    }
    if (unlockAnim) {
      if (unlockAnim.beamOrb) scene.remove(unlockAnim.beamOrb);
      unlockAnim.shards.forEach(s => scene.remove(s.m));
    }
    const beamOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    const beamLight = new THREE.PointLight(0xffd166, 5, 16);
    beamOrb.add(beamLight);
    beamOrb.position.set(fromIsl.x, fromIsl.y + 1.0, fromIsl.z);
    scene.add(beamOrb);
    SoundFX.overflowShift(false);
    unlockAnim = { fromIsl, toIsl, p: 0, beamOrb, shattered: false, shards: [] };
  }

  return { init, show, hide, flyToDistrict, playUnlockCinematic, syncBotSkin, renderQuickBar, refreshLabelStates };
})();
