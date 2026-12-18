# KODA Task

React + Vite + Tailwind + Firebase (Email/Password + Google login, Firestore).

## Setup
1. `npm install`
2. `cp .env.example .env` → `VITE_ADMIN_EMAILS` e admin Gmail din
3. `npm run dev`

## Firebase Console (ekbar korte hobe)
1. Authentication → Sign-in method → **Email/Password** ar **Google** enable
2. Authentication → Settings → Authorized domains e Vercel domain add
3. Firestore Database create → Rules tab e `firestore.rules` er content paste (admin email boshiye) → Publish

## Admin
`VITE_ADMIN_EMAILS` er Gmail diye login korle (Google login bhalo) Admin Panel dekha jabe.
Onno keu admin panel dekhbe na, ar Firestore rules o admin ke chhara onno kauke sob data porte/likhte dey na.

## Vercel
Env variable `VITE_ADMIN_EMAILS` add kore Redeploy korun. `vercel.json` referral link (`/register?ref=...`) er jonno ache.
