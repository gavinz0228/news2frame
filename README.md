# News2Frame

News2Frame turns same-day global tech news and open-source AI updates into 1080×1920 vertical explainer videos for Xiaohongshu, Douyin, and YouTube Shorts.

It aggregates 18 public news and open-source AI sources plus the LiveBench LLM leaderboard, uses an LLM to research and write a factual script in English or Chinese, synthesizes per-scene voiceover with Bailian TTS, and builds and renders a HyperFrames project as an MP4 with cover image and publishing copy.

The web interface is bilingual: English by default, with a Chinese toggle.

## Features

- **News aggregation**: 18 public sources — TechCrunch, The Verge, Ars Technica, BBC Technology, WIRED, MIT Technology Review, The Register, 9to5Mac, Tom's Hardware, Hacker News (Algolia), plus Hugging Face Blog, Hugging Face Trending Models (API), The Decoder, MarkTechPost, Simon Willison, Ollama Releases, llama.cpp Releases, and vLLM Releases. Standard feeds keep items from the last 72 hours; Hugging Face Blog uses a 7-day window to include lower-frequency technical posts. Shopping, deal, and review posts are filtered out; duplicates are removed; items are interleaved across sources; results are cached for 5 minutes and can be force-refreshed.
- **Topic filters**: keyword-based, multi-label classification into Open Models, Benchmarks, Local AI, AI, Hardware, Software & Security, Business, and Science. A single item can belong to more than one category. Includes title/summary search and paginated expansion.
- **LiveBench LLM leaderboard**: discovers the latest LiveBench release, loads its `table.csv` and `categories.json`, computes an overall score using the official category weights, and displays the top 15 models with overall and per-category scores (Long Agentic, Reasoning, Coding, Browser, Data Analysis, Research, Design). Supports manual refresh, bilingual headers, 30-minute in-memory caching, disk caching, and stale fallback.
- **Bilingual UI**: top-bar **Chinese / EN** switch; all UI labels, states, logs, errors, dates, and voice names are localized. The choice is stored in local storage. New scripts and voiceover use the current interface language. Chinese mode lists 16 Chinese-capable voices; English mode lists English-only voices first (Emily, Eric, Abby, Andy) plus bilingual voices.
- **Objective script generation**: uses `bl search web --mode mcp` for research and `bl text chat` (default model `qwen3.8-max`) for structured JSON scripts: post title, hook, point/data scenes, ending, caption, hashtags, and publishing tip. Prompts in both languages require an objective, plain, fact-first newsroom style and prohibit internet slang, clickbait, emoji, exclamation stacking, and AI-style filler. A tone checker retries with feedback when violations are detected and falls back to deterministic cleanup.
- **Duration-aware narration**: narration length per scene is calculated from the target duration, scene count, and fixed pauses so the final video stays near the selected 30 / 45 / 60 second target.
- **TTS voiceover**: uses `bl speech synthesize` with Bailian voices (default model `qwen-audio-3.1-tts-flash`). Supports voice previews with per-voice/rate/language caching and 0.8x–1.2x speaking speed.
- **HyperFrames vertical composition**: generates one sub-composition per scene with timing aligned to each TTS clip. Bundled Noto Sans SC fonts, GSAP, 9:16 safe-zone layout, three visual themes (Xiaohongshu, Douyin, YouTube Shorts), balanced Chinese and English line wrapping, adaptive headline sizing, per-scene subtitles, scene counter, progress bar, entrance animations, breathing pulses, and a closing hold. The ending call-to-action adapts per platform: follow/save on Xiaohongshu and Douyin, Subscribe on YouTube Shorts.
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
| Alibaba Cloud Bailian CLI `bl` | Must be installed and authenticated with a Bailian API key (`bl auth status`) |
| HyperFrames CLI `hyperframes` | Verified with `0.9.86`; manages Chrome for rendering |
| `ffmpeg` and `ffprobe` | Used to read audio durations, extract covers, and measure video |

## Quick start

```bash
# No npm install is required (no npm dependencies)
npm start
# Open http://127.0.0.1:8787
```

For automatic restart during development:

```bash
npm run dev
```

The interface opens in English. Use the **Chinese / EN** switch in the top bar to change language; the choice is remembered. News headlines and summaries remain the original English reporting from the source outlets. Scripts and voiceover follow the selected interface language.

## Changing the LLM API key

News2Frame calls the Alibaba Cloud Bailian CLI (`bl`) for every LLM, search, and TTS operation. The API key is managed by `bl`, not stored in this repository.

Credentials are resolved in this order by `bl`:

1. Command-line flags (`--api-key`, `--base-url`)
2. Environment variables (`DASHSCOPE_API_KEY`, `DASHSCOPE_BASE_URL`)
3. The active profile in `~/.bailian/config.json` (by default the `default` profile)

### Get an API key

Create or copy a DashScope API key in the Bailian console:

- China site: https://bailian.console.aliyun.com/
- International site: https://modelstudio.console.alibabacloud.com/

Token Plan subscription keys are also supported; see the Token Plan note below.

### Method 1: Replace the key with the `bl` CLI (recommended)

```bash
# Replace the active API key with a new ordinary or Token Plan API key
bl auth login --api-key <NEW_API_KEY>

# Check the credential status (the key is displayed masked)
bl auth status
```

To log in through the browser console instead (ordinary API keys only):

```bash
# China site (default)
bl auth login --console

# International site
bl auth login --console --console-site international
```

Useful related commands:

