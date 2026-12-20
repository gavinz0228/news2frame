# News2Frame

News2Frame turns same-day global tech news and open-source AI updates into 1080×1920 vertical explainer videos for Xiaohongshu, Douyin, and YouTube Shorts.

It aggregates 18 public news and open-source AI sources plus the LiveBench LLM leaderboard, uses a configurable LLM provider to research and write a factual script in English or Chinese, synthesizes per-scene voiceover with Bailian TTS, and builds and renders a HyperFrames project as an MP4 with cover image and publishing copy.

The web interface is bilingual: English by default, with a Chinese toggle.

## Features

- **News aggregation**: 18 public sources — TechCrunch, The Verge, Ars Technica, BBC Technology, WIRED, MIT Technology Review, The Register, 9to5Mac, Tom's Hardware, Hacker News (Algolia), plus Hugging Face Blog, Hugging Face Trending Models (API), The Decoder, MarkTechPost, Simon Willison, Ollama Releases, llama.cpp Releases, and vLLM Releases. Standard feeds keep items from the last 72 hours; Hugging Face Blog uses a 7-day window to include lower-frequency technical posts. Shopping, deal, and review posts are filtered out; duplicates are removed; items are interleaved across sources; results are cached for 5 minutes and can be force-refreshed.
- **Topic filters**: keyword-based, multi-label classification into Open Models, Benchmarks, Local AI, AI, Hardware, Software & Security, Business, and Science. A single item can belong to more than one category. Includes title/summary search and paginated expansion.
- **LiveBench LLM leaderboard**: discovers the latest LiveBench release, loads its `table.csv` and `categories.json`, computes an overall score using the official category weights, and displays the top 15 models with overall and per-category scores (Long Agentic, Reasoning, Coding, Browser, Data Analysis, Research, Design). Supports manual refresh, bilingual headers, 30-minute in-memory caching, disk caching, and stale fallback.
- **Bilingual UI**: top-bar **Chinese / EN** switch; all UI labels, states, logs, errors, dates, and voice names are localized. The choice is stored in local storage. New scripts and voiceover use the current interface language. Chinese mode lists 16 Chinese-capable voices; English mode lists English-only voices first (Emily, Eric, Abby, Andy) plus bilingual voices.
- **Configurable LLM providers**: script writing works with Alibaba Cloud Bailian (default), OpenAI, OpenRouter, DeepSeek, Anthropic Claude, or any custom OpenAI-compatible endpoint (Ollama, vLLM, LM Studio, LiteLLM, proxies, etc.), selected through environment variables or `.env`. For Bailian, `bl search web --mode mcp` supplies research; for other providers, research is skipped by default or can still use Bailian web search with `WEB_SEARCH_PROVIDER=bailian`.
- **Objective script generation**: structured JSON scripts with post title, opening, point/data scenes, ending, caption, hashtags, and publishing tip. Prompts in both languages require an objective, plain, fact-first newsroom style and prohibit internet slang, clickbait, emoji, exclamation stacking, and AI-style filler. A tone checker retries with feedback when violations are detected and falls back to deterministic cleanup.
- **Duration-aware narration**: narration length per scene is calculated from the target duration, scene count, and fixed pauses so the final video stays near the selected 30 / 45 / 60 second target.
- **TTS voiceover**: uses `bl speech synthesize` with Bailian voices (default model `qwen-audio-3.1-tts-flash`). Supports voice previews with per-voice/rate/language caching and 0.8x–1.2x speaking speed.
- **HyperFrames vertical composition**: generates one sub-composition per scene with timing aligned to each TTS clip. The layout uses an 856 px content column, large adaptive typography, vertically balanced main content blocks, subtitles anchored near 80% height, and a progress bar below them so the frame is filled while leaving room for platform controls. Bundled Noto Sans SC fonts and GSAP, three visual themes (Xiaohongshu, Douyin, YouTube Shorts), mixed Chinese/English line wrapping that keeps Latin words intact, per-scene subtitles, scene counter, entrance animations, breathing pulses, and a closing hold. The ending call-to-action adapts per platform: follow/save on Xiaohongshu and Douyin, Subscribe on YouTube Shorts.
- **Publishing output**: renders H.264 + AAC MP4 at 1080×1920 / 30 fps, extracts a JPG cover, keeps the editable HyperFrames project, supports one-click copy of title + caption + hashtags, lists research sources, and shows recent renders.

