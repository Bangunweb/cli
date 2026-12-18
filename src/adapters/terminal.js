// Terminal / alat lain: ~/.bangunweb/env.sh (+ env.ps1 & env.cmd di Windows) berisi variabel
// OpenAI-compatible, dan (Linux/macOS/Termux) satu blok bertanda di ~/.bashrc atau ~/.zshrc yang memuatnya.
import { terminalEnvSh, terminalEnvPs1, terminalEnvCmd, shellRc } from "../paths.js";
import { readText, envGet } from "../fsx.js";
import { isBwUrl, show, showKey } from "./common.js";

const START = "# >>> bangunweb >>>";
const END = "# <<< bangunweb <<<";

const shq = (v) => "'" + String(v).replace(/'/g, "'\\''") + "'";

function vars(o) {
  return [
    ["BANGUNWEB_API_KEY", o.key],
    ["BANGUNWEB_BASE_URL", o.router.openai],
    ["BANGUNWEB_MODEL", o.model],
    ["OPENAI_BASE_URL", o.router.openai],
    ["OPENAI_API_BASE", o.router.openai],
    ["OPENAI_API_KEY", o.key],
  ];
}

function rcBlock(ctx) {
  const p = terminalEnvSh(ctx);
  return `${START}\n[ -f "${p}" ] && . "${p}"\n${END}\n`;
}

function stripBlock(text) {
  const re = new RegExp(`\\n?${START.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?${END.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\n?`, "g");
  return String(text).replace(re, "\n").replace(/\n{3,}/g, "\n\n");
}

export default {
  id: "terminal",
  nama: "Terminal",
  format: "openai",
  bin: null,
  run: null,

  paths(ctx) {
    const p = [terminalEnvSh(ctx)];
    if (ctx.isWin) p.push(terminalEnvPs1(ctx), terminalEnvCmd(ctx));
    const rc = shellRc(ctx);
    if (rc && !ctx.isWin) p.push(rc);
    return p;
  },

  detect: () => ({ installed: true, bin: null }),
  install: () => null,

  inspect(ctx) {
    const file = terminalEnvSh(ctx);
    const text = readText(file);
    const url = envGet((text || "").replace(/^export\s+/gm, ""), "BANGUNWEB_BASE_URL");
    return { file, exists: text !== null, configured: isBwUrl(url), url, key: envGet((text || "").replace(/^export\s+/gm, ""), "BANGUNWEB_API_KEY"), model: envGet((text || "").replace(/^export\s+/gm, ""), "BANGUNWEB_MODEL") };
  },

  plan(ctx, o) {
    const v = vars(o);
    const files = [];
    const sh = terminalEnvSh(ctx);
    files.push({
      path: sh,
      before: readText(sh),
      content: "# BangunWeb AI — dibuat oleh `npx bangunweb`. Muat: . ~/.bangunweb/env.sh\n" + v.map(([k, val]) => `export ${k}=${shq(val)}`).join("\n") + "\n",
      secret: true,
      ringkas: [show("OPENAI_BASE_URL", o.router.openai), showKey("OPENAI_API_KEY", o.key), show("BANGUNWEB_MODEL", o.model)],
    });
    if (ctx.isWin) {
      const ps = terminalEnvPs1(ctx);
      files.push({
        path: ps,
        before: readText(ps),
        content: "# BangunWeb AI. Muat: . $HOME\\.bangunweb\\env.ps1\r\n" + v.map(([k, val]) => `$env:${k} = '${String(val).replace(/'/g, "''")}'`).join("\r\n") + "\r\n",
        secret: true,
        ringkas: [show("env.ps1", "$env:OPENAI_BASE_URL ...")],
      });
      const cmd = terminalEnvCmd(ctx);
      files.push({
        path: cmd,
        before: readText(cmd),
        content: "@echo off\r\nrem BangunWeb AI. Muat: call %USERPROFILE%\\.bangunweb\\env.cmd\r\n" + v.map(([k, val]) => `set "${k}=${val}"`).join("\r\n") + "\r\n",
        secret: true,
        ringkas: [show("env.cmd", "set OPENAI_BASE_URL=...")],
      });
      // Permanen untuk akun Windows (setx → HKCU\Environment): jendela baru langsung terisi.
      return {
        files,
        winEnv: v,
        notes: ["setx: BANGUNWEB_API_KEY, BANGUNWEB_BASE_URL, BANGUNWEB_MODEL, OPENAI_BASE_URL, OPENAI_API_BASE, OPENAI_API_KEY"],
      };
    } else {
      const rc = shellRc(ctx);
      if (rc) {
        const before = readText(rc);
        const base = stripBlock(before || "").replace(/\s*$/, "");
        files.push({
          path: rc,
          before,
          content: (base ? base + "\n\n" : "") + rcBlock(ctx),
          secret: false,
          ringkas: [show(rc.split(/[\\/]/).pop(), `. ${sh}`)],
        });
      }
    }
    return { files };
  },

  strip(ctx, file, text) {
    if (file === shellRc(ctx)) return stripBlock(text);
    return null; // berkas env milik BangunWeb sepenuhnya → hapus
  },

  envConflicts: () => [],
};