```bash
# Remove stored credentials and log in again
bl auth logout

# List profiles and switch the active profile
bl config list
bl config use --name default

# Inspect the active configuration
bl config show --output text
```

`bl config show` may display credential values; do not paste its output publicly.

If a named profile is active, either update that profile with `bl --config <profile> auth login --api-key <NEW_API_KEY>` or switch back with `bl config use --name default` before logging in. The running server invokes `bl` per request, so a new key is used immediately; restarting the server is optional.

### Method 2: Override the key for one shell session

Export the key before starting the server. The environment variable takes precedence over the profile stored in `~/.bailian/config.json`.

```bash
export DASHSCOPE_API_KEY="<NEW_API_KEY>"
npm start
```

The server does not automatically load `.env` files. Export variables in the shell or use a process manager. `.env` is listed in `.gitignore`.

### Method 3: Edit the Bailian config file directly

The CLI stores credentials in `~/.bailian/config.json`. Open that file and update the `api_key` field (keep any other existing fields intact):

```json
{
  "api_key": "sk-your-new-key"
}
```

This file lives outside the repository. Prefer `bl auth login --api-key` when possible; if you edit the file manually, verify the result with `bl auth status`. Never commit API keys or the Bailian config file. This repository contains no credentials.

### Change the endpoint, region, or models

- **Endpoint / region** (for search, chat, and TTS through `bl`):

  ```bash
  bl config set --key base_url --value https://dashscope-intl.aliyuncs.com
  # or for one shell session
  export DASHSCOPE_BASE_URL="https://dashscope-intl.aliyuncs.com"
  ```

  The app's `BL_BASE_URL` variable passes `--base-url` to `bl text chat` only. To switch the endpoint consistently for search and TTS as well, use `bl config set --key base_url` or `DASHSCOPE_BASE_URL`.

- **Text model** (script writing): defaults to the CLI default `qwen3.8-max`.

  ```bash
  BL_TEXT_MODEL=qwen3.8-max npm start
  ```

- **TTS model**: defaults to `qwen-audio-3.1-tts-flash`.

  ```bash
  BL_TTS_MODEL=qwen-audio-3.1-tts-flash npm start
  ```

- **Token Plan keys**: Token Plan does not support `qwen-audio-3.1-tts-flash`. Log in with `bl auth login --api-key <TOKEN_PLAN_KEY>` and set:

  ```bash
  BL_TTS_MODEL=qwen-audio-3.0-tts-plus npm start
  ```

  The voice list is fetched for the same model, so Chinese and English voice availability follows `BL_TTS_MODEL`.

### What uses the API key

| Operation | CLI call | Default model |
| --- | --- | --- |
| Story research | `bl search web --mode mcp` | `qwen3.8-max` (CLI default) |
| Script generation | `bl text chat` via stdin messages | `qwen3.8-max` (CLI default) |
| Voice list, previews, and voiceover | `bl speech synthesize` | `qwen-audio-3.1-tts-flash` |

The server sets `BAILIAN_CALLER_TYPE=script` and `BAILIAN_CALLER_NAME=news2frame` for `bl` calls.

News2Frame is built around the Bailian CLI. To use a different LLM provider or a non-compatible API, replace the wrappers in `server/bl.js` and `server/voice.js`. Setting only a different API key switches credentials inside Bailian, not to another vendor.

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `8787` | HTTP port |
| `HOST` | `127.0.0.1` | Listen address; localhost only by default |
| `BL_BIN` | `bl` | Path to the Bailian CLI |
| `BL_TEXT_MODEL` | CLI default (`qwen3.8-max`) | Text model for script generation |
| `BL_TTS_MODEL` | `qwen-audio-3.1-tts-flash` | TTS and voice-list model |
| `BL_BASE_URL` | CLI config | Base URL passed to `bl text chat` |
| `HYPERFRAMES_BIN` | `hyperframes` | Path to the HyperFrames CLI |
| `FFMPEG_BIN` / `FFPROBE_BIN` | `ffmpeg` / `ffprobe` | Media tool paths |

Bailian CLI also reads `DASHSCOPE_API_KEY` and `DASHSCOPE_BASE_URL` directly from the environment.

Example:

```bash
PORT=8790 BL_TTS_MODEL=qwen-audio-3.0-tts-plus npm start
```

## Project structure

```
.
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
| `GET` | `/api/health` | Health check and active TTS model |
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
- Script facts come from the LLM and retrieved snippets. The LLM can still make mistakes; review facts and wording on the Review the script screen before publishing.
- Generated videos contain TTS voiceover and animated graphics only. No background music is included; add audio tracks in the HyperFrames project if needed.
- Video durations follow actual TTS audio durations and include a lead-in and roughly 2.4 seconds of closing hold. Narration length is constrained for the target duration, but final videos may run a few seconds longer.
- The tone checker blocks a fixed list of clickbait, slang, and AI-style phrases and removes emoji and exclamation marks during fallback cleanup. It is not a general moderation system.
- `hyperframes check` may report `timeline_track_too_dense` for scene files with 4–5 timed elements. This is an advisory lint warning and does not affect rendering.
- LiveBench scores are public benchmark results and are shown for reference only.
- This is a local single-user tool with no authentication. Keep `HOST=127.0.0.1` unless you accept LAN exposure risk.
- Concurrent render requests are queued by HyperFrames' render lock.

## Troubleshooting

- **`bl` not authenticated or auth failure**: run `bl auth status`, then log in with `bl auth login --api-key <key>` or `bl auth login --console`.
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