## Pipeline

1. Fetch and classify news items and the LiveBench leaderboard.
2. Select a news item, platform, duration, voice, speed, and optional extra instructions.
3. Research the story and generate a script; run tone validation and retry if needed.
4. Review and edit the script.
5. Synthesize per-scene voiceover and measure actual audio durations.
6. Build the HyperFrames project with scene timing and audio alignment.
7. Render the MP4, extract the cover, save metadata, and show the result.

## Requirements

| Requirement | Notes |
| --- | --- |
| Node.js >= 22 | Server uses built-in `fetch`, `http`, and `child_process`; no npm runtime dependencies |
| An LLM provider and API key | Alibaba Cloud Bailian is the default; OpenAI, OpenRouter, DeepSeek, Anthropic Claude, and custom OpenAI-compatible endpoints are also supported |
| Alibaba Cloud Bailian CLI `bl` | Required for TTS (voice list, previews, voiceover). Also required for LLM and web research when using the default Bailian provider, and for Bailian web search with other providers |
| HyperFrames CLI `hyperframes` | Verified with `0.9.86`; manages Chrome for rendering |
| `ffmpeg` and `ffprobe` | Used to read audio durations, extract covers, and measure video |

## Quick start

```bash
# Optional: configure an LLM provider and API key (see below)
cp .env.example .env

# No npm install is required (no npm dependencies)
npm start
# Open http://127.0.0.1:8787
```

`npm start` and `npm run dev` run Node with `--env-file-if-exists=.env`, so a local `.env` file is loaded automatically when present. `.env` is ignored by git.

The interface opens in English. Use the **Chinese / EN** switch in the top bar to change language; the choice is remembered. News headlines and summaries remain the original English reporting from the source outlets. Scripts and voiceover follow the selected interface language.

## LLM providers and API keys

News2Frame is not tied to Bailian for script writing. The active LLM provider is selected with `LLM_PROVIDER`; keys and models are read from environment variables or `.env`. TTS voice synthesis currently still uses the Bailian CLI (see the TTS note below).

### Provider overview

| Provider | `LLM_PROVIDER` | API key variable | Model variable (example default) | Base URL variable / default |
| --- | --- | --- | --- | --- |
| Alibaba Cloud Bailian (default) | `bailian` | `bl auth login` (see below) | `BL_TEXT_MODEL` or `LLM_MODEL` (`qwen3.8-max` via CLI default) | `BL_BASE_URL` / `bl` config |
| OpenAI | `openai` | `OPENAI_API_KEY` | `OPENAI_MODEL` (`gpt-4o-mini`) | `OPENAI_BASE_URL` / `https://api.openai.com/v1` |
| OpenRouter | `openrouter` | `OPENROUTER_API_KEY` | `OPENROUTER_MODEL` (`openai/gpt-4o-mini`) | `OPENROUTER_BASE_URL` / `https://openrouter.ai/api/v1` |
| DeepSeek | `deepseek` | `DEEPSEEK_API_KEY` | `DEEPSEEK_MODEL` (`deepseek-chat`) | `DEEPSEEK_BASE_URL` / `https://api.deepseek.com` |
| Anthropic Claude | `anthropic` | `ANTHROPIC_API_KEY` | `ANTHROPIC_MODEL` (`claude-sonnet-4-5`) | `ANTHROPIC_BASE_URL` / `https://api.anthropic.com/v1` |
| Custom OpenAI-compatible API | `custom` | `LLM_API_KEY` | `LLM_MODEL` (required) | `LLM_BASE_URL` (required, e.g. `http://127.0.0.1:11434/v1`) |

