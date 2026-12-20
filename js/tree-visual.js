const PALETTES = {
  pino:   ["#14532d", "#166534", "#15803d", false],
  nevado: ["#1e4d3b", "#26614a", "#2f7559", true],
  aurora: ["#0f2c59", "#16427a", "#1d5b9e", true]
};

const ORNAMENT_COLORS = {
  clasicas: ["#f4c430", "#eab308", "#fde047"],
  perlas:   ["#f8fafc", "#e2e8f0", "#bae6fd"],
  neon:     ["#5ce1e6", "#e879f9", "#38bdf8"]
};

const LIGHT_COLORS = {
  calidas:     ["#fef08a", "#fdba74", "#fde047"],
  multicromas: ["#ef4444", "#22c55e", "#3b82f6", "#facc15"],
  hielo:       ["#67e8f9", "#22d3ee", "#a5f3fc"]
};

const SLOTS = [
  { x: 140, y: 88 }, { x: 112, y: 114 }, { x: 168, y: 114 },
  { x: 96, y: 168 },  { x: 140, y: 162 }, { x: 184, y: 168 },
  { x: 76, y: 242 },  { x: 120, y: 236 }, { x: 162, y: 240 }, { x: 204, y: 244 }
];

export function renderTreeSvg(svgId, config = {}) {
  const svg = document.getElementById(svgId);
  if (!svg) return;

  const [t1, t2, t3, snow] = PALETTES[config.color || "pino"] || PALETTES.pino;
  const tier1 = svg.querySelector("#tree-tier-1");
  const tier2 = svg.querySelector("#tree-tier-2");
  const tier3 = svg.querySelector("#tree-tier-3");
  if (tier1) tier1.setAttribute("fill", t1);
  if (tier2) tier2.setAttribute("fill", t2);
  if (tier3) tier3.setAttribute("fill", t3);

  const snowCaps = svg.querySelector("#tree-snow-caps");
  if (snowCaps) snowCaps.classList.toggle("hidden", !snow);

  const lightsLayer = svg.querySelector("#tree-lights-layer");
  const ornamentsLayer = svg.querySelector("#tree-ornaments-layer");
  if (lightsLayer) {
    lightsLayer.textContent = "";
    const lColors = LIGHT_COLORS[config.lightType || "calidas"] || LIGHT_COLORS.calidas;
    SLOTS.forEach((pt, i) => {
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", String(pt.x + (i % 2 === 0 ? -12 : 12)));
      c.setAttribute("cy", String(pt.y - 10));
      c.setAttribute("r", "4");
      c.setAttribute("fill", lColors[i % lColors.length]);
      c.setAttribute("class", "tree-light");
      c.style.animationDelay = `${(i * 0.22).toFixed(2)}s`;
      lightsLayer.appendChild(c);
    });
  }

  if (ornamentsLayer) {
    ornamentsLayer.textContent = "";
    const oColors = ORNAMENT_COLORS[config.ornamentType || "clasicas"] || ORNAMENT_COLORS.clasicas;
    SLOTS.slice(0, 7).forEach((pt, i) => {
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", String(pt.x));
      c.setAttribute("cy", String(pt.y));
      c.setAttribute("r", "7");
      c.setAttribute("fill", oColors[i % oColors.length]);
      c.setAttribute("stroke", "#fff");
      c.setAttribute("stroke-width", "1.2");
      ornamentsLayer.appendChild(c);
    });
  }
}

import * as THREE from "./three.module.js";

const PATTERN_CACHE = new Map();

