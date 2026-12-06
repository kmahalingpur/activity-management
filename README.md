# Activity Mgmt

Mobile-first activity, agent, payment, and expense tracking for a small team.

**Stack:** Next.js (App Router) · TypeScript · Tailwind · Firebase Auth/Firestore · PWA · Capacitor

## Status

Works on iOS and Android (tested).

## Firebase details required

Create a Firebase project → add a **Web app** → enable **Authentication → Email/Password** → create a **Firestore** database.

Copy these into `.env.local` (from `.env.example`):

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Project settings → Your apps → Web |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | same |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | same |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | same |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | same |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | same |

Also deploy:

- `firestore.rules`
- `firestore.indexes.json`

## Quick start

```bash
cp .env.example .env.local
# fill Firebase values

npm install
npm run seed          # creates admin + demo agents/activities
npm run dev
```

### Seed admin

| Field | Value |
|---|---|
| Email | `REPLACE_WITH_ADMIN_EMAIL` |
| Password | `Enter Password` |

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local development |
| `npm run build` | Production build |
| `npm run seed` | Seed admin + dummy data |
| `npm run lint` | ESLint |
| `npm run cap:sync` | Build + sync Capacitor iOS/Android |

## Branding

Application name is **Activity Mgmt**.

## Progress

See `docs/IMPLEMENTATION-PROGRESS.md` and `docs/DEV-ITEM.md`.

## Detailed Firebase setup

See **[docs/FIREBASE-SETUP.md](docs/FIREBASE-SETUP.md)** for step-by-step console instructions.


Pending:
Forgot password funcationality
IOS footer issue 

