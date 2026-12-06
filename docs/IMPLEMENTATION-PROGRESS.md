# Implementation Progress — Activity Mgmt

**Last updated:** 2026-09-18  
**Target:** Phase 1 + Phase 2  
**Build:** `npm run build` ✅ passing  
**Admin seed:** `REPLACE_WITH_ADMIN_EMAIL` / `your-admin-password`

| # | Workstream | Status |
|---|---|---|
| 0 | Confirm decisions + Firebase checklist | ✅ Done |
| 1 | Next.js + Tailwind + UI primitives scaffold | ✅ Done |
| 2 | Firebase config, Auth, types, schemas, calculations | ✅ Done |
| 3 | Layout / nav + Login + Auth guard | ✅ Done |
| 4 | Agents CRUD + statement | ✅ Done |
| 5 | Activities CRUD (form, list, detail, edit, duplicate) | ✅ Done |
| 6 | Dashboard + Payments + Reports + Excel/PDF | ✅ Done |
| 7 | Phase 2 expenses/profit, users, charts, settings | ✅ Done |
| 8 | Dummy seed script (`npm run seed`) | ✅ Done |
| 9 | PWA manifest + Capacitor config + rules/indexes + README | ✅ Done |

## Follow-up (post page-agent merge)

- Restored PWA `manifest` + `themeColor` on root layout after late page agent overwrite
- Removed circular `--font-sans` CSS theme mapping
- `npm run build` still ✅
- **Collect pending payment:** card/detail/dashboard/payments actions + payment trail (`paymentHistory`) for multiple collections

## Your action required (Firebase)

1. Create Firebase project + Web app  
2. Enable **Email/Password** auth  
3. Create **Firestore** DB  
4. Copy config into `.env.local` (see `.env.example`)  
5. Deploy `firestore.rules` + `firestore.indexes.json`  
6. Run `npm run seed`  
7. Run `npm run dev` and sign in as admin  

### Env vars

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

## Dropdowns (locked)

- Expenses: Vehicle, Labour, Food, Fuel, Maintenance, Other  
- Payment status: paid, partial, pending  
- Roles: admin, staff  
- Stay: Yes / No  
- PAX: BTG / KKG / ZRBG, Zipline, Short Raft, Mid Raft  

## Remaining optional polish

- `npx cap add android` / `ios` after static export strategy  
- Service worker (next-pwa) if installability needs more than manifest  
- Production Firebase project separation  
