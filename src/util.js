// Utilitas kecil tanpa dependensi: warna, angka, penyamaran kunci, galat konfigurasi.
import { createHash } from "node:crypto";

export const VERSION = "1.0.0";

const useColor = () =>
  !process.env.NO_COLOR && process.env.TERM !== "dumb" && !!process.stdout.isTTY;

const wrap = (open, close) => (s) => (useColor() ? `\x1b[${open}m${s}\x1b[${close}m` : String(s));
export const c = {
  bold: wrap(1, 22),
  dim: wrap(2, 22),
  red: wrap(31, 39),
  green: wrap(32, 39),
  yellow: wrap(33, 39),
  blue: wrap(34, 39),
  indigo: (s) => (useColor() ? `\x1b[38;5;63m${s}\x1b[39m` : String(s)),
  cyan: wrap(36, 39),
  under: wrap(4, 24),
};

// Simbol teks (bukan emoji). Konsol Windows lama tanpa UTF-8 memakai ASCII.
const ascii = process.platform === "win32" && !process.env.WT_SESSION && !process.env.TERM_PROGRAM;
export const sym = ascii
  ? { ok: "+", fail: "x", warn: "!", info: "-", arrow: ">", dot: "." }
  : { ok: "✓", fail: "✗", warn: "!", info: "•", arrow: "›", dot: "·" };

export class ConfigError extends Error {
  constructor(file, reason) {
    super(reason);
    this.name = "ConfigError";
    this.file = file;
  }
}

export class UserError extends Error {
  constructor(message, extra = {}) {
    super(message);
    this.name = "UserError";
    Object.assign(this, extra);
  }
}

export function maskKey(k) {
  if (!k || typeof k !== "string") return "";
  if (k.length <= 16) return k.slice(0, 4) + "…";
  return `${k.slice(0, 13)}…${k.slice(-4)}`;
}

export function isBwKey(k) {
  return typeof k === "string" && /^bwr_live_[A-Za-z0-9]{20,}$/.test(k.trim());
}

export function sha(text) {
  return createHash("sha256").update(String(text)).digest("hex");
}

export function fmtNum(n, lang = "id") {
  const loc = lang === "en" ? "en-US" : lang === "zh" ? "zh-CN" : "id-ID";
  try {
    return Number(n).toLocaleString(loc);
  } catch {
    return String(n);
  }
}

/** 9491138874 → "9,49 miliar" / "9.49 B" / "94.9 亿" (ringkas untuk kartu akhir). */
export function fmtShort(n, lang = "id") {
  const v = Number(n) || 0;
  const a = Math.abs(v);
  const f = (x) => (Math.round(x * 100) / 100).toLocaleString(lang === "id" ? "id-ID" : "en-US");
  if (lang === "zh") {
    if (a >= 1e8) return `${f(v / 1e8)} 亿`;
    if (a >= 1e4) return `${f(v / 1e4)} 万`;
    return fmtNum(v, lang);
  }
  const units = lang === "en" ? [[1e9, " B"], [1e6, " M"], [1e3, " K"]] : [[1e9, " miliar"], [1e6, " juta"], [1e3, " rb"]];
  for (const [d, u] of units) if (a >= d) return `${f(v / d)}${u}`;
  return fmtNum(v, lang);
}

export function versionLt(a, b) {
  const pa = String(a || "0").split(".").map((x) => parseInt(x, 10) || 0);
  const pb = String(b || "0").split(".").map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) < (pb[i] || 0)) return true;
    if ((pa[i] || 0) > (pb[i] || 0)) return false;
  }
  return false;
}

export function uniq(arr) {
  return [...new Set(arr.filter(Boolean))];
}

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export function deepMerge(base, over) {
  if (!over || typeof over !== "object" || Array.isArray(over)) return over === undefined ? base : over;
  const out = base && typeof base === "object" && !Array.isArray(base) ? { ...base } : {};
  for (const [k, v] of Object.entries(over)) {
    if (v === null || v === undefined) continue;
    out[k] = v && typeof v === "object" && !Array.isArray(v) ? deepMerge(out[k], v) : v;
  }
  return out;
}
