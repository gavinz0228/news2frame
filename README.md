# News2Frame

![News2Frame demo — pick a story, write the script, render a vertical video](docs/demo.gif)

News2Frame is a local web app that turns same-day global tech reporting into 1080×1920 vertical explainer videos for Xiaohongshu, Douyin, and YouTube Shorts. It aggregates 18 public news and open-source AI sources, scores and filters them, loads live model leaderboards and Hugging Face model cards, writes an objective script with a configurable LLM, narrates it with a configurable TTS provider, and renders the video with [HyperFrames](https://github.com/heygen-com/hyperframes).

The UI is bilingual Chinese / English with **English as the default** and a persisted toggle. Scripts follow a plain, fact-first newsroom style: clickbait, internet slang, emoji, exclamation stacking, and AI-style filler are blocked by prompts, a post-generation tone checker, and deterministic cleanup.

## Features

### News, scoring, and topic rules

- **18 sources**: TechCrunch, The Verge, Ars Technica, BBC Technology, WIRED, MIT Technology Review, The Register, 9to5Mac, Tom's Hardware, Hacker News (Algolia), Hugging Face Blog, Hugging Face Trending Models API, The Decoder, MarkTechPost, Simon Willison, Ollama Releases, llama.cpp Releases, and vLLM Releases. Standard feeds cover 72 hours; Hugging Face Blog uses a 7-day window. Deals, shopping, and duplicate posts are filtered.
- **Topic score (0–100)**: freshness, source type, community heat, open-model/local-AI/benchmark relevance, and short-video suitability, with penalties for hype and deals. News can be sorted by Recommended or Latest; scores and reasons are returned with every item.
- **Categories and search**: multi-label Open Models, Benchmarks, Local AI, AI, Hardware, Software & Security, Business, Science; title/summary search; pagination.
- **Topic rules and auto-pick**: categories (any-match), keywords (any-match), and minimum score are used by Auto-pick & generate and the daily schedule. `POST /api/news/auto-pick` returns matching ranked stories.

### Leaderboards and open-model cards

- **Five leaderboard sources** in a tabbed panel: LiveBench, LMArena (public Hugging Face leaderboard dataset), Artificial Analysis, SWE-bench, and OpenCompass (best-effort; shows unavailable if unreachable). Each source has its own cache, error isolation, and stale fallback.
- **LiveBench history**: recent releases are compared in a top-model score history strip alongside per-category score columns.
- **Hugging Face model info card** (for trending model stories and in a dedicated panel): parameters, license, context length, pipeline, base models, GGUF/quantization formats, VRAM estimates for FP16 / Q8_0 / Q4_K_M, downloads, likes, and locally recorded download snapshots.
- **Benchmarks in the news list**: stories that link to a Hugging Face model pick up scores from its model card (marked as self-reported) and, when the model name matches exactly, its LiveBench / LMArena rank. The script prompt receives the same data and is told not to add numbers.

### Scripts, LLM providers, citations, and risk

- **Swappable LLM layer**: OpenAI, OpenRouter, DeepSeek, Anthropic Claude, Google Gemini, xAI Grok, Groq, Mistral, local Ollama, any custom OpenAI-compatible endpoint, or Alibaba Cloud Bailian. Configure in the web Settings panel or via environment variables.
- **Web research**: `auto` (provider-native when available), `none`, Bailian MCP search, OpenAI native web search, Anthropic native web search, or the OpenRouter web plugin. Research failures are non-fatal and recorded in `meta.researchError`.
- **Structured scripts**: post title, scenes, caption, hashtags, publishing tip, and platform-specific variants for Xiaohongshu, Douyin, and YouTube Shorts. Narration budgets scale with the selected 30/45/60 second target.
- **Tone checker**: blocks fixed Chinese and English hype/slang/AI phrases (`姐妹们`, `谁懂啊`, `杀疯了`, `重磅`, `you won't believe`, `game-changer`, `mind-blowing`, `in conclusion`, etc.), emoji, and exclamation violations across all fields and variants; retries with specific feedback up to 3 times, then applies deterministic cleanup.
- **Templates**: seven editable scene layouts — `hook`, `point`, `data` (metric card), `compare` (two A/B cards from `items`), `timeline` (3–4 numbered steps), `quote` (quote card + attribution), and `ending`.
- **Citations**: numbered research notes `[1]…[5]`; scenes store `refs` to the sources they used. The editor shows linked sources under each scene; the result view shows sources and the scenes that used them.
- **Risk flag**: scans story/script for politics/policy, conflict, legal/crime, security/privacy, health, and finance/labor topics → `low` / `medium` / `high` with flags and a review note. It is a review prompt, not moderation.
- **Fact-check gate**: rendering stays disabled until the confirmation checkbox is ticked; the boolean is stored in metadata and `publish.json`.
- **Bilingual subtitles**: optional translation of narration into the other language; both lines appear in captions and SRT. If translation fails, the script is still returned with a notice.
- **Voiceover language** is independent of the script/screen language.
- **Per-scene voice control**: each scene has optional tone/instruction guidance and a per-scene speed override passed to the TTS provider. In the script editor, **Audition scene** / **Re-record scene** synthesize that scene fresh with the selected voice and play it back, so you can check delivery before rendering.

### TTS providers, voices, and cloning

- **Eight TTS providers**: OpenAI TTS, ElevenLabs, Edge TTS (local CLI), Fish Audio, Piper (local CLI), CosyVoice (local OpenAI-compatible server), local OpenAI-compatible TTS, and Alibaba Cloud Bailian (default).
- **Unified catalog**: voice IDs are namespaced as `provider::id`, with `chinese`/`english` flags, per-voice/rate/language cached previews, and 0.8x–1.2x speed.
- **Fallback chain**: on a primary TTS failure, the configured fallback provider/voice is tried; job logs and metadata record `fallbackUsed`, `primaryProvider`, and providers used.
- **Voice cloning from reference audio** (Settings → TTS, `POST /api/voices/clone`): Bailian (`bl speech voice clone`), ElevenLabs (`/v1/voices/add`), Fish Audio (`/model`), and local/CosyVoice servers exposing `/audio/voices/clone` (with fallback paths). Clones live in `data/custom-voices.json` and appear as `clone::<id>`.

### Video, images, captions, and audio

- **Filled 1080×1920 layout**: 856 px content column, adaptive typography, vertically balanced blocks, safe-zone-aware header, captions near 80% height, progress bar below them, brand footer at the bottom. Mixed CJK/Latin wrapping keeps Latin words intact.
- **Real article media**: article `og:image` / `twitter:image` / `link rel=image_src` and research-page images are downloaded, cropped to 1080×1920 with ffmpeg, placed behind scenes with a readability shade, and credited on screen (`Image: Source`). Hook and ending use the main article image; middle scenes use extra research images when present. Without images, the gradient/grid design is used.
- **Karaoke and bilingual captions**: narration is split into sentence segments highlighted in sync with voiceover timing; bilingual mode adds the translated line below and marks the caption as a captions track.
- **Branding**: accent/secondary colors, sans or serif heading font, logo text, and watermark are written into every scene and the cover. Empty colors keep the platform palette.
- **Procedural audio**: three original BGM beds (`tech-pulse`, `calm-pad`, `minimal-beat`) and two SFX (`intro` chime, `whoosh`) are synthesized locally with Node DSP + ffmpeg, cached in `data/audio/`. BGM is mixed under voiceover with `ffmpeg sidechaincompress` ducking; SFX are HyperFrames audio clips.
- **Auto-designed cover**: a dedicated HyperFrames cover project composes headline, post title, badge, platform tag, brand mark, watermark, and article photo, then extracts `cover.jpg` (fallback: opening video frame).
- **Exports**: MP4 (H.264/AAC), designed cover JPG, sentence-level SRT, `publish.json` (primary copy, platform variants, sources + scenes, risk, fact check), and a one-click zip bundle.

### Queue, automation, settings, and storage

- **Batch generation**: multi-select cards in batch mode; batch items run sequentially (script → render → wait) with per-item state and linked jobs. Manual batches use the current studio config.
- **Auto-pick & generate** and **daily schedule** (Settings → Automation): local `HH:MM` time, 1–10 items, min score, categories, keywords, platform/duration/language/voice language/voice/rate/bilingual/BGM/SFX/extra. The scheduler checks every 30 s, runs once per local day, skips if a batch is active, and records state in `data/scheduler-state.json`.
- **Persistent jobs**: every state/log update writes `data/jobs/<id>.json`. Page refresh resumes an active job (id in local storage); after a restart, unfinished jobs show as interrupted and can be retried from the saved payload. Renders run one at a time by default (Settings → Storage allows up to 4); extra jobs wait in a queue. Queued and running jobs can be cancelled (active render or mix process killed) and retried. Records of failed or cancelled runs are kept for the newest 100. Batches persist to `data/batches.json`.
- **Settings modal** (top-bar **Settings**): tabs for LLM (provider, model, base URL, API key, web search, OpenRouter site URL/title, Anthropic API version/beta, Test connection, Ollama discovery), TTS (provider, model, base URL, key, fallback provider/voice, Fish/Piper parameters, cloning), Brand, Audio, Automation, **Tools** (`bl`, HyperFrames, ffmpeg, ffprobe, Edge TTS, and Python binary paths), and Storage (usage summary, keep count, Clean old renders). Keys are stored per provider in `data/settings.json`, masked in API responses, and can be cleared explicitly; environment variables remain a fallback. Every setting except `PORT`, `HOST`, `NEWS2FRAME_ALLOWED_HOSTS` and `TZ` can be changed from this UI — nothing requires editing `.env`.
- **Storage cleanup**: `GET /api/storage` reports render count and disk usage; `POST /api/cleanup` deletes old renders beyond the newest N (default 12; active renders never deleted), matching job records, and `data/tmp/`.

## Pipeline

1. Fetch and score news; fetch leaderboards and model cards.
2. Pick a story (or batch/auto-pick), platform, duration, voiceover language, voice, speed, subtitles, audio, brand.
3. LLM researches and writes the script → tone check/retries → optional bilingual translation → citations, risk, platform variants.
4. Edit the script and tick the fact-check confirmation.
5. TTS per scene with fallback, audio duration probing, and article/research image fetch in parallel.
6. Build the HyperFrames project: templates, brand, photos, karaoke/bilingual captions, SFX, audio assets.
7. Render MP4, mix BGM with ducking, generate cover, export SRT and publish JSON, save metadata/job state.
8. Result view: downloads, platform copy tabs, citations, risk/fact-check status, bundle export. Recent renders and queue reopen finished work.

## Requirements

| Requirement | Notes |
| --- | --- |
| Node.js >= 22 | Built-in `fetch`, `http`, `test`; no npm runtime dependencies |
| FFmpeg and ffprobe | Audio probing, image crop, BGM mixing, cover/audio conversion |
| HyperFrames CLI | Verified with `0.9.86`; manages Chrome for rendering |
| `zip` | Bundle export |
| LLM provider credentials | OpenAI, OpenRouter, DeepSeek, Anthropic, Gemini, xAI, Groq, Mistral, Ollama, custom OpenAI-compatible endpoint, or Alibaba Cloud Bailian (default) |
| TTS provider | OpenAI, ElevenLabs, Edge TTS, Fish Audio, Piper, CosyVoice, local OpenAI-compatible TTS, or Alibaba Cloud Bailian (default); Bailian CLI `bl` only needed for Bailian features |
| Optional local services | Ollama, Piper + `.onnx` models, `edge-tts` (`pip install edge-tts`), CosyVoice/local TTS server |

## Quick start

```bash
# Optional: configure providers via .env or the web Settings panel
cp .env.example .env

# No npm install is required (no npm dependencies)
npm start
# Open http://127.0.0.1:8787
```

`npm start` / `npm run dev` load `.env` automatically with `--env-file-if-exists=.env`. `.env` is gitignored. The UI opens in English; use the **Chinese / EN** switch in the top bar (choice remembered). Headlines and summaries remain original English; scripts and captions follow the selected language.

### CLI / npm package

News2Frame is published on npm with the `news2frame` CLI entrypoint (`bin/news2frame.js`):

```bash
# Check required external tools (ffmpeg, ffprobe, zip, hyperframes)
npm run check

# Run via CLI (stores settings/cache/outputs in ~/.news2frame by default)
npx news2frame --port 8787
npx news2frame --data-dir ./my-data --output-dir ./my-output --env ./.env
```

`npm start` / `npm run dev` keep using `<repo>/data` and `<repo>/output`. Override paths at any time with `NEWS2FRAME_DATA_DIR`, `NEWS2FRAME_OUTPUT_DIR`, or `NEWS2FRAME_CACHE_DIR`. The CLI loads `.env` from the current directory (or `--env`) and prints missing-dependency hints on startup.

## Docker

```bash
# Pull the prebuilt image from GHCR (published on pushes to main and v*.*.* tags)
docker run -d --name news2frame -p 127.0.0.1:8787:8787 \
  -v "$(pwd)/data:/app/data" \
  -v "$(pwd)/output:/app/output" \
  ghcr.io/gavinz0228/news2frame:latest

# Or build locally with Compose
cp .env.example .env          # optional; compose loads it via env_file
docker compose up --build
# Open http://localhost:8787
```

- Base image: `node:22-bookworm-slim`.
- Installed: `ffmpeg`/`ffprobe`, `zip`, `curl`, Chromium (`/usr/bin/chromium`), `fonts-noto-cjk`, `hyperframes@0.9.86`, `bailian-cli@2.22.0`, and Python `edge-tts`.
- `Dockerfile` sets `HOST=0.0.0.0`, `PORT=8787`, `PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium`, `HYPERFRAMES_BROWSER_PATH=/usr/bin/chromium`, `HYPERFRAMES_CHROME_SANDBOX=0`, and a `/api/health` healthcheck.
- `docker-compose.yml` mounts `./data → /app/data`, `./output → /app/output`, and `${HOME}/.bailian → /root/.bailian` (optional reuse of a host `bl auth login`; remove that mount and set `DASHSCOPE_API_KEY` in `.env` if you do not use Bailian).
- Piper and CosyVoice are not bundled: extend the image or point `PIPER_BIN` / `COSYVOICE_BASE_URL` at reachable services. For host Ollama on Docker Desktop use `http://host.docker.internal:11434/v1` (or the host LAN address on Linux).
- Data/output volumes persist settings, jobs, generated audio, cloned voices, and finished renders across restarts.

## LLM providers and API keys

News2Frame is not tied to Bailian. The active provider comes from `LLM_PROVIDER` or **Settings → LLM**. Values saved in Settings (model, base URL, key per provider) take precedence for that provider; environment variables are the fallback.

### Provider overview

| Provider | `LLM_PROVIDER` | API key variable | Model variable (example default) | Base URL variable / default |
| --- | --- | --- | --- | --- |
| OpenAI | `openai` | `OPENAI_API_KEY` | `OPENAI_MODEL` (`gpt-4o-mini`) | `OPENAI_BASE_URL` / `https://api.openai.com/v1` |
| OpenRouter | `openrouter` | `OPENROUTER_API_KEY` | `OPENROUTER_MODEL` (`openai/gpt-4o-mini`) | `OPENROUTER_BASE_URL` / `https://openrouter.ai/api/v1` |
| DeepSeek | `deepseek` | `DEEPSEEK_API_KEY` | `DEEPSEEK_MODEL` (`deepseek-chat`) | `DEEPSEEK_BASE_URL` / `https://api.deepseek.com` |
| Anthropic Claude | `anthropic` | `ANTHROPIC_API_KEY` | `ANTHROPIC_MODEL` (`claude-sonnet-4-5`) | `ANTHROPIC_BASE_URL` / `https://api.anthropic.com/v1` |
| Google Gemini | `gemini` | `GEMINI_API_KEY` | `GEMINI_MODEL` (`gemini-2.5-flash`) | `GEMINI_BASE_URL` / `https://generativelanguage.googleapis.com/v1beta/openai` |
| xAI Grok | `xai` | `XAI_API_KEY` | `XAI_MODEL` (`grok-3`) | `XAI_BASE_URL` / `https://api.x.ai/v1` |
| Groq | `groq` | `GROQ_API_KEY` | `GROQ_MODEL` (`llama-3.3-70b-versatile`) | `GROQ_BASE_URL` / `https://api.groq.com/openai/v1` |
| Mistral | `mistral` | `MISTRAL_API_KEY` | `MISTRAL_MODEL` (`mistral-large-latest`) | `MISTRAL_BASE_URL` / `https://api.mistral.ai/v1` |
| Ollama (local) | `ollama` | not required | `OLLAMA_MODEL` (blank = auto-discover first model) | `OLLAMA_BASE_URL` / `http://127.0.0.1:11434/v1` |
| Custom OpenAI-compatible API | `custom` | `LLM_API_KEY` | `LLM_MODEL` (required) | `LLM_BASE_URL` (required) |
| Alibaba Cloud Bailian (default) | `bailian` | `bl auth login` or `DASHSCOPE_API_KEY` | `BL_TEXT_MODEL` or `LLM_MODEL` (`qwen3.8-max` CLI default) | `BL_BASE_URL` / `bl` config |

- `LLM_MODEL` overrides the model from the environment for any provider; per-provider values saved in Settings win for that provider. Model defaults are examples; use current model IDs supported by your account.
- Aliases: `claude` → `anthropic`, `google` → `gemini`, `grok` → `xai`, `openai-compatible` → `custom`, `dashscope` / `aliyun` / `alibaba` → `bailian`.
- `GET /api/health` reports active `llm.provider`, `llm.model`, `llm.research`, and configuration errors without exposing keys.
- `POST /api/llm/test` sends a minimal `Reply with only OK` request with saved or draft settings and returns `{ ok, provider, label, model, research, latencyMs, reply | error }`; exposed as **Test connection** in Settings.
- `POST /api/ollama/models` lists installed models via `/api/tags` (with OpenAI `/models` fallback).

### Web research (`WEB_SEARCH_PROVIDER` / Settings → LLM → Web search)

| Value | Behavior |
| --- | --- |
| `auto` (default) | Provider-native search when available (OpenAI, Anthropic, OpenRouter, Bailian), else off |
| `bailian` | `bl search web --mode mcp` (requires Bailian CLI) |
| `openai` | OpenAI `/responses` with `web_search` tool, retrying `web_search_preview` |
| `anthropic` | Anthropic `web_search_20250305` tool |
| `openrouter` | OpenRouter `plugins: [{ id: "web" }]` |
| `none` | No research; script from headline/summary only |

Missing keys or failing research never blocks script generation; the error is stored in `meta.researchError`.

### Example environment blocks

```env
# OpenAI
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini

# OpenRouter
LLM_PROVIDER=openrouter
OPENROUTER_API_KEY=sk-or-...
OPENROUTER_MODEL=openai/gpt-4o-mini

# DeepSeek
LLM_PROVIDER=deepseek
DEEPSEEK_API_KEY=sk-...
DEEPSEEK_MODEL=deepseek-chat

# Anthropic
LLM_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-sonnet-4-5

# Gemini, xAI, Groq, Mistral
LLM_PROVIDER=gemini
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.5-flash
# LLM_PROVIDER=xai / grok-3 / XAI_API_KEY
# LLM_PROVIDER=groq / llama-3.3-70b-versatile / GROQ_API_KEY
# LLM_PROVIDER=mistral / mistral-large-latest / MISTRAL_API_KEY

# Ollama
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
# OLLAMA_MODEL=llama3.2

# Custom OpenAI-compatible endpoint
LLM_PROVIDER=custom
LLM_BASE_URL=http://127.0.0.1:11434/v1
LLM_API_KEY=local-key
LLM_MODEL=qwen3:8b

# Bailian (default)
BL_TEXT_MODEL=qwen3.8-max
```

### Changing the Bailian API key

The Bailian provider uses the `bl` CLI for chat, web research, TTS, and cloning. Credentials are resolved in this order by `bl`:

1. CLI flags (`--api-key`, `--base-url`)
2. Environment variables (`DASHSCOPE_API_KEY`, `DASHSCOPE_BASE_URL`)
3. Active profile in `~/.bailian/config.json` (default profile)

You can also paste a DashScope API key into **Settings → LLM** (or Settings → TTS for Bailian TTS) and save it locally in `data/settings.json`.

```bash
# Replace the active key with a new ordinary or Token Plan key
bl auth login --api-key <NEW_API_KEY>
bl auth status

# Browser console login (ordinary keys)
bl auth login --console
bl auth login --console --console-site international

# Or for one shell session / .env
DASHSCOPE_API_KEY=<your-dashscope-api-key> npm start
```

Get keys from https://bailian.console.aliyun.com/ (China) or https://modelstudio.console.alibabacloud.com/ (international). To change the endpoint/model:

```bash
bl config set --key base_url --value https://dashscope-intl.aliyuncs.com
BL_TEXT_MODEL=qwen3.8-max npm start
# Token Plan TTS:
BL_TTS_MODEL=qwen-audio-3.0-tts-plus npm start
```

Never commit API keys, `.env`, `data/settings.json`, or `~/.bailian/config.json`. The repository contains no credentials.

## TTS providers and voices

Voice listing, previews, per-scene synthesis, fallback, and cloning follow `TTS_PROVIDER` or Settings → TTS. Voice IDs are namespaced `provider::raw-id`; legacy IDs use the active provider. Cloned voices use `clone::<local-id>`.

| Provider | `TTS_PROVIDER` | Default model | Key / endpoint variables | Notes |
| --- | --- | --- | --- | --- |
| OpenAI TTS | `openai` | `gpt-4o-mini-tts` | `OPENAI_API_KEY` or TTS settings key, `OPENAI_TTS_MODEL`, `OPENAI_TTS_BASE_URL` | Built-in voices; `instructions` supported with `gpt-4o-mini-tts` |
| ElevenLabs | `elevenlabs` | `eleven_multilingual_v2` | `ELEVENLABS_API_KEY`, `ELEVENLABS_TTS_MODEL`, `ELEVENLABS_BASE_URL` | Dynamic `/v1/voices`, built-in fallback voices, `voice_settings.speed`, cloning |
| Microsoft Edge TTS | `edge` | local `edge-tts` CLI | `EDGE_TTS_BIN` (falls back to `python3 -m edge_tts`) | No key; built-in zh/en neural voices; requires `pip install edge-tts` |
| Fish Audio | `fishaudio` | `s1` | `FISH_AUDIO_API_KEY`, `FISH_AUDIO_MODEL`, `FISH_AUDIO_BASE_URL` | Best-effort model list, default fallback, cloning via `/model` |
| Piper | `piper` | `.onnx` path | `PIPER_BIN`, `PIPER_MODEL` | Fully local CLI; stdin text → wav → ffmpeg MP3 |
| CosyVoice | `cosyvoice` | `cosyvoice` | `COSYVOICE_BASE_URL` (default `http://127.0.0.1:50000/v1`), `COSYVOICE_MODEL` | Expects local OpenAI-compatible server (`/audio/speech`, optional voices/clone endpoints) |
| Local OpenAI-compatible TTS | `local` | `tts-1` | `LOCAL_TTS_BASE_URL` (default `http://127.0.0.1:8880/v1`), `LOCAL_TTS_MODEL`, `LOCAL_TTS_API_KEY` | Kokoro-FastAPI, OpenedAI Speech, Speaches, etc.; tries `/audio/voices` |
| Alibaba Cloud Bailian (default) | `bailian` | `qwen-audio-3.1-tts-flash` | `BL_TTS_MODEL`, `BL_BASE_URL`, `bl` login / `DASHSCOPE_API_KEY` | Dynamic voices via `bl speech synthesize --list-voices`; cloning via `bl speech voice clone` |

- **Previews**: `GET /api/voice-preview?voice=<id>&rate=<n>&lang=<zh|en>` caches MP3s in `data/previews/`.
- **Fallback**: `tts.fallbackProvider` / `tts.fallbackVoice`; a failed primary retries the fallback and records `fallbackUsed` and attempts. Bailian fallback needs an explicit `fallbackVoice` (voice IDs are model-specific).
- **Cloning**: `POST /api/voices/clone` accepts `{ name, audio, filename, mime, description, language, provider }` where `audio` is base64 or a data URL ≤ 25 MB. Clone records are stored in `data/custom-voices.json`. Only clone voices you are authorized to use.
- Edge TTS and Piper/CosyVoice prerequisites apply; in Docker Edge TTS is installed, while Piper/CosyVoice require a custom image or reachable local service.

## Video templates, brand, captions, and audio

- **Layouts**: `hook` (large headline + optional photo), `point` (headline + optional focus row + card), `data` (metric pill + data card), `compare` (A/B cards from 2 items + note), `timeline` (numbered steps from 3–4 items), `quote` (quotation mark + quote + attribution), `ending` (takeaway + platform CTA). Photos use the readability shade and a small credit line (`Image: Source`).
- **Per-scene delivery**: scene `instruction` and `rate` overrides are stored in scene JSON, used for TTS CLI/API instructions and speed, and recorded in the render timeline metadata.
- **Captions**: caption-track text with sentence spans highlighted by GSAP; bilingual mode adds `.cap-alt` below a divider. SRT uses the same sentence splitting/timings and aligns translated segments (joining/splitting when counts differ).
- **Audio**: `server/audio.js` synthesizes original mono 44.1 kHz audio → MP3 via ffmpeg: `tech-pulse` (96 BPM soft pulse), `calm-pad` (ambient pad), `minimal-beat` (sparse kick/bass), `intro` chime, `whoosh`. BGM mix uses sidechain compression (`threshold=0.03:ratio=8:attack=20:release=300`), with simple-mix fallback if the filter is unavailable. SFX run on a separate HyperFrames audio track.
- **Cover**: `writeCoverProject` builds a 3.2 s cover composition with hook headline, post title, badge, brand mark, watermark, platform tag, photo, and credit; cover extraction falls back to the opening video frame.
- **HyperFrames diagnostics**: layout, contrast, craft, motion, and audio checks are clean on generated projects; only the advisory `timeline_track_too_dense` lint hint may remain for scenes with 4–5 timed elements.

## Batch, automation, queue, and cleanup

- **Batch select**: toggle Batch select, pick cards, then Generate selected, Auto-pick & generate, or Clear. Generate selected uses the current studio config (platform, duration, voice language, voice, rate, bilingual, BGM/SFX, brand, extra, automation rules). Items run sequentially: script → render job → wait.
- **Automation rules**: `categories` any-match, `keywords` any-match, `minScore`; empty categories accept all topics. Auto-pick picks the highest-ranked matches; if no voice is set, the first provider voice matching the voice language is chosen.
- **Schedule**: local time, once per day, skipped if a batch is active; `GET /api/automation` returns enabled/time/nextRun/lastRun/error/active batches.
- **Jobs**: saved to `data/jobs/<id>.json` at each update; page refresh resumes a running job; after a server restart, running jobs are marked interrupted and retryable. Cancel kills the active process; retry creates a new job from the saved payload.
- **Exports**: `POST /api/jobs/:id/export` zips available files (`video.mp4`, `cover.jpg`, `subtitles.srt`, `publish.json`) and returns the bundle URL. `meta.json` also includes full metadata, media credits, TTS fallback info, audio/brand settings, and timeline.
- **Cleanup**: Settings → Storage shows counts/bytes; Clean old renders keeps the newest N (default 12), never deletes active jobs, removes old output directories, matching job files, and `data/tmp/`.

## Environment variables

Everything below can also be set from the web UI (Settings modal); saved UI values win over the environment. Only `PORT` and `HOST` (bound at startup), `NEWS2FRAME_ALLOWED_HOSTS` (a security boundary) and `TZ` are env-only. Tool paths (`BL_BIN`, `HYPERFRAMES_BIN`, `FFMPEG_BIN`, `FFPROBE_BIN`, `EDGE_TTS_BIN`, `PYTHON_BIN`) map to **Settings → Tools**; the OpenRouter/Anthropic header variables map to provider-conditional fields in **Settings → LLM**.

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `8787` | HTTP port |
| `HOST` | `127.0.0.1` | Listen address (Docker: `0.0.0.0`) |
| `NEWS2FRAME_ALLOWED_HOSTS` | empty | Extra host names the server accepts (comma separated) |
| `NEWS2FRAME_RENDER_CONCURRENCY` | `1` | Simultaneous renders, 1–4 (also Settings → Storage) |
| `TZ` | `UTC` in Docker | Time zone for the daily schedule |
| `LLM_PROVIDER` | `bailian` | `openai`, `openrouter`, `deepseek`, `anthropic`, `gemini`, `xai`, `groq`, `mistral`, `ollama`, `custom`, or `bailian` |
| `LLM_MODEL` | provider default | Model override for the active provider |
| `WEB_SEARCH_PROVIDER` | `auto` | `auto`, `none`, `bailian`, `openai`, `anthropic`, or `openrouter` |
| `OPENAI_API_KEY` / `OPENAI_MODEL` / `OPENAI_BASE_URL` | — / `gpt-4o-mini` / `https://api.openai.com/v1` | OpenAI |
| `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` / `OPENROUTER_BASE_URL` | — / `openai/gpt-4o-mini` / `https://openrouter.ai/api/v1` | OpenRouter |
| `OPENROUTER_SITE_URL` / `OPENROUTER_TITLE` | `http://localhost:8787` / `News2Frame` | Optional OpenRouter headers |
| `DEEPSEEK_API_KEY` / `DEEPSEEK_MODEL` / `DEEPSEEK_BASE_URL` | — / `deepseek-chat` / `https://api.deepseek.com` | DeepSeek |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` / `ANTHROPIC_BASE_URL` | — / `claude-sonnet-4-5` / `https://api.anthropic.com/v1` | Anthropic |
| `ANTHROPIC_VERSION` / `ANTHROPIC_BETA` | `2023-06-01` / — | Anthropic headers |
| `GEMINI_API_KEY` / `GEMINI_MODEL` / `GEMINI_BASE_URL` | — / `gemini-2.5-flash` / Google OpenAI-compatible URL | Gemini |
| `XAI_API_KEY` / `XAI_MODEL` / `XAI_BASE_URL` | — / `grok-3` / `https://api.x.ai/v1` | xAI |
| `GROQ_API_KEY` / `GROQ_MODEL` / `GROQ_BASE_URL` | — / `llama-3.3-70b-versatile` / `https://api.groq.com/openai/v1` | Groq |
| `MISTRAL_API_KEY` / `MISTRAL_MODEL` / `MISTRAL_BASE_URL` | — / `mistral-large-latest` / `https://api.mistral.ai/v1` | Mistral |
| `OLLAMA_BASE_URL` / `OLLAMA_MODEL` / `OLLAMA_API_KEY` | `http://127.0.0.1:11434/v1` / auto / — | Ollama |
| `LLM_API_KEY` / `LLM_BASE_URL` / `LLM_MODEL` | — | Custom OpenAI-compatible endpoint |
| `TTS_PROVIDER` | `bailian` | `openai`, `elevenlabs`, `edge`, `fishaudio`, `piper`, `cosyvoice`, `local`, or `bailian` |
| `BL_BIN` | `bl` | Bailian CLI path |
| `BL_TEXT_MODEL` | CLI default (`qwen3.8-max`) | Bailian text model |
| `BL_TTS_MODEL` | `qwen-audio-3.1-tts-flash` | Bailian TTS/voice-list model (Token Plan: `qwen-audio-3.0-tts-plus`) |
| `BL_BASE_URL` | CLI config | Base URL passed to `bl` |
| `OPENAI_TTS_MODEL` / `OPENAI_TTS_BASE_URL` | `gpt-4o-mini-tts` / OpenAI API | OpenAI TTS |
| `ELEVENLABS_API_KEY` / `ELEVENLABS_TTS_MODEL` / `ELEVENLABS_BASE_URL` | — / `eleven_multilingual_v2` / `https://api.elevenlabs.io` | ElevenLabs |
| `EDGE_TTS_BIN` / `PYTHON_BIN` | `edge-tts` / `python3` | Edge TTS CLI / Python fallback |
| `FISH_AUDIO_API_KEY` / `FISH_AUDIO_MODEL` / `FISH_AUDIO_BASE_URL` | — / `s1` / `https://api.fish.audio` | Fish Audio |
| `PIPER_BIN` / `PIPER_MODEL` | `piper` / — | Piper CLI and model path |
| `COSYVOICE_BASE_URL` / `COSYVOICE_MODEL` / `COSYVOICE_API_KEY` | `http://127.0.0.1:50000/v1` / `cosyvoice` / — | CosyVoice server |
| `LOCAL_TTS_BASE_URL` / `LOCAL_TTS_MODEL` / `LOCAL_TTS_API_KEY` | `http://127.0.0.1:8880/v1` / `tts-1` / — | Local OpenAI-compatible TTS |
| `HYPERFRAMES_BIN` | `hyperframes` | HyperFrames CLI path |
| `FFMPEG_BIN` / `FFPROBE_BIN` | `ffmpeg` / `ffprobe` | Media tools |
| `DASHSCOPE_API_KEY` / `DASHSCOPE_BASE_URL` | — | Read by the Bailian CLI |
| `NEWS2FRAME_SETTINGS_FILE` / `NEWS2FRAME_CUSTOM_VOICES_FILE` / `NEWS2FRAME_PREVIEW_DIR` / `NEWS2FRAME_CACHE_DIR` | `data/settings.json`, `data/custom-voices.json`, `data/previews`, `data/cache` | Overrides used for tests/tooling |

```bash
PORT=8790 BL_TTS_MODEL=qwen-audio-3.0-tts-plus npm start
```

## Project structure

```
.
├── .env.example              # LLM, TTS, search, and tool variables
├── Dockerfile / docker-compose.yml / .dockerignore
├── .github/workflows/ci.yml  # npm test on push/PR
├── LICENSE / package.json / README.md
├── public/                   # Vanilla HTML/CSS/ESM bilingual SPA (index.html, styles.css, app.js)
├── server/
│   ├── index.js              # HTTP server, static files, Range requests, API routes
│   ├── proc.js               # Child process helper (stdin, timeouts, output capture)
│   ├── settings.js           # Persisted settings, per-provider maps, safe views
│   ├── llm.js                # Multi-provider LLM, native search, Ollama discovery, test
│   ├── bl.js                 # Bailian CLI wrapper
│   ├── news.js               # 18 sources, categories, topic score, rules, auto-pick
│   ├── leaderboards.js       # LiveBench / LMArena / Artificial Analysis / SWE-bench / OpenCompass
│   ├── modelinfo.js          # HF trending models, model cards, VRAM estimates, download trend
│   ├── script.js             # Bilingual prompts, normalization, tone checker, variants, refs, risk, translation
│   ├── tts.js / voice.js     # Multi-provider TTS, voices, previews, fallback, cloning; audio probing facade
│   ├── audio.js              # Procedural BGM/SFX + sidechain ducking mix
│   ├── subtitles.js          # Sentence splitting, karaoke timings, SRT
│   ├── media.js              # OG image extraction, download, crop, credits
│   ├── hyperframes.js        # Templates, brand, captions, SFX clips, cover project
│   ├── render.js             # Persistent job pipeline, cancel/retry, SRT/publish/cover, bundle, cleanup
│   ├── batch.js              # Batch queue + daily scheduler
│   └── vendor/               # GSAP and Noto Sans SC font subsets
├── tests/                    # node:test suite (mock HTTP servers, temp files, ffmpeg)
├── output/                   # Generated results (gitignored)
└── data/                     # Settings, caches, jobs, batches, cloned voices, generated audio (gitignored)
```

Each finished render in `output/<jobId>/` contains `video.mp4`, `cover.jpg`, `subtitles.srt`, `publish.json`, `meta.json`, `bundle.zip` (after export), `project/` (editable HyperFrames project with scenes, fonts, GSAP, audio, images), and `cover-project/`. Continue editing with:

```bash
cd output/<jobId>/project
npm run dev     # HyperFrames preview
npm run check   # structure/layout/contrast checks
npm run render  # re-render
```

## HTTP API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Status, active LLM/TTS providers/models/research |
| `GET` | `/api/news?refresh=1` | Scored news items with categories and reasons |
| `POST` | `/api/news/auto-pick` | Ranked items matching `{ categories, keywords, minScore, count }` |
| `GET` | `/api/leaderboards?refresh=1&source=<id>` | Multi-source leaderboards with history |
| `GET` | `/api/leaderboard?refresh=1` | Legacy LiveBench-shaped payload |
| `GET` | `/api/models/trending` / `GET /api/model-info?model=<owner/name>` | Trending HF models / model card |
| `GET` / `PUT` | `/api/settings` | Safe settings + catalogs / update sections (`apiKey: null` clears) |
| `POST` | `/api/settings/reset` | Reset `llm`, `tts`, `brand`, `audio`, `automation`, or `outputs` section |
| `POST` | `/api/llm/test` / `POST /api/ollama/models` | Test provider connection / discover Ollama models |
| `GET` | `/api/voices?refresh=1&provider=<id>` | Namespaced voices for active provider + clones |
| `GET` | `/api/voice-preview` / `POST /api/voices/clone` | Preview MP3 / clone voice from reference audio |
| `POST` | `/api/script` | Generate script (`news, platform, targetDuration, extra, language, bilingual`) |
| `POST` | `/api/tts/scene-preview` | Synthesize one scene's text fresh with `{ text, voice, rate, instruction, language }`; returns MP3 (`X-TTS-Provider`, `X-TTS-Fallback`) |
| `POST` | `/api/render` | Create render job (script + voiceLanguage, bilingual, brand, audio, factChecked, research...) |
| `GET` | `/api/jobs?limit=30` / `GET /api/jobs/:id` | Queue list / job status, logs, result |
| `POST` | `/api/jobs/:id/cancel` / `retry` / `export` | Cancel, retry from saved payload, zip bundle |
| `GET` | `/api/storage` / `POST /api/cleanup` | Disk usage / remove oldest renders beyond keep |
| `POST` | `/api/batch` / `POST /api/batch/auto` | Manual batch / auto-pick batch |
| `GET` | `/api/batches`, `/api/batches/:id`, `POST /api/batches/:id/cancel` | Batch list, detail, cancel |
| `GET` | `/api/automation` | Schedule status, next/last run, errors, active batches |

`platform`: `xiaohongshu`, `douyin`, `youtube` (Shorts). `language` / `voiceLanguage`: `zh` or `en`. `targetDuration`: 30/45/60. `/output/<jobId>/` serves only deliverables listed above, supports Range requests, and `?download=1` adds attachment headers. Logs/errors follow the job language.

## Tests and CI

```bash
npm test
```

Node's built-in runner executes `tests/*.test.mjs` without external network: mock HTTP servers cover LLM/TTS/research, temporary files cover settings/templates, and ffmpeg covers audio tests. Coverage includes settings validation, LLM provider resolution/chat/native research/Ollama, TTS adapters/fallback/cloning/preview, per-scene instruction/rate sanitization, script normalization/tone/variants/risk/translation, news scoring/rules, HyperFrames templates/cover/SFX, leaderboard/model-info parsers, audio synthesis/ducking, subtitles/SRT, and scheduler helpers. `.github/workflows/ci.yml` installs `ffmpeg` and `zip` and runs `npm test` on pushes to `main` and PRs. `.github/workflows/docker.yml` builds the Docker image on PRs and publishes it to GHCR (`ghcr.io/gavinz0228/news2frame`) on pushes to `main` and `v*.*.*` tags. `.github/workflows/npm-publish.yml` verifies the tag version, runs tests, and publishes to npm via OIDC Trusted Publishing on `v*.*.*` tags (no `NPM_TOKEN` required).

## Releasing

Both npm (`news2frame`) and GHCR (`ghcr.io/gavinz0228/news2frame`) publish automatically when a `v*.*.*` tag is pushed.

### Routine release

1. Update `"version"` in `package.json` (e.g. `1.1.1`) and commit/push to `main`.
2. Tag that commit and push the tag:

   ```bash
   git tag v1.1.1 && git push origin v1.1.1
   ```

3. GitHub Actions automatically runs:
   - `.github/workflows/docker.yml` — builds and pushes `ghcr.io/gavinz0228/news2frame` tags (`latest`, `main`, `1.1.1`, `1.1`, `sha-...`).
   - `.github/workflows/npm-publish.yml` — verifies the tag matches `package.json`, installs `ffmpeg`/`zip`, runs `npm test`, previews the tarball with `npm pack --dry-run`, and publishes to npm via OIDC Trusted Publishing (Node 24, no `NPM_TOKEN`). It also supports manual `workflow_dispatch` with a `dry_run` option.
4. Verify:

   ```bash
   npm view news2frame version dist-tags bin
   ```

### One-time setup (already completed for `1.1.0`)

- **Initial manual npm publish**: npm Trusted Publishing cannot create a brand-new package, so `1.1.0` was published once interactively with passkey/web 2FA:
  - npm account: `gavin0228` (no `z`, different from GitHub `gavinz0228`).
  - Commands: `npm login --auth-type=web` then `npm publish --access public` (in an interactive TTY so web 2FA can wait; non-TTY shells exit with `EOTP`).
  - Newly created packages temporarily show `0.0.0-stage` on the registry until npm finishes processing (a few minutes), then switch to the published version.
- **Trusted Publisher on npmjs.com**: configured at `https://www.npmjs.com/package/news2frame/access` → **Trusted Publisher → GitHub Actions**:
  - Organization or user: `gavinz0228`
  - Repository: `news2frame`
  - Workflow filename: `npm-publish.yml`
  - Environment name: *(empty)*
  - `npm-publish.yml` omits `registry-url` in `actions/setup-node` so no empty `NODE_AUTH_TOKEN` `.npmrc` interferes with OIDC.
- **GHCR package**: `ghcr.io/gavinz0228/news2frame` is set to **Public** and pulls anonymously.

## Notes and limitations

- Public feeds, leaderboards, Hugging Face APIs, and article pages may change or be temporarily unavailable; failures are isolated with cache/stale fallback. OpenCompass is best-effort and may show unavailable.
- Article image extraction is best-effort; sites may block server fetches or lack OG metadata, in which case the gradient/grid background is used. SVG images are skipped; other images are size/type-checked and cropped with ffmpeg.
- Headlines/summaries remain original English; Chinese scripts/captions are LLM-generated. Script facts come from the LLM and retrieved snippets and can be wrong; the risk flag and fact-check gate are prompts for human review, not verification or moderation.
- TTS depends on the selected provider's key, CLI, or local server. Edge TTS, Piper, CosyVoice, and local TTS require their tools/services. Bailian TTS defaults to `qwen-audio-3.1-tts-flash`; Token Plan uses `qwen-audio-3.0-tts-plus` and voice IDs are model-specific.
- Video durations follow actual TTS audio durations with a 0.15 s lead-in per scene and ~2.4 s closing hold; target budgets aim for 30/45/60 s but final videos can run slightly longer.
- Tone checking uses fixed banned lists; add new slang to `TONE_BANNED` if needed. BGM/SFX are synthesized originals; check platform rules for synthetic media disclosure and source attribution.
- `hyperframes check` can report the advisory `timeline_track_too_dense` lint hint; it does not affect rendering. This is a local single-user tool with no authentication; keep `HOST=127.0.0.1` unless LAN exposure is acceptable. The server rejects cross-site and cross-origin API requests and unfamiliar `Host` names (DNS rebinding protection): IP addresses, `localhost`, single-label names and `*.local` are accepted; list reverse-proxy or VPN domain names in `NEWS2FRAME_ALLOWED_HOSTS`. Docker Compose publishes the port on `127.0.0.1` only. `data/settings.json` is written owner-readable, and a corrupt file is copied to `settings.json.corrupt-<time>` before defaults are used.
- Docker build requires Docker Engine/Compose v2 with network access for apt, npm, pip, and Chromium/font packages. Piper/CosyVoice are not bundled in the image.

## Troubleshooting

- **Bailian CLI not authenticated**: `bl auth status`, then `bl auth login --api-key <key>` or `bl auth login --console`. Required only for Bailian LLM/research/TTS/cloning.
- **LLM errors**: use Settings → LLM → Test connection or `/api/health`. For `custom`, confirm `<LLM_BASE_URL>/chat/completions` works and `LLM_MODEL` is set. For Ollama, click Fetch Ollama models or check `OLLAMA_BASE_URL`.
- **TTS errors / no voices**: check Settings → TTS provider/key/model, Save then refresh voices; ensure the required CLI (`edge-tts`, `piper`) or local server is installed/reachable. Check job logs for primary error and fallback status.
- **Images missing**: source page may block fetches or lack OG metadata; check logs for image count.
- **Port in use**: `PORT=8790 npm start`.
- **Render failure**: inspect job log; run `hyperframes check` / `hyperframes render` in `output/<jobId>/project`; retry interrupted/cancelled/failed jobs from the rendering view or queue.
- **Script cleared after changing platform, duration, or bilingual toggle**: narration/translation depend on these; regenerate the script.

## License

MIT License. See [LICENSE](./LICENSE).

Third-party assets and data:

- Noto Sans SC font subsets in `server/vendor/fonts/` are under the SIL Open Font License 1.1.
- GSAP in `server/vendor/gsap.min.js` is under the GSAP standard license; see https://gsap.com/standard-license/.
- News headlines, article excerpts/images, leaderboard data, and Hugging Face model metadata belong to their owners and are fetched at runtime; nothing is bundled in this repository.
- Generated background music and SFX are synthesized locally by `server/audio.js`; no third-party recordings are included.
