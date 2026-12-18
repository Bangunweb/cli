// `apply` (tanpa tanya) + alur bersama pratinjau → tulis → uji → kartu akhir.
import { out } from "../ui.js";
import { t, lang } from "../i18n.js";
import { c, UserError, maskKey } from "../util.js";
import * as api from "../api.js";
import { loadState, saveState } from "../state.js";
import { scanAgents, parseAgents, findWorkingKey, buildPlans, writePlans } from "../engine.js";
import { runTests, printTest, salesLines, printSales, finalCard, versionNotice, envConflictNotice } from "./shared.js";
import { BACKUP_SUFFIX } from "../fsx.js";

/** Pastikan model ada di katalog (bila katalog bisa dibaca). */
export async function checkModel(model, key) {
  if (!model) return true;
  const r = await api.models(key);
  if (!r.list) return true; // katalog tak terbaca: jangan halangi (uji nyata akan menangkapnya)
  return r.list.some((m) => m.id === model);
}

export function printPreview(plans, state) {
  out.blank();
  out.line(`  ${c.bold(t("preview"))}`);
  for (const p of plans) {
    if (p.error) {
      out.fail(t("corrupt", { name: p.adapter.nama, file: p.error.file, reason: p.error.message }));
      continue;
    }
    for (const f of p.files) {
      const isNew = f.before === null || f.before === undefined;
      out.ok(`${c.bold(p.adapter.nama)} ${c.dim(sym2(isNew))} ${f.path}`);
      for (const r of f.ringkas || []) out.sub(r);
      if (!isNew && !state.files?.[f.path]) out.sub(t("preview_backup", { path: f.path + BACKUP_SUFFIX }));
      if (f.hadComment) out.warn(t("comments_lost", { name: p.adapter.nama, file: f.path }));
    }
    for (const n of p.notes || []) if (!/^[a-z_]+$/.test(n)) out.sub(n); // kunci i18n (mis. gemini_trust) tampil di kartu akhir
  }
}
const sym2 = (isNew) => (isNew ? `(${t("preview_new")})` : "");

/**
 * Tulis + uji + kartu akhir. Dipakai apply dan wizard.
 * Kembalikan ringkasan (untuk --json) dan kode keluar.
 */
export async function commit(ctx, state, plans, keyInfo, cfg, opts) {
  const good = plans.filter((p) => !p.error);
  const result = {
    ok: false,
    dryRun: !!opts.dryRun,
    agents: plans.map((p) => ({ id: p.id, model: p.model, files: p.files.map((f) => f.path), error: p.error ? `${p.error.file}: ${p.error.message}` : null })),
    tests: [],
    account: keyInfo.account ? { email: keyInfo.account.email, tokens_remaining: keyInfo.account.tokens_remaining } : null,
  };
  const skipped = plans.filter((p) => p.error);
  if (!good.length) return { result, code: 1 };
  if (opts.dryRun) {
    if (!opts.json) out.info(t("dry_run"));
    result.ok = true;
    return { result, code: 0 };
  }
  const written = writePlans(ctx, state, good);
  state.key = keyInfo.key;
  state.lang = lang();
  saveState(ctx, state);
  if (!opts.json) {
    out.blank();
    for (const w of written) if (!w.same) out.ok(t("written", { name: good.find((p) => p.id === w.id).adapter.nama, path: w.path }));
  }
  let saldoHabis = false;
  if (opts.test !== false) {
    if (!opts.json) {
      out.blank();
      out.line(`  ${c.bold(t("test_title"))}`);
    }
    result.tests = await runTests(good, keyInfo.key, cfg, { onResult: (r) => !opts.json && printTest(r) });
    saldoHabis = result.tests.some((x) => x.why?.saldo);
    await api.laporSemua(keyInfo.key, result.tests); // aktivasi per agen (BANGUNWEB_NO_TELEMETRY=1 mematikan)
  } else if (!opts.json) out.info(t("test_skipped"));
  // saldo terbaru sesudah uji
  const acc = await api.account(keyInfo.key);
  const account = acc.ok ? acc.json : keyInfo.account;
  if (account) result.account = { email: account.email, tokens_remaining: account.tokens_remaining };
  const sales = salesLines(account, cfg, { saldoHabis });
  result.sales = sales.map((s) => s.text);
  if (!opts.json) {
    finalCard(ctx, good, account, cfg, result.tests, { skipped });
    printSales(sales);
    envConflictNotice(ctx, good);
  }
  result.skipped = skipped.map((p) => p.id);
  result.ok = !skipped.length && result.tests.every((x) => x.ok);
  return { result, code: result.ok ? 0 : 1 };
}

export async function cmdApply(ctx, cfg, opts) {
  const state = loadState(ctx);
  if (!opts.json) {
    out.header();
    versionNotice(cfg);
  }
  const scan = scanAgents(ctx);
  const ids = parseAgents(opts.agents || "installed", scan);
  if (!ids.length) throw new UserError(t("no_agents"));
  const ki = await findWorkingKey(ctx, state, opts);
  if (!ki.key) {
    if (ki.explicitDead) {
      const why = api.describe(ki.resp, { links: cfg.tautan });
      throw new UserError(`${why.msg} ${why.fix || ""}`.trim(), { code: 2 });
    }
    throw new UserError(t("need_key"), { code: 2 });
  }
  if (!opts.json) out.ok(t("key_ok", { who: `${ki.account?.email || maskKey(ki.key)} ${c.dim(maskKey(ki.key))}` }));
  if (opts.model && !(await checkModel(opts.model, ki.key))) throw new UserError(t("model_unknown", { model: opts.model }));
  const opencodeModels = ids.includes("opencode") ? await api.setupOpencode() : null;
  const plans = buildPlans(ctx, ids, ki.key, cfg, opts, { opencodeModels });
  if (!opts.json) printPreview(plans, state);
  const { result, code } = await commit(ctx, state, plans, ki, cfg, opts);
  if (opts.json) process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  return code;
}

