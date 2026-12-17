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
Firebase config code e default deya ache (project: koda-task-bd-43172), tai env variable chhara-i deploy hobe.
Firebase Console e ei 3 ta kaj korte hobe:
1. Authentication → Sign-in method → **Anonymous** enable
2. Authentication → Settings → Authorized domains e Vercel domain add (`koda-task-bd.vercel.app`)
3. Firestore Database create (Rules: `firestore.rules` file dekhun)
