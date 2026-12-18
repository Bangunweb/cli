// Ubah blok tingkat-atas `model:` di config.yaml Hermes tanpa parser YAML penuh.
// Kunci lain di dalam blok (context_length, default_headers, dst.) dipertahankan.
import { ConfigError } from "./util.js";

const OURS = new Set(["default", "model", "provider", "base_url", "api_key", "api_base", "api_key_env", "key_env", "api_mode"]);

export function yq(s) {
  return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
}

function check(text, file) {
  const lines = String(text).split(/\r?\n/);
  let tops = 0;
  lines.forEach((l, i) => {
    if (/^\t/.test(l)) throw new ConfigError(file, `baris ${i + 1} memakai tab untuk indentasi (YAML tidak sah)`);
    if (/^model\s*:/.test(l)) tops++;
  });
  if (tops > 1) throw new ConfigError(file, "kunci model: ditulis lebih dari sekali");
  return lines;
}

/** Cari blok model: → {start, end, inline} (end eksklusif). */
function findBlock(lines) {
  const start = lines.findIndex((l) => /^model\s*:/.test(l));
  if (start === -1) return null;
  const inline = lines[start].replace(/^model\s*:/, "").replace(/\s+#.*$/, "").trim();
  let end = start + 1;
  while (end < lines.length) {
    const l = lines[end];
    if (l.trim() === "" || /^\s+/.test(l) || /^\s*#/.test(l)) {
      end++;
      continue;
    }
    break;
  }
  // baris kosong/komentar di ujung milik bagian berikutnya
  while (end - 1 > start && (lines[end - 1].trim() === "" || /^#/.test(lines[end - 1]))) end--;
  return { start, end, inline };
}

function parseEntries(lines, from, to) {
  // entri anak = baris dengan indentasi minimum, beserta baris yang lebih menjorok di bawahnya
  const body = lines.slice(from, to);
  const ind = Math.min(...body.filter((l) => l.trim() && !/^\s*#/.test(l)).map((l) => l.match(/^ */)[0].length));
  const entries = [];
  for (const l of body) {
    const lead = l.match(/^ */)[0].length;
    const m = /^\s*([A-Za-z0-9_\-]+)\s*:(.*)$/.exec(l);
    const isNote = !l.trim() || /^\s*#/.test(l);
    if (!isNote && lead === ind && m) entries.push({ key: m[1], val: m[2].trim(), lines: [l] });
    else if (isNote) entries.push({ key: null, lines: [l] }); // komentar/baris kosong selalu dipertahankan
    else if (entries.length) entries[entries.length - 1].lines.push(l);
    else entries.push({ key: null, lines: [l] });
  }
  return { entries, ind: Number.isFinite(ind) ? ind : 2 };
}

function unq(v) {
  const s = String(v || "").replace(/\s+#.*$/, "").trim();
  const m = /^"((?:[^"\\]|\\.)*)"$/.exec(s) || /^'([^']*)'$/.exec(s);
  return m ? m[1] : s;
}

export function readModel(text, file = "config.yaml") {
  const lines = check(text, file);
  const b = findBlock(lines);
  if (!b) return null;
  if (b.inline) return { default: unq(b.inline) };
  const { entries } = parseEntries(lines, b.start + 1, b.end);
  const o = {};
  for (const e of entries) if (e.key) o[e.key] = unq(e.val);
  if (!o.default && o.model) o.default = o.model;
  return o;
}

/** fields: {default, provider, base_url, api_key} */
export function upsertModel(text, fields, file = "config.yaml") {
  const lines = check(text || "", file);
  const ours = Object.entries(fields).map(([k, v]) => `  ${k}: ${yq(v)}`);
  const b = findBlock(lines);
  if (!b) {
    const body = String(text || "").replace(/\s*$/, "");
    return ["model:", ...ours].join("\n") + "\n" + (body ? "\n" + body + "\n" : "");
  }
  let keep = [];
  if (!b.inline) {
    const { entries, ind } = parseEntries(lines, b.start + 1, b.end);
    for (const e of entries) {
      if (e.key && OURS.has(e.key)) continue;
      keep.push(...e.lines.map((l) => (ind !== 2 && l.startsWith(" ".repeat(ind)) ? "  " + l.slice(ind) : l)));
    }
  }
  lines.splice(b.start, b.end - b.start, "model:", ...ours, ...keep);
  return lines.join("\n");
}

/** Hapus kunci milik kita dari blok model:; blok kosong ikut dihapus. */
export function removeModel(text, file = "config.yaml") {
  const lines = check(text || "", file);
  const b = findBlock(lines);
  if (!b) return text;
  let keep = [];
  if (!b.inline) {
    const { entries } = parseEntries(lines, b.start + 1, b.end);
    for (const e of entries) if (!(e.key && OURS.has(e.key))) keep.push(...e.lines);
  }
  const meaningful = keep.some((l) => l.trim() && !/^\s*#/.test(l));
  lines.splice(b.start, b.end - b.start, ...(meaningful ? ["model:", ...keep] : []));
  return lines.join("\n").replace(/^\n+/, "");
}
