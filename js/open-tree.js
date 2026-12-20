import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { renderTreeSvg, renderHangedSlots } from "./tree-visual.js";

let currentTreeConfig = { color: "pino", ornamentType: "clasicas", lightType: "calidas" };
let hangedCount = 0;

function refreshTreeVisual() {
  renderTreeSvg("hang-tree-svg", currentTreeConfig);
  renderHangedSlots("hang-slots-layer", hangedCount);
  const countEl = document.getElementById("hang-count");
  if (countEl) countEl.textContent = String(hangedCount);
}

refreshTreeVisual();


const params = new URLSearchParams(location.search);
const treeCode = (params.get("t") || "demo").toLowerCase();
document.getElementById("tree-code-label").textContent = treeCode;

const tabHang = document.getElementById("tab-hang");
const tabOpen = document.getElementById("tab-open");
const hangForm = document.getElementById("hang-letter-form");
const openPanel = document.getElementById("open-tree-panel");

tabHang.onclick = () => {
  tabHang.classList.add("active"); tabOpen.classList.remove("active");
  hangForm.classList.remove("hidden"); openPanel.classList.add("hidden");
};
tabOpen.onclick = () => {
  tabOpen.classList.add("active"); tabHang.classList.remove("active");
  openPanel.classList.remove("hidden"); hangForm.classList.add("hidden");
};

// Cuenta atrás visual hacia 24 de diciembre 08:00 AM Ciudad de México (-06:00)
const unlockDate = new Date("2026-12-24T08:00:00-06:00");
document.getElementById("unlock-countdown").textContent =
  `Apertura programada: ${unlockDate.toLocaleString("es-MX", { timeZone: "America/Mexico_City" })}`;

hangForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    tree_code: treeCode,
    sender_name: document.getElementById("sender-name").value.trim(),
    object_type: document.getElementById("object-type").value,
    object_config: {
      color: document.getElementById("opt-color").value,
      style: document.getElementById("opt-style").value,
      material: document.getElementById("opt-material").value,
      shape: document.getElementById("opt-shape").value,
      finish: document.getElementById("opt-finish").value
    },
    message: document.getElementById("letter-message").value.trim()
  };

  const statusEl = document.getElementById("hang-status");
  if (!SUPABASE_URL.includes("TU-PROYECTO")) {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/hang-letter`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      statusEl.textContent = "No se pudo colgar la carta.";
      statusEl.classList.remove("hidden");
      return;
    }
  }
  statusEl.textContent = `¡Carta colgada en un(a) ${payload.object_type} personalizada! Se abrirá el 24 de diciembre a las 8:00 AM (CDMX).`;
  statusEl.classList.remove("hidden");
  hangForm.reset();
});

document.getElementById("unlock-tree-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("unlock-error");
  const listEl = document.getElementById("letters-list");
  errEl.classList.add("hidden");
  listEl.textContent = "";

  const secretCode = document.getElementById("owner-secret-input").value.trim().toUpperCase();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/open-tree`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ tree_code: treeCode, secret_code: secretCode })
  });

  const data = await res.json();
  if (!res.ok) {
    errEl.textContent = data.error || "Aún no es hora o el código es incorrecto.";
    errEl.classList.remove("hidden");
    return;
  }

  data.letters.forEach((l) => {
    const div = document.createElement("article");
    div.className = "letter-item";
    const h = document.createElement("strong"); h.textContent = `De: ${l.sender_name} (${l.object_type})`;
    const p = document.createElement("p"); p.textContent = l.message;
    div.append(h, p);
    listEl.appendChild(div);
  });
});
import { createEditorialTreeScene } from "./tree-visual.js";

const stage = document.getElementById("editorial-3d-stage");
const sceneApi = createEditorialTreeScene(stage, {
  shape: "cubo",
  material: "brillante",
  color: "#b92b27"
});

const current = { shape: "cubo", material: "brillante", color: "#b92b27" };

function bindGroup(selector, key) {
  document.querySelectorAll(selector).forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(selector).forEach((el) => el.classList.remove("is-active"));
      btn.classList.add("is-active");
      current[key] = btn.dataset.value;
      sceneApi.updateBox(current);
    });
  });
}

bindGroup("[data-shape]", "shape");
bindGroup("[data-material]", "material");
bindGroup("[data-seal-color]", "color");
