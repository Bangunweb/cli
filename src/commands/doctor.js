// doctor: jaringan, kunci, saldo, model, config tiap agen, uji non-stream + stream + tools (+ format agen).
// Tiap kegagalan → penjelasan awam + perintah perbaikan. --json untuk alat lain / CS.
import { out } from "../ui.js";
import { t, lang } from "../i18n.js";
import { c, sym, fmtNum, maskKey, VERSION } from "../util.js";
import * as api from "../api.js";
import { loadState } from "../state.js";
import { scanAgents, findWorkingKey, modelsFor, FORMAT_NAMA } from "../engine.js";
import { LOW_BALANCE, salesLines, effBalance } from "./shared.js";
import { ROUTER } from "../remote.js";

export async function cmdDoctor(ctx, cfg, opts) {
  const checks = [];
  const add = (id, status, judul, detail = "", perbaikan = "", data) => {
    const ch = { id, status, judul, detail, perbaikan, ...(data ? { data } : {}) };
    checks.push(ch);
    if (!opts.json) {
      const icon = status === "ok" ? c.green(sym.ok) : status === "warn" ? c.yellow(sym.warn) : status === "skip" ? c.dim(sym.info) : c.red(sym.fail);
      out.line(`  ${icon} ${c.bold(judul)}${detail ? c.dim("  " + detail) : ""}`);
      if (perbaikan) out.sub(`${t("dr_fix")}: ${perbaikan}`);
    }
    return ch;
  };
  if (!opts.json) {
    out.line("");
    out.line(`  ${c.bold(c.indigo(t("dr_title")))} ${c.dim(`v${VERSION} · ${process.platform} · node ${process.versions.node}`)}`);
    out.line("");
  }
  const links = cfg.tautan;

  // 1. Jaringan
  const net = await api.models(null);
  const netOk = net.status !== 0;
  if (netOk) add("jaringan", "ok", t("dr_net"), `${new URL(ROUTER()).host} · ${net.ms} ms`);
  else {
    const why = api.describe(net, { links });
    add("jaringan", "fail", t("dr_net"), why.msg, "");
  }

  // 2. Kunci
  const state = loadState(ctx);
  const ki = netOk ? await findWorkingKey(ctx, state, opts) : { key: state.key || null, dead: [] };
  let key = ki.key;
  if (!netOk) add("kunci", "skip", t("dr_key"), "-");
  else if (key) add("kunci", "ok", t("dr_key"), `${maskKey(key)} · ${ki.account?.email || ""}`, "", { sumber: ki.src });
  else if (ki.explicitDead) {
    const why = api.describe(ki.resp, { links });
    add("kunci", "fail", t("dr_key"), why.msg, why.fix || "npx bangunweb");
  } else add("kunci", "fail", t("dr_key"), ki.dead?.length ? t("e_401") : t("dr_no_key"), "npx bangunweb");

  // 3. Saldo
  const acc = ki.account;
  if (acc) {
    // saldo yang benar-benar bisa dipakai kunci ini (batas kunci bisa lebih kecil dari saldo akun)
    const eb = effBalance(acc);
    const akun = Number(acc.tokens_remaining);
    const bal = eb.n ?? akun;
    if (akun <= 0) add("saldo", "fail", t("dr_balance"), t("balance_zero"), `${links.coba}  |  ${links.beli}`, { tokens_remaining: akun });
    else if (eb.byKey && bal <= 0) add("saldo", "fail", t("dr_balance"), t("key_limit_hit", { url: links.kunci }), links.kunci, { tokens_remaining: akun, sisa_batas_kunci: bal });
    else if (bal < LOW_BALANCE) add("saldo", "warn", t("dr_balance"), eb.byKey ? t("balance_key", { n: fmtNum(bal, lang()) }) : fmtNum(bal, lang()), eb.byKey ? links.kunci : links.beli, { tokens_remaining: akun, ...(eb.byKey ? { sisa_batas_kunci: bal } : {}) });
    else add("saldo", "ok", t("dr_balance"), eb.byKey ? t("balance_key", { n: fmtNum(bal, lang()) }) : fmtNum(bal, lang()), "", { tokens_remaining: akun, ...(eb.byKey ? { sisa_batas_kunci: bal } : {}) });
  } else add("saldo", "skip", t("dr_balance"), "-");

  // 4. Config tiap agen
  const scan = scanAgents(ctx);
  const used = []; // {id, model, format}
  for (const s of scan) {
    const nama = s.adapter.nama;
    if (s.error) {
      add(`agen:${s.id}`, "fail", t("dr_agent", { name: nama }), `${s.error.file}: ${s.error.message}`, t("dr_fix_corrupt", { id: s.id }));
      continue;
    }
    const i = s.inspect || {};
    if (i.configured) {
      let note = "";
      let st = "ok";
      let fix = "";
      if (i.key && key && i.key !== key) {
        const r = await api.account(i.key);
        if (!r.ok && r.status !== 0) {
          st = "fail";
          note = t("dr_agent_keydiff");
          fix = `npx bangunweb apply --agents ${s.id}`;
        }
      } else if (!i.key && !i.keyEnvRef) {
        st = "fail";
        note = t("e_401");
        fix = `npx bangunweb apply --agents ${s.id}`;
      }
      if (s.id === "codex" && i.profile) {
        st = st === "ok" ? "warn" : st;
        note = (note ? note + "; " : "") + t("dr_codex_profile", { p: i.profile });
        fix = fix || t("dr_fix_profile");
      }
      const conflicts = s.adapter.envConflicts?.(ctx) || [];
      if (conflicts.length) {
        st = st === "ok" ? "warn" : st;
        note = (note ? note + "; " : "") + t("env_conflict", { vars: conflicts.join(", "), cmd: ctx.isWin ? conflicts.map((v) => `Remove-Item Env:${v}`).join("; ") : `unset ${conflicts.join(" ")}` });
      }
      add(`agen:${s.id}`, st, t("dr_agent", { name: nama }), note || t("dr_agent_ok", { model: i.model || "?" }), fix, { file: i.file, model: i.model });
      if (i.model) used.push({ id: s.id, model: i.model, format: s.adapter.format });
    } else if (i.url && s.id !== "terminal") {
      add(`agen:${s.id}`, "warn", t("dr_agent", { name: nama }), t("dr_agent_other", { url: i.url }), `npx bangunweb apply --agents ${s.id}`);
    } else if (s.installed && s.id !== "terminal") {
      add(`agen:${s.id}`, "warn", t("dr_agent", { name: nama }), t("dr_agent_missing"), `npx bangunweb apply --agents ${s.id}`);
    }
  }

  // 5. Model ada di katalog
  const catalog = key ? await api.models(key) : null;
  const want = used.length ? [...new Set(used.map((u) => u.model))] : [opts.model || modelsFor("opencode", cfg, {}).model];
  for (const m of want) {
    if (!catalog?.list) {
      add(`model:${m}`, "skip", t("dr_model", { model: m }), "-");
      continue;
    }
    const found = catalog.list.find((x) => x.id === m);
    // Model merek (bw-*) tidak membuka nama model pemasok di baliknya.
    if (found) add(`model:${m}`, "ok", t("dr_model", { model: m }), found.bangunweb?.serves && !/^bw-/.test(m) ? `→ ${found.bangunweb.serves}` : "");
    else add(`model:${m}`, "fail", t("dr_model", { model: m }), t("e_404", { model: m }), t("e_404_fix"));
  }

  // 6. Uji nyata
  if (key && opts.test !== false) {
    const m = want.find((x) => catalog?.list?.some((y) => y.id === x)) || want[0];
    const ns = await api.testRequest("openai", key, m, "doctor");
    reportTest("uji:biasa", t("dr_nonstream"), ns, m);
    if (ns.ok || ns.status >= 500) {
      const st = await api.testRequest("openai", key, m, "doctor", { stream: true });
      reportTest("uji:stream", t("dr_stream"), st, m);
      const tl = await api.testRequest("openai", key, m, "doctor", { tools: true });
      if (tl.ok && !tl.toolCalled) add("uji:tools", "warn", t("dr_tools"), t("dr_tools_text"), "npx bangunweb model bw-focus");
      else reportTest("uji:tools", t("dr_tools"), tl, m);
    }
    // format khusus agen yang tersambung
    const extra = [...new Map(used.filter((u) => u.format !== "openai").map((u) => [u.format, u])).values()];
    for (const u of extra) {
      const r = await api.testRequest(u.format, key, u.model, u.id);
      reportTest(`uji:${u.format}`, `${FORMAT_NAMA[u.format]} · ${u.model}`, r, u.model);
    }
  }

  function reportTest(id, judul, r, model) {
    if (r.ok) return add(id, "ok", judul, `${r.ms} ms`);
    const why = api.describe(r, { model, links });
    const fix = why.saldo ? `${links.coba}  |  ${links.beli}` : why.fix || "";
    return add(id, "fail", judul, why.msg, fix, { status: r.status });
  }

  const bad = checks.filter((x) => x.status === "fail").length;
  const result = {
    versi: VERSION,
    ok: bad === 0,
    waktu: new Date().toISOString(),
    sistem: { platform: process.platform, node: process.versions.node, lang: lang() },
    router: ROUTER(),
    config: cfg._sumber,
    cek: checks,
    saran: salesLines(acc, cfg).map((s) => s.text),
  };
  if (opts.json) process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  else {
    out.line("");
    if (bad) out.warn(c.yellow(t("dr_bad", { n: bad })));
    else out.ok(c.green(t("dr_ok_all")));
  }
  return bad ? 1 : 0;
}
