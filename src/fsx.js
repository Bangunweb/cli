// Baca/tulis berkas dengan aman: JSONC toleran, tulis atomik, cadangan asli, chmod 600.
import fs from "node:fs";
import path from "node:path";
import { ConfigError } from "./util.js";

export const BACKUP_SUFFIX = ".bangunweb-backup";

export function readText(p) {
  try {
    return fs.readFileSync(p, "utf8");
  } catch (e) {
    if (e.code === "ENOENT" || e.code === "ENOTDIR") return null;
    throw e;
  }
}

/** Buang komentar // dan /* *\/ serta koma gantung, sadar-string. */
export function stripJsonc(text) {
  let out = "";
  let i = 0;
  let inStr = false;
  let hadComment = false;
  while (i < text.length) {
    const ch = text[i];
    const nx = text[i + 1];
    if (inStr) {
      out += ch;
      if (ch === "\\") {
        out += nx ?? "";
        i += 2;
        continue;
      }
      if (ch === '"') inStr = false;
      i++;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ch;
      i++;
      continue;
    }
    if (ch === "/" && nx === "/") {
      hadComment = true;
      while (i < text.length && text[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && nx === "*") {
      hadComment = true;
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++;
      i += 2;
      continue;
    }
    out += ch;
    i++;
  }
  // koma gantung di luar string
  let res = "";
  inStr = false;
  for (let k = 0; k < out.length; k++) {
    const ch = out[k];
    if (inStr) {
      res += ch;
      if (ch === "\\") {
        res += out[k + 1] ?? "";
        k++;
      } else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      res += ch;
      continue;
    }
    if (ch === ",") {
      let m = k + 1;
      while (m < out.length && /\s/.test(out[m])) m++;
      if (out[m] === "}" || out[m] === "]") continue;
    }
    res += ch;
  }
  return { text: res, hadComment };
}

/**
 * Baca berkas JSON (boleh komentar/koma gantung). Tidak ada → null.
 * Rusak / bukan objek → ConfigError (pemanggil berhenti tanpa menulis).
 */
export function readJsonObject(p) {
  return parseJsonText(readText(p), p);
}

export function parseJsonText(raw, p = "config.json") {
  if (raw === null || raw === undefined) return { data: null, raw: null, hadComment: false };
  const body = raw.replace(/^\uFEFF/, "");
  if (!body.trim()) return { data: {}, raw, hadComment: false };
  const { text, hadComment } = stripJsonc(body);
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new ConfigError(p, `JSON tidak sah: ${e.message}`);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new ConfigError(p, "isi berkas bukan objek JSON");
  }
  return { data, raw, hadComment };
}

export function jsonText(obj) {
  return JSON.stringify(obj, null, 2) + "\n";
}

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

/** Jalur nyata: symlink (dotfiles, home-manager) diikuti agar tautannya tetap utuh. */
export function realTarget(p) {
  try {
    if (fs.lstatSync(p).isSymbolicLink()) return fs.realpathSync(p);
  } catch {
    /* tidak ada / symlink putus → tulis di p */
  }
  return p;
}

/** Izin berkas saat ini (null bila tidak ada). */
export function fileMode(p) {
  try {
    return fs.statSync(p).mode & 0o777;
  } catch {
    return null;
  }
}

/**
 * Tulis atomik: berkas sementara di folder yang sama lalu rename.
 * Symlink diikuti (yang ditulis berkas tujuannya, tautannya tetap).
 * secret=true → izin 600 (bukan Windows). secret=false → izin berkas lama dipertahankan.
 * mode=angka → izin itu persis (dipakai reset untuk mengembalikan izin asli).
 */
export function writeAtomic(p, content, { secret = false, mode: forceMode = null, isWin = process.platform === "win32" } = {}) {
  p = realTarget(p);
  ensureDir(path.dirname(p));
  const cur = fileMode(p);
  let mode = forceMode ?? (secret ? 0o600 : cur ?? 0o644);
  const tmp = `${p}.bw-tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, content, { encoding: "utf8", mode });
  try {
    fs.renameSync(tmp, p);
  } catch (e) {
    // Windows: rename gagal bila berkas tujuan sedang dikunci → tulis langsung.
    try {
      fs.writeFileSync(p, content, "utf8");
    } finally {
      try {
        fs.unlinkSync(tmp);
      } catch {
        /* abaikan */
      }
    }
    if (!isWin) throw e;
  }
  if (!isWin) {
    try {
      fs.chmodSync(p, mode);
    } catch {
      /* FS tanpa izin unix (mis. /sdcard Termux) */
    }
  }
}

/** Cadangkan isi asli SEKALI (sebelum BangunWeb pertama kali menyentuh berkas). */
export function backupOnce(p) {
  const bak = p + BACKUP_SUFFIX;
  if (fs.existsSync(bak)) return bak;
  const cur = readText(p);
  if (cur === null) return null;
  fs.writeFileSync(bak, cur, { encoding: "utf8", mode: 0o600 });
  return bak;
}

export function removeFile(p) {
  try {
    fs.unlinkSync(p);
    return true;
  } catch {
    return false;
  }
}

/** Upsert KEY=VALUE di berkas .env. */
export function envUpsert(text, key, value) {
  const line = `${key}=${value}`;
  const re = new RegExp(`^(?:export\\s+)?${key}=.*$`, "m");
  if (re.test(text)) return text.replace(re, line);
  if (!text) return line + "\n";
  return text + (text.endsWith("\n") ? "" : "\n") + line + "\n";
}

export function envGet(text, key) {
  const m = new RegExp(`^(?:export\\s+)?${key}=(.*)$`, "m").exec(text || "");
  if (!m) return null;
  return m[1].trim().replace(/^(['"])(.*)\1$/, "$2");
}

export function envRemove(text, key) {
  return String(text || "").replace(new RegExp(`^(?:export\\s+)?${key}=.*(?:\\r?\\n)?`, "gm"), "");
}
