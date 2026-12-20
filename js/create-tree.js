import { SUPABASE_URL, SUPABASE_ANON_KEY, isSupabaseConfigured } from "./config.js";
import { LIMITS, ALLOWED, sanitizeText, pickAllowed, pickHexColor, sha256Hex, safeTreeHref } from "./security.js";
import { createEditorialTreeScene } from "./tree-visual.js";

const stage = document.getElementById("editorial-3d-stage");
const sceneApi = createEditorialTreeScene(stage, { shape: "cubo", material: "brillante", color: "#b92b27" });

const treeState = { color: "pino", ornamentType: "clasicas", lightType: "calidas" };
const boxState = { shape: "cubo", material: "brillante", color: "#b92b27" };

document.querySelectorAll("[data-mode-tab]").forEach((tab) => {
  tab.addEventListener("click", () => {
    const mode = tab.dataset.modeTab;
    document.querySelectorAll("[data-mode-tab]").forEach((t) => t.classList.toggle("is-active", t === tab));
    document.getElementById("panel-tree-options")?.classList.toggle("hidden", mode !== "tree");
    document.getElementById("panel-box-options")?.classList.toggle("hidden", mode !== "box");
  });
});

document.querySelectorAll("[data-tree-color]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-tree-color]").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    treeState.color = pickAllowed(btn.dataset.treeColor, ALLOWED.treeColor, "pino");
    sceneApi.updateTree(treeState);
  });
});

document.querySelectorAll("[data-ornament]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-ornament]").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    treeState.ornamentType = pickAllowed(btn.dataset.ornament, ALLOWED.ornamentType, "clasicas");
    sceneApi.updateTree(treeState);
  });
});

document.querySelectorAll("[data-lights]").forEach((btn) => {
  btn.addEventListener("click", () => {
    btn.classList.toggle("is-active");
    treeState.lightType = btn.classList.contains("is-active") ? "multicromas" : "calidas";
    sceneApi.updateTree(treeState);
  });
});

document.querySelectorAll("[data-tree-lights]").forEach((btn) => {
  btn.addEventListener("click", () => {
    btn.classList.toggle("is-active");
    treeState.lightType = btn.classList.contains("is-active") ? "hielo" : "calidas";
    sceneApi.updateTree(treeState);
  });
});

document.querySelectorAll("[data-shape]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-shape]").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    boxState.shape = pickAllowed(btn.dataset.shape, ALLOWED.shape, "cubo");
    sceneApi.updateBox(boxState);
  });
});

document.querySelectorAll("[data-material]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-material]").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    boxState.material = pickAllowed(btn.dataset.material, ALLOWED.material, "brillante");
    sceneApi.updateBox(boxState);
  });
});

document.querySelectorAll("[data-seal-color]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-seal-color]").forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    boxState.color = pickHexColor(btn.dataset.sealColor, "#b92b27");
    sceneApi.updateBox(boxState);
  });
});

function makeAccessCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const s = Array.from(bytes, (b) => chars[b % chars.length]).join("");
  return `${s.slice(0, 4)}-${s.slice(4, 8)}`;
}

function downloadCard(owner, secretPair, publicCode, link) {
  const c = document.createElement("canvas");
  c.width = 900; c.height = 500;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0d2538"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#f4c430"; ctx.lineWidth = 6; ctx.strokeRect(24, 24, c.width - 48, c.height - 48);
  ctx.fillStyle = "#f4c430"; ctx.font = "bold 36px Georgia, serif";
  ctx.fillText(`Árbol de ${owner}`, 60, 105);
  ctx.fillStyle = "#ffffff"; ctx.font = "24px sans-serif";
  ctx.fillText(`Código secreto: ${secretPair}`, 60, 195);
  ctx.fillText(`Código del árbol: ${publicCode}`, 60, 250);
  ctx.font = "19px monospace";
  ctx.fillText(link, 60, 325);
  const a = document.createElement("a");
  a.download = `arbol-${publicCode}.png`;
  a.href = c.toDataURL("image/png");
  a.click();
}

(async () => {
  try {
    const res = await fetch("./data/metrics.json", { cache: "no-store" });
    if (res.ok) {
      const m = await res.json();
      const v = document.getElementById("global-visits");
      const u = document.getElementById("global-uses");
      if (v && typeof m.visits === "number") v.textContent = String(Math.max(0, Math.floor(m.visits)));
      if (u && typeof m.uses === "number") u.textContent = String(Math.max(0, Math.floor(m.uses)));
    }
  } catch {}
})();

const form = document.getElementById("create-tree-form");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = document.getElementById("create-error");
  errEl.classList.add("hidden");

  const ownerName = sanitizeText(document.getElementById("owner-name").value, LIMITS.name);
  const rawSecret = sanitizeText(document.getElementById("secret-code").value, LIMITS.code).toUpperCase();
  if (!ownerName || rawSecret.length < 4) {
    errEl.textContent = "Completa tu nombre y un código secreto de al menos 4 caracteres.";
    errEl.classList.remove("hidden");
    return;
  }

  const accessCode = makeAccessCode();
  const secretPair = `${rawSecret}-${accessCode}`;
  const publicCode = (await sha256Hex(`${ownerName}:${rawSecret}:${crypto.randomUUID()}`)).slice(0, 8);
  const accessCodeHash = await sha256Hex(secretPair);

  if (!isSupabaseConfigured()) {
    errEl.textContent = "Configura Supabase en js/config.js para persistir árboles de forma segura.";
    errEl.classList.remove("hidden");
    return;
  }

  const res = await fetch(`${SUPABASE_URL}/rest/v1/trees`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Prefer: "return=representation"
    },
    body: JSON.stringify({
      public_code: publicCode,
      owner_name: ownerName,
      access_code_hash: accessCodeHash,
      tree_config: treeState
    })
  });

  if (!res.ok) {
    errEl.textContent = "No se pudo guardar el árbol en Supabase.";
    errEl.classList.remove("hidden");
    return;
  }

  const href = safeTreeHref(publicCode);
  const fullUrl = new URL(href, window.location.href).href;

  document.getElementById("out-secret").textContent = secretPair;
  document.getElementById("out-public").textContent = publicCode;
  document.getElementById("out-link").value = fullUrl;
  document.getElementById("go-tree-link").href = href;
  document.getElementById("codes-result").classList.remove("hidden");
  document.getElementById("download-card-btn").onclick = () => downloadCard(ownerName, secretPair, publicCode, fullUrl);
});
