// Inti bersama wizard/apply/model/reset: cari kunci, susun rencana, tulis aman, kembalikan.
import fs from "node:fs";
import { ADAPTERS, byId, IDS } from "./adapters/index.js";
import { readText, writeAtomic, backupOnce, removeFile, fileMode, parseJsonText, BACKUP_SUFFIX } from "./fsx.js";
import { ConfigError, UserError, isBwKey, sha, uniq } from "./util.js";
import * as api from "./api.js";
import { findKeyInText } from "./adapters/common.js";
import { getUserEnv, setUserEnv, delUserEnv } from "./winenv.js";

/** Status semua agen: terpasang? tersambung? (galat config dicatat, tidak dilempar). */
export function scanAgents(ctx) {
  return ADAPTERS.map((a) => {
    const d = a.detect(ctx);
    let ins = null;
    let error = null;
    try {
      ins = a.inspect(ctx);
    } catch (e) {
      if (e instanceof ConfigError) error = e;
      else throw e;
    }
    return { id: a.id, adapter: a, installed: d.installed, bin: d.bin, inspect: ins, error };
  });
}

/** --agents installed|all|a,b,c → daftar id. */
export function parseAgents(spec, scan) {
  if (!spec || spec === "installed") {
    const ids = scan.filter((s) => s.installed && s.id !== "terminal").map((s) => s.id);
    return ids;
  }
  if (spec === "all") return IDS.slice();
  const ids = uniq(String(spec).split(/[,\s]+/).map((s) => s.trim().toLowerCase()));
  const bad = ids.filter((i) => !byId[i]);
  if (bad.length) throw new UserError(`Agen tidak dikenal: ${bad.join(", ")}. Pilihan: ${IDS.join(", ")}`);
  return ids;
}

/**
 * Kandidat kunci untuk dipakai ulang (urut): --key, env, ~/.bangunweb, config agen.
 * Kembalikan kunci pertama yang aktif + data akun.
 */
export async function findWorkingKey(ctx, state, opts = {}, onCheck) {
  const cands = [];
  if (opts.key) cands.push({ key: String(opts.key).trim(), src: "flag" });
  if (ctx.env.BANGUNWEB_API_KEY) cands.push({ key: String(ctx.env.BANGUNWEB_API_KEY).trim(), src: "env" });
  if (state.key) cands.push({ key: state.key, src: "state" });
  if (!opts.noScan) {
    for (const a of ADAPTERS) {
      try {
        const i = a.inspect(ctx);
        if (i?.configured && isBwKey(i.key)) cands.push({ key: i.key, src: a.id });
      } catch {
        /* config rusak: abaikan sebagai sumber kunci */
      }
      for (const p of a.paths(ctx)) {
        const k = findKeyInText(readText(p) || "");
        if (k) cands.push({ key: k, src: a.id });
      }
    }
  }
  const seen = new Set();
  const dead = [];
  for (const c of cands) {
    if (seen.has(c.key)) continue;
    seen.add(c.key);
    if (!isBwKey(c.key)) {
      if (c.src === "flag" || c.src === "env") throw new UserError("bad_key_format");
      continue;
    }
    onCheck?.(c);
    const r = await api.account(c.key);
    if (r.ok) return { key: c.key, src: c.src, account: r.json, dead };
    if (r.status === 0) return { key: c.key, src: c.src, account: null, netError: r, dead }; // jaringan: jangan buang kunci
    dead.push(c);
    if (c.src === "flag" || c.src === "env") return { key: null, explicitDead: c, resp: r, dead };
  }
  return { key: null, dead };
}

/** Model per agen: --model menang; kalau tidak, model_bawaan dari config publik. */
export function modelsFor(id, cfg, opts) {
  const ag = cfg.agen[id] || {};
  const model = opts.model || ag.model_bawaan || "bw-swift";
  return {
    model,
    modelForced: !!opts.model,
    modelCepat: ag.model_cepat || cfg.agen.claude?.tingkat?.haiku || "bw-swift",
    tiers: ag.tingkat || null,
    models: uniq([model, ...(ag.model_saran || [])]),
  };
}

/** Susun rencana per agen. Config rusak → {error} untuk agen itu saja (tidak menulis apa pun). */
export function buildPlans(ctx, ids, key, cfg, opts, extra = {}) {
  return ids.map((id) => {
    const a = byId[id];
    const m = modelsFor(id, cfg, opts);
    try {
      const p = a.plan(ctx, { key, router: cfg.router, ...m, opencodeModels: extra.opencodeModels });
      return { id, adapter: a, ...m, files: p.files, notes: p.notes || [], winEnv: p.winEnv || null };
    } catch (e) {
      if (e instanceof ConfigError) return { id, adapter: a, ...m, error: e, files: [] };
      throw e;
    }
  });
}