- `LLM_MODEL` overrides the model for any provider.
- Aliases: `claude` → `anthropic`, `dashscope` / `aliyun` / `alibaba` → `bailian`, `openai-compatible` → `custom`.
- Model defaults are examples; set the model variable to a current model ID supported by your account.
- `GET /api/health` returns the active `llm.provider`, `llm.model`, `llm.research`, and configuration errors without exposing keys.
- Verify provider setup with `curl http://127.0.0.1:8787/api/health`.

### OpenAI

```env
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
# OPENAI_BASE_URL=https://api.openai.com/v1
```

### OpenRouter

```env
LLM_PROVIDER=openrouter
OPENROUTER_API_KEY=sk-or-...
OPENROUTER_MODEL=openai/gpt-4o-mini
# OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
# Optional request headers:
# OPENROUTER_SITE_URL=http://localhost:8787
# OPENROUTER_TITLE=News2Frame
```

### DeepSeek

```env
LLM_PROVIDER=deepseek
DEEPSEEK_API_KEY=sk-...
DEEPSEEK_MODEL=deepseek-chat
# DEEPSEEK_BASE_URL=https://api.deepseek.com
```

### Anthropic Claude

```env
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-4-5
# ANTHROPIC_BASE_URL=https://api.anthropic.com/v1
# ANTHROPIC_VERSION=2023-06-01
```

### Custom OpenAI-compatible endpoint

Use this for Ollama, vLLM, LM Studio, LiteLLM, a company proxy, or any service that implements `POST <base>/chat/completions` with Bearer authentication.

```env
LLM_PROVIDER=custom
LLM_BASE_URL=http://127.0.0.1:11434/v1
LLM_API_KEY=local-key
LLM_MODEL=qwen3:8b
```

The app sends requests to `<LLM_BASE_URL>/chat/completions`. If `LLM_BASE_URL` already ends with `/chat/completions`, it is used as-is. `LLM_MODEL` is required for the custom provider.

### Web research (`WEB_SEARCH_PROVIDER`)

| Value | Behavior |
| --- | --- |
| `bailian` | Uses `bl search web --mode mcp` to retrieve research notes (requires the Bailian CLI and credentials) |
| `none` | Skips web research; the script is written from the news headline and summary |
| unset | Defaults to `bailian` when `LLM_PROVIDER=bailian`, otherwise `none` |

When research is skipped, generation still works and `meta.researchMode` is `none`. Other search providers are not built in.

### TTS note

Voice listing, previews, and voiceover always call Alibaba Cloud Bailian (`bl speech synthesize`), even when `LLM_PROVIDER` is set to OpenAI, OpenRouter, DeepSeek, Anthropic, or custom. TTS therefore still requires the `bl` CLI and a valid Bailian credential.

- Default TTS model: `qwen-audio-3.1-tts-flash`
- Token Plan keys do not support `qwen-audio-3.1-tts-flash`: log in with `bl auth login --api-key <TOKEN_PLAN_KEY>` and set `BL_TTS_MODEL=qwen-audio-3.0-tts-plus`.
- The voice list is fetched for the same model, so Chinese and English voice availability follows `BL_TTS_MODEL`.

### Changing the Bailian API key (default provider)

The default Bailian provider uses the `bl` CLI for chat, web research, and TTS. The key is managed by `bl`, not stored in this repository.

Credentials are resolved in this order by `bl`:

1. Command-line flags (`--api-key`, `--base-url`)
2. Environment variables (`DASHSCOPE_API_KEY`, `DASHSCOPE_BASE_URL`)
3. The active profile in `~/.bailian/config.json` (by default the `default` profile)

Get a DashScope API key from the Bailian console:

- China site: https://bailian.console.aliyun.com/
- International site: https://modelstudio.console.alibabacloud.com/

Replace the key with the CLI (recommended):

