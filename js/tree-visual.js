import * as THREE from "./three.module.js";
import { pickAllowed, pickHexColor, ALLOWED } from "./security.js";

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

function buildGeometry(shape) {
  switch (shape) {
    case "alta": return new THREE.BoxGeometry(0.95, 1.85, 0.95);
    case "plana": return new THREE.BoxGeometry(1.5, 0.42, 1.25);
    case "sombrerera": return new THREE.CylinderGeometry(0.88, 0.88, 1.05, 36);
    default: return new THREE.BoxGeometry(1.18, 1.18, 1.18);
  }
}

function buildMaterial(materialKey, colorHex) {
  const isPattern = ["lunares", "rayas", "escoces", "copos", "holografico"].includes(materialKey);
  const map = isPattern ? createPatternTexture(materialKey, colorHex) : null;
  const presets = {
    mate: { color: colorHex, roughness: 0.92, metalness: 0.04 },
    brillante: { color: colorHex, roughness: 0.22, metalness: 0.12 },
    metalizado: { color: colorHex, roughness: 0.24, metalness: 0.85 },
    holografico: { map, roughness: 0.2, metalness: 0.65 },
    lunares: { map, roughness: 0.55, metalness: 0.1 },
    rayas: { map, roughness: 0.48, metalness: 0.12 },
    escoces: { map, roughness: 0.78, metalness: 0.06 },
    copos: { map, roughness: 0.6, metalness: 0.08 }
  };
  return new THREE.MeshStandardMaterial(presets[materialKey] || presets.brillante);
}

