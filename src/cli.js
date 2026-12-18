// Titik masuk: urai argumen, muat config publik, jalankan perintah.
import { detectLang, setLang, t } from "./i18n.js";
import { makeCtx } from "./paths.js";
import { loadRemote } from "./remote.js";
import { setQuiet, out } from "./ui.js";
import { VERSION, UserError, ConfigError, c } from "./util.js";
import { cmdWizard } from "./commands/wizard.js";
import { cmdApply } from "./commands/apply.js";
import { cmdDoctor } from "./commands/doctor.js";
import { IDS as AGEN_IDS } from "./adapters/index.js";
import { cmdStatus, cmdSaldo, cmdModel, cmdReset, cmdList } from "./commands/misc.js";

const COMMANDS = ["apply", "status", "doctor", "model", "saldo", "balance", "reset", "list", "help", "version"];

export function parseArgs(argv) {
  const opts = { test: true };
  const args = [];
  let cmd = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) throw new UserError(`Opsi ${a} butuh nilai.`);
      return v;
    };
    const eq = a.startsWith("--") && a.includes("=") ? a.indexOf("=") : -1;
    const name = eq > 0 ? a.slice(0, eq) : a;
    const inline = eq > 0 ? a.slice(eq + 1) : undefined;
    const val = () => (inline !== undefined ? inline : next());
    switch (name) {
      case "-k":
      case "--key":
        opts.key = val();
        break;
      case "-m":
      case "--model":
        opts.model = val();
        break;
      case "--agents":
      case "--agent":
      case "-a":
        opts.agents = val();
        break;
      case "-y":
      case "--yes":
        opts.yes = true;
        break;
      case "--dry-run":
        opts.dryRun = true;
        break;
      case "--json":
        opts.json = true;
        break;
      case "--no-test":
        opts.test = false;
        break;
      case "--models":
        opts.models = true;
        break;
      case "--lang":
        opts.lang = val();
        break;
      case "-h":
      case "--help":
        cmd = "help";
        break;
      case "-v":
      case "--version":
        cmd = "version";
        break;
      default:
        if (a.startsWith("-")) throw new UserError(`Opsi tidak dikenal: ${a}. Lihat: npx bangunweb --help`);
        if (!cmd && COMMANDS.includes(a)) cmd = a;
        else if (!cmd) throw new UserError(`Perintah tidak dikenal: ${a}. Lihat: npx bangunweb --help`);
        else args.push(a);
    }
  }
  return { cmd: cmd || "wizard", opts, args };
}

export async function main(argv = process.argv.slice(2)) {
  let parsed;
  setLang(detectLang());
  try {
    parsed = parseArgs(argv);
  } catch (e) {
    process.stderr.write(`${e.message}\n`);
    return 2;
  }
  const { cmd, opts, args } = parsed;
  if (opts.lang) setLang(opts.lang);
  if (cmd === "help") {
    process.stdout.write(t("help") + "\n");
    return 0;
  }
  if (cmd === "version") {
    process.stdout.write(VERSION + "\n");
    return 0;
  }
  if (opts.json) setQuiet(true);
  const ctx = makeCtx();
  try {
    const one = String(opts.agents || "").toLowerCase();
    const agent = /^[a-z]+$/.test(one) && AGEN_IDS.includes(one) ? one : cmd === "doctor" ? "doctor" : "cli";
    const cfg = await loadRemote({ agent });
    switch (cmd) {
      case "wizard":
        return await cmdWizard(ctx, cfg, opts);
      case "apply":
        return await cmdApply(ctx, cfg, { ...opts, yes: true });
      case "status":
        return await cmdStatus(ctx, cfg, opts);
      case "doctor":
        return await cmdDoctor(ctx, cfg, opts);
      case "model":
        return await cmdModel(ctx, cfg, opts, args);
      case "saldo":
      case "balance":
        return await cmdSaldo(ctx, cfg, opts);
      case "reset":
        return await cmdReset(ctx, cfg, opts);
      case "list":
        return await cmdList(ctx, cfg, opts);
    }
  } catch (e) {
    if (e && (e.name === "ExitPromptError" || /force closed/i.test(String(e.message)))) {
      process.stdout.write("\n");
      return 130;
    }
    if (e instanceof UserError || e instanceof ConfigError) {
      const msg = e.message === "bad_key_format" ? t("paste_invalid") : e instanceof ConfigError ? `${e.file}: ${e.message}` : e.message;
      if (opts.json) process.stdout.write(JSON.stringify({ ok: false, error: msg }) + "\n");
      else {
        setQuiet(false);
        out.fail(c.red(msg));
      }
      return e.code || 1;
    }
    throw e;
  }
  return 0;
}
