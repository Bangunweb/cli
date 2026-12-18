// Lokasi berkas konfigurasi tiap agen. Semua fungsi menerima ctx {home, env, platform}
// supaya uji bisa memakai HOME palsu tanpa menyentuh mesin asli.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export function makeCtx(over = {}) {
  const env = over.env || process.env;
  const platform = over.platform || process.platform;
  const home = over.home || env.BANGUNWEB_HOME || os.homedir();
  return { home, env, platform, isWin: platform === "win32", isTermux: platform === "android" || !!env.TERMUX_VERSION };
}

const j = (ctx, ...p) => (ctx.isWin ? path.win32.join(...p) : path.posix.join(...p));

export const bwDir = (ctx) => j(ctx, ctx.home, ".bangunweb");
export const bwStatePath = (ctx) => j(ctx, bwDir(ctx), "config.json");

export const claudeDir = (ctx) => ctx.env.CLAUDE_CONFIG_DIR || j(ctx, ctx.home, ".claude");
export const claudeSettings = (ctx) => j(ctx, claudeDir(ctx), "settings.json");
export const claudeState = (ctx) => j(ctx, ctx.home, ".claude.json");

export const codexDir = (ctx) => ctx.env.CODEX_HOME || j(ctx, ctx.home, ".codex");
export const codexConfig = (ctx) => j(ctx, codexDir(ctx), "config.toml");

export function opencodeDir(ctx) {
  const xdg = ctx.env.XDG_CONFIG_HOME;
  return j(ctx, xdg || j(ctx, ctx.home, ".config"), "opencode");
}
/** opencode.json bawaan; opencode.jsonc dipakai hanya bila itu satu-satunya yang ada. */
export function opencodeConfig(ctx) {
  const dir = opencodeDir(ctx);
  const json = j(ctx, dir, "opencode.json");
  const jsonc = j(ctx, dir, "opencode.jsonc");
  if (!exists(json) && exists(jsonc)) return jsonc;
  return json;
}

export function hermesDir(ctx) {
  if (ctx.env.HERMES_HOME) return ctx.env.HERMES_HOME;
  if (ctx.isWin) {
    const local = ctx.env.LOCALAPPDATA || j(ctx, ctx.home, "AppData", "Local");
    return j(ctx, local, "hermes");
  }
  return j(ctx, ctx.home, ".hermes");
}
export const hermesConfig = (ctx) => j(ctx, hermesDir(ctx), "config.yaml");

export function openclawConfig(ctx) {
  if (ctx.env.OPENCLAW_CONFIG_PATH) return ctx.env.OPENCLAW_CONFIG_PATH;
  const dir = ctx.env.OPENCLAW_STATE_DIR || j(ctx, ctx.home, ".openclaw");
  return j(ctx, dir, "openclaw.json");
}

export function clineDataDir(ctx) {
  if (ctx.env.CLINE_DATA_DIR) return ctx.env.CLINE_DATA_DIR;
  return j(ctx, ctx.env.CLINE_DIR || j(ctx, ctx.home, ".cline"), "data");
}
export const clineProviders = (ctx) => j(ctx, clineDataDir(ctx), "settings", "providers.json");

export const geminiDir = (ctx) => j(ctx, ctx.home, ".gemini");
export const geminiEnv = (ctx) => j(ctx, geminiDir(ctx), ".env");
export const geminiSettings = (ctx) => j(ctx, geminiDir(ctx), "settings.json");

export const terminalEnvSh = (ctx) => j(ctx, bwDir(ctx), "env.sh");
export const terminalEnvPs1 = (ctx) => j(ctx, bwDir(ctx), "env.ps1");
export const terminalEnvCmd = (ctx) => j(ctx, bwDir(ctx), "env.cmd");

export function shellRc(ctx) {
  const sh = String(ctx.env.SHELL || "");
  if (sh.endsWith("zsh")) return j(ctx, ctx.home, ".zshrc");
  if (sh.endsWith("bash") || ctx.isTermux) return j(ctx, ctx.home, ".bashrc");
  return null; // fish / lainnya: cukup cetak perintah source
}

export function exists(p) {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

/** Cari program di PATH tanpa menjalankan proses (cepat, jalan di Windows/Termux). */
export function findBin(ctx, names, extra = []) {
  const list = Array.isArray(names) ? names : [names];
  const sep = ctx.isWin ? ";" : ":";
  const dirs = String(ctx.env.PATH || ctx.env.Path || "").split(sep).filter(Boolean);
  if (ctx.isWin && ctx.env.APPDATA) dirs.push(j(ctx, ctx.env.APPDATA, "npm"));
  const exts = ctx.isWin ? String(ctx.env.PATHEXT || ".EXE;.CMD;.BAT;.PS1").split(";").concat([""]) : [""];
  for (const d of dirs) {
    for (const n of list) {
      for (const e of exts) {
        const p = j(ctx, d, n + e.toLowerCase());
        const p2 = j(ctx, d, n + e);
        if (isFile(p)) return p;
        if (p2 !== p && isFile(p2)) return p2;
      }
    }
  }
  for (const p of extra) if (isFile(p)) return p;
  return null;
}

function isFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

export const joinp = j;
