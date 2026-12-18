// Potongan bersama: uji nyata, kartu akhir, baris saldo/beli (tanpa spam: maks 1 baris promo).
import * as api from "../api.js";
import { out } from "../ui.js";
import { t, lang } from "../i18n.js";
import { c, fmtShort, fmtNum, versionLt, VERSION } from "../util.js";
import { FORMAT_NAMA } from "../engine.js";
import { terminalEnvSh, terminalEnvPs1 } from "../paths.js";

export const LOW_BALANCE = 3_000_000;
export const HEAVY_7D = 50_000_000;

/** Uji 1 permintaan nyata per (format, model) yang dipakai agen terpilih. */
export async function runTests(plans, key, cfg, { onResult } = {}) {
  const done = new Map();
  const results = [];
  for (const p of plans) {
    if (p.error) continue;
    const fmt = p.adapter.format;
    const k = `${fmt}|${p.model}`;
    let r = done.get(k);
    if (!r) {
      r = await api.testRequest(fmt, key, p.model, p.id);
      r.fmt = fmt;
      r.model = p.model;
      if (!r.ok) r.why = api.describe(r, { model: p.model, links: cfg.tautan });
      done.set(k, r);
      onResult?.(r);
    }
    results.push({ id: p.id, ok: r.ok, fmt, model: p.model, ms: r.ms, status: r.status, why: r.why || null });
  }
  return results;
}

export function printTest(r) {
  if (r.ok) out.ok(t("test_ok", { fmt: FORMAT_NAMA[r.fmt] || r.fmt, model: r.model, ms: r.ms }));
  else {
    out.fail(t("test_fail", { fmt: FORMAT_NAMA[r.fmt] || r.fmt, model: r.model, msg: r.why?.msg || r.status }));
    if (r.why?.fix) out.sub(`${t("dr_fix")}: ${r.why.fix}`);
  }
}

const pesan = (cfg, k) => cfg.pesan?.[lang()]?.[k] || cfg.pesan?.id?.[k] || null;

/**
 * Baris penjualan sesuai keadaan. Saldo habis/menipis = informasi penting (selalu tampil);
 * ajakan langganan = promo (maks 1 baris, mati dengan BANGUNWEB_NO_PROMO=1).
 */
export function salesLines(account, cfg, { saldoHabis = false } = {}) {
  const lines = [];
  const L = cfg.tautan || {};
  const bal = Number(account?.tokens_remaining);
  if (saldoHabis || (Number.isFinite(bal) && bal <= 0)) {
    lines.push({ kind: "warn", text: pesan(cfg, "saldo_habis") ? `${pesan(cfg, "saldo_habis")} ${L.beli}` : t("balance_zero") });
    lines.push({ kind: "link", text: pesan(cfg, "token_coba") ? `${pesan(cfg, "token_coba")} ${L.coba}` : t("claim_trial", { url: L.coba }) });
    if (!pesan(cfg, "saldo_habis")) lines.push({ kind: "link", text: t("buy", { url: L.beli }) });
    return lines;
  }
  if (Number.isFinite(bal) && bal < LOW_BALANCE) {
    lines.push({ kind: "warn", text: t("low_balance", { n: fmtShort(bal, lang()), url: L.beli }) });
    return lines;
  }
  if (process.env.BANGUNWEB_NO_PROMO === "1") return lines;
  const used7 = Number(account?.last_7_days?.billed_tokens) || 0;
  if (used7 >= HEAVY_7D && L.langganan) {
    lines.push({ kind: "promo", text: pesan(cfg, "langganan") ? `${pesan(cfg, "langganan")} ${L.langganan}` : t("promo_sub", { url: L.langganan }) });
  }
  return lines;
}

export function printSales(lines) {
  for (const l of lines) {
    if (l.kind === "warn") out.warn(c.yellow(l.text));
    else out.info(l.text);
  }
}

/** Perintah menjalankan agen (kartu akhir). */
export function runLine(ctx, p) {
  if (p.id === "terminal") return ctx.isWin ? `. ${terminalEnvPs1(ctx)}` : `. ${terminalEnvSh(ctx)}`;
  return p.adapter.run;
}

export function finalCard(ctx, plans, account, cfg, tests) {
  const okPlans = plans.filter((p) => !p.error);
  const allOk = tests.length ? tests.every((x) => x.ok) : true;
  const lines = [];
  lines.push(c.bold(allOk ? c.green(t("done")) : c.yellow(t("done"))));
  for (const p of okPlans) {
    lines.push(`${c.dim((p.adapter.nama + "          ").slice(0, 12))} ${t("run")}: ${c.bold(runLine(ctx, p))}  ${c.dim("(" + p.model + ")")}`);
  }
  if (account && Number.isFinite(Number(account.tokens_remaining))) {
    lines.push(t("balance", { n: fmtNum(account.tokens_remaining, lang()) }));
  }
  out.blank();
  out.box(lines);
  if (okPlans.some((p) => p.id === "gemini")) out.info(t("gemini_trust"));
  if (okPlans.some((p) => p.id === "terminal")) {
    out.info(t("run_terminal"));
    out.cmd(`curl ${cfg.router.openai}/chat/completions -H "Authorization: Bearer $OPENAI_API_KEY" -H "Content-Type: application/json" -d '{"model":"${okPlans.find((p) => p.id === "terminal").model}","messages":[{"role":"user","content":"halo"}]}'`);
  }
}

export function versionNotice(cfg) {
  if (cfg.cli_min && versionLt(VERSION, cfg.cli_min)) out.warn(t("outdated", { v: VERSION }));
  else if (cfg.cli_terbaru && versionLt(VERSION, cfg.cli_terbaru)) out.info(c.dim(t("newer", { v: cfg.cli_terbaru })));
}

export function envConflictNotice(ctx, plans) {
  const vars = [...new Set(plans.filter((p) => !p.error).flatMap((p) => p.adapter.envConflicts?.(ctx) || []))];
  if (!vars.length) return;
  const cmd = ctx.isWin ? vars.map((v) => `Remove-Item Env:${v}`).join("; ") : `unset ${vars.join(" ")}`;
  out.warn(t("env_conflict", { vars: vars.join(", "), cmd }));
}
