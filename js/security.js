export const LIMITS = {
  name: 80,
  code: 32,
  message: 6000
};

export const ALLOWED = {
  treeColor: new Set(["pino", "nevado", "aurora"]),
  ornamentType: new Set(["clasicas", "perlas", "neon"]),
  lightType: new Set(["calidas", "multicromas", "hielo"]),
  objectType: new Set(["caja", "sobre", "bota"]),
  shape: new Set(["cubo", "alta", "plana", "sombrerera"]),
  material: new Set(["mate", "brillante", "metalizado", "holografico", "lunares", "rayas", "escoces", "copos"]),
  finish: new Set(["lazo-oro", "escarcha", "sello"]),
  hexColor: /^#[0-9a-fA-F]{6}$/,
  treeCode: /^[a-z0-9]{4,16}$/
};

export function sanitizeText(value, maxLen) {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, maxLen);
}

export function pickAllowed(value, set, fallback) {
  return typeof value === "string" && set.has(value) ? value : fallback;
}

export function pickHexColor(value, fallback = "#b92b27") {
  return typeof value === "string" && ALLOWED.hexColor.test(value) ? value : fallback;
}

export async function sha256Hex(input) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeTreeHref(code) {
  const clean = String(code || "").toLowerCase();
  const valid = ALLOWED.treeCode.test(clean) ? clean : "demo";
  return `tree.html?t=${encodeURIComponent(valid)}`;
}
