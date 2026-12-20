import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

async function sha256Hex(input) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function makeAccessCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = (n) => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `${pick(4)}-${pick(4)}`;
}

function downloadCodeCard(owner, secretCode, publicCode, link) {
  const c = document.createElement("canvas");
  c.width = 900; c.height = 500;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#0d2538"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#f4c430"; ctx.lineWidth = 6; ctx.strokeRect(24, 24, c.width - 48, c.height - 48);
  ctx.fillStyle = "#f4c430"; ctx.font = "bold 38px Georgia, serif";
  ctx.fillText(`Árbol de ${owner}`, 60, 105);
  ctx.fillStyle = "#ffffff"; ctx.font = "26px sans-serif";
  ctx.fillText(`Código secreto (NO compartir): ${secretCode}`, 60, 195);
  ctx.fillText(`Código del árbol: ${publicCode}`, 60, 255);
  ctx.font = "20px monospace";
  ctx.fillText(link, 60, 330);
  const a = document.createElement("a");
  a.download = `arbol-${publicCode}.png`;
  a.href = c.toDataURL("image/png");
  a.click();
}


import { renderTreeSvg, bindSwatchSelectors } from "./tree-visual.js";

function syncLiveTree() {
  renderTreeSvg("live-tree-svg", {
    color: document.getElementById("tree-color")?.value || "pino",
    ornamentType: document.getElementById("ornament-type")?.value || "clasicas",
    lightType: document.getElementById("light-type")?.value || "calidas"
  });
}

bindSwatchSelectors(syncLiveTree);
syncLiveTree();


const form = document.getElementById("create-tree-form");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const ownerName = document.getElementById("owner-name").value.trim();
  const rawSecret = document.getElementById("secret-code").value.trim().toUpperCase();
  const accessCode = `${makeAccessCode()}`;
  const publicCode = (await sha256Hex(`${ownerName}:${rawSecret}:${crypto.randomUUID()}`)).slice(0, 6);
  const accessCodeHash = await sha256Hex(`${rawSecret}:${accessCode}`);

  const treeConfig = {
    color: document.getElementById("tree-color").value,
    ornamentType: document.getElementById("ornament-type").value,
    lightType: document.getElementById("light-type").value
  };

  // Intento de guardado en Supabase (si ya configuraste config.js)
  if (!SUPABASE_URL.includes("TU-PROYECTO")) {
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
        tree_config: treeConfig
      })
    });
    if (!res.ok) {
      alert("Error guardando el árbol en Supabase. Revisa RLS y claves.");
      return;
    }
  }

  const link = `${location.origin}${location.pathname.replace("index.html", "")}tree.html?t=${publicCode}`;
  document.getElementById("out-secret").textContent = `${rawSecret} / ${accessCode}`;
  document.getElementById("out-public").textContent = publicCode;
  document.getElementById("out-link").value = link;
  document.getElementById("go-tree-link").href = link;
  document.getElementById("codes-result").classList.remove("hidden");

  document.getElementById("download-card-btn").onclick = () =>
    downloadCodeCard(ownerName, `${rawSecret} / ${accessCode}`, publicCode, link);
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
