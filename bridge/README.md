# Tideboard personal CLI bridge

自架版只供本人使用。手機經 HTTPS 將所選市場嘅公開快照交畀你自己嘅 Claude Code 或 Codex CLI，攞返文字分析。AI 供應商會收到快照，亦可能收費。分析期間唔會上網查證消息、接駁錢包或落單。請勿將連線密碼、API 金鑰或登入檔寄畀其他人。

This optional Linux service runs one private analysis at a time. The phone sends an app-generated snapshot to **your** machine. The selected CLI sends it to its AI provider. Provider data policies, usage limits and charges apply. Keep the service and login for your own use. Treat every answer as unverified text.

## Install

Use Node.js 22 or newer and at least one official CLI. No npm packages are needed. Install the CLI executables and runtime in trusted, administrator-owned paths under `/usr/local/bin`, `/usr/bin` or `/bin`. Keep this release's `bridge/` and `app/src/main/assets/analyst.js` together. The bridge validates the exact localized template from the app.

Run as a dedicated non-root account on an isolated Linux host or container without personal projects, wallets, cloud credentials, managed plugins or hooks. Use a private home directory outside the checkout. The bridge refuses to run as root. From the release root run this once.

```sh
node bridge/server.js init
```

This creates `~/.tideboard/token` with mode 0600 under a 0700 directory. It contains 32 random bytes encoded as 43 base64url characters plus a newline. The command never prints or replaces the secret. Use a private local file viewer to transfer the token into the Android app's bridge token field. Never paste it into chat, a URL or command history. To rotate, stop the service, securely remove only the old token file, rerun init, then update the phone.

### Provider credentials

Provision only the required credentials through a service secret manager or protected environment file outside the checkout.

- **Claude Code** uses `ANTHROPIC_API_KEY`. The [bare CLI mode](https://code.claude.com/docs/en/cli-reference) skips normal account discovery. Personal Claude desktop or browser sessions are not reused.
- **Codex** uses `CODEX_API_KEY`, falling back to `OPENAI_API_KEY`. The child receives only `CODEX_API_KEY`. See [Codex non-interactive mode](https://developers.openai.com/codex/noninteractive/).
- **Optional dedicated Codex sign-in** is for your own account where supported. Leave both OpenAI key variables unset. Under the dedicated service account, run the commands below and complete the provider's official device sign-in yourself. Set `TIDEBOARD_CODEX_LOGIN=1` in the service environment. This mode persists authentication and may leave CLI state in the dedicated directory. The bridge checks file metadata only. Never copy credentials from an existing personal profile. Device sign-in was not exercised in the offline tests.

```sh
umask 077
mkdir -p "$HOME/.tideboard/codex"
CODEX_HOME="$HOME/.tideboard/codex" codex -c 'cli_auth_credentials_store="file"' login --device-auth
```

### Start privately

```sh
node bridge/server.js serve
```

The only listener is `127.0.0.1:8787`. Keep port 8787 closed externally. Use a dedicated service manager for isolation. For example, the following systemd section assumes a locked-down `tideboard` account with home `/var/lib/tideboard`, initialized as above, a read-only copy of the release in `/opt/tideboard`, and a root-only environment file. Prefer a separate host for this service. Avoid hosting other secrets or workspaces on it.

```ini
[Service]
User=tideboard
Group=tideboard
WorkingDirectory=/opt/tideboard
Environment=HOME=/var/lib/tideboard
EnvironmentFile=/etc/tideboard.env
ExecStart=/usr/bin/node /opt/tideboard/bridge/server.js serve
UMask=0077
NoNewPrivileges=yes
ProtectHome=yes
ProtectSystem=strict
PrivateTmp=yes
PrivateDevices=yes
ProtectProc=invisible
ReadWritePaths=-/var/lib/tideboard/.tideboard/codex
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictSUIDSGID=yes
KillMode=control-group
```

### HTTPS with Caddy

Use a hostname you control with valid TLS, preferably restricted to your private network. Replace the example hostname. Keep request bodies and authorization headers out of access logs.

```caddyfile
analysis.example.org {
    @analysis {
        method POST
        path /v1/analyze
    }
    handle @analysis {
        request_body {
            max_size 81920
        }
        reverse_proxy 127.0.0.1:8787 {
            transport http {
                response_header_timeout 150s
            }
        }
    }
    handle {
        respond 404
    }
}
```

The complete endpoint is `https://analysis.example.org/v1/analyze`. A phone cannot reach the service via the phone's own loopback address.

## Protocol and limits

Send `POST /v1/analyze` with `Content-Type: application/json`, `Authorization: Bearer <bridge-token>` and exactly two JSON properties. The `engine` field must be `claude` or `codex`. The `prompt` field must contain the app's complete generated prompt, including the official Polymarket event URL and matching outcome token. The service returns `{"text":"…"}`. No URL, executable, model, shell option or file path is accepted as a request parameter.

- 80 KiB request body, 12,000 UTF-16 units per prompt, one active CLI process and 140 seconds per run. A disconnect or timeout kills the process group.
- Shared rolling limits of 90 HTTP attempts per minute, six analyses per minute and 60 per hour. Counts reset on restart. Set provider spending caps separately.
- Maximum 64 KiB stdout, 128 KiB discarded stderr and 12,000 UTF-16 units per response text. Errors are generic. An HTTP 401 means invalid authentication, 400 means incompatible input, 429 means busy or throttled, 502 indicates an unavailable CLI, and 504 indicates a timeout.
- The server never logs the prompt, response, key or token. Each CLI receives the prompt via stdin, an empty temporary working directory, isolated home and a minimal environment. It receives only the relevant provider credential. Temporary state is removed after the run. CLI and provider retention policies apply separately.

## Verification and limits of the isolation

[Claude's CLI](https://code.claude.com/docs/en/cli-reference) runs in print mode with an empty built-in tool list and strict MCP configuration. [Codex exec](https://developers.openai.com/codex/cli/reference/) uses read-only, ephemeral execution, ignores user configuration and rules, and disables shell, browser, search, plugins and other agent features. Neither engine should browse or execute tools. Verify any external information yourself. The template and data shape checks cannot establish that market data is genuine. A bearer token holder could submit fabricated data and spend your quota.

CLI switches are version-specific and cannot enforce OS-level filesystem boundaries. Maintain process isolation independently. The tested builds were Claude Code 2.1.351 and Codex CLI 0.167.0 using their default model selection against synthetic local endpoints. Different releases, managed policies or model catalogs can change available tools. Recheck after upgrades. Do not weaken the switches to accommodate an incompatible CLI.

Run the offline unit and HTTP tests from the repository root.

```sh
node --test bridge/bridge.test.js
```

Optional Linux smoke test with `/usr/bin/bwrap`, unprivileged namespaces and both **native** executables. Supply the native Codex binary inside the platform package if the normal launcher is an npm script.

```sh
node bridge/smoke.js /path/to/native/claude /path/to/native/codex
```

The smoke test mounts only system libraries, the executables and two test scripts in a fresh namespace with isolated loopback and no external network. It uses fake credentials and synthetic streaming responses. It checks CLI startup, stdin, absence of advertised tools and final text. No real provider, provider login, paid query, public deployment or trade is involved.
