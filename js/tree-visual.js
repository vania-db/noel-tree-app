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
