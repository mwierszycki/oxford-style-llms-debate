# Debata Oksfordzka / Oxford Debate

Web application for running structured Oxford-style debates between Google Gemini models, with live Google Search grounding, adversarial cross-verification before Points of Information (POIs), an independent Chief Judge fact audit, and high-quality Gemini TTS speech synthesis.

## Features

- **Oxford Debate Format**: Chair, Proposition & Opposition benches (2–4 speakers per side), Points of Information (POIs), optional *Ad vocem* interventions, and Chief Judge scoring (0–30 pts per speaker + deterministic time penalties).
- **4-Stage Web Verification Protocol**:
  1. Speaker web research with Google Search Grounding and clickable citations.
  2. Opposing bench fact-checking prior to POIs.
  3. Source-backed rebuttal in Part II and *Ad vocem*.
  4. Independent Chief Judge web audit before scoring, plus on-demand viewer fact-checking.
- **Languages**: Polish (`PL`) and English (`EN`) UI switcher in the top-right corner, plus any user-chosen language for the debate and Gemini TTS voice output.
- **Gemini TTS Audio**: Server-side text-to-speech (`gemini-3.8-flash-lite-tts`) with distinct voices per debate role and downloadable `.wav` audio.
- **Transcript Export**: Export full debates with citations and scorecards to Markdown (`.md`) or print.

## Requirements & Prerequisites

This app runs locally on **Linux, macOS, and Windows**. Before installing, make sure you have:

- **Node.js**:
  - **Recommended**: Node.js **22.18+** or **24+** (supports both `npm run dev` and native TypeScript `npm start`).
  - **Minimum**: Node.js **20.19+** (use `npm run dev` or `NODE_ENV=production npx tsx server.ts` to run).
- **npm 10+** (bundled with Node.js).
- **Google Gemini API Key**: obtain one from [Google AI Studio](https://aistudio.google.com/apikey).
  - Standard API keys work with `gemini-4-hydrogen`, `gemini-3.5-flash-lite`, Google Search Grounding, and Gemini TTS.
  - Higher-tier models (`gemini-4-neon`, `gemini-4-carbon`, `gemini-4-argon`) require a paid/billed Gemini API key.
- **Internet connection**: required for Gemini API calls, Google Search Grounding, and Gemini TTS audio synthesis.

## Quick Start (Local / Self-Hosted)

### 1. Download or clone the repository

```bash
git clone <your-repo-url>
cd <your-repo-dir>
```

*(If you downloaded a ZIP archive, extract it and open a terminal inside the extracted folder.)*

### 2. Install dependencies

```bash
npm install
```

> **Note on `npm warn install-scripts` (`esbuild` / `protobufjs`)**:
> Newer versions of `npm` (or security-hardened setups with `allowScripts` enabled) pause post-install scripts by default and display a warning for `esbuild` and `protobufjs`. This is a local `npm` security policy that projects cannot bypass automatically. If `npm run dev` fails to start due to a missing `esbuild` binary, approve the install scripts once:
> ```bash
> npm install-scripts approve esbuild protobufjs
> ```

### 3. Configure environment variables

Copy `.env.example` to `.env`:

- **macOS / Linux / Git Bash**:
  ```bash
  cp .env.example .env
  ```
- **Windows (Command Prompt / PowerShell)**:
  ```powershell
  copy .env.example .env
  ```

Open `.env` and set your Gemini API key:

```env
GEMINI_API_KEY="your-gemini-api-key-here"
# Optional: change server port if 3000 is already in use
# PORT="3000"
```

> **Security note**: `GEMINI_API_KEY` is read strictly on the Node.js server (`process.env.GEMINI_API_KEY`) and is never sent to the browser or bundled into client code. Never commit your `.env` file to Git.

### 4. Run the application

**Development mode** (Express API + Vite frontend on port `3000` — works on Node 20.19+):

```bash
npm run dev
```

**Production build & start**:

```bash
npm run build
npm start
```

*(If you are on Node.js 20 or an older Node 22 release where `node server.ts` does not strip TypeScript types automatically, start the production build with `NODE_ENV=production npx tsx server.ts` on macOS/Linux, or `$env:NODE_ENV="production"; npx tsx server.ts` in Windows PowerShell.)*

Open **`http://localhost:3000`** in your browser.

## Troubleshooting

- **Port `3000` already in use**: set `PORT="3001"` in `.env` and restart.
- **`ERESOLVE` peer dependency error**: ensure `package.json` specifies `"esbuild": "^0.28.0"` (included by default in this repo) and re-run `npm install`.
- **Missing API key error in the UI**: verify `.env` is in the project root directory and contains a valid `GEMINI_API_KEY`, then restart the server.

## License

Licensed under the [MIT License](./LICENSE).
