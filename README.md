# KODA Task

React + Vite + Tailwind + Firebase (Auth anonymous + Firestore).

## Setup
1. `npm install`
2. `cp .env.example .env` ebong Firebase web app er value gula boshan
3. Firebase Console e Authentication > Sign-in method > **Anonymous** enable korun
4. Firestore Database create korun
5. `npm run dev`

## Build
`npm run build` (output: `dist/`)

## Vercel deploy
Vercel e `.env` file upload hoy na. Project → Settings → Environment Variables e
`.env.example` er shob `VITE_FIREBASE_*` value add kore **Redeploy** korun.
Firebase Console → Authentication → Settings → Authorized domains e Vercel domain
(`your-app.vercel.app`) add korun.
