# ServiceSense AI service

Recommends car services using Google Gemini. It has no packages to install.

## Set up (once)

1. Install Node.js 20.12 or newer.
2. Get a Gemini API key at https://aistudio.google.com/apikey
3. In this folder, copy `.env.example` to a new file named `.env`.
4. Open `.env` and paste the key after `GEMINI_API_KEY=`.
5. Run `npm run check`. It should say **GEMINI WORKS**.

Never commit `.env` or send the key in a group chat. Git already ignores `.env`.

## Run

Nothing to start here. The backend uses this folder directly and reads the key from `ai-service/.env`.
On the live website, the key is saved in Cloudflare (see [docs/DEPLOY.md](../docs/DEPLOY.md)).

## Test

`npm test` runs without a key and without using any quota.

How it works: see [docs/AI_FEATURE.md](../docs/AI_FEATURE.md).