function createPatternTexture(kind, hexColor) {
  const key = `${kind}:${hexColor}`;
  if (PATTERN_CACHE.has(key)) return PATTERN_CACHE.get(key);

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, 256, 256);

  if (kind === "lunares") {
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    for (let y = 24; y < 256; y += 48) {
      for (let x = 24; x < 256; x += 48) {
        ctx.beginPath();
        ctx.arc(x + ((y / 48) % 2) * 12, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (kind === "rayas") {
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    for (let i = -256; i < 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 14, 0);
      ctx.lineTo(i - 114, 256);
      ctx.lineTo(i - 128, 256);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === "escoces") {
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    for (let i = 0; i < 256; i += 64) {
      ctx.fillRect(i, 0, 18, 256);
      ctx.fillRect(0, i, 256, 18);
    }
  } else if (kind === "copos") {
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "22px sans-serif";
    for (let y = 36; y < 256; y += 56) {
      for (let x = 24; x < 256; x += 56) {
        ctx.fillText("❄", x, y);
      }
    }
  } else if (kind === "holografico") {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "rgba(255,255,255,0.35)");
    grad.addColorStop(0.5, "rgba(125,211,252,0.35)");
    grad.addColorStop(1, "rgba(244,114,182,0.35)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  PATTERN_CACHE.set(key, tex);
  return tex;
}

function buildBoxGeometry(shape) {
  switch (shape) {
    case "alta":
      return new THREE.BoxGeometry(0.95, 1.85, 0.95);
    case "plana":
      return new THREE.BoxGeometry(1.5, 0.42, 1.25);
    case "sombrerera":
      return new THREE.CylinderGeometry(0.88, 0.88, 1.05, 36);
    case "cubo":
    default:
      return new THREE.BoxGeometry(1.18, 1.18, 1.18);
  }
}

function buildMaterial(materialKey, colorHex) {
  const isPattern = ["lunares", "rayas", "escoces", "copos", "holografico"].includes(materialKey);
  const map = isPattern ? createPatternTexture(materialKey, colorHex) : null;

  const presets = {
    mate:        { color: colorHex, roughness: 0.92, metalness: 0.04 },
    brillante:   { color: colorHex, roughness: 0.22, metalness: 0.12 },
    metalizado:  { color: colorHex, roughness: 0.24, metalness: 0.85 },
    holografico: { map, roughness: 0.2, metalness: 0.65 },
    lunares:     { map, roughness: 0.55, metalness: 0.1 },
    rayas:       { map, roughness: 0.48, metalness: 0.12 },
    escoces:     { map, roughness: 0.78, metalness: 0.06 },
    copos:       { map, roughness: 0.6, metalness: 0.08 }
  };

  return new THREE.MeshStandardMaterial(presets[materialKey] || presets.brillante);
}

export function createEditorialTreeScene(containerEl, initialState = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  containerEl.innerHTML = "";
  containerEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 2.5, 9.5);

  const hemi = new THREE.HemisphereLight(0xffffff, 0xd6d1c7, 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.75);
  keyLight.position.set(5, 9, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.6);
  rimLight.position.set(-6, 4, -5);
  scene.add(rimLight);

  const root = new THREE.Group();
  scene.add(root);

  // Pedestal circular tipo foto[cite: 3]
  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.55, 0.34, 64),
    new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.85 })
  );
  baseDisc.position.y = -0.17;
  baseDisc.receiveShadow = true;
  root.add(baseDisc);

  // Tronco y capas del árbol
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.36, 0.85, 20),
    new THREE.MeshStandardMaterial({ color: 0x6b4733, roughness: 0.85 })
  );
  trunk.position.y = 0.42;
  trunk.castShadow = true;
  root.add(trunk);

  const treeMat = new THREE.MeshStandardMaterial({ color: 0x4f7d68, roughness: 0.72 });
  const tiers = [
    { rTop: 0.15, rBot: 2.15, h: 1.55, y: 1.45 },
    { rTop: 0.12, rBot: 1.72, h: 1.4,  y: 2.45 },
    { rTop: 0.1,  rBot: 1.28, h: 1.25, y: 3.35 },
    { rTop: 0.06, rBot: 0.82, h: 1.05, y: 4.15 }
  ];
  tiers.forEach((t) => {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(t.rTop, t.rBot, t.h, 36), treeMat);
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    root.add(cone);
  });

  // Estrella dorada
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshStandardMaterial({ color: 0xd4a238, metalness: 0.55, roughness: 0.28 })
  );
  star.position.y = 4.95;
  root.add(star);

  // Esferas decorativas en el árbol
  const bulbColors = [0xd64545, 0xe8b84b, 0x3b82f6, 0xf8fafc];
  for (let i = 0; i < 24; i++) {
    const angle = i * 1.15;
    const hRatio = i / 24;
    const y = 1.2 + hRatio * 3.2;
    const r = (1 - hRatio * 0.72) * 1.78;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 14),
      new THREE.MeshStandardMaterial({ color: bulbColors[i % bulbColors.length], roughness: 0.25 })
    );
    bulb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    root.add(bulb);
  }

  // Cajas de regalo alrededor del pedestal
  const sideGifts = [
    { x: -1.85, z: 0.85, s: 0.62, c: 0xc86d6d },
    { x: 1.9,   z: 0.75, s: 0.56, c: 0x567d6b },
    { x: 0.95,  z: 1.85, s: 0.52, c: 0xb88b4a },
    { x: -0.9,  z: 1.95, s: 0.48, c: 0x8ea3b0 }
  ];
  sideGifts.forEach((g) => {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(g.s, g.s, g.s),
      new THREE.MeshStandardMaterial({ color: g.c, roughness: 0.65 })
    );
    box.position.set(g.x, g.s / 2, g.z);
    box.castShadow = true;
    root.add(box);
  });

  // Caja protagonista configurable (forma + material + color lacre)
  let state = {
    shape: initialState.shape || "cubo",
    material: initialState.material || "brillante",
    color: initialState.color || "#b92b27"
  };

  const heroGroup = new THREE.Group();
  heroGroup.position.set(0.25, 1.45, 1.55);
  root.add(heroGroup);

  let heroMesh = new THREE.Mesh(buildBoxGeometry(state.shape), buildMaterial(state.material, state.color));
  heroMesh.castShadow = true;
  heroGroup.add(heroMesh);

  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.35, metalness: 0.4 });
  const ribbonV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.24, 1.24), ribbonMat);
  const ribbonH = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.16, 1.24), ribbonMat);
  heroGroup.add(ribbonV, ribbonH);

  function updateBox(nextState) {
    state = { ...state, ...nextState };
    heroGroup.remove(heroMesh);
    heroMesh.geometry.dispose();
    heroMesh = new THREE.Mesh(buildBoxGeometry(state.shape), buildMaterial(state.material, state.color));
    heroMesh.castShadow = true;
    heroGroup.add(heroMesh);
  }

  function resize() {
    const w = containerEl.clientWidth || 600;
    const h = containerEl.clientHeight || 460;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(containerEl);

  const clock = new THREE.Clock();
  let frameId = 0;

  function tick() {
    frameId = requestAnimationFrame(tick);
    const t = clock.getElapsedTime();
    root.rotation.y = Math.sin(t * 0.35) * 0.28;
    star.rotation.y = t * 1.1;
    heroGroup.position.y = 1.45 + Math.sin(t * 2.1) * 0.06;
    renderer.render(scene, camera);
  }
  tick();

  return {
    updateBox,
    dispose() {
      cancelAnimationFrame(frameId);
      ro.disconnect();
      renderer.dispose();
    }
  };
}


export function renderHangedSlots(layerId, count) {
  const layer = document.getElementById(layerId);
  if (!layer) return;
  layer.textContent = "";
  const total = Math.min(count, SLOTS.length);
  for (let i = 0; i < total; i++) {
    const pt = SLOTS[i];
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", String(pt.x - 10));
    rect.setAttribute("y", String(pt.y - 8));
    rect.setAttribute("width", "20");
    rect.setAttribute("height", "16");
    rect.setAttribute("rx", "3");
    rect.setAttribute("fill", "#fffaf0");
    rect.setAttribute("stroke", "#f4c430");
    rect.setAttribute("stroke-width", "2");
    layer.appendChild(rect);
  }
}

export function bindSwatchSelectors(onChange) {
  document.querySelectorAll(".swatch-row").forEach((row) => {
    const targetId = row.dataset.target;
    const hiddenInput = document.getElementById(targetId);
    row.querySelectorAll(".swatch").forEach((btn) => {
      btn.addEventListener("click", () => {
        row.querySelectorAll(".swatch").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        if (hiddenInput) hiddenInput.value = btn.dataset.value || "";
        onChange();
      });
    });
  });
}
