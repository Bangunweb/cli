// status · saldo · model · reset · list
import { out, ask, isInteractive } from "../ui.js";
import { t, lang } from "../i18n.js";
import { c, fmtNum, maskKey, UserError } from "../util.js";
import * as api from "../api.js";
import { loadState, saveState, clearState } from "../state.js";
import { scanAgents, parseAgents, findWorkingKey, buildPlans, writePlans, resetAgents, connectedIds } from "../engine.js";
import { ADAPTERS, byId, IDS } from "../adapters/index.js";
import { salesLines, printSales } from "./shared.js";
import { checkModel } from "./apply.js";

const emit = (o) => process.stdout.write(JSON.stringify(o, null, 2) + "\n");

export async function cmdStatus(ctx, cfg, opts) {
  const state = loadState(ctx);
  const scan = scanAgents(ctx);
  const ki = await findWorkingKey(ctx, state, opts);
  const rows = [];
  for (const s of scan) {
    let keyAlive = null;
    const k = s.inspect?.key;
    if (s.inspect?.configured && k) keyAlive = k === ki.key ? true : (await api.account(k)).ok;
    const st = s.error
      ? "error"
      : s.inspect?.configured
        ? keyAlive === false ? "key_dead" : "connected"
        : s.inspect?.url ? "other" : s.installed ? "not_connected" : "not_installed";
    rows.push({ id: s.id, nama: s.adapter.nama, installed: s.installed, state: st, model: s.inspect?.configured ? s.inspect.model : null, file: s.inspect?.file || null, error: s.error ? s.error.message : null });
  }
  const acc = ki.account;
  if (opts.json) {
    emit({ agents: rows, account: acc ? { email: acc.email, tokens_remaining: acc.tokens_remaining, last_7_days: acc.last_7_days } : null, key: ki.key ? maskKey(ki.key) : null });
    return 0;
  }
  out.line("");
  out.line(`  ${c.bold(c.indigo(t("st_title")))}`);
  out.line("");
  const label = { connected: c.green(t("st_connected")), key_dead: c.red(t("st_key_dead")), other: c.yellow(t("st_other")), not_connected: c.yellow(t("st_not_connected")), not_installed: c.dim(t("st_not_installed")), error: c.red(t("st_error")) };
  for (const r of rows) {
    if (r.id === "terminal" && r.state === "not_connected") continue;
    out.line(`  ${r.nama.padEnd(13)} ${label[r.state]}${r.model ? c.dim("  · " + r.model) : ""}`);
  }
  out.line("");
  if (acc) out.info(t("st_account", { who: acc.email || "", n: fmtNum(acc.tokens_remaining, lang()), req: fmtNum(acc.last_7_days?.requests || 0, lang()) }));
  else out.info(t("dr_no_key"));
  printSales(salesLines(acc, cfg));
  out.info(c.dim(t("st_hint")));
  return 0;
}

export async function cmdSaldo(ctx, cfg, opts) {
  const state = loadState(ctx);
  const ki = await findWorkingKey(ctx, state, opts);
  if (!ki.key) throw new UserError(t("need_key"), { code: 2 });
  const r = await api.account(ki.key);
  if (!r.ok) {
    const why = api.describe(r, { links: cfg.tautan });
    throw new UserError(`${why.msg} ${why.fix || ""}`.trim());
  }
  const a = r.json;
  const sales = salesLines(a, cfg);
  if (opts.json) {
    emit({ email: a.email, tokens_remaining: a.tokens_remaining, key_limit: a.key_limit, key_tokens_used: a.key_tokens_used, last_7_days: a.last_7_days, beli: cfg.tautan.beli, saran: sales.map((s) => s.text) });
    return 0;
  }
  out.line("");
  out.line(`  ${c.bold(c.indigo(t("saldo_title")))}  ${c.dim(a.email || "")}`);
  out.line("");
  out.line(`  ${c.bold(fmtNum(a.tokens_remaining, lang()))} ${lang() === "zh" ? "令牌" : "token"}`);
  out.info(t("saldo_7d", { req: fmtNum(a.last_7_days?.requests || 0, lang()), tok: fmtNum(a.last_7_days?.billed_tokens || 0, lang()) }));
  if (a.key_limit) out.info(t("saldo_key_limit", { used: fmtNum(a.key_tokens_used, lang()), limit: fmtNum(a.key_limit, lang()) }));
  printSales(sales);
  if (!sales.length) out.info(t("buy", { url: cfg.tautan.beli }));
  return 0;
}

