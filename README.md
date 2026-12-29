# Cinnamon Notes — AI-Powered Notes & Tasks

Cinnamon Notes is a warm, Cinnamon-themed minimalist notes and task manager with AI-assisted writing and task planning. It works with OpenAI-compatible APIs and with the native Anthropic and Google Gemini APIs.

## No API key is included

This repository never contains an API key. The launcher asks for a key on first run, masks the input, saves it only to a local `.env` file, and restricts that file to the current user. All `.env*` variants are excluded from Git except the key-free `.env.example` template.

## Features

- **Bring your own API key** — configure any OpenAI-compatible, Anthropic, or Google Gemini API key directly in **Settings** (both Web and Desktop) with one-click provider presets and automatic key-prefix detection, or via `.env`
- Real-time AI note furnishing with undo/restore support
- Streaming note transformations: summaries, action items, revision notes, and more
- Natural-language task creation, breakdowns, updates, and weekly planning
- Local SQLite persistence for notes, folders, tags, tasks, subtasks, and preferences
- Global search, keyboard shortcuts, reminders, and light/dark/system themes
- React + Vite frontend, Express + TypeScript backend, and Electron desktop app

## Download (Windows Desktop Installer)

Pre-built Windows installers are available on the [GitHub Releases](https://github.com/nakuldm/cinnamon-notes/releases) page. Open **Settings** after launching to paste your API key and choose any provider preset.

## Requirements

- Node.js 20.19 or newer on Node.js 20, 22, 23, 24, or 25 (Node.js 20.19 and supported LTS releases are recommended)
- npm 9 or newer
- Access to one of the supported AI APIs

## Supported AI APIs

| Provider kind | API format | Default base URL | Default model |
| --- | --- | --- | --- |
| `openai-compatible` | OpenAI Chat Completions-compatible API | `https://api.openai.com/v1` | `gpt-4o-mini` |
| `anthropic` | Native Anthropic Messages API | `https://api.anthropic.com/v1` | `claude-haiku-5-5` |
| `gemini` | Native Google Gemini `generateContent` API | `https://generativelanguage.googleapis.com/v1beta` | `gemini-3.8-flash` |

The OpenAI-compatible option supports OpenAI, OpenRouter, Groq, DeepSeek, Mistral, Together, xAI, Ollama, LM Studio, local inference servers, and any other service implementing the Chat Completions API with bearer authentication. Known OpenAI reasoning-model IDs automatically use `max_completion_tokens` without a `temperature` parameter; if a compatible service explicitly rejects a request field, Cinnamon Notes makes one conservative compatibility retry.

### In-App Configuration (Web & Desktop)

You can switch providers or paste any API key at any time from **Settings → AI Connection** without restarting the server. One-click presets are built in for **OpenAI**, **Anthropic**, **Google Gemini**, **OpenRouter**, **Groq**, **DeepSeek**, **Mistral**, **xAI**, **Ollama Local**, and **FreeLLMAPI Local**, and pasting a key automatically detects common provider prefixes. Your configuration is stored locally in `ai-config.json` (gitignored, user-only permissions).

Cinnamon Notes uses port `3002` for its own API so it does not conflict with common local inference servers.

## Quick start

### Windows

Double-click:

```text
start-cinnamon-notes.bat
```

On the first launch, the script asks for:

1. The AI provider
2. Your API key
3. The API base URL
4. The model name

### macOS / Linux

```bash
bash start-cinnamon-notes.sh
```

The same first-run prompts are shown, and terminal key input is hidden.

The setup writes the canonical `AI_*` variables to `.env`. If your key contains characters that `.env` cannot represent losslessly, it is stored as UTF-8 base64 in `AI_API_KEY_BASE64` instead.

## Manual start

The launchers are recommended because they mask key input and restrict the local `.env` permissions. If you configure the file manually, protect it before adding a key.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
$currentUser = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
icacls .env /reset
icacls .env /inheritance:r
icacls .env /grant:r "${currentUser}:(F)"
# Edit .env, then run:
npm run install:all
npm run dev
```

macOS / Linux:

```bash
umask 077
cp .env.example .env
chmod 600 .env
# Edit .env, then run:
npm run install:all
npm run dev
```

Open:

- Frontend: `http://localhost:5173`
- Backend API: `http://127.0.0.1:3002`

## Configuration

Cinnamon Notes uses these canonical variables:

| Variable | Purpose | Default |
| --- | --- | --- |
| `AI_PROVIDER` | `openai-compatible`, `anthropic`, or `gemini` | Inferred from aliases, otherwise `openai-compatible` |
| `AI_API_KEY` | API key for the selected provider | Required |
| `AI_API_KEY_BASE64` | Lossless UTF-8 base64 fallback for an unusual API key | Not set |
| `AI_BASE_URL` | API base URL (no embedded credentials, query parameters, or fragments; HTTPS is required for non-loopback hosts) | Provider-specific |
| `AI_MODEL` | Model or provider routing name | Provider-specific |
| `PORT` | Cinnamon Notes backend port | `3002` |
| `DATABASE_PATH` | SQLite database path | `./data/cinnamon-notes.db` |

`AI_API_KEY_BASE64` takes precedence over `AI_API_KEY` whenever the variable is present. The encoded form preserves the key's characters, including whitespace; the server ignores surrounding whitespace when using the credential. An empty decoded value is treated as an unconfigured key rather than silently falling back to another credential. Do not set both unless you intend the encoded value to win.

### Provider aliases

The server also accepts common provider-specific environment variables:

| Provider | Key aliases | Base URL aliases | Model aliases |
| --- | --- | --- | --- |
| OpenAI-compatible | `OPENAI_API_KEY` | `OPENAI_BASE_URL` | `OPENAI_MODEL` |
| OpenRouter | `OPENROUTER_API_KEY` | `OPENROUTER_BASE_URL` | `OPENROUTER_MODEL` |
| Groq | `GROQ_API_KEY` | `GROQ_BASE_URL` | `GROQ_MODEL` |
| DeepSeek | `DEEPSEEK_API_KEY` | `DEEPSEEK_BASE_URL` | `DEEPSEEK_MODEL` |
| Together | `TOGETHER_API_KEY` | `TOGETHER_BASE_URL` | `TOGETHER_MODEL` |
| Mistral | `MISTRAL_API_KEY` | `MISTRAL_BASE_URL` | `MISTRAL_MODEL` |
| xAI | `XAI_API_KEY` | `XAI_BASE_URL` | `XAI_MODEL` |
| Anthropic | `ANTHROPIC_API_KEY` | `ANTHROPIC_BASE_URL` | `ANTHROPIC_MODEL` |
| Gemini | `GEMINI_API_KEY`, `GOOGLE_API_KEY` | `GEMINI_BASE_URL`, `GOOGLE_GENERATIVE_AI_BASE_URL` | `GEMINI_MODEL`, `GOOGLE_GENERATIVE_AI_MODEL` |

Canonical `AI_*` values take precedence within the selected provider. When `AI_PROVIDER` is not set, Cinnamon Notes infers the provider from the aliases in this order: Anthropic, Gemini, OpenAI-compatible, then legacy FreeLLMAPI.

### Legacy FreeLLMAPI compatibility

Existing FreeLLMAPI configurations continue to work through a dedicated legacy profile:

- `FREELLMAPI_API_KEY`
- `FREELLMAPI_UNIVERSAL_KEY`
- `FREELLMAPI_BASE_URL`
- `FREELLMAPI_MODEL`

When only legacy aliases are present, Cinnamon Notes uses the OpenAI-compatible adapter with the legacy defaults `http://127.0.0.1:31415/v1` and `auto:fast`. This prevents a legacy key from being sent to the public OpenAI endpoint. If both standard OpenAI-compatible and legacy profiles are present, the standard OpenAI-compatible aliases take precedence as one complete profile. Legacy and canonical `AI_*` profiles cannot be mixed: the server and setup scripts fail closed so a key cannot be sent to the wrong endpoint.

To replace a key after the first run, delete `.env` and launch Cinnamon Notes again.

## Verification

```bash
npm run typecheck
npm test
npm run build
```

## Security notes

- All `.env*` variants and local database files are gitignored; only `.env.example` is tracked.
- The launcher never prints the API key or writes it to application logs.
- The generated `.env` is local plaintext so the server can read it, but its permissions are restricted to the current user.
- API endpoints containing embedded credentials, query parameters, or fragments are rejected before the server starts.
- Plain HTTP is accepted only for loopback hosts; remote endpoints must use HTTPS so the API key is not sent unencrypted.
- Provider redirects are rejected so credentials cannot be forwarded to another host.
- The backend binds only to `127.0.0.1`, and cross-origin browser access is disabled; the development frontend uses Vite's same-origin API proxy.
- Do not commit an environment file, a database file, or a screenshot containing a key.

## Troubleshooting

### “API key not configured”

Restart Cinnamon Notes after creating or changing `.env`. If needed, delete `.env` and run the launcher again so it prompts for the key.

### Could not verify the AI endpoint

Confirm that the selected provider, base URL, and model are valid for your account. Remote endpoints must use HTTPS. The Test Connection button in Settings reports the provider-specific error without exposing the key.

### Port already in use

Stop the process using port `3002` or `5173`, or change `PORT` in `.env`. The Vite development server reads the root `.env` automatically and proxies API requests to the configured backend port, so no proxy edit is needed. Vite uses strict port `5173` and will fail instead of silently choosing another port.

## License

MIT
