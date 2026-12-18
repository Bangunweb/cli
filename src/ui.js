// Keluaran terminal yang rapi + pembungkus prompt (@inquirer/prompts dimuat hanya saat interaktif).
import { c, sym, VERSION } from "./util.js";
import { t } from "./i18n.js";

let quiet = false;
export function setQuiet(q) {
  quiet = q;
}
const w = (s = "") => {
  if (!quiet) process.stdout.write(s + "\n");
};

export const out = {
  line: w,
  blank: () => w(""),
  header() {
    w("");
    w(`  ${c.bold(c.indigo("BangunWeb AI"))} ${c.dim("v" + VERSION)}`);
    w(`  ${c.dim(t("tagline"))}`);
    w("");
  },
  step(n, title) {
    w("");
    w(c.bold(c.indigo(t("step", { n, title }))));
  },
  ok: (s) => w(`  ${c.green(sym.ok)} ${s}`),
  fail: (s) => w(`  ${c.red(sym.fail)} ${s}`),
  warn: (s) => w(`  ${c.yellow(sym.warn)} ${s}`),
  info: (s) => w(`  ${c.dim(sym.info)} ${s}`),
  sub: (s) => w(`      ${c.dim(s)}`),
  cmd: (s) => w(`      ${c.bold(s)}`),
  link: (s) => w(`      ${c.under(c.cyan(s))}`),
  box(lines) {
    const width = Math.max(...lines.map((l) => stripAnsi(l).length)) + 3;
    const bar = "─".repeat(width);
    w(c.indigo(`  ┌${bar}┐`));
    for (const l of lines) w(c.indigo("  │") + "  " + l + " ".repeat(Math.max(0, width - 2 - stripAnsi(l).length)) + c.indigo("│"));
    w(c.indigo(`  └${bar}┘`));
  },
};

export function stripAnsi(s) {
  return String(s).replace(/\x1b\[[0-9;]*m/g, "");
}

/** Titik-titik menunggu (tanpa animasi berat; aman di Termux/Windows). */
export function ticker(label) {
  if (quiet || !process.stdout.isTTY) return { tick() {}, stop() {} };
  process.stdout.write(`  ${c.dim(sym.info)} ${label} `);
  let n = 0;
  return {
    tick() {
      n++;
      if (n % 1 === 0) process.stdout.write(c.dim("."));
    },
    stop() {
      process.stdout.write("\n");
    },
  };
}

let P = null;
async function prompts() {
  if (!P) P = await import("@inquirer/prompts");
  return P;
}

const tip = (text) => ({ style: { keysHelpTip: () => c.dim(text) } });

export const ask = {
  async select(message, choices, def) {
    const p = await prompts();
    return p.select({ message, choices, default: def, theme: tip(t("inq_help_select")) });
  },
  async checkbox(message, choices) {
    const p = await prompts();
    // Bantuan & galat inquirer bawaan berbahasa Inggris → diganti teks sesuai bahasa CLI.
    return p.checkbox({
      message,
      choices,
      pageSize: 10,
      instructions: c.dim(t("inq_help")),
      validate: (sel) => (sel.length ? true : t("need_one")),
    });
  },
  // Ya/Tidak sebagai pilihan panah: confirm bawaan inquirer hanya paham y/n Inggris
  // (mengetik "tidak" malah dianggap jawaban bawaan = ya).
  async confirm(message, def = true) {
    const p = await prompts();
    return p.select({
      message,
      choices: [
        { name: t("yes"), value: true },
        { name: t("no"), value: false },
      ],
      default: def,
      theme: tip(t("inq_help_select")),
    });
  },
  async input(message, opts = {}) {
    const p = await prompts();
    return p.input({ message, ...opts });
  },
  async password(message, opts = {}) {
    const p = await prompts();
    return p.password({ message, mask: "*", ...opts });
  },
};

export function isInteractive() {
  return !!process.stdin.isTTY && !!process.stdout.isTTY && process.env.CI !== "true";
}
