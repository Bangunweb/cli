// ~/.bangunweb/config.json — kunci tersimpan (600), agen yang dipasang, dan manifest berkas
// (dipakai reset untuk mengembalikan persis seperti semula).
import { bwStatePath } from "./paths.js";
import { readText, writeAtomic, removeFile } from "./fsx.js";

export function loadState(ctx) {
  const raw = readText(bwStatePath(ctx));
  if (!raw) return { versi: 1, agents: {}, files: {} };
  try {
    const s = JSON.parse(raw);
    return { versi: 1, agents: {}, files: {}, ...s };
  } catch {
    return { versi: 1, agents: {}, files: {} }; // rusak → mulai bersih (berkas agen tetap punya cadangan sendiri)
  }
}

export function saveState(ctx, st) {
  const clean = { ...st, diperbarui: new Date().toISOString() };
  writeAtomic(bwStatePath(ctx), JSON.stringify(clean, null, 2) + "\n", { secret: true, isWin: ctx.isWin });
}

export function clearState(ctx) {
  return removeFile(bwStatePath(ctx));
}