/** Tulis rencana: cadangan asli sekali, tulis atomik, catat manifest untuk reset. */
export function writePlans(ctx, state, plans) {
  const written = [];
  state.files = state.files || {};
  state.agents = state.agents || {};
  for (const p of plans) {
    if (p.error) continue;
    for (const f of p.files) {
      const cur = readText(f.path);
      if (cur !== null && f.before !== undefined && f.before !== null && cur !== f.before) {
        // berubah antara baca dan tulis (agen lain sedang menulis) → jangan timpa
        throw new UserError(`${f.path} berubah saat sedang diproses. Tutup agennya lalu jalankan lagi.`);
      }
      let entry = state.files[f.path];
      if (!entry) {
        entry = { agent: p.id, existed: cur !== null, backup: null };
        if (cur !== null) {
          entry.backup = backupOnce(f.path);
          entry.mode = fileMode(f.path); // izin asli, dikembalikan saat reset
        }
      } else if (entry.existed && !entry.backup && cur !== null) {
        entry.backup = backupOnce(f.path);
      }
      if (cur === f.content) {
        entry.hash = sha(f.content);
        state.files[f.path] = entry;
        written.push({ id: p.id, path: f.path, same: true });
        continue;
      }
      writeAtomic(f.path, f.content, { secret: f.secret, isWin: ctx.isWin });
      entry.hash = sha(f.content);
      entry.at = new Date().toISOString();
      state.files[f.path] = entry;
      written.push({ id: p.id, path: f.path });
    }
    if (ctx.isWin && p.winEnv?.length) {
      // nilai lama dicatat sekali agar reset bisa mengembalikannya persis
      state.winEnv = state.winEnv || {};
      for (const [k, v] of p.winEnv) {
        if (!(k in state.winEnv)) state.winEnv[k] = getUserEnv(k);
        if (getUserEnv(k) === String(v)) continue;
        if (setUserEnv(k, v)) written.push({ id: p.id, path: `HKCU\\Environment\\${k}` });
      }
    }
    state.agents[p.id] = { model: p.model, at: new Date().toISOString() };
  }
  return written;
}

/**
 * Kembalikan agen: berkas tak berubah sejak kita tulis → pulihkan cadangan persis / hapus berkas
 * buatan kita; sudah diubah pengguna → buang bagian BangunWeb saja (cadangan dibiarkan).
 */
export function resetAgents(ctx, state, ids, { dryRun = false } = {}) {
  const out = [];
  for (const id of ids) {
    const a = byId[id];
    const paths = uniq([...a.paths(ctx), ...Object.keys(state.files || {}).filter((p) => state.files[p].agent === id)]);
    let did = false;
    for (const p of paths) {
      const entry = state.files?.[p];
      const cur = readText(p);
      if (cur === null) {
        if (entry) delete state.files[p];
        continue;
      }
      if (entry && entry.hash === sha(cur)) {
        if (entry.existed && entry.backup && fs.existsSync(entry.backup)) {
          if (!dryRun) {
            writeAtomic(p, readText(entry.backup), { mode: entry.mode ?? null, isWin: ctx.isWin });
            removeFile(entry.backup);
          }
          out.push({ id, path: p, action: "restored" });
        } else if (!entry.existed) {
          if (!dryRun) removeFile(p);
          out.push({ id, path: p, action: "removed" });
        } else {
          const r = stripFile(ctx, a, p, cur, dryRun);
          if (r) out.push({ id, path: p, action: r });
        }
        if (!dryRun) delete state.files[p];
        did = true;
        continue;
      }
      const r = stripFile(ctx, a, p, cur, dryRun);
      if (r) {
        out.push({ id, path: p, action: r, bak: entry?.backup || (fs.existsSync(p + BACKUP_SUFFIX) ? p + BACKUP_SUFFIX : null) });
        did = true;
      }
      if (entry && !dryRun) delete state.files[p];
    }
    if (id === "terminal" && ctx.isWin && state.winEnv && Object.keys(state.winEnv).length) {
      for (const [k, prev] of Object.entries(state.winEnv)) {
        if (!dryRun) {
          if (prev === null || prev === undefined) delUserEnv(k);
          else setUserEnv(k, prev);
        }
        out.push({ id, path: `HKCU\\Environment\\${k}`, action: prev == null ? "removed" : "restored" });
      }
      if (!dryRun) delete state.winEnv;
      did = true;
    }
    if (!did) out.push({ id, action: "nothing" });
    if (!dryRun && state.agents) delete state.agents[id];
  }
  return out;
}

/** Berkas memuat jejak BangunWeb? (alamat router / kunci bwr_ / blok bertanda). */
export function hasBwTrace(text) {
  return /bangunweb|bwr_live_/i.test(String(text || ""));
}

function sameJson(a, b) {
  try {
    return JSON.stringify(parseJsonText(a).data) === JSON.stringify(parseJsonText(b).data);
  } catch {
    return false;
  }
}

function stripFile(ctx, a, p, cur, dryRun) {
  // Tidak ada bagian BangunWeb → jangan sentuh sama sekali (format & komentar pengguna tetap).
  if (!hasBwTrace(cur)) return null;
  let next;
  try {
    next = a.strip(ctx, p, cur);
  } catch (e) {
    if (e instanceof ConfigError) return null;
    throw e;
  }
  if (next === null) {
    if (!dryRun) removeFile(p);
    return "removed";
  }
  if (next === cur || (/\.json$/i.test(p) && sameJson(cur, next))) return null;
  if (!dryRun) writeAtomic(p, next, { secret: false, isWin: ctx.isWin });
  return "cleaned";
}

/** Agen yang saat ini tersambung ke BangunWeb (untuk perintah model/status). */
export function connectedIds(ctx, state) {
  const ids = [];
  for (const a of ADAPTERS) {
    try {
      if (a.inspect(ctx)?.configured) ids.push(a.id);
    } catch {
      /* rusak: lewati */
    }
  }
  return uniq([...ids, ...Object.keys(state.agents || {}).filter((id) => ids.includes(id))]);
}

export const FORMAT_NAMA = { anthropic: "Anthropic", openai: "OpenAI", responses: "Responses", gemini: "Gemini" };
