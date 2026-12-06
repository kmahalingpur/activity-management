# DEV ITEM — Activity Mgmt (Phase 1 + Phase 2)

**Status:** Phase 1+2 code complete — awaiting Firebase keys + `npm run seed`  
**Design:** `docs/superpowers/specs/2026-09-18-activity-mgmt-design.md`  
**Progress:** `docs/IMPLEMENTATION-PROGRESS.md`

---

## Confirmed decisions

| Topic | Decision |
|---|---|
| Phases | **Phase 1 + Phase 2** in this build |
| Data | Dummy / demo seed data |
| Admin user | `REPLACE_WITH_ADMIN_EMAIL` / `your-admin-password` |
| Dropdowns | Per build spec (expense types, payment status, stay, roles) |
| Brand | **Activity Mgmt** |
| Delete | Hard delete, Admin only |
| Labour vs expenses | Separate `labourSalary`; Net = Amount − sum(expenses) |

---

## Dropdown values (locked from build spec)

**Expense types:** Vehicle · Labour · Food · Fuel · Maintenance · Other  

**Payment status:** paid · partial · pending  

**Stay:** Yes / No (`boolean`)  

**Roles:** admin · staff  

**Activity PAX fields (labels):** BTG / KKG / ZRBG · Zipline · Short Raft · Mid Raft  

**Report date presets:** Today · This week · This month · Custom range  

**Dashboard date presets:** Today · Yesterday · Custom date range  

---

## Firebase details you must provide

Create a Firebase project (Dev first), then copy into `.env.local`:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

**Console setup checklist:**

1. Enable **Authentication → Email/Password**
2. Create **Firestore** database (production mode initially, then deploy our `firestore.rules`)
3. (Optional) Storage — not required for Phase 1/2
4. Register a **Web app** and copy the config keys above
5. After first deploy of rules/indexes: `firebase deploy --only firestore`

**Admin account:** Created via seed script (or manually in Auth console) as:

- Email: `REPLACE_WITH_ADMIN_EMAIL`
- Password: `your-admin-password`
- Firestore `users/{uid}`: `role: "admin"`, `active: true`

---

## Scope

Phase 1 + Phase 2 are in this build. Phase 3 is out of scope.