export function createEditorialTreeScene(containerEl, initialState = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  containerEl.textContent = "";
  containerEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 2.5, 9.5);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd6d1c7, 1.15));
  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.75);
  keyLight.position.set(5, 9, 6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x5ce1e6, 1.05);
  rimLight.position.set(-6, 4, -5);
  scene.add(rimLight);

  const root = new THREE.Group();
  scene.add(root);

  const baseDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.55, 0.34, 64),
    new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.85 })
  );
  baseDisc.position.y = -0.17;
  root.add(baseDisc);

  const holoRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.85, 0.025, 16, 120),
    new THREE.MeshStandardMaterial({ color: 0x5ce1e6, emissive: 0x22d3ee, emissiveIntensity: 0.85, metalness: 0.85, roughness: 0.2 })
  );
  holoRing.rotation.x = Math.PI / 2.25;
  holoRing.position.y = 0.05;
  root.add(holoRing);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.36, 0.85, 20),
    new THREE.MeshStandardMaterial({ color: 0x6b4733, roughness: 0.85 })
  );
  trunk.position.y = 0.42;
  root.add(trunk);

  const treeMat = new THREE.MeshStandardMaterial({ color: 0x4f7d68, roughness: 0.72 });
  [
    { rTop: 0.15, rBot: 2.15, h: 1.55, y: 1.45 },
    { rTop: 0.12, rBot: 1.72, h: 1.4, y: 2.45 },
    { rTop: 0.1, rBot: 1.28, h: 1.25, y: 3.35 },
    { rTop: 0.06, rBot: 0.82, h: 1.05, y: 4.15 }
  ].forEach((t) => {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(t.rTop, t.rBot, t.h, 36), treeMat);
    cone.position.y = t.y;
    root.add(cone);
  });

  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshStandardMaterial({ color: 0xd4a238, metalness: 0.55, roughness: 0.28 })
  );
  star.position.y = 4.95;
  root.add(star);

  const bulbMeshes = [];
  const defaultBulbs = [0xd64545, 0xe8b84b, 0x3b82f6, 0xf8fafc];
  for (let i = 0; i < 24; i++) {
    const angle = i * 1.15;
    const hRatio = i / 24;
    const y = 1.2 + hRatio * 3.2;
    const r = (1 - hRatio * 0.72) * 1.78;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 14),
      new THREE.MeshStandardMaterial({ color: defaultBulbs[i % defaultBulbs.length], roughness: 0.25 })
    );
    bulb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    root.add(bulb);
    bulbMeshes.push(bulb);
  }

  [
    { x: -1.85, z: 0.85, s: 0.62, c: 0xc86d6d },
    { x: 1.9, z: 0.75, s: 0.56, c: 0x567d6b },
    { x: 0.95, z: 1.85, s: 0.52, c: 0xb88b4a },
    { x: -0.9, z: 1.95, s: 0.48, c: 0x8ea3b0 }
  ].forEach((g) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(g.s, g.s, g.s), new THREE.MeshStandardMaterial({ color: g.c, roughness: 0.65 }));
    box.position.set(g.x, g.s / 2, g.z);
    root.add(box);
  });

  const snowCount = 320;
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 14;
    snowPos[i * 3 + 1] = Math.random() * 10;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 12;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xe0f7ff, size: 0.09, transparent: true, opacity: 0.85 }));
  scene.add(snowPoints);

  let boxState = {
    shape: pickAllowed(initialState.shape, ALLOWED.shape, "cubo"),
    material: pickAllowed(initialState.material, ALLOWED.material, "brillante"),
    color: pickHexColor(initialState.color, "#b92b27")
  };

  const heroGroup = new THREE.Group();
  heroGroup.position.set(0.25, 1.45, 1.55);
  root.add(heroGroup);

  let heroMesh = new THREE.Mesh(buildGeometry(boxState.shape), buildMaterial(boxState.material, boxState.color));
  heroGroup.add(heroMesh);

  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.35, metalness: 0.4 });
  heroGroup.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.24, 1.24), ribbonMat),
    new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.16, 1.24), ribbonMat)
  );

  function updateBox(next = {}) {
    boxState = {
      shape: pickAllowed(next.shape ?? boxState.shape, ALLOWED.shape, "cubo"),
      material: pickAllowed(next.material ?? boxState.material, ALLOWED.material, "brillante"),
      color: pickHexColor(next.color ?? boxState.color, "#b92b27")
    };
    heroGroup.remove(heroMesh);
    heroMesh.geometry.dispose();
    heroMesh = new THREE.Mesh(buildGeometry(boxState.shape), buildMaterial(boxState.material, boxState.color));
    heroGroup.add(heroMesh);
  }

  function updateTree(next = {}) {
    const colorMap = { pino: 0x4f7d68, nevado: 0x8fb8ad, aurora: 0x2b6cb0 };
    const bulbMap = { clasicas: [0xd64545, 0xe8b84b, 0xf8fafc], perlas: [0xf8fafc, 0xe2e8f0, 0xbae6fd], neon: [0x5ce1e6, 0xc084fc, 0x38bdf8] };
    const lightMap = { calidas: 0xffe599, multicromas: 0xff6b8b, hielo: 0x5ce1e6 };

    const tc = pickAllowed(next.color, ALLOWED.treeColor, "pino");
    const ot = pickAllowed(next.ornamentType, ALLOWED.ornamentType, "clasicas");
    const lt = pickAllowed(next.lightType, ALLOWED.lightType, "calidas");

    treeMat.color.setHex(colorMap[tc]);
    const palette = bulbMap[ot];
    bulbMeshes.forEach((m, idx) => m.material.color.setHex(palette[idx % palette.length]));
    rimLight.color.setHex(lightMap[lt]);
  }

  function resize() {
    const w = containerEl.clientWidth || 600;
    const h = containerEl.clientHeight || 480;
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
    holoRing.rotation.z = t * 0.22;
    star.rotation.y = t * 1.1;
    heroGroup.position.y = 1.45 + Math.sin(t * 2.1) * 0.06;

    const arr = snowGeo.attributes.position.array;
    for (let i = 0; i < snowCount; i++) {
      arr[i * 3 + 1] -= 0.022;
      arr[i * 3] += Math.sin(t + i) * 0.004;
      if (arr[i * 3 + 1] < -0.5) arr[i * 3 + 1] = 8.5;
    }
    snowGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }
  tick();

  return {
    updateBox,
    updateTree,
    dispose() {
      cancelAnimationFrame(frameId);
      ro.disconnect();
      renderer.dispose();
    }
  };
}