export async function cmdModel(ctx, cfg, opts, args) {
  const model = args[0] || opts.model;
  if (!model) throw new UserError(t("model_need"));
  const state = loadState(ctx);
  const ids = opts.agents ? parseAgents(opts.agents, scanAgents(ctx)) : connectedIds(ctx, state);
  if (!ids.length) throw new UserError(t("model_none"));
  const ki = await findWorkingKey(ctx, state, opts);
  if (!ki.key) throw new UserError(t("need_key"), { code: 2 });
  if (!(await checkModel(model, ki.key))) throw new UserError(t("model_unknown", { model }));
  const opencodeModels = ids.includes("opencode") ? await api.setupOpencode() : null;
  const plans = buildPlans(ctx, ids, ki.key, cfg, { ...opts, model }, { opencodeModels });
  const bad = plans.filter((p) => p.error);
  for (const p of bad) out.fail(t("corrupt", { name: p.adapter.nama, file: p.error.file, reason: p.error.message }));
  if (opts.dryRun) {
    for (const p of plans.filter((x) => !x.error)) out.info(`${p.adapter.nama}: ${model} ${c.dim("(--dry-run)")}`);
    return bad.length ? 1 : 0;
  }
  writePlans(ctx, state, plans);
  state.key = ki.key;
  saveState(ctx, state);
  if (opts.json) emit({ ok: !bad.length, model, agents: plans.map((p) => ({ id: p.id, ok: !p.error })) });
  else for (const p of plans.filter((x) => !x.error)) out.ok(t("model_set", { name: p.adapter.nama, model }));
  return bad.length ? 1 : 0;
}

export async function cmdReset(ctx, cfg, opts) {
  const state = loadState(ctx);
  const all = !opts.agents;
  const ids = all ? IDS.slice() : parseAgents(opts.agents, scanAgents(ctx));
  if (!opts.yes && !opts.dryRun && !opts.json) {
    if (!isInteractive()) throw new UserError("reset butuh --yes bila tidak di terminal interaktif.");
    if (!(await ask.confirm(t("reset_confirm"), true))) {
      out.info(t("cancelled"));
      return 1;
    }
  }
  const res = resetAgents(ctx, state, ids, { dryRun: opts.dryRun });
  if (!opts.dryRun) {
    if (all) {
      delete state.key;
      if (!Object.keys(state.files || {}).length) clearState(ctx);
      else saveState(ctx, state);
    } else saveState(ctx, state);
  }
  if (opts.json) {
    emit({ dryRun: !!opts.dryRun, results: res });
    return 0;
  }
  for (const r of res) {
    const name = byId[r.id].nama;
    if (r.action === "restored") out.ok(t("reset_restored", { name, path: r.path }));
    else if (r.action === "removed") out.ok(t("reset_removed", { name, path: r.path }));
    else if (r.action === "cleaned") out.ok(r.bak ? t("reset_cleaned", { name, path: r.path, bak: r.bak }) : t("reset_cleaned2", { name, path: r.path }));
    else if (!all) out.info(t("reset_nothing", { name }));
  }
  if (opts.dryRun) out.info(t("dry_run"));
  else out.info(t("reset_done", { url: cfg.tautan.kunci }));
  return 0;
}

export async function cmdList(ctx, cfg, opts) {
  const scan = scanAgents(ctx);
  if (opts.models) {
    const state = loadState(ctx);
    const ki = await findWorkingKey(ctx, state, { ...opts, noScan: false });
    const cat = await api.models(ki.key || null);
    const text = (cat.list || []).filter((m) => m.capabilities?.tools && (m.bangunweb?.kind || "text") === "text");
    if (opts.json) {
      emit({ saran: Object.fromEntries(Object.entries(cfg.agen).map(([id, a]) => [id, a.model_saran])), katalog: text.map((m) => ({ id: m.id, nama: m.display_name || m.id, idr_per_juta_input: m.pricing?.input_per_million ?? null })) });
      return 0;
    }
    out.line("");
    out.line(`  ${c.bold(c.indigo(t("list_models")))}`);
    for (const [id, a] of Object.entries(cfg.agen)) out.line(`  ${(byId[id]?.nama || id).padEnd(13)} ${c.bold(a.model_bawaan)}  ${c.dim((a.model_saran || []).filter((m) => m !== a.model_bawaan).join(", "))}`);
    if (text.length) {
      out.line("");
      out.line(`  ${c.dim("Katalog (tools + stream), Rp / 1 jt token input:")}`);
      for (const m of text.slice(0, 40)) out.line(`  ${m.id.padEnd(28)} ${c.dim(m.pricing?.input_per_million != null ? fmtNum(Math.round(m.pricing.input_per_million), lang()) : "-")}`);
    }
    return 0;
  }
  if (opts.json) {
    emit(ADAPTERS.map((a) => {
      const s = scan.find((x) => x.id === a.id);
      return { id: a.id, nama: a.nama, format: a.format, installed: s.installed, connected: !!s.inspect?.configured, files: a.paths(ctx), panduan: cfg.agen[a.id]?.panduan || null };
    }));
    return 0;
  }
  out.line("");
  out.line(`  ${c.bold(c.indigo(t("list_title")))}`);
  for (const a of ADAPTERS) {
    const s = scan.find((x) => x.id === a.id);
    const st = s.inspect?.configured ? c.green(t("st_connected")) : s.installed ? c.yellow(a.id === "terminal" ? "env" : t("lbl_installed")) : c.dim(t("lbl_missing"));
    out.line(`  ${a.id.padEnd(9)} ${a.nama.padEnd(12)} ${a.format.padEnd(10)} ${st}`);
    out.sub(a.paths(ctx)[0]);
  }
  return 0;
}
