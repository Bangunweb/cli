// Wizard 3 langkah: (1) pilih agen  (2) akun: login 1 klik / tempel kunci  (3) model, pratinjau, tulis, uji.
import { out, ask, ticker, isInteractive } from "../ui.js";
import { t } from "../i18n.js";
import { c, maskKey, isBwKey, UserError, uniq } from "../util.js";
import * as api from "../api.js";
import { loadState } from "../state.js";
import { scanAgents, parseAgents, findWorkingKey, buildPlans, modelsFor } from "../engine.js";
import { byId } from "../adapters/index.js";
import { runInstall } from "../install-agent.js";
import { versionNotice } from "./shared.js";
import { checkModel, printPreview, commit, cmdApply } from "./apply.js";

const CLIENT = { claude: "Claude Code", codex: "Codex", opencode: "OpenCode", hermes: "Hermes", openclaw: "OpenClaw", cline: "Cline", gemini: "Gemini CLI" };

export function clientFor(ids) {
  const real = ids.filter((i) => i !== "terminal");
  // "Terminal" sengaja tidak dipakai: klien itu ikut membuat ulang token MCP pemasang lama.
  return real.length === 1 ? CLIENT[real[0]] : "bangunweb CLI";
}

export async function cmdWizard(ctx, cfg, opts) {
  if (!isInteractive()) {
    if (opts.key || ctx.env.BANGUNWEB_API_KEY || loadState(ctx).key) return cmdApply(ctx, cfg, { ...opts, yes: true });
    out.line(t("no_tty"));
    return 2;
  }
  const state = loadState(ctx);
  out.header();
  versionNotice(cfg);

  // ── 1. Agen ────────────────────────────────────────────────────────────────
  out.step(1, t("step1"));
  let scan = scanAgents(ctx);
  const found = scan.filter((s) => s.installed && s.id !== "terminal");
  out.info(found.length ? t("detected", { list: found.map((s) => s.adapter.nama).join(", ") }) : t("detected_none"));
  let ids;
  if (opts.agents) ids = parseAgents(opts.agents, scan);
  else {
    const choices = scan.map((s) => {
      const tag = s.inspect?.configured ? t("lbl_connected") : s.id === "terminal" ? t("lbl_terminal") : s.installed ? t("lbl_installed") : t("lbl_missing");
      return { name: `${s.adapter.nama.padEnd(12)} ${c.dim(tag)}`, short: s.adapter.nama, value: s.id, checked: s.installed && s.id !== "terminal" };
    });
    ids = await ask.checkbox(t("choose_agents"), choices);
  }
  if (!ids.length) throw new UserError(t("need_one"));
  // Agen yang belum terpasang: tawarkan pasang. Ditolak/gagal → dilewati (tidak menulis config agen yang tak ada).
  const skip = [];
  for (const id of ids) {
    const s = scan.find((x) => x.id === id);
    const spec = s.adapter.install?.(ctx);
    if (s.installed || !spec) continue;
    if (!(await ask.confirm(`${t("offer_install", { name: s.adapter.nama })}\n  ${c.dim(spec.show)}`, true))) {
      skip.push(id);
      out.info(t("install_skip", { name: s.adapter.nama }));
      continue;
    }
    out.info(t("installing", { name: s.adapter.nama, cmd: spec.show }));
    const ok = await runInstall(ctx, spec);
    if (ok) {
      out.ok(t("install_ok", { name: s.adapter.nama }));
      if (!s.adapter.detect(ctx).installed) out.info(t("install_path", { bin: s.adapter.bin }));
    } else {
      out.fail(t("install_fail", { name: s.adapter.nama, cmd: spec.show }));
      skip.push(id);
    }
  }
  ids = ids.filter((i) => !skip.includes(i));
  if (!ids.length) throw new UserError(t("need_one"));
  scan = scanAgents(ctx);

  // ── 2. Akun ────────────────────────────────────────────────────────────────
  out.step(2, t("step2"));
  let ki = await findWorkingKey(ctx, state, opts);
  for (const d of ki.dead || []) if (d.src !== "flag" && d.src !== "env") out.info(c.dim(t("saved_key_dead", { key: maskKey(d.key) })));
  if (ki.key) {
    out.ok(t("saved_key", { key: c.dim(maskKey(ki.key)) }));
  } else {
    if (ki.explicitDead) out.fail(api.describe(ki.resp, { links: cfg.tautan }).msg);
    ki = await login(ctx, cfg, ids);
  }
  if (ki.account) out.ok(t("key_ok", { who: ki.account.email || ki.account.key_name || "" }));

  // ── 3. Model, pratinjau, tulis, uji ─────────────────────────────────────────
  out.step(3, t("step3"));
  let model = opts.model || null;
  if (!model) {
    const sug = ids.map((id) => `${byId[id].nama} ${c.dim("→")} ${modelsFor(id, cfg, {}).model}`).join(c.dim(" · "));
    out.info(sug);
    const pilih = await ask.select(t("same_model_all"), [
      { name: t("model_use_suggested"), value: "saran" },
      ...uniq(ids.flatMap((id) => cfg.agen[id]?.model_saran || [])).slice(0, 8).map((m) => ({ name: m, value: m })),
      { name: t("model_other"), value: "__lain" },
    ]);
    if (pilih === "__lain") {
      model = (await ask.input(t("model_type"), { validate: (v) => (v.trim() ? true : t("model_type")) })).trim();
    } else if (pilih !== "saran") model = pilih;
    if (model && !(await checkModel(model, ki.key))) throw new UserError(t("model_unknown", { model }));
  }
  const runOpts = { ...opts, model: model || undefined };
  const opencodeModels = ids.includes("opencode") ? await api.setupOpencode() : null;
  const plans = buildPlans(ctx, ids, ki.key, cfg, runOpts, { opencodeModels });
  printPreview(plans, state);
  if (!plans.some((p) => !p.error)) return 1;
  if (!opts.dryRun && !opts.yes && !(await ask.confirm(t("confirm_write"), true))) {
    out.info(t("cancelled"));
    return 1;
  }
  const { code } = await commit(ctx, state, plans, ki, cfg, runOpts);
  return code;
}

