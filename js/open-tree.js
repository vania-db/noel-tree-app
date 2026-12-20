import { SUPABASE_URL, SUPABASE_ANON_KEY, UNLOCK_ISO_CDMX, isSupabaseConfigured } from "./config.js";
import { LIMITS, ALLOWED, sanitizeText, pickAllowed, pickHexColor } from "./security.js";
import { createEditorialTreeScene } from "./tree-visual.js";

const params = new URLSearchParams(window.location.search);
const rawCode = (params.get("t") || "demo").toLowerCase();
const treeCode = ALLOWED.treeCode.test(rawCode) ? rawCode : "demo";
document.getElementById("tree-code-label").textContent = treeCode;

const stage = document.getElementById("editorial-3d-stage");
const sceneApi = createEditorialTreeScene(stage, { shape: "cubo", material: "brillante", color: "#b92b27" });

const tabHang = document.getElementById("tab-hang");
const tabOpen = document.getElementById("tab-open");
const hangForm = document.getElementById("hang-letter-form");
const openPanel = document.getElementById("open-tree-panel");

tabHang.addEventListener("click", () => {
  tabHang.classList.add("is-active");
  tabOpen.classList.remove("is-active");
  hangForm.classList.remove("hidden");
  openPanel.classList.add("hidden");
});

tabOpen.addEventListener("click", () => {
  tabOpen.classList.add("is-active");
  tabHang.classList.remove("is-active");
  openPanel.classList.remove("hidden");
  hangForm.classList.add("hidden");
});

const unlockDate = new Date(UNLOCK_ISO_CDMX);
document.getElementById("unlock-countdown").textContent =
  `Apertura programada: ${unlockDate.toLocaleString("es-MX", { timeZone: "America/Mexico_City" })}`;

const shapeEl = document.getElementById("opt-shape");
const materialEl = document.getElementById("opt-material");
const colorEl = document.getElementById("opt-color");

function syncHeroBox() {
  sceneApi.updateBox({
    shape: pickAllowed(shapeEl.value, ALLOWED.shape, "cubo"),
    material: pickAllowed(materialEl.value, ALLOWED.material, "brillante"),
    color: pickHexColor(colorEl.value, "#b92b27")
  });
}

[shapeEl, materialEl, colorEl].forEach((el) => el.addEventListener("change", syncHeroBox));

hangForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const statusEl = document.getElementById("hang-status");
  statusEl.classList.add("hidden");

  const sender = sanitizeText(document.getElementById("sender-name").value, LIMITS.name);
  const msg = sanitizeText(document.getElementById("letter-message").value, LIMITS.message);
  if (!sender || !msg) return;

  const payload = {
    tree_code: treeCode,
    sender_name: sender,
    object_type: pickAllowed(document.getElementById("object-type").value, ALLOWED.objectType, "caja"),
    object_config: {
      shape: pickAllowed(shapeEl.value, ALLOWED.shape, "cubo"),
      material: pickAllowed(materialEl.value, ALLOWED.material, "brillante"),
      color: pickHexColor(colorEl.value, "#b92b27"),
      finish: pickAllowed(document.getElementById("opt-finish").value, ALLOWED.finish, "lazo-oro")
    },
    message: msg
  };

  if (!isSupabaseConfigured()) {
    statusEl.textContent = "Configura Supabase en js/config.js para guardar cartas en el servidor.";
    statusEl.classList.remove("hidden");
    return;
  }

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

  statusEl.textContent = "Carta colgada. Se abrirá el 24 de diciembre a las 8:00 AM (CDMX).";
  statusEl.classList.remove("hidden");
  hangForm.reset();
  syncHeroBox();
});

document.getElementById("unlock-tree-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("unlock-error");
  const listEl = document.getElementById("letters-list");
  errEl.classList.add("hidden");
  listEl.textContent = "";

  const secretCode = sanitizeText(document.getElementById("owner-secret-input").value, LIMITS.code).toUpperCase();
  if (!isSupabaseConfigured()) {
    errEl.textContent = "La apertura y validación horaria requieren la Edge Function open-tree en Supabase.";
    errEl.classList.remove("hidden");
    return;
  }

  const res = await fetch(`${SUPABASE_URL}/functions/v1/open-tree`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    body: JSON.stringify({ tree_code: treeCode, secret_code: secretCode })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !Array.isArray(data.letters)) {
    errEl.textContent = typeof data.error === "string" ? data.error.slice(0, 140) : "Aún no es hora o el código es incorrecto.";
    errEl.classList.remove("hidden");
    return;
  }

  data.letters.forEach((l) => {
    const card = document.createElement("article");
    card.className = "ed-letter-card";
    const title = document.createElement("strong");
    title.textContent = `${sanitizeText(l.sender_name, LIMITS.name)} · ${sanitizeText(l.object_type, 20)}`;
    const body = document.createElement("p");
    body.textContent = sanitizeText(l.message, LIMITS.message);
    card.append(title, body);
    listEl.appendChild(card);
  });
});
