# bangunweb

Sambungkan **Claude Code, Codex, OpenCode, Hermes, OpenClaw, Cline, Gemini CLI** dan terminal ke
[BangunWeb AI Router](https://bangunweb.com/ai) dengan satu perintah. Login 1 klik lewat browser, uji
permintaan nyata, dan cek sisa saldo token, semuanya di terminal.

```bash
npx bangunweb
```

[English below](#english)

## Kenapa

- **Tanpa tempel kunci.** Pilih "Login 1 klik", klik Izinkan di browser (bisa dari HP), kunci dibuat otomatis.
- **Langsung diuji.** Sesudah menulis pengaturan, CLI mengirim 1 permintaan nyata per format (Anthropic, OpenAI,
  Responses, Gemini). Kalau gagal, kamu tahu sebabnya saat itu juga, bukan nanti di tengah kerja.
- **Aman.** Pengaturan digabung (isi lain tidak hilang), isi asli dicadangkan ke `*.bangunweb-backup`, berkas
  berisi kunci diberi izin `600`, `--dry-run` untuk melihat dulu, `reset` untuk mengembalikan persis seperti semula.
  Berkas pengaturan yang rusak tidak pernah ditimpa.
- **Bahasa Indonesia** (juga English dan 中文, mengikuti sistem atau `--lang`).
- Jalan di Linux, macOS, Windows (PowerShell/cmd), dan Termux. Butuh Node.js 18+.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npx bangunweb` | Wizard 3 langkah: pilih agen, login 1 klik / tempel kunci, model + pratinjau + uji |
| `npx bangunweb apply --agents claude,codex --yes` | Tanpa tanya, untuk VPS, skrip, CI |
| `npx bangunweb status` | Agen mana yang tersambung + saldo |
| `npx bangunweb doctor` | Diagnosa: jaringan, kunci, saldo, model, pengaturan tiap agen, uji biasa + stream + tools |
| `npx bangunweb model bw-swift` | Ganti model semua agen yang tersambung |
| `npx bangunweb saldo` | Sisa token + tautan beli |
| `npx bangunweb reset` | Kembalikan pengaturan agen seperti sebelum BangunWeb |
| `npx bangunweb list --models` | Model saran per agen + katalog |

Opsi: `--key/-k` (atau env `BANGUNWEB_API_KEY`), `--model/-m`, `--agents installed|all|daftar`, `--yes/-y`,
`--dry-run`, `--no-test`, `--json`, `--lang id|en|zh`. Alias perintah: `bw`.

## Agen yang didukung

| ID | Agen | Berkas yang diubah | Format |
|---|---|---|---|
| `claude` | Claude Code | `~/.claude/settings.json` (env `ANTHROPIC_BASE_URL`, `ANTHROPIC_AUTH_TOKEN`, model per tingkat) | Anthropic |
| `codex` | Codex CLI | `~/.codex/config.toml` (provider `bangunweb`, `wire_api = "responses"`; `auth.json` tidak disentuh) | Responses |
| `opencode` | OpenCode | `~/.config/opencode/opencode.json` (provider `bangunweb` + instruksi `bangunweb-agent.md`; MCP akun bila `BANGUNWEB_MCP_KEY` diisi) | OpenAI |
| `hermes` | Hermes Agent | `~/.hermes/config.yaml` blok `model:` (`provider: custom`) | OpenAI |
| `openclaw` | OpenClaw | `~/.openclaw/openclaw.json` (`models.providers.bangunweb`) | OpenAI |
| `cline` | Cline CLI 3.x | `~/.cline/data/settings/providers.json` | OpenAI |
| `gemini` | Gemini CLI | `~/.gemini/.env` + `~/.gemini/settings.json` | Gemini |
| `terminal` | Skrip / alat lain | `~/.bangunweb/env.sh` + 1 blok di `~/.bashrc`/`~/.zshrc`. Windows: `env.ps1`/`env.cmd` + variabel pengguna permanen (`setx`, dikembalikan oleh `reset`) | OpenAI |

Variabel lingkungan yang dihormati: `CLAUDE_CONFIG_DIR`, `CODEX_HOME`, `XDG_CONFIG_HOME`, `HERMES_HOME`,
`OPENCLAW_CONFIG_PATH`, `OPENCLAW_STATE_DIR`, `CLINE_DIR`, `CLINE_DATA_DIR`. Di Windows Hermes memakai `%LOCALAPPDATA%\hermes`.

Catatan Gemini CLI: saat ditanya *"Do you trust this folder?"* pilih **Trust**; Gemini CLI hanya membaca alamat
router dari `~/.gemini/.env` di folder tepercaya. Untuk skrip: `GEMINI_CLI_TRUST_WORKSPACE=true gemini -p "..."`.

## Contoh

```bash
# VPS / CI tanpa browser
npx bangunweb apply --key bwr_live_xxx --agents claude,opencode --model bw-swift --yes

# Lihat dulu apa yang akan diubah
npx bangunweb apply --agents all --dry-run

# Kirim hasil diagnosa ke CS
npx bangunweb doctor --json > diagnosa.json

# Tanpa npm registry (arsip dari bangunweb.com)
npx https://bangunweb.com/cli.tgz
```

Saldo habis? `npx bangunweb saldo` menampilkan tautan beli token (QRIS) dan klaim token coba.
Matikan baris promo dengan `BANGUNWEB_NO_PROMO=1`.

Data yang disimpan: `~/.bangunweb/config.json` (izin 600) berisi kunci yang dipakai ulang dan daftar berkas
yang diubah (untuk `reset`). Kunci tidak pernah dicetak utuh ke layar. Berkas config yang berupa symlink
(dotfiles) tetap symlink; `reset` mengembalikan isi dan izin asli, dan tidak menyentuh berkas tanpa bagian BangunWeb.

Jaringan: CLI hanya menghubungi `bangunweb.com` dan `router.bangunweb.com`. Setiap permintaan membawa header
`x-bwr-client: bangunweb-cli/<versi> <agen>`. Sesudah uji, CLI melapor hasilnya per agen ke
`bangunweb.com/api/cli/v1/lapor` (nama agen, versi CLI, berhasil/gagal + kode galat; tanpa isi percakapan,
tanpa data mesin) agar kami tahu agen mana yang sering gagal dipasang. Matikan dengan `BANGUNWEB_NO_TELEMETRY=1`
(atau `DO_NOT_TRACK=1`).

---

## English

`npx bangunweb` connects your coding agents to the BangunWeb AI Router (OpenAI-, Anthropic-, Responses- and
Gemini-compatible) in one step: one-click browser login (or paste a `bwr_live_` key), auto-detects installed
agents, previews every change, writes configs safely (merge, original backup, `chmod 600`, never overwrites a
broken file), then sends **one real request per API format** and shows your token balance.

```bash
npx bangunweb                       # interactive wizard
npx bangunweb apply --key bwr_live_xxx --agents claude,codex --yes
npx bangunweb doctor                # network, key, balance, model, per-agent config, plain/stream/tools tests
npx bangunweb model bw-focus        # switch model for every connected agent
npx bangunweb reset                 # restore configs exactly as before
```

Supported agents: Claude Code, Codex CLI, OpenCode, Hermes Agent, OpenClaw, Cline CLI, Gemini CLI, plus a
generic terminal env file. See the table above for the exact files. `--json` is available for `apply`,
`status`, `doctor`, `saldo`, `list`. Languages: Indonesian (default), English, Chinese (`--lang en|zh`).
Requires Node.js 18+. Works on Linux, macOS, Windows and Termux.

Privacy: after the test request the CLI reports one line per agent (agent id, CLI version, ok/failed + error
code; no prompts, no machine data) to `bangunweb.com/api/cli/v1/lapor` so we can see which agents fail to set
up. Opt out with `BANGUNWEB_NO_TELEMETRY=1` or `DO_NOT_TRACK=1`. Promo line off: `BANGUNWEB_NO_PROMO=1`.

Links: [Get a key](https://bangunweb.com/akun/ai?tab=kunci&dari=cli) ·
[Buy tokens](https://bangunweb.com/akun/ai?tab=beli&dari=cli) · [Docs](https://bangunweb.com/cli)

License: MIT
