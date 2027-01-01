# Aarna's Adventures with Gugu the Narwhal 🦄🐋

A kindergarten learning web app (PWA) with counting, addition, subtraction, letter sounds,
pronunciation checking, and Dolch sight words. Built for an Android tablet running Chrome.

## Develop
```bash
npm install
npm run dev      # open the printed URL (add /gugu-narwhal/)
npm test
npm run build
```

## Deploy (GitHub Pages)
Every push to `main` deploys via `.github/workflows/deploy.yml`.
One-time setup: in the GitHub repo go to **Settings → Pages → Source: GitHub Actions**.

URL: https://rakeshattaluri.github.io/gugu-narwhal/

## Install on the tablet
Open the URL in Chrome → ⋮ menu → **Add to Home screen**. Allow microphone access when asked.

## Custom letter sounds
Drop `a.mp3` … `z.mp3` into `public/sounds/letters/`. They replace the TTS approximations automatically.
