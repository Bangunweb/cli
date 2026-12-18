// TOML minimal untuk config.toml Codex: cukup untuk mengubah kunci tingkat-atas dan
// tabel [model_providers.bangunweb] tanpa merusak isi lain (string multi-baris,
// larik multi-baris, komentar, tabel lain tetap persis).
import { ConfigError } from "./util.js";

export function tomlQuote(s) {
  return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n") + '"';
}

/**
 * Pecah teks per baris dan tandai: header tabel, kunci=nilai di tingkat logis mana,
 * dan baris lanjutan (di dalam string/larik multi-baris).
 */
export function scan(text, file = "config.toml") {
  const lines = String(text).split(/\r?\n/);
  const out = [];
  let table = null; // null = tingkat atas
  let cont = null; // '"""' | "'''" | {depth}
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (cont) {
      out.push({ i, line, kind: "cont", table });
      if (typeof cont === "string") {
        if (countUnescaped(line, cont) % 2 === 1) cont = null;
      } else {
        cont.depth += bracketDelta(line);
        if (cont.depth <= 0) cont = null;
      }
      continue;
    }
    const t = line.trim();
    if (t === "" || t.startsWith("#")) {
      out.push({ i, line, kind: "blank", table });
      continue;
    }
    const h = /^\[\[?\s*([^\]]+?)\s*\]\]?\s*(#.*)?$/.exec(t);
    if (h) {
      table = h[1].replace(/\s*\.\s*/g, ".").replace(/"/g, "");
      out.push({ i, line, kind: "header", table, array: t.startsWith("[[") });
      continue;
    }
    const kv = /^((?:"[^"]*"|'[^']*'|[A-Za-z0-9_\-.]+)(?:\s*\.\s*(?:"[^"]*"|'[^']*'|[A-Za-z0-9_\-]+))*)\s*=\s*(.*)$/.exec(t);
    if (!kv) throw new ConfigError(file, `baris ${i + 1} bukan TOML yang sah: ${t.slice(0, 60)}`);
    const key = kv[1].replace(/\s*\.\s*/g, ".").replace(/^"(.*)"$/, "$1");
    const val = kv[2];
    out.push({ i, line, kind: "kv", table, key, val });
    for (const q of ['"""', "'''"]) {
      if (val.startsWith(q) && countUnescaped(val, q) === 1) cont = q;
    }
    if (!cont && (val.startsWith("[") || val.startsWith("{"))) {
      const d = bracketDelta(val);
      if (d > 0) cont = { depth: d };
    }
  }
  if (cont) throw new ConfigError(file, "string atau larik multi-baris tidak ditutup");
  return { lines, rows: out };
}

function countUnescaped(s, q) {
  let n = 0;
  let idx = s.indexOf(q);
  while (idx !== -1) {
    if (s[idx - 1] !== "\\") n++;
    idx = s.indexOf(q, idx + q.length);
  }
  return n;
}

function bracketDelta(s) {
  let d = 0;
  let inS = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inS) {
      if (ch === "\\" && inS === '"') i++;
      else if (ch === inS) inS = null;
      continue;
    }
    if (ch === "#") break;
    if (ch === '"' || ch === "'") inS = ch;
    else if (ch === "[" || ch === "{") d++;
    else if (ch === "]" || ch === "}") d--;
  }
  return d;
}

export function validate(text, file) {
  const { rows } = scan(text, file);
  const seen = new Set();
  for (const r of rows) {
    if (r.kind !== "kv") continue;
    const id = `${r.table ?? ""}::${r.key}`;
    if (seen.has(id) && !rows.find((x) => x.kind === "header" && x.array && x.table === r.table)) {
      throw new ConfigError(file, `kunci "${r.key}" ditulis dua kali`);
    }
    seen.add(id);
  }
  return true;
}

/** Nilai mentah kunci tingkat atas (string dikupas kutipnya). */
export function getTop(text, key) {
  const { rows } = scan(text);
  const r = rows.find((x) => x.kind === "kv" && x.table === null && x.key === key);
  if (!r) return null;
  return unquote(r.val);
}

