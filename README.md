# Swades AI Hackathon — Live Speech Translation Pipeline

A reliable real-time speech recording, chunking, transcription and translation system. Records audio in 5-second chunks, transcribes to English, and translates to French — live in the browser with zero data loss.


## How It Works

```
Client (Browser)
    │
    ├── 1. Record & chunk audio every 5 seconds (16kHz PCM WAV)
    ├── 2. POST chunk to server → /transcribe
    ├── 3. Groq Whisper transcribes speech → English
    ├── 4. LLaMA 3.3 translates English → French
    │
    └── WebSocket broadcast → all connected viewers see live results

```

**Main objective:** In all cases, the recording data stays accurate. OPFS acts as the durable client-side buffer — chunks are only cleared after the bucket and DB are both confirmed in sync.


### Flow Details

1. **Client-side chunking** — Audio captured via `AudioContext`, resampled to 16kHz, encoded as 16-bit PCM WAV
2. **Auto upload** — Every 5 seconds a chunk is POSTed to `/transcribe`
3. **Transcription** — Groq Whisper Large V3 converts speech (any language) to English
4. **Translation** — LLaMA 3.3 70B translates English text to French
5. **Live broadcast** — WebSocket pushes results to all connected viewer tabs instantly

## Tech Stack

- **Next.js** — Frontend (App Router)
- **Node.js + ws** — Backend WebSocket server
- **Bun** — Runtime
- **Groq SDK** — Whisper Large V3 (transcription) + LLaMA 3.3 70B (translation)
- **TailwindCSS + shadcn/ui** — UI
- **Turborepo** — Monorepo build system

## Getting Started
```bash
bun install
```

### Environment Setup

Create `apps/server/.env`:

### Run Development

```bash
npm run dev
```

GROQ_API_KEY=your_groq_api_key_here
Get a free Groq API key at [console.groq.com](https://console.groq.com)

### Run Development
```bash
# Terminal 1 — Backend
cd apps/server
bun run src/index.ts

# Terminal 2 — Frontend
cd apps/web
bun run dev
```

- Web app: [http://localhost:3001/recorder](http://localhost:3001/recorder)
- Viewer: [http://localhost:3001/viewer](http://localhost:3001/viewer)
- API server: [http://localhost:3000](http://localhost:3000)

## Project Structure


## Available Scripts

- `bun run dev` — Start all apps in development mode
- `bun run build` — Build all apps
- `bun run dev:web` — Start only the web app
- `bun run dev:server` — Start only the server
- `bun run check-types` — TypeScript type checking



## Server Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| groq-sdk | latest | Whisper transcription + LLaMA translation |
| ws | latest | WebSocket server |
| dotenv | latest | Environment variables |

## Install
```bash
bun add groq-sdk ws dotenv
bun add -d @types/ws typescript
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| GROQ_API_KEY | ✅ Yes | Get free at console.groq.com |
| PORT | ❌ No | Default: 3000 |

## Node / Bun Version

- Bun >= 1.0.0
- Node >= 18.0.0 (if using npm/node instead of bun)


git add README.md apps/server/REQUIREMENTS.md
git commit -m "docs: add README and requirements"
git push origin main