// Claude Code: ~/.claude/settings.json → env (ANTHROPIC_BASE_URL + AUTH_TOKEN + model per tingkat).
// Tanpa login akun Claude; base URL TANPA /v1 (format Anthropic).
import { claudeSettings, claudeState, findBin, joinp } from "../paths.js";
import { readJsonObject, parseJsonText, jsonText } from "../fsx.js";
import { isBwUrl, show, showKey } from "./common.js";

export const ENV_KEYS = [
  "ANTHROPIC_BASE_URL",
  "ANTHROPIC_AUTH_TOKEN",
  "ANTHROPIC_MODEL",
  "ANTHROPIC_DEFAULT_OPUS_MODEL",
  "ANTHROPIC_DEFAULT_SONNET_MODEL",
  "ANTHROPIC_DEFAULT_HAIKU_MODEL",
  "CLAUDE_CODE_SUBAGENT_MODEL",
  "API_TIMEOUT_MS",
  "CLAUDE_CODE_MAX_CONTEXT_TOKENS",
];

export default {
  id: "claude",
  nama: "Claude Code",
  format: "anthropic",
  bin: "claude",
  run: "claude",

  paths: (ctx) => [claudeSettings(ctx), claudeState(ctx)],

  detect(ctx) {
    const bin = findBin(ctx, "claude", [
      joinp(ctx, ctx.home, ".local", "bin", ctx.isWin ? "claude.exe" : "claude"),
      joinp(ctx, ctx.home, ".claude", "local", "claude"),
    ]);
    return { installed: !!bin, bin };
  },

  install(ctx) {
    if (ctx.isWin) return { show: "irm https://claude.ai/install.ps1 | iex", cmd: "powershell", args: ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", "irm https://claude.ai/install.ps1 | iex"] };
    if (ctx.isTermux) return { show: "npm i -g @anthropic-ai/claude-code", cmd: "npm", args: ["i", "-g", "@anthropic-ai/claude-code"] };
    return { show: "curl -fsSL https://claude.ai/install.sh | bash", cmd: "bash", args: ["-c", "curl -fsSL https://claude.ai/install.sh | bash"] };
  },

  inspect(ctx) {
    const file = claudeSettings(ctx);
    const { data } = readJsonObject(file);
    const env = (data && typeof data.env === "object" && data.env) || {};
    const base = env.ANTHROPIC_BASE_URL || null;
    return {
      file,
      exists: data !== null,
      configured: isBwUrl(base),
      url: base,
      key: env.ANTHROPIC_AUTH_TOKEN || env.ANTHROPIC_API_KEY || null,
      model: env.ANTHROPIC_MODEL || env.ANTHROPIC_DEFAULT_SONNET_MODEL || null,
    };
  },

  plan(ctx, o) {
    const file = claudeSettings(ctx);
    const { data, raw, hadComment } = readJsonObject(file);
    const cfg = data || {};
    const env = cfg.env && typeof cfg.env === "object" && !Array.isArray(cfg.env) ? { ...cfg.env } : {};
    const tiers = o.tiers || {};
    const main = o.model;
    // Kunci lama yang bersaing dibuang: ANTHROPIC_API_KEY memicu dialog "use this key?".
    delete env.ANTHROPIC_API_KEY;
    Object.assign(env, {
      ANTHROPIC_BASE_URL: o.router.anthropic,
      ANTHROPIC_AUTH_TOKEN: o.key,
      ANTHROPIC_MODEL: main,
      ANTHROPIC_DEFAULT_OPUS_MODEL: o.modelForced ? main : tiers.opus || main,
      ANTHROPIC_DEFAULT_SONNET_MODEL: o.modelForced ? main : tiers.sonnet || main,
      ANTHROPIC_DEFAULT_HAIKU_MODEL: tiers.haiku || o.modelCepat || main,
      API_TIMEOUT_MS: "600000",
      // Menghapus peringatan "model isn't recognized" untuk model non-Claude (teruji 10 Nov).
      CLAUDE_CODE_MAX_CONTEXT_TOKENS: env.CLAUDE_CODE_MAX_CONTEXT_TOKENS || "200000",
    });
    // Penggolong mode auto Claude Code butuh model Claude asli → mode bawaan "default".
    const perms = cfg.permissions && typeof cfg.permissions === "object" && !Array.isArray(cfg.permissions) ? { ...cfg.permissions } : null;
    const next = { ...cfg, env };
    if (perms && perms.defaultMode === "auto") next.permissions = { ...perms, defaultMode: "default" };
    const files = [
      {
        path: file,
        before: raw,
        content: jsonText(next),
        secret: true,
        hadComment,
        ringkas: [
          show("env.ANTHROPIC_BASE_URL", o.router.anthropic),
          showKey("env.ANTHROPIC_AUTH_TOKEN", o.key),
          show("env.ANTHROPIC_MODEL", main),
          show("opus/sonnet/haiku", `${env.ANTHROPIC_DEFAULT_OPUS_MODEL} / ${env.ANTHROPIC_DEFAULT_SONNET_MODEL} / ${env.ANTHROPIC_DEFAULT_HAIKU_MODEL}`),
        ],
      },
    ];
    // Lewati layar sambutan pertama (pilih tema/login) — hanya menambah flag, isi lain utuh.
    const stFile = claudeState(ctx);
    let st;
    try {
      st = readJsonObject(stFile);
    } catch {
      st = null; // ~/.claude.json milik Claude Code; rusak → biarkan saja
    }
    if (st && (!st.data || !st.data.hasCompletedOnboarding)) {
      const d = st.data || {};
      files.push({
        path: stFile,
        before: st.raw,
        content: jsonText({ ...d, hasCompletedOnboarding: true, theme: d.theme || "dark" }),
        secret: false,
        ringkas: [show("hasCompletedOnboarding", "true")],
        soft: true,
      });
    }
    return { files };
  },

  /** Buang pengaturan BangunWeb saja (dipakai reset bila berkas sudah berubah sejak dipasang). */
  strip(ctx, file, text) {
    if (file !== claudeSettings(ctx)) return text; // ~/.claude.json: biarkan
    const { data } = parseJsonText(text, file);
    if (!data) return text;
    if (data.env && isBwUrl(data.env.ANTHROPIC_BASE_URL)) {
      for (const k of ENV_KEYS) delete data.env[k];
      if (!Object.keys(data.env).length) delete data.env;
    }
    return jsonText(data);
  },

  envConflicts(ctx) {
    return ["ANTHROPIC_API_KEY", "ANTHROPIC_BASE_URL", "ANTHROPIC_AUTH_TOKEN"].filter(
      (k) => ctx.env[k] && !(k === "ANTHROPIC_BASE_URL" && isBwUrl(ctx.env[k])),
    );
  },
};
