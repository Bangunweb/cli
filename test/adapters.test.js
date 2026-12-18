// Uji per adaptor dengan HOME palsu: config kosong, config berisi hal lain, config rusak,
// jalankan ulang, reset (pulih persis / hapus / bersihkan bagian BangunWeb saja).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { tmpHome, ctxFor, cfg, write, read, mode, KEY, KEY2 } from "./helpers.js";
import { buildPlans, writePlans, resetAgents } from "../src/engine.js";
import { byId } from "../src/adapters/index.js";
import * as P from "../src/paths.js";
import * as toml from "../src/toml.js";
import { readModel } from "../src/yamlblock.js";

const C = cfg();
const apply = (ctx, state, ids, opts = {}, key = KEY) => {
  const plans = buildPlans(ctx, ids, key, C, opts, {});
  const errs = plans.filter((p) => p.error);
  writePlans(ctx, state, plans);
  return { plans, errs };
};
const fresh = () => ({ agents: {}, files: {} });

// Isi "lain" milik pengguna per agen + berkas utama + cara rusak.
const CASES = {
  claude: {
    file: (ctx) => P.claudeSettings(ctx),
    other: JSON.stringify({ theme: "dark", env: { FOO: "bar", ANTHROPIC_API_KEY: "sk-old" }, permissions: { allow: ["Bash(ls)"] } }, null, 2),
    keep: (txt) => {
      const j = JSON.parse(txt);
      assert.equal(j.theme, "dark");
      assert.equal(j.env.FOO, "bar");
      assert.deepEqual(j.permissions.allow, ["Bash(ls)"]);
      assert.equal(j.env.ANTHROPIC_API_KEY, undefined, "API_KEY lama dibuang (memicu dialog)");
    },
    check: (txt) => {
      const j = JSON.parse(txt);
      assert.equal(j.env.ANTHROPIC_BASE_URL, C.router.anthropic);
      assert.ok(!/\/v1$/.test(j.env.ANTHROPIC_BASE_URL), "Anthropic tanpa /v1");
      assert.equal(j.env.ANTHROPIC_AUTH_TOKEN, KEY);
      assert.equal(j.env.ANTHROPIC_MODEL, "bw-focus");
      assert.equal(j.env.ANTHROPIC_DEFAULT_HAIKU_MODEL, "bw-swift");
    },
  },
  codex: {
    file: (ctx) => P.codexConfig(ctx),
    other: 'approval_policy = "on-request"\nmodel = "gpt-5"\n\n# komentar\n[mcp_servers.docs]\ncommand = "npx"\nargs = [\n  "-y",\n  "docs-mcp",\n]\n\n[profiles.kerja]\nmodel = "o3"\n',
    keep: (txt) => {
      assert.match(txt, /approval_policy = "on-request"/);
      assert.match(txt, /\[mcp_servers\.docs\]\ncommand = "npx"\nargs = \[\n  "-y",\n  "docs-mcp",\n\]/);
      assert.match(txt, /\[profiles\.kerja\]\nmodel = "o3"/);
      assert.match(txt, /# komentar/);
    },
    check: (txt) => {
      assert.equal(toml.getTop(txt, "model"), "bw-focus");
      assert.equal(toml.getTop(txt, "model_provider"), "bangunweb");
      assert.equal(toml.getInTable(txt, "model_providers.bangunweb", "wire_api"), "responses");
      assert.equal(toml.getInTable(txt, "model_providers.bangunweb", "base_url"), C.router.openai);
      assert.equal(toml.getInTable(txt, "model_providers.bangunweb", "experimental_bearer_token"), KEY);
      toml.validate(txt);
    },
    corrupt: 'model = "x"\n[broken\n',
  },
  opencode: {
    file: (ctx) => P.opencodeConfig(ctx),
    other: JSON.stringify({ $schema: "https://opencode.ai/config.json", theme: "tokyonight", provider: { openai: { options: { apiKey: "sk-x" } } }, mcp: { a: { type: "local", command: ["x"] } } }, null, 2),
    keep: (txt) => {
      const j = JSON.parse(txt);
      assert.equal(j.theme, "tokyonight");
      assert.equal(j.provider.openai.options.apiKey, "sk-x");
      assert.ok(j.mcp.a);
    },
    check: (txt) => {
      const j = JSON.parse(txt);
      assert.equal(j.provider.bangunweb.options.baseURL, C.router.openai);
      assert.equal(j.provider.bangunweb.options.apiKey, KEY);
      assert.equal(j.provider.bangunweb.npm, "@ai-sdk/openai-compatible");
      assert.equal(j.model, "bangunweb/bw-focus");
      assert.equal(j.small_model, "bangunweb/bw-swift");
    },
  },
  hermes: {
    file: (ctx) => P.hermesConfig(ctx),
    other: 'model:\n  default: "anthropic/claude-opus-4.6"\n  provider: "auto"\n  base_url: "https://openrouter.ai/api/v1"\n  context_length: 131072\n\nterminal:\n  backend: local\n',
    keep: (txt) => {
      assert.match(txt, /context_length: 131072/);
      assert.match(txt, /terminal:\n  backend: local/);
    },
    check: (txt) => {
      const m = readModel(txt);
      assert.equal(m.default, "bw-swift");
      assert.equal(m.provider, "custom");
      assert.equal(m.base_url, C.router.openai);
      assert.equal(m.api_key, KEY);
    },
    corrupt: "model:\n\tdefault: x\n",
  },
  openclaw: {
    file: (ctx) => P.openclawConfig(ctx),
    other: JSON.stringify({ gateway: { mode: "local", port: 18789 }, agents: { defaults: { workspace: "/w", model: { primary: "openai/gpt-5", fallbacks: ["x/y"] } } } }, null, 2),
    keep: (txt) => {
      const j = JSON.parse(txt);
      assert.equal(j.gateway.port, 18789);
      assert.equal(j.agents.defaults.workspace, "/w");
      assert.deepEqual(j.agents.defaults.model.fallbacks, ["x/y"]);
    },
    check: (txt) => {
      const j = JSON.parse(txt);
      assert.equal(j.models.providers.bangunweb.baseUrl, C.router.openai);
      assert.equal(j.models.providers.bangunweb.api, "openai-completions");
      assert.equal(j.models.providers.bangunweb.apiKey, KEY);
      assert.equal(j.agents.defaults.model.primary, "bangunweb/bw-swift");
    },
  },
  cline: {
    file: (ctx) => P.clineProviders(ctx),
    other: JSON.stringify({ version: 1, lastUsedProvider: "anthropic", modes: {}, providers: { anthropic: { settings: { provider: "anthropic", apiKey: "sk-ant" } } } }, null, 2),
    keep: (txt) => assert.equal(JSON.parse(txt).providers.anthropic.settings.apiKey, "sk-ant"),
    check: (txt) => {
      const j = JSON.parse(txt);
      assert.equal(j.lastUsedProvider, "openai-compatible");
      const s = j.providers["openai-compatible"].settings;
      assert.equal(s.baseUrl, C.router.openai);
      assert.equal(s.apiKey, KEY);
      assert.equal(s.model, "bw-focus");
    },
  },
  gemini: {
    file: (ctx) => P.geminiEnv(ctx),
    other: "OTHER_VAR=1\nGEMINI_API_KEY=AIza-old\n",
    keep: (txt) => assert.match(txt, /OTHER_VAR=1/),
    check: (txt) => {
      assert.match(txt, new RegExp(`GEMINI_API_KEY=${KEY}`));
      assert.match(txt, /GOOGLE_GEMINI_BASE_URL=https:\/\/router\.bangunweb\.com\n/);
      assert.doesNotMatch(txt, /AIza-old/);
    },
    corrupt: null,
  },
  terminal: {
    file: (ctx) => P.terminalEnvSh(ctx),
    other: null,
    corrupt: null,
    check: (txt) => {
      assert.match(txt, /export OPENAI_BASE_URL='https:\/\/router\.bangunweb\.com\/v1'/);
      assert.match(txt, new RegExp(`export OPENAI_API_KEY='${KEY}'`));
    },
  },
};

for (const [id, cs] of Object.entries(CASES)) {
  test(`${id}: config kosong → ditulis, 600, menunjuk BangunWeb`, () => {
    const home = tmpHome();
    const ctx = ctxFor(home);
    const st = fresh();
    const { errs } = apply(ctx, st, [id]);
    assert.equal(errs.length, 0);
    const f = cs.file(ctx);
    cs.check(read(f));
    assert.equal(mode(f), 0o600);
    const ins = byId[id].inspect(ctx);
    assert.equal(ins.configured, true);
    assert.equal(ins.key, KEY);
    assert.equal(st.files[f].existed, false);
  });

  if (cs.other) {
    test(`${id}: config berisi hal lain → digabung, isi lain utuh, cadangan asli dibuat`, () => {
      const home = tmpHome();
      const ctx = ctxFor(home);
      const f = cs.file(ctx);
      write(f, cs.other);
      const st = fresh();
      apply(ctx, st, [id]);
      const txt = read(f);
      cs.check(txt);
      cs.keep(txt);
      assert.equal(read(f + ".bangunweb-backup"), cs.other);
    });
  }

  const corrupt = cs.corrupt === undefined ? '{"env": {"A": 1,,}' : cs.corrupt;
  if (corrupt) {
    test(`${id}: config rusak → berhenti tanpa menulis`, () => {
      const home = tmpHome();
      const ctx = ctxFor(home);
      const f = cs.file(ctx);
      write(f, corrupt);
      const st = fresh();
      const { errs } = apply(ctx, st, [id]);
      assert.equal(errs.length, 1);
      assert.equal(read(f), corrupt, "berkas tak berubah");
      assert.equal(fs.existsSync(f + ".bangunweb-backup"), false);
    });
  }

  test(`${id}: jalankan ulang → stabil, cadangan tetap isi asli, kunci baru menggantikan`, () => {
    const home = tmpHome();
    const ctx = ctxFor(home);
    const f = cs.file(ctx);
    if (cs.other) write(f, cs.other);
    const st = fresh();
    apply(ctx, st, [id]);
    const first = read(f);
    apply(ctx, st, [id]);
    const second = read(f);
    if (id !== "cline") assert.equal(second, first, "idempoten");
    if (cs.other) assert.equal(read(f + ".bangunweb-backup"), cs.other);
    apply(ctx, st, [id], {}, KEY2);
    assert.equal(byId[id].inspect(ctx).key, KEY2);
    if (cs.other) cs.keep(read(f));
  });

  test(`${id}: reset tanpa perubahan → kembali persis seperti semula`, () => {
    const home = tmpHome();
    const ctx = ctxFor(home);
    const f = cs.file(ctx);
    if (cs.other) write(f, cs.other);
    const st = fresh();
    apply(ctx, st, [id]);
    apply(ctx, st, [id], { model: "bw-pro" });
    const res = resetAgents(ctx, st, [id]);
    assert.ok(res.length);
    if (cs.other) {
      assert.equal(read(f), cs.other);
      assert.equal(fs.existsSync(f + ".bangunweb-backup"), false);
    } else assert.equal(read(f), null, "berkas buatan BangunWeb dihapus");
    assert.equal(byId[id].inspect(ctx).configured, false);
  });

  test(`${id}: reset sesudah pengguna mengubah berkas → hanya bagian BangunWeb dibuang`, () => {
    const home = tmpHome();
    const ctx = ctxFor(home);
    const f = cs.file(ctx);
    if (cs.other) write(f, cs.other);
    const st = fresh();
    apply(ctx, st, [id]);
    // pengguna menambah sesuatu sesudah pemasangan
    let txt = read(f);
    if (f.endsWith(".json")) {
      const j = JSON.parse(txt);
      j.tambahanPengguna = 1;
      txt = JSON.stringify(j, null, 2);
    } else if (f.endsWith(".toml")) txt += '\n[tambahan]\nx = "1"\n';
    else if (f.endsWith(".yaml")) txt += "\ntambahan: 1\n";
    else txt += "TAMBAHAN=1\n";
    write(f, txt);
    resetAgents(ctx, st, [id]);
    const after = read(f);
    if (id === "terminal") {
      assert.equal(after, null, "env.sh milik BangunWeb dihapus");
      return;
    }
    assert.ok(after.includes("tambahan") || after.includes("TAMBAHAN"), "perubahan pengguna tetap");
    assert.equal(byId[id].inspect(ctx).configured, false);
    assert.ok(!after.includes(KEY), "kunci dibuang");
    if (cs.other) cs.keep(after);
  });
}

test("gemini: settings.json rusak → tidak menulis .env maupun settings", () => {
  const home = tmpHome();
  const ctx = ctxFor(home);
  write(P.geminiSettings(ctx), "{rusak");
  const { errs } = apply(ctx, fresh(), ["gemini"]);
  assert.equal(errs.length, 1);
  assert.equal(read(P.geminiEnv(ctx)), null);
  assert.equal(read(P.geminiSettings(ctx)), "{rusak");
});

test("dry-run (buildPlans tanpa writePlans) tidak menulis apa pun", () => {
  const home = tmpHome();
  const ctx = ctxFor(home);
  const plans = buildPlans(ctx, Object.keys(CASES), KEY, C, {}, {});
  assert.equal(plans.filter((p) => p.error).length, 0);
  assert.deepEqual(fs.readdirSync(home), []);
});

test("terminal: blok rc ditambah sekali dan dibuang saat reset", () => {
  const home = tmpHome();
  const ctx = ctxFor(home);
  const rc = P.shellRc(ctx);
  write(rc, "alias ll='ls -l'\n");
  const st = fresh();
  apply(ctx, st, ["terminal"]);
  apply(ctx, st, ["terminal"]);
  const txt = read(rc);
  assert.equal(txt.match(/>>> bangunweb >>>/g).length, 1);
  assert.match(txt, /alias ll/);
  write(rc, txt + "export X=1\n");
  resetAgents(ctx, st, ["terminal"]);
  const after = read(rc);
  assert.doesNotMatch(after, /bangunweb/);
  assert.match(after, /alias ll/);
  assert.match(after, /export X=1/);
});

test("claude: --model memaksa semua tingkat kecuali haiku; mode auto diganti default", () => {
  const home = tmpHome();
  const ctx = ctxFor(home);
  write(P.claudeSettings(ctx), JSON.stringify({ permissions: { defaultMode: "auto" } }));
  apply(ctx, fresh(), ["claude"], { model: "bw-pro" });
  const j = JSON.parse(read(P.claudeSettings(ctx)));
  assert.equal(j.env.ANTHROPIC_MODEL, "bw-pro");
  assert.equal(j.env.ANTHROPIC_DEFAULT_OPUS_MODEL, "bw-pro");
  assert.equal(j.env.ANTHROPIC_DEFAULT_SONNET_MODEL, "bw-pro");
  assert.equal(j.env.ANTHROPIC_DEFAULT_HAIKU_MODEL, "bw-swift");
  assert.equal(j.permissions.defaultMode, "default");
  assert.equal(JSON.parse(read(P.claudeState(ctx))).hasCompletedOnboarding, true);
});

test("opencode: apiKey {env:...} milik pengguna dihormati; JSONC dengan komentar terbaca", () => {
  const home = tmpHome();
  const ctx = ctxFor(home);
  write(P.opencodeConfig(ctx), '{\n  // komentar\n  "provider": {"bangunweb": {"options": {"apiKey": "{env:BANGUNWEB_API_KEY}"}}},\n}\n');
  const { plans } = apply(ctx, fresh(), ["opencode"]);
  assert.equal(plans[0].files[0].hadComment, true);
  const j = JSON.parse(read(P.opencodeConfig(ctx)));
  assert.equal(j.provider.bangunweb.options.apiKey, "{env:BANGUNWEB_API_KEY}");
});

test("codex: multiline string & tabel lain tetap; profile terbaca", () => {
  const home = tmpHome();
  const ctx = ctxFor(home);
  const orig = 'profile = "kerja"\ninstructions = """\nbaris [bukan tabel]\nlagi\n"""\n\n[profiles.kerja]\nmodel = "o3"\n';
  write(P.codexConfig(ctx), orig);
  apply(ctx, fresh(), ["codex"]);
  const txt = read(P.codexConfig(ctx));
  assert.match(txt, /instructions = """\nbaris \[bukan tabel\]\nlagi\n"""/);
  assert.equal(byId.codex.inspect(ctx).profile, "kerja");
  toml.validate(txt);
});

test("hermes: model: berbentuk string diganti blok", () => {
  const home = tmpHome();
  const ctx = ctxFor(home);
  write(P.hermesConfig(ctx), 'model: "anthropic/claude"\nother: 1\n');
  apply(ctx, fresh(), ["hermes"]);
  const txt = read(P.hermesConfig(ctx));
  assert.equal(readModel(txt).provider, "custom");
  assert.match(txt, /other: 1/);
});

test("env override: CLAUDE_CONFIG_DIR, CODEX_HOME, XDG_CONFIG_HOME, HERMES_HOME dihormati", () => {
  const home = tmpHome();
  const ctx = ctxFor(home, { CLAUDE_CONFIG_DIR: home + "/cc", CODEX_HOME: home + "/cx", XDG_CONFIG_HOME: home + "/xdg", HERMES_HOME: home + "/hm" });
  apply(ctx, fresh(), ["claude", "codex", "opencode", "hermes"]);
  assert.ok(read(home + "/cc/settings.json"));
  assert.ok(read(home + "/cx/config.toml"));
  assert.ok(read(home + "/xdg/opencode/opencode.json"));
  assert.ok(read(home + "/hm/config.yaml"));
});

test("Windows: jalur %USERPROFILE% & LOCALAPPDATA, env.ps1/env.cmd, tanpa rc", () => {
  const ctx = { ...ctxFor("C:\\Users\\Budi", { LOCALAPPDATA: "C:\\Users\\Budi\\AppData\\Local" }), platform: "win32", isWin: true };
  assert.equal(P.claudeSettings(ctx), "C:\\Users\\Budi\\.claude\\settings.json");
  assert.equal(P.hermesConfig(ctx), "C:\\Users\\Budi\\AppData\\Local\\hermes\\config.yaml");
  const paths = byId.terminal.paths(ctx);
  assert.ok(paths.some((p) => p.endsWith("env.ps1")));
  assert.ok(paths.every((p) => !p.endsWith(".bashrc")));
});

// ── Perbaikan review 18 Des ────────────────────────────────────────────────
import path from "node:path";
import { setRunner } from "../src/winenv.js";
import { effBalance } from "../src/commands/shared.js";

test("symlink dotfiles: apply & reset menulis ke target, tautan tetap symlink, izin asli kembali", () => {
  const home = tmpHome();
  const ctx = ctxFor(home);
  write(home + "/dot/bashrc", "alias ll='ls -l'\n");
  fs.chmodSync(home + "/dot/bashrc", 0o644);
  fs.symlinkSync(home + "/dot/bashrc", home + "/.bashrc");
  const st = fresh();
  apply(ctx, st, ["terminal"]);
  assert.ok(fs.lstatSync(home + "/.bashrc").isSymbolicLink(), "masih symlink sesudah apply");
  assert.match(read(home + "/dot/bashrc"), /bangunweb/);
  resetAgents(ctx, st, ["terminal"]);
  assert.ok(fs.lstatSync(home + "/.bashrc").isSymbolicLink(), "masih symlink sesudah reset");
  assert.equal(read(home + "/dot/bashrc"), "alias ll='ls -l'\n");
  assert.equal(mode(home + "/dot/bashrc"), 0o644);
});

test("symlink claude settings.json (dotfiles): tetap symlink, target berisi kunci 600", () => {
  const home = tmpHome();
  const ctx = ctxFor(home);
  write(home + "/dot/claude.json", JSON.stringify({ theme: "dark" }));
  fs.mkdirSync(home + "/.claude", { recursive: true });
  fs.symlinkSync(home + "/dot/claude.json", P.claudeSettings(ctx));
  const st = fresh();
  apply(ctx, st, ["claude"]);
  assert.ok(fs.lstatSync(P.claudeSettings(ctx)).isSymbolicLink());
  assert.equal(JSON.parse(read(home + "/dot/claude.json")).env.ANTHROPIC_AUTH_TOKEN, KEY);
  assert.equal(mode(home + "/dot/claude.json"), 0o600);
  resetAgents(ctx, st, ["claude"]);
  assert.ok(fs.lstatSync(P.claudeSettings(ctx)).isSymbolicLink());
  assert.deepEqual(JSON.parse(read(home + "/dot/claude.json")), { theme: "dark" });
});

test("reset tidak menyentuh berkas tanpa bagian BangunWeb (isi, komentar, mtime utuh)", () => {
  const home = tmpHome();
  const ctx = ctxFor(home);
  const f = P.claudeSettings(ctx);
  const raw = '{\n  // komentar pengguna\n  "theme":"dark","env":{"FOO":"1"}\n}\n';
  write(f, raw);
  const t0 = fs.statSync(f).mtimeMs;
  const res = resetAgents(ctx, fresh(), ["claude", "opencode", "terminal"]);
  assert.equal(read(f), raw);
  assert.equal(fs.statSync(f).mtimeMs, t0);
  assert.ok(res.filter((r) => r.id === "claude").every((r) => r.action === "nothing"), JSON.stringify(res));
});

test("Windows Terminal: setx permanen (HKCU) lalu reset mengembalikan nilai lama / menghapus", () => {
  const reg = { OPENAI_API_KEY: "sk-lama-milik-pengguna" };
  const calls = [];
  setRunner((cmd, args) => {
    calls.push([cmd, ...args].join(" "));
    if (cmd === "setx") {
      reg[args[0]] = args[1];
      return { status: 0 };
    }
    if (cmd === "reg" && args[0] === "query") return args[3] in reg ? { status: 0, stdout: `\r\nHKEY_CURRENT_USER\\Environment\r\n    ${args[3]}    REG_SZ    ${reg[args[3]]}\r\n` } : { status: 1 };
    if (cmd === "reg" && args[0] === "delete") {
      delete reg[args[3]];
      return { status: 0 };
    }
    return { status: 1 };
  });
  try {
    const home = tmpHome();
    const ctx = { ...ctxFor(home), platform: "win32", isWin: true };
    const st = fresh();
    apply(ctx, st, ["terminal"]);
    assert.equal(reg.OPENAI_API_KEY, KEY);
    assert.equal(reg.BANGUNWEB_API_KEY, KEY);
    assert.equal(reg.OPENAI_BASE_URL, C.router.openai);
    const n = calls.length;
    apply(ctx, st, ["terminal"]); // jalankan ulang: tidak setx lagi bila nilai sama
    assert.ok(!calls.slice(n).some((c) => c.startsWith("setx")));
    resetAgents(ctx, st, ["terminal"]);
    assert.equal(reg.OPENAI_API_KEY, "sk-lama-milik-pengguna", "nilai lama pengguna kembali");
    assert.ok(!("BANGUNWEB_API_KEY" in reg), "variabel buatan kita dihapus");
    assert.equal(st.winEnv, undefined);
  } finally {
    setRunner(null);
  }
});

test("opencode: instruksi agen BangunWeb ditambah sekali; MCP hanya dengan BANGUNWEB_MCP_KEY; reset membuang keduanya", () => {
  const home = tmpHome();
  const f = P.opencodeConfig(ctxFor(home));
  write(f, JSON.stringify({ instructions: ["AGENTS.md"], mcp: { lain: { type: "local", command: ["x"] } } }));
  const ctx = ctxFor(home, { BANGUNWEB_MCP_KEY: "mcp_" + "z".repeat(30) });
  const st = fresh();
  apply(ctx, st, ["opencode"]);
  apply(ctx, st, ["opencode"]);
  let j = JSON.parse(read(f));
  assert.equal(j.instructions.filter((u) => /bangunweb-agent\.md$/.test(u)).length, 1);
  assert.ok(j.instructions.includes("AGENTS.md"));
  assert.match(j.mcp.bangunweb.url, /\/api\/mcp$/);
  assert.ok(j.mcp.lain);
  const h2 = tmpHome();
  apply(ctxFor(h2), fresh(), ["opencode"]);
  assert.equal(JSON.parse(read(P.opencodeConfig(ctxFor(h2)))).mcp, undefined, "tanpa MCP_KEY tidak ada MCP");
  // pengguna mengubah berkas → reset membuang bagian BangunWeb saja
  j.theme = "x";
  write(f, JSON.stringify(j));
  resetAgents(ctx, st, ["opencode"]);
  j = JSON.parse(read(f));
  assert.deepEqual(j.instructions, ["AGENTS.md"]);
  assert.deepEqual(Object.keys(j.mcp), ["lain"]);
});

test("effBalance: batas kunci yang lebih kecil menang", () => {
  assert.deepEqual(effBalance({ tokens_remaining: 5_502_815, key_limit: 300_000, key_tokens_used: 34_556 }), { n: 265_444, byKey: true });
  assert.deepEqual(effBalance({ tokens_remaining: 1000, key_limit: 300_000, key_tokens_used: 0 }), { n: 1000, byKey: false });
  assert.deepEqual(effBalance({ tokens_remaining: 7, key_limit: null }), { n: 7, byKey: false });
});