/** Login 1 klik (browser) dengan cadangan tempel kunci. */
async function login(ctx, cfg, ids) {
  const how = await ask.select(t("login_how"), [
    { name: t("login_browser"), value: "browser" },
    { name: t("login_paste"), value: "paste" },
  ]);
  if (how === "browser") {
    let tk;
    const r = await api.deviceLogin(clientFor(ids), {
      onStart({ url, code }) {
        out.line("");
        out.line(`  ${t("open_link")}`);
        out.link(url);
        out.line(`      ${t("code")}: ${c.bold(code)}`);
        if (api.openBrowser(url, ctx)) out.info(c.dim(t("browser_opened")));
        out.line("");
        tk = ticker(t("waiting"));
      },
      onTick: () => tk?.tick(),
    });
    tk?.stop();
    if (r.ok) {
      const acc = await api.account(r.key);
      out.ok(t("login_ok", { who: r.account?.email || acc.json?.email || "" }));
      return { key: r.key, account: acc.ok ? acc.json : null, src: "login" };
    }
    out.fail(r.reason === "denied" ? t("login_denied") : r.reason === "expired" ? t("login_expired") : t("login_fail", { msg: r.msg || "" }));
    out.info(t("login_fallback"));
  }
  for (;;) {
    const key = (await ask.password(t("paste_prompt", { url: cfg.tautan.kunci }), { validate: (v) => (isBwKey(v) ? true : t("paste_invalid")) })).trim();
    const tk = ticker(t("key_checking"));
    const r = await api.account(key);
    tk.stop();
    if (r.ok) return { key, account: r.json, src: "paste" };
    const why = api.describe(r, { links: cfg.tautan });
    out.fail(why.msg);
    if (why.fix) out.sub(why.fix);
    if (r.status === 0) return { key, account: null, src: "paste" }; // jaringan: tetap lanjut
  }
}
