// Codex CLI: ~/.codex/config.toml → provider "bangunweb" (wire_api = "responses").
// Kunci di experimental_bearer_token milik provider kita, jadi auth.json (login ChatGPT) tidak disentuh.
import { codexConfig, findBin } from "../paths.js";
import { readText } from "../fsx.js";
import * as toml from "../toml.js";
import { isBwUrl, PROVIDER_ID, PROVIDER_NAME, show, showKey } from "./common.js";

const TABLE = `model_providers.${PROVIDER_ID}`;

export default {
  id: "codex",
  nama: "Codex",
  format: "responses",
  bin: "codex",
  run: "codex",

  paths: (ctx) => [codexConfig(ctx)],

  detect(ctx) {
    const bin = findBin(ctx, "codex");
    return { installed: !!bin, bin };
  },

  install: () => ({ show: "npm i -g @openai/codex", cmd: "npm", args: ["i", "-g", "@openai/codex"] }),

  inspect(ctx) {
    const file = codexConfig(ctx);
    const text = readText(file);
    if (text === null) return { file, exists: false, configured: false };
    toml.validate(text, file);
    const provider = toml.getTop(text, "model_provider");
    const url = toml.getInTable(text, TABLE, "base_url");
    return {
      file,
      exists: true,
      configured: provider === PROVIDER_ID && isBwUrl(url),
      url: provider === PROVIDER_ID ? url : provider,
      key: toml.getInTable(text, TABLE, "experimental_bearer_token"),
      model: toml.getTop(text, "model"),
      profile: toml.getTop(text, "profile"),
    };
  },

  plan(ctx, o) {
    const file = codexConfig(ctx);
    const before = readText(file);
    let text = before || "";
    toml.validate(text, file);
    text = toml.setTop(text, "model", toml.tomlQuote(o.model));
    text = toml.setTop(text, "model_provider", toml.tomlQuote(PROVIDER_ID));
    if (toml.getTop(text, "model_context_window") === null) text = toml.setTop(text, "model_context_window", "128000");
    text = toml.setTable(text, TABLE, [
      ["name", toml.tomlQuote(PROVIDER_NAME)],
      ["base_url", toml.tomlQuote(o.router.openai)],
      ["wire_api", toml.tomlQuote("responses")],
      ["experimental_bearer_token", toml.tomlQuote(o.key)],
    ]);
    if (!text.endsWith("\n")) text += "\n";
    toml.validate(text, file); // jangan pernah menulis TOML yang tak terbaca
    return {
      files: [
        {
          path: file,
          before,
          content: text,
          secret: true,
          ringkas: [
            show("model", o.model),
            show("model_provider", PROVIDER_ID),
            show(`[${TABLE}] base_url`, o.router.openai),
            show("wire_api", "responses"),
            showKey("experimental_bearer_token", o.key),
          ],
        },
      ],
    };
  },

  strip(ctx, file, text) {
    toml.validate(text, file);
    let out = text;
    if (toml.getTop(out, "model_provider") === PROVIDER_ID) {
      out = toml.removeTop(out, "model_provider");
      out = toml.removeTop(out, "model");
      if (toml.getTop(out, "model_context_window") === "128000") out = toml.removeTop(out, "model_context_window");
    }
    out = toml.removeTable(out, TABLE);
    return out;
  },

  envConflicts(ctx) {
    return ["OPENAI_BASE_URL"].filter((k) => ctx.env[k] && !isBwUrl(ctx.env[k]));
  },
};
