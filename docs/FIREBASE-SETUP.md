# Firebase setup — Activity Mgmt (detailed)

Use a **Development** Firebase project first. Create a separate Production project later.

---

## 1. Create a Firebase project

1. Open [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** (or **Create a project**).
3. Project name suggestion: `activity-mgmt-dev`.
4. Google Analytics: optional (you can disable for a simpler setup).
5. Finish and open the project.

---

## 2. Register a Web app

1. In Project Overview, click the **Web** icon (`</>`).
2. App nickname: `Activity Mgmt Web`.
3. **Do not** check Firebase Hosting yet (optional later).
4. Click **Register app**.
5. You will see a config object like:

```js
const firebaseConfig = {
  apiKey: "...",
  authDomain: "activity-mgmt-dev.firebaseapp.com",
  projectId: "activity-mgmt-dev",
  storageBucket: "activity-mgmt-dev.appspot.com",
  messagingSenderId: "...",
  appId: "1:...:web:...",
};
```

6. Keep this tab open — you will copy these into `.env.local`.

You can always find it again:

**Project settings** (gear) → **Your apps** → Web app → **SDK setup and configuration** → **Config**.

---

## 3. Enable Email/Password authentication

1. Left sidebar → **Build** → **Authentication**.
2. Click **Get started**.
3. Open the **Sign-in method** tab.
4. Click **Email/Password**.
5. Enable the first toggle (**Email/Password**).
6. Leave **Email link (passwordless)** disabled.
7. **Save**.

Do **not** enable public registration in the app — users are created by admin / seed only.

---

## 4. Create Cloud Firestore

1. Left sidebar → **Build** → **Firestore Database**.
2. Click **Create database**.
3. Location: pick the closest region (e.g. `asia-south1` for India). **This cannot be changed later.**
4. Start in **production mode** (recommended) — we will paste our rules next.
   - If you choose **test mode**, remember it expires after ~30 days and is open to the world; switch to our rules ASAP.
5. Click **Create**.

### Collections you will get after seeding

| Collection | Purpose |
|---|---|
| `users` | Profiles + roles (`admin` / `staff`) |
| `agents` | Travel agents |
| `activities` | Daily activity records |
| `settings/app` | Currency + dropdown lists |

---

## 5. Deploy security rules

### Option A — Firebase Console (fastest)

1. Firestore → **Rules** tab.
2. Replace everything with the contents of the project file:  
   [`firestore.rules`](../firestore.rules)
3. **Publish**.

### Option B — Firebase CLI

```bash
# once
npm install -g firebase-tools
firebase login
firebase init firestore
# select existing project, use existing firestore.rules and firestore.indexes.json

firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
```

---

## 6. Deploy indexes

Compound queries need indexes defined in [`firestore.indexes.json`](../firestore.indexes.json).

**CLI (recommended):**

```bash
firebase deploy --only firestore:indexes
```

**Or** run the app, trigger a filtered query, and click the index-creation link in the browser console / Firebase error message.

Wait until indexes show **Enabled** in Firestore → **Indexes**.

---

## 7. Add config to the app

From the project root:

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=paste_apiKey
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=paste_authDomain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=paste_projectId
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=paste_storageBucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=paste_messagingSenderId
NEXT_PUBLIC_FIREBASE_APP_ID=paste_appId
```

| Env variable | Firebase config field |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `appId` |

**Important**

- Never commit `.env.local` (already gitignored).
- Restart the Next.js server after changing env vars.

---

## 8. Seed admin + dummy data

With `.env.local` filled and Firestore rules published:

```bash
npm install
npm run seed
```

This will:

1. Create Auth user **`REPLACE_WITH_ADMIN_EMAIL`** / **`your-admin-password`**
2. Create Firestore `users/{uid}` with `role: "admin"`
3. Create `settings/app` (INR + expense/activity types)
4. Seed 4 demo agents + sample activities (skipped if already present)

Expected terminal output includes:

```text
Seed complete.
Login: REPLACE_WITH_ADMIN_EMAIL / your-admin-password
```

### If seed fails with permission errors

1. Confirm rules are published (see step 5).
2. Confirm Email/Password is enabled.
3. Confirm env vars match the same Firebase project.
4. Temporarily (dev only) you can set open rules, run seed, then republish `firestore.rules`:

```
allow read, write: if true;  // DEV ONLY — remove immediately after seed
```

---

## 9. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) → redirected to login.

| Field | Value |
|---|---|
| Email | `REPLACE_WITH_ADMIN_EMAIL` |
| Password | `your-admin-password` |

After login you should land on **/dashboard** with demo metrics.

---

## 10. Authorized domains (local + deploy)

Authentication → **Settings** → **Authorized domains** should include:

- `localhost` (default)
- Your production domain later (e.g. `your-app.vercel.app`)

---

## 11. Production checklist (later)

1. Create a second Firebase project (`activity-mgmt-prod`).
2. Repeat Auth + Firestore + rules + indexes.
3. Use a separate `.env` / Vercel env for production keys.
4. Change the admin password after first login.
5. Do **not** run seed against production unless you intend to.

---

## 12. What you do **not** need for Phase 1/2

- Firebase Storage (optional later for receipts)
- Cloud Functions
- Analytics / Crashlytics
- Phone auth / Google sign-in

---

## Quick verification checklist

- [ ] Web app registered; 6 config values in `.env.local`
- [ ] Email/Password sign-in enabled
- [ ] Firestore created in chosen region
- [ ] `firestore.rules` published
- [ ] Indexes enabled (or deploy started)
- [ ] `npm run seed` succeeded
- [ ] Login works with admin credentials
- [ ] Dashboard shows demo activities

---

## Troubleshooting

| Symptom | Likely fix |
|---|---|
| “Firebase is not configured” on login | `.env.local` missing/empty; restart `npm run dev` |
| `auth/operation-not-allowed` | Enable Email/Password in Authentication |
| `permission-denied` | Publish `firestore.rules`; ensure user doc exists with `active: true` |
| Login succeeds then kicked out | No `users/{uid}` doc or `active: false` — re-run seed |
| Query failed / needs index | Open the error link or deploy `firestore.indexes.json` |
| Seed says email already in use | Fine — script signs in and updates profile |

Need help after this: paste the exact error message (no secrets) and which step you were on.
