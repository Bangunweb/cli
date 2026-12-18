// Konfigurasi publik dari https://bangunweb.com/api/cli/v1/config + salinan bawaan
// (dipakai bila endpoint tidak bisa dihubungi — CLI tetap jalan offline-parsial).
import { VERSION, deepMerge } from "./util.js";

export const PORTAL = () => (process.env.BANGUNWEB_PORTAL || "https://bangunweb.com").replace(/\/+$/, "");
export const ROUTER = () => (process.env.BANGUNWEB_ROUTER || "https://router.bangunweb.com").replace(/\/+$/, "");

export function bawaan() {
  const web = PORTAL();
  const root = ROUTER();
  const utama = "bw-focus";
  const cepat = "bw-swift";
  const saran = ["bw-focus", "bw-swift", "bw-pro", "deepseek-v4-pro", "deepseek-v4.1-flash", "kimi-k2.7-code"];
  const a = (nama, format, bawaanModel, slug) => ({
    nama,
    format,
    model_bawaan: bawaanModel,
    model_cepat: cepat,
    model_saran: [...new Set([bawaanModel, ...saran])],
    panduan: slug ? `${web}/ai/panduan/${slug}` : `${web}/cli`,
    video: null,
  });
  return {
    versi: 1,
    cli_min: "1.0.0",
    cli_terbaru: VERSION,
    router: { openai: `${root}/v1`, anthropic: root, gemini: root },
    agen: {
      claude: { ...a("Claude Code", "anthropic", utama, "claude-code"), tingkat: { opus: utama, sonnet: utama, haiku: cepat } },
      codex: a("Codex", "responses", utama, "codex-cli"),
      opencode: a("OpenCode", "openai", utama, "opencode"),
      hermes: a("Hermes", "openai", cepat, "hermes"),
      openclaw: a("OpenClaw", "openai", cepat, null),
      cline: a("Cline", "openai", utama, "cline"),
      gemini: a("Gemini CLI", "gemini", utama, "gemini-cli"),
      terminal: a("Terminal", "openai", cepat, "curl"),
    },
    tautan: {
      beli: `${web}/akun/ai?tab=beli&dari=cli`,
      coba: `${web}/akun/ai?dari=cli`,
      kunci: `${web}/akun/ai?tab=kunci&dari=cli`,
      langganan: `${web}/akun/ai?tab=beli&dari=cli-langganan#langganan`,
      panduan: `${web}/cli?dari=cli`,
    },
    pesan: {},
    _sumber: "bawaan",
  };
}

const okHost = (u) => {
  try {
    const h = new URL(u).hostname;
    return new URL(u).protocol === "https:" && (h === "bangunweb.com" || h.endsWith(".bangunweb.com"));
  } catch {
    return false;
  }
};

function sane(j) {
  return (
    j && typeof j === "object" && j.versi === 1 && j.router && j.agen && typeof j.agen === "object" &&
    ["openai", "anthropic", "gemini"].every((k) => okHost(j.router[k]))
  );
}

/** Ambil config publik (timeout pendek); gagal/aneh → bawaan. Router override env tetap menang. */
export async function loadRemote({ fetchImpl = globalThis.fetch, timeoutMs = 6000, agent = "cli" } = {}) {
  const base = bawaan();
  if (process.env.BANGUNWEB_OFFLINE === "1") return base;
  const url = process.env.BANGUNWEB_CONFIG_URL || `${PORTAL()}/api/cli/v1/config`;
  try {
    const r = await fetchImpl(url, {
      headers: {
        accept: "application/json",
        "user-agent": `bangunweb-cli/${VERSION}`,
        // hitungan kasar pemasangan per agen (tanpa data pribadi); mati dengan BANGUNWEB_NO_TELEMETRY=1
        ...(process.env.BANGUNWEB_NO_TELEMETRY === "1" || process.env.DO_NOT_TRACK === "1" ? {} : { "x-bwr-client": `bangunweb-cli/${VERSION} ${agent}` }),
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!r.ok) return base;
    const j = await r.json();
    if (!sane(j)) return base;
    const merged = deepMerge(base, j);
    // daftar saran dari server menggantikan bawaan (bukan digabung)
    for (const [id, ag] of Object.entries(j.agen || {})) {
      if (merged.agen[id] && Array.isArray(ag.model_saran) && ag.model_saran.length) merged.agen[id].model_saran = ag.model_saran;
    }
    if (process.env.BANGUNWEB_ROUTER) merged.router = base.router;
    merged._sumber = "server";
    return merged;
  } catch {
    return base;
  }
}