```bash
# Replace the active API key with a new ordinary or Token Plan API key
bl auth login --api-key <NEW_API_KEY>

# Check the credential status (masked)
bl auth status
```

Log in through the browser console instead (ordinary API keys only):

```bash
bl auth login --console                              # China site (default)
bl auth login --console --console-site international # International site
```

Related commands:

```bash
bl auth logout                  # Clear stored credentials
bl config list                  # List profiles
bl config use --name default    # Switch the active profile
bl config show --output text    # Inspect configuration (may show credentials)
```

If a named profile is active, update it with `bl --config <profile> auth login --api-key <NEW_API_KEY>` or switch back with `bl config use --name default` before logging in. The server invokes `bl` per request, so a new key takes effect immediately.

Override the key for one shell session or in `.env` (the environment takes precedence over `~/.bailian/config.json`):

```env
DASHSCOPE_API_KEY=sk-your-new-key
```

Or edit the `api_key` field directly in `~/.bailian/config.json` (keep other fields intact), then verify with `bl auth status`:

```json
{
  "api_key": "sk-your-new-key"
}
```

The config file lives outside the repository. Never commit API keys, `.env`, or the Bailian config file. This repository contains no credentials.

Change the Bailian endpoint or models:

```bash
# Endpoint / region (applies to search, chat, and TTS via bl)
bl config set --key base_url --value https://dashscope-intl.aliyuncs.com
# or for one shell session / .env
DASHSCOPE_BASE_URL=https://dashscope-intl.aliyuncs.com

# Text model
BL_TEXT_MODEL=qwen3.8-max npm start
# or override for any provider
LLM_MODEL=qwen3.8-max npm start
```

`BL_BASE_URL` is passed as `--base-url` to `bl text chat` only. To switch the endpoint consistently for search and TTS, use `bl config set --key base_url` or `DASHSCOPE_BASE_URL`.

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `8787` | HTTP port |
| `HOST` | `127.0.0.1` | Listen address; localhost only by default |
| `LLM_PROVIDER` | `bailian` | Script-writing provider: `bailian`, `openai`, `openrouter`, `deepseek`, `anthropic`, or `custom` |
| `LLM_MODEL` | provider default | Model override for the active provider |
| `WEB_SEARCH_PROVIDER` | `bailian` for Bailian, else `none` | `bailian` or `none` |
| `OPENAI_API_KEY` / `OPENAI_MODEL` / `OPENAI_BASE_URL` | — / `gpt-4o-mini` / `https://api.openai.com/v1` | OpenAI provider |
| `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` / `OPENROUTER_BASE_URL` | — / `openai/gpt-4o-mini` / `https://openrouter.ai/api/v1` | OpenRouter provider |
| `OPENROUTER_SITE_URL` / `OPENROUTER_TITLE` | `http://localhost:8787` / `News2Frame` | Optional OpenRouter request headers |
| `DEEPSEEK_API_KEY` / `DEEPSEEK_MODEL` / `DEEPSEEK_BASE_URL` | — / `deepseek-chat` / `https://api.deepseek.com` | DeepSeek provider |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` / `ANTHROPIC_BASE_URL` | — / `claude-sonnet-4-5` / `https://api.anthropic.com/v1` | Anthropic Claude provider |
| `ANTHROPIC_VERSION` | `2023-06-01` | Anthropic API version header |
| `LLM_API_KEY` / `LLM_BASE_URL` / `LLM_MODEL` | — | Custom OpenAI-compatible provider (`LLM_MODEL` is shared across providers) |
| `BL_BIN` | `bl` | Path to the Bailian CLI |
| `BL_TEXT_MODEL` | CLI default (`qwen3.8-max`) | Text model for the Bailian provider (override with `LLM_MODEL`) |
| `BL_TTS_MODEL` | `qwen-audio-3.1-tts-flash` | TTS and voice-list model (Token Plan: `qwen-audio-3.0-tts-plus`) |
| `BL_BASE_URL` | CLI config | Base URL passed to `bl text chat` |
| `HYPERFRAMES_BIN` | `hyperframes` | Path to the HyperFrames CLI |
| `FFMPEG_BIN` / `FFPROBE_BIN` | `ffmpeg` / `ffprobe` | Media tool paths |