export function getInTable(text, table, key) {
  const { rows } = scan(text);
  const r = rows.find((x) => x.kind === "kv" && x.table === table && x.key === key);
  return r ? unquote(r.val) : null;
}

export function hasTable(text, table) {
  const { rows } = scan(text);
  return rows.some((x) => x.kind === "header" && x.table === table);
}

function unquote(v) {
  const s = String(v).replace(/\s+#.*$/, "").trim();
  const m = /^"((?:[^"\\]|\\.)*)"$/.exec(s) || /^'([^']*)'$/.exec(s);
  return m ? m[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\") : s;
}

/** Set kunci tingkat atas; sisipkan sebelum header tabel pertama bila belum ada. */
export function setTop(text, key, rawValue) {
  const { lines, rows } = scan(text);
  const line = `${key} = ${rawValue}`;
  const r = rows.find((x) => x.kind === "kv" && x.table === null && x.key === key);
  if (r) {
    // buang baris lanjutan nilai lama (bila multi-baris)
    let end = r.i + 1;
    while (end < rows.length && rows[end].kind === "cont") end++;
    lines.splice(r.i, end - r.i, line);
    return lines.join("\n");
  }
  const firstHeader = rows.find((x) => x.kind === "header");
  if (!firstHeader) {
    const body = text.replace(/\s*$/, "");
    return (body ? body + "\n" : "") + line + "\n";
  }
  // sisip setelah kunci tingkat-atas terakhir (atau di awal), sebelum header pertama
  let at = 0;
  for (const x of rows) {
    if (x.i >= firstHeader.i) break;
    if (x.kind === "kv" || x.kind === "cont") at = x.i + 1;
  }
  lines.splice(at, 0, line);
  if (at === firstHeader.i && lines[at + 1] !== undefined && lines[at + 1].trim() !== "") lines.splice(at + 1, 0, "");
  return lines.join("\n");
}

export function removeTop(text, key) {
  const { lines, rows } = scan(text);
  const r = rows.find((x) => x.kind === "kv" && x.table === null && x.key === key);
  if (!r) return text;
  let end = r.i + 1;
  while (end < rows.length && rows[end].kind === "cont") end++;
  lines.splice(r.i, end - r.i);
  return lines.join("\n");
}

/** Rentang baris [start,end) tabel `name` beserta sub-tabelnya. */
function tableRange(rows, name) {
  const start = rows.findIndex((x) => x.kind === "header" && x.table === name);
  if (start === -1) return null;
  let end = start + 1;
  while (end < rows.length) {
    const x = rows[end];
    if (x.kind === "header" && x.table !== name && !x.table.startsWith(name + ".")) break;
    end++;
  }
  // jangan ikut menelan komentar/baris kosong milik tabel berikutnya
  while (end - 1 > start && rows[end - 1].kind === "blank" && end < rows.length) end--;
  return [start, end];
}

/** Ganti / tambah tabel utuh. fields: [[key, rawValue], ...] */
export function setTable(text, name, fields) {
  const { lines, rows } = scan(text);
  const block = [`[${name}]`, ...fields.map(([k, v]) => `${k} = ${v}`)];
  const rg = tableRange(rows, name);
  if (rg) {
    lines.splice(rg[0], rg[1] - rg[0], ...block);
    return lines.join("\n");
  }
  const body = text.replace(/\s*$/, "");
  return (body ? body + "\n\n" : "") + block.join("\n") + "\n";
}

export function removeTable(text, name) {
  const { lines, rows } = scan(text);
  const rg = tableRange(rows, name);
  if (!rg) return text;
  let [s, e] = rg;
  while (e < lines.length && lines[e] !== undefined && lines[e].trim() === "" && s > 0 && lines[s - 1].trim() === "") e++;
  lines.splice(s, e - s);
  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}
