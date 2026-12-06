# Activity Mgmt — Design Spec

**Date:** 2026-09-18  
**Status:** Ready for user review (implementation gated on confirmation)  
**Sources:** `docs/DEV-ITEM.md`

---

## 1. Purpose

A small **Activity Mgmt** app for 2–5 users. Mobile-first operations for activities, agents, payments, expenses, and reports. Low-cost Firebase backend.

## 2. Locked decisions

| Decision | Choice |
|---|---|
| Approach | Spec-order vertical slices (Firebase early) |
| Data start | Greenfield + removable demo seed |
| Phases | Phase 1 first; Phase 2 after Phase 1 acceptance |
| Auth | Firebase email/password; no public registration |
| Roles | `admin` \| `staff` |
| Delete | Hard delete, admin only (Phase 1) |
| Currency | INR, centralized formatter |
| Backend | No custom server in Phase 1/2 |
| Brand | **Activity Mgmt** only |

## 3. Architecture

```text
Browser / PWA / Capacitor WebView
        │
        ▼
Next.js App Router (TypeScript, Tailwind, shadcn/ui)
        │
        ├── Firebase Auth
        └── Cloud Firestore
              ├── users
              ├── agents
              ├── activities
              └── settings/app
```

- Client-side Excel/PDF export
- PWA primary distribution; Capacitor wraps the same web app
- Calculations only in `lib/calculations/`
- Firebase access only in `lib/firebase/`
- Zod + React Hook Form for forms

## 4. Data model

### users/{userId}
`name`, `email`, `role: admin|staff`, `active`, `createdAt`, `updatedAt`

### agents/{agentId}
`name`, `phone?`, `email?`, `notes?`, `active`, `createdAt`, `updatedAt`

### activities/{activityId}
- `activityDate`, `agentId`, `agentNameSnapshot`, `stay: boolean`
- `totalPax`, `btgKkgZrbgPax`, `ziplinePax`, `shortRaftPax`, `midRaftPax`
- `vehicleInfo?`, `vehicleTrips`, `labourSalary`
- `amount`, `paidAmount`, `balanceAmount`, `paymentStatus: paid|partial|pending`
- `expenses: { id, type, amount, notes? }[]`
- `notes?`, `createdBy`, `createdByName`, `createdAt`, `updatedAt`

### settings/app
`currency: "INR"`, `activityTypes: string[]`, `expenseTypes: string[]`

### Business rules
1. `btg + zipline + shortRaft + midRaft === totalPax` or block save  
2. `balanceAmount = max(0, amount - paidAmount)`; paid ≤ amount  
3. Status: paid (balance 0) · partial (paid > 0 && balance > 0) · pending (paid 0 && amount > 0)  
4. Net (Phase 2): `amount - sum(expenses)` — `labourSalary` is **not** auto-added to expenses (avoids double-count)

## 5. Screens & routes

| Route | Phase | Notes |
|---|---|---|
| `/login` | 1 | Email/password, show/hide, forgot password |
| `/dashboard` | 1 (+2 polish) | Today metrics, recent, sticky Add |
| `/activities` | 1 | Search, date/agent/status filters; cards mobile / table desktop |
| `/activities/new` · `[id]` · `[id]/edit` | 1 | Shared `ActivityForm` |
| `/agents` · `new` · `[id]` · `[id]/edit` | 1 | Soft deactivate |
| `/agents/[id]/statement` | 2 | Date range + Excel/PDF |
| `/payments` | 1 | Outstanding + agent-wise |
| `/reports` | 1 basic / 2 rich | Excel (1), PDF + charts (2) |
| `/settings` · `users` · `general` | 2 users | Admin-only users |

**Nav:** Mobile bottom — Home · Activities · Add · Payments · More. Desktop sidebar — Dashboard · Activities · Agents · Payments · Reports · Settings.

## 6. AuthZ (Firestore rules)

- Unauthenticated: no data access  
- Authenticated: read activities/agents/settings as permitted  
- Staff: create/edit activities; cannot manage users; cannot delete activities  
- Admin: full CRUD including deletes + user management  
- Never trust UI-only role checks

## 7. Query / cost strategy

- Prefer one-shot queries over realtime listeners  
- Date-range queries for dashboard/reports  
- Paginate/load-more activity lists  
- Compound indexes as needed  
- Target: very low Firebase usage (2–5 users)

## 8. UI system

- shadcn/ui + Lucide  
- Domain components: `ActivityCard`, `ActivityForm`, `PaxBreakdown`, `PaymentSummary`, `ExpenseList`, `AgentSelector`, `DateRangeFilter`, `ReportSummary`  
- Every list/page: loading skeleton · empty CTA · friendly error + retry  
- Light/neutral base, one accent, dark mode supported, large touch targets  
- Not ERP/accounting aesthetic

## 9. Phase 1 deliverables

Working Next.js app · Auth · Agents · Activities CRUD · Dashboard · Payments · Basic reports · Excel export · Firestore rules/indexes · PWA · Capacitor Android/iOS scaffold · seed data · `.env.example` · README (setup, Firebase, deploy, APK)

## 10. Phase 2 deliverables

Multi-expense + profitability · Agent statements · PDF · richer reports · user management · release APK docs · backup/export docs

## 11. Explicit non-goals (Phase 3)

Offline-first, WhatsApp, reminders, receipts, vehicle/labour masters, audit logs, multi-location, Cloud Functions, push notifications.

## 12. Implementation order (Phase 1)

1. Next.js + TS  
2. Tailwind + shadcn + Lucide  
3. Layout / nav  
4. Firebase config  
5. Auth + guard  
6. Types / Zod schemas  
7. Calculation utils  
8. Agents  
9. Activity form  
10. Activity list/detail  
11. Dashboard  
12. Payments  
13. Reports + Excel  
14. PWA  
15. Capacitor  
16. Rules/indexes  
17. Seed + README  

## 13. Confirmation gate

Reply **Confirm build** to start Step 1.

Optional overrides: data import later · soft delete · continue into Phase 2 in same session after Phase 1 acceptance.
