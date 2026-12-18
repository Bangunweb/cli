// Uji ujung-ke-ujung CLI (proses nyata) melawan router + portal tiruan, HOME palsu.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tmpHome, mockServer, read, KEY, KEY_EMPTY } from "./helpers.js";

const BIN = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "bangunweb.js");
let srv;
before(async () => {
  srv = await mockServer();
});
after(async () => srv.close());

function run(home, args, env = {}) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [BIN, ...args], {
      env: {
        PATH: process.env.PATH,
        HOME: home,
        BANGUNWEB_HOME: home,
        SHELL: "/bin/bash",
        LANG: "id_ID.UTF-8",
        BANGUNWEB_ROUTER: srv.base,
        BANGUNWEB_PORTAL: srv.base,
        BANGUNWEB_NO_BROWSER: "1",
        ...env,
      },
    });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    const timer = setTimeout(() => p.kill(), 60000);
    p.on("close", (code) => {
      clearTimeout(timer);
      let json = null;
      try {
        json = JSON.parse(out);
      } catch {
        /* */
      }
      resolve({ code, out, err, json });
    });
  });
}

test("apply --json: 8 agen ditulis, uji nyata lulus, header x-bwr-client terkirim", async () => {
  const home = tmpHome();
  const r = await run(home, ["apply", "--agents", "all", "--key", KEY, "--json"]);
  assert.equal(r.code, 0, r.out + r.err);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.agents.length, 8);
  assert.ok(r.json.tests.every((x) => x.ok));
  const fmts = new Set(r.json.tests.map((x) => x.fmt));
  for (const f of ["anthropic", "openai", "responses", "gemini"]) assert.ok(fmts.has(f), f);
  const calls = srv.log.filter((l) => l.auth === KEY && l.method === "POST");
  assert.ok(calls.length >= 4);
  assert.ok(calls.every((l) => /^bangunweb-cli\/1\.0\.0 \w+/.test(l.client)), JSON.stringify(calls.map((c) => c.client)));
  assert.ok(calls.some((l) => l.client.endsWith(" claude")));
  // kunci tersimpan 600 untuk dipakai ulang
  assert.match(read(path.join(home, ".bangunweb", "config.json")), new RegExp(KEY));
});

test("jalankan ulang tanpa --key memakai kunci tersimpan; status/saldo/doctor --json", async () => {
  const home = tmpHome();
  assert.equal((await run(home, ["apply", "--agents", "claude,opencode", "--key", KEY, "--json"])).code, 0);
  const again = await run(home, ["apply", "--agents", "claude,opencode", "--json"]);
  assert.equal(again.code, 0, again.out);
  const st = await run(home, ["status", "--json"]);
  assert.equal(st.code, 0);
  assert.equal(st.json.agents.find((a) => a.id === "claude").state, "connected");
  const sd = await run(home, ["saldo", "--json"]);
  assert.equal(sd.json.tokens_remaining, 9000000);
  const dr = await run(home, ["doctor", "--json"]);
  assert.equal(dr.code, 0, JSON.stringify(dr.json?.cek?.filter((c) => c.status === "fail")));
  const ids = dr.json.cek.map((c) => c.id);
  for (const id of ["jaringan", "kunci", "saldo", "agen:claude", "agen:opencode", "uji:biasa", "uji:stream", "uji:tools", "uji:anthropic"]) assert.ok(ids.includes(id), id);
});

test("saldo 0 → uji gagal 402 + tautan coba & beli ?dari=cli (tanpa promo lain)", async () => {
  const home = tmpHome();
  const r = await run(home, ["apply", "--agents", "opencode", "--key", KEY_EMPTY, "--json"]);
  assert.equal(r.code, 1);
  assert.equal(r.json.tests[0].status, 402);
  const s = r.json.sales.join("\n");
  assert.match(s, /dari=cli/);
  assert.match(s, /tab=beli/);
});

test("tampilan manusia: kartu akhir 'Siap.' + perintah jalankan + saldo", async () => {
  const home = tmpHome();
  const r = await run(home, ["apply", "--agents", "claude,terminal", "--key", KEY]);
  assert.equal(r.code, 0, r.out + r.err);
  assert.match(r.out, /Siap\./);
  assert.match(r.out, /Jalankan: claude/);
  assert.match(r.out, /Sisa saldo: 9\.000\.000 token/);
  assert.doesNotMatch(r.out, new RegExp(KEY), "kunci tidak pernah dicetak utuh");
});

test("kunci salah → keluar 2 dengan pesan awam, tidak menulis berkas", async () => {
  const home = tmpHome();
  const r = await run(home, ["apply", "--agents", "claude", "--key", "bwr_live_" + "z".repeat(40)]);
  assert.equal(r.code, 2);
  assert.match(r.out, /tidak dikenal|dicabut/);
  assert.equal(read(path.join(home, ".claude", "settings.json")), null);
});

test("model tak ada di katalog → ditolak sebelum menulis", async () => {
  const home = tmpHome();
  const r = await run(home, ["apply", "--agents", "claude", "--key", KEY, "--model", "ngawur-9"]);
  assert.equal(r.code, 1);
  assert.equal(read(path.join(home, ".claude", "settings.json")), null);
});

test("--dry-run tidak menulis apa pun", async () => {
  const home = tmpHome();
  const r = await run(home, ["apply", "--agents", "all", "--key", KEY, "--dry-run"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /dry-run/);
  assert.equal(read(path.join(home, ".claude", "settings.json")), null);
  assert.equal(read(path.join(home, ".bangunweb", "config.json")), null);
});

test("model <id> mengganti semua agen tersambung; reset --yes memulihkan", async () => {
  const home = tmpHome();
  assert.equal((await run(home, ["apply", "--agents", "claude,codex", "--key", KEY, "--no-test"])).code, 0);
  const m = await run(home, ["model", "bw-pro", "--json"]);
  assert.equal(m.code, 0, m.out);
  assert.match(read(path.join(home, ".claude", "settings.json")), /"ANTHROPIC_MODEL": "bw-pro"/);
  assert.match(read(path.join(home, ".codex", "config.toml")), /model = "bw-pro"/);
  const rs = await run(home, ["reset", "--yes"]);
  assert.equal(rs.code, 0, rs.out);
  assert.equal(read(path.join(home, ".claude", "settings.json")), null);
  assert.equal(read(path.join(home, ".codex", "config.toml")), null);
  assert.equal(read(path.join(home, ".bangunweb", "config.json")), null);
});

test("bahasa: --lang en dan zh", async () => {
  const home = tmpHome();
  const en = await run(home, ["apply", "--agents", "claude", "--key", KEY, "--lang", "en", "--no-test"]);
  assert.match(en.out, /Ready\./);
  const zh = await run(home, ["status", "--lang", "zh"]);
  assert.match(zh.out, /BangunWeb 状态/);
});

test("wizard tanpa TTY dan tanpa kunci → petunjuk skrip, keluar 2", async () => {
  const home = tmpHome();
  const r = await run(home, []);
  assert.equal(r.code, 2);
  assert.match(r.out, /apply --key/);
});

test("login 1 klik (device flow) menyerahkan kunci", async () => {
  process.env.BANGUNWEB_PORTAL = srv.base;
  const api = await import("../src/api.js");
  srv.resetDevice();
  let started = null;
  const r = await api.deviceLogin("Claude Code", { onStart: (s) => (started = s) });
  assert.equal(r.ok, true);
  assert.equal(r.key, KEY);
  assert.equal(started.code, "ABCD-2345");
  const startCall = srv.log.find((l) => l.url === "/api/device/start");
  assert.ok(startCall);
});