The Bailian CLI also reads `DASHSCOPE_API_KEY` and `DASHSCOPE_BASE_URL` from the environment.

Example:

```bash
PORT=8790 BL_TTS_MODEL=qwen-audio-3.0-tts-plus npm start
```

## Project structure

```
.
├── .env.example            # Provider and API key examples
├── LICENSE
├── package.json
├── README.md
├── public/                 # Single-page frontend (vanilla HTML/CSS/ESM, bilingual)
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── server/
│   ├── index.js            # HTTP server, static files and Range requests, API routes
│   ├── proc.js             # Child process helper (stdin, timeouts, output capture)
│   ├── llm.js              # LLM provider layer: Bailian, OpenAI-compatible, Anthropic
│   ├── bl.js               # Bailian CLI wrapper: chat, web search, JSON parsing
│   ├── news.js             # 18 sources, RSS/Atom/JSON parsing, multi-label categorization, cache
│   ├── leaderboard.js      # LiveBench release discovery, CSV/weights parsing, scoring, cache
│   ├── script.js           # Bilingual prompts, tone checks, JSON validation and cleanup
│   ├── voice.js            # Voice catalog, TTS synthesis, preview cache, audio probing
│   ├── hyperframes.js      # HyperFrames project generator (scenes, timing, wrapping, motion)
│   ├── render.js           # Job pipeline: TTS -> composition -> render -> cover -> metadata
│   └── vendor/             # Local GSAP and Noto Sans SC font subsets
├── output/                 # Generated results (gitignored)
└── data/                   # Voice, leaderboard, and preview caches (gitignored)
```

## Generated output

Each render is saved under `output/<jobId>/`:

```
output/<jobId>/
├── video.mp4               # 1080×1920, 30 fps, H.264 + AAC
├── cover.jpg               # Cover extracted from the opening scene
├── meta.json               # Language, news item, script, voice, timeline, research sources
└── project/
    ├── index.html          # Root composition: scene hosts and audio clips
    ├── compositions/       # One sub-composition per scene (scene-*.html)
    ├── assets/audio/       # Per-scene TTS voiceover MP3 files
    ├── assets/fonts/       # Noto Sans SC (weights 400, 700, 900)
    ├── assets/vendor/      # gsap.min.js
    ├── hyperframes.json
    └── package.json
```

Continue editing the video:

```bash
cd output/<jobId>/project
npm run dev        # Open the HyperFrames preview
npm run check      # Structure, layout, contrast checks
npm run render     # Re-render
```

## HTTP API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check, active TTS model, and configured LLM provider/model/research mode |
| `GET` | `/api/news?refresh=1` | News list; each item has `category` and multi-label `categories`; `refresh=1` bypasses cache |
| `GET` | `/api/leaderboard?refresh=1` | LiveBench leaderboard (top 15 models with category scores); `refresh=1` bypasses cache |
| `GET` | `/api/voices?refresh=1` | Bailian voice catalog with `chinese` / `english` flags (7-day cache) |
| `GET` | `/api/voice-preview?voice=…&rate=…&lang=zh\|en` | Generate or return a cached voice preview MP3 |
| `POST` | `/api/script` | Generate a script; body `{ news, platform, targetDuration, extra, language }` |
| `POST` | `/api/render` | Create a render job; body `{ news, platform, voice, rate, script, research, language }` |
| `GET` | `/api/jobs/:id` | Job status, progress, logs, and result |
| `GET` | `/api/jobs` | Most recent 12 finished renders |

