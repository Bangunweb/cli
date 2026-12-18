// Hermes Agent (Nous Research): ~/.hermes/config.yaml blok model: provider "custom".
// api_key ditulis di blok model (sah untuk endpoint custom) → OPENAI_API_KEY di .env tidak disentuh.
import { hermesConfig, hermesDir, findBin, joinp } from "../paths.js";
import { readText } from "../fsx.js";
import { readModel, upsertModel, removeModel } from "../yamlblock.js";
import { isBwUrl, show, showKey } from "./common.js";

export default {
  id: "hermes",
  nama: "Hermes",
  format: "openai",
  bin: "hermes",
  run: "hermes",

  paths: (ctx) => [hermesConfig(ctx)],

  detect(ctx) {
    const bin = findBin(ctx, "hermes", [
      joinp(ctx, ctx.home, ".local", "bin", "hermes"),
      joinp(ctx, hermesDir(ctx), "hermes-agent", "venv", "bin", "hermes"),
    ]);
    return { installed: !!bin, bin };
  },

  install(ctx) {
    if (ctx.isWin) return null; // pemasang resmi Windows berbeda; arahkan ke panduan
    const sh = "curl -fsSL https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.sh | bash";
    return { show: sh, cmd: "bash", args: ["-c", sh] };
  },

  inspect(ctx) {
    const file = hermesConfig(ctx);
    const text = readText(file);
    if (text === null) return { file, exists: false, configured: false };
    const m = readModel(text, file);
    return {
      file,
      exists: true,
      configured: !!m && m.provider === "custom" && isBwUrl(m.base_url),
      url: m?.base_url || m?.provider || null,
      key: m?.api_key || null,
      model: m?.default || null,
    };
  },

  plan(ctx, o) {
    const file = hermesConfig(ctx);
    const before = readText(file);
    const content = upsertModel(before || "", { default: o.model, provider: "custom", base_url: o.router.openai, api_key: o.key }, file);
    readModel(content, file); // validasi ulang hasil
    return {
      files: [
        {
          path: file,
          before,
          content: content.endsWith("\n") ? content : content + "\n",
          secret: true,
          ringkas: [show("model.default", o.model), show("model.provider", "custom"), show("model.base_url", o.router.openai), showKey("model.api_key", o.key)],
        },
      ],
    };
  },

  strip(ctx, file, text) {
    const m = readModel(text, file);
    if (!m || !isBwUrl(m.base_url)) return text;
    return removeModel(text, file);
  },

  envConflicts: () => [],
};
