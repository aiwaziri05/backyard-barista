# The Backyard Barista

An AI-assisted Specialty Coffee Companion built with **Next.js (App Router, TypeScript)**, **Gemini Live API (`@google/genai`)**, and **Firebase (Auth + Firestore)**.

## Capabilities

- **Live Voice Barista (Gemini Live API):** Real-time bidirectional voice streaming via single-use server-minted Ephemeral Tokens (`/api/gemini/live-token`), AudioWorklet 16 kHz PCM capture, 24 kHz PCM playback with barge-in interruption, and live tool calling (`set_custom_recipe`, `control_brew_timer`, `open_shopping_list`, `trigger_visualize_brew`).
- **Dial-In Camera Coach:** Optional 1 FPS live camera streaming inside the Gemini Live session for visual feedback on grind size, bloom, and espresso crema.
- **Structured Recipe Crafter:** Text + flavor-chip craft endpoint (`/api/gemini/craft-recipe`) returning Zod-validated specialty coffee recipes.
- **Goal 1 — Interactive Brew Timer:** Drift-corrected `performance.now()` visual countdown ring, step-by-step pour weights, ceramic Web Audio chimes, and hands-free voice control.
- **Goal 2 — Shopping List Generator:** Categorized beans, milk, flavorings, and equipment checklist with one-click copy-to-clipboard.
- **Goal 3 — Firebase Recipe Journal:** Google & Email authentication + Firestore sync with transparent local browser fallback when Firebase keys are not yet configured.
- **Goal 4 — Share Recipe Copy Button:** Emoji-rich structured summary ready for Slack or social posts.
- **Goal 5 — AI Coffee Portrait ("Visualize Brew"):** Server-side coffee portrait rendering (`/api/gemini/visualize-brew`) matching your drink style, milk texture, and ideal glassware.
- **Goal 6 — Dynamic Batch & Ratio Scaler:** Real-time dose, yield, milk, and step-weight scaling (`0.5x`–`2.5x`).

## Quick Start

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Add your server-side `GEMINI_API_KEY` (and optional `NEXT_PUBLIC_FIREBASE_*` keys for cloud journal sync).
3. Install dependencies and start the development server:
   ```bash
   npm install
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

## Verification Commands

```bash
npm run typecheck
npm run test
npm run build
```