- `platform`: `xiaohongshu`, `douyin`, or `youtube` (YouTube Shorts; red/black/white theme with a Subscribe ending prompt).
- `language`: `zh` or `en`.
- `targetDuration`: `30`, `45`, or `60` seconds.
- `/output/<jobId>/video.mp4` and `cover.jpg` support HTTP Range requests; `?download=1` returns attachment headers.
- Job logs and errors use the language selected when the job was created.

## Notes and limitations

- News feeds and LiveBench data are public endpoints and may change or become unavailable. A failed source is skipped; if all sources fail and a cache exists, cached data is returned with a warning. The Verge and GitHub Releases use Atom; Hacker News uses the Algolia API; Hugging Face Trending uses the Hugging Face API; LiveBench release discovery reads the LiveBench front-end script and falls back to known releases or cached data.
- Headlines and summaries stay in their original English. Chinese scripts are written by the LLM after reading the English reporting; the list itself is not machine-translated.
- TTS always requires the Bailian CLI (`bl speech synthesize`) and a valid Bailian credential, regardless of `LLM_PROVIDER`. With a non-Bailian LLM provider and no Bailian CLI, script generation works but voiceover is unavailable.
- Script facts come from the LLM and retrieved snippets. The LLM can still make mistakes; review facts and wording on the Review the script screen before publishing.
- Generated videos contain TTS voiceover and animated graphics only. No background music is included; add audio tracks in the HyperFrames project if needed.
- Video durations follow actual TTS audio durations and include a lead-in and roughly 2.4 seconds of closing hold. Narration length is constrained for the target duration, but final videos may run a few seconds longer.
- The tone checker blocks a fixed list of clickbait, slang, and AI-style phrases and removes emoji and exclamation marks during fallback cleanup. It is not a general moderation system.
- `hyperframes check` may report `timeline_track_too_dense` for scene files with 4–5 timed elements. This is an advisory lint warning and does not affect rendering. Scene text blocks are marked `data-layout-allow-safe-zone` because the composition intentionally uses a wider vertical frame than TikTok's conservative title-safe band; the layout keeps its own margins for platform controls.
- LiveBench scores are public benchmark results and are shown for reference only.
- This is a local single-user tool with no authentication. Keep `HOST=127.0.0.1` unless you accept LAN exposure risk.
- Concurrent render requests are queued by HyperFrames' render lock.

## Troubleshooting

- **`bl` not authenticated or auth failure**: run `bl auth status`, then log in with `bl auth login --api-key <key>` or `bl auth login --console`. This is required for TTS in all modes and for script generation/research when using the Bailian provider.
- **LLM provider error (`LLM_PROVIDER`, missing key, HTTP 401/404, empty response)**: check `GET /api/health` for `llm.error`; confirm the matching API key and model variables in `.env`, and for `custom` confirm the endpoint exposes `POST /chat/completions` and that `LLM_MODEL` is set.
- **TTS model not supported**: confirm `BL_TTS_MODEL` matches your account type. Ordinary API keys default to `qwen-audio-3.1-tts-flash`; Token Plan uses `qwen-audio-3.0-tts-plus`.
- **No suitable voice in English mode**: English mode shows only voices marked as supporting English (Emily, Eric, Abby, Andy, and bilingual voices). Switch to Chinese for the full Chinese voice list.
- **Port in use**: start with `PORT=8790 npm start`.
- **Render failure**: inspect the job log on the page, then run `hyperframes check` and `hyperframes render` manually inside `output/<jobId>/project`.
- **Script cleared after changing platform or duration**: tone and narration length depend on platform and duration; generate the script again after changing them.

## License

MIT License. See [LICENSE](./LICENSE).

Third-party assets and data:

- Noto Sans SC font subsets in `server/vendor/fonts/` are distributed under the SIL Open Font License 1.1.
- GSAP in `server/vendor/gsap.min.js` is distributed under the GSAP standard license; see https://gsap.com/standard-license/.
- News headlines, article excerpts, and LiveBench scores belong to their respective owners and are fetched at runtime; they are not bundled in this repository.
