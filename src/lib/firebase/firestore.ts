import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
  type Timestamp,
} from "firebase/firestore";
import { getDb } from "./config";
import type { Activity, ActivityExpense, Agent, AppSettings, AppUser, PaymentEntry } from "@/types";
import {
  calculateBalance,
  calculatePaymentStatus,
} from "@/lib/calculations";
import { ACTIVITY_TYPE_LABELS, EXPENSE_TYPES } from "@/lib/constants";

function toDate(value: Timestamp | Date | undefined): Date {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  return value.toDate();
}

export function activityDateToJs(activity: Activity): Date {
  return toDate(activity.activityDate as Timestamp | Date);
}

/* ---------- Agents ---------- */

export async function listAgents(includeInactive = true): Promise<Agent[]> {
  const q = query(collection(getDb(), "agents"), orderBy("name"));
  const snap = await getDocs(q);
  const agents = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Agent);
  return includeInactive ? agents : agents.filter((a) => a.active);
}

export async function getAgent(id: string): Promise<Agent | null> {
  const snap = await getDoc(doc(getDb(), "agents", id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Agent;
}

export async function createAgent(
  data: Omit<Agent, "id" | "createdAt" | "updatedAt">
) {
  const ref = await addDoc(collection(getDb(), "agents"), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateAgent(
  id: string,
  data: Partial<Omit<Agent, "id" | "createdAt">>
) {
  await updateDoc(doc(getDb(), "agents", id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

/* ---------- Activities ---------- */

export type ActivityFilters = {
  agentId?: string;
  paymentStatus?: string;
  startDate?: Date;
  endDate?: Date;
  search?: string;
};

export async function listActivities(
  filters: ActivityFilters = {},
  pageSize = 50,
  cursor?: QueryDocumentSnapshot<DocumentData>
): Promise<{ items: Activity[]; lastDoc: QueryDocumentSnapshot<DocumentData> | null }> {
  const constraints: QueryConstraint[] = [orderBy("activityDate", "desc")];

  if (filters.agentId) constraints.push(where("agentId", "==", filters.agentId));
  if (filters.paymentStatus)
    constraints.push(where("paymentStatus", "==", filters.paymentStatus));
  if (filters.startDate)
    constraints.push(where("activityDate", ">=", filters.startDate));
  if (filters.endDate)
    constraints.push(where("activityDate", "<=", filters.endDate));

  constraints.push(limit(pageSize));
  if (cursor) constraints.push(startAfter(cursor));

  const snap = await getDocs(query(collection(getDb(), "activities"), ...constraints));
  let items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Activity);

  if (filters.search) {
    const s = filters.search.toLowerCase();
    items = items.filter(
      (a) =>
        a.agentNameSnapshot.toLowerCase().includes(s) ||
        (a.vehicleInfo || "").toLowerCase().includes(s) ||
        (a.notes || "").toLowerCase().includes(s)
    );
  }

  const lastDoc = snap.docs.length ? snap.docs[snap.docs.length - 1] : null;
  return { items, lastDoc };
}

export async function getActivity(id: string): Promise<Activity | null> {
  const snap = await getDoc(doc(getDb(), "activities", id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Activity;
}

export type CreateActivityInput = {
  activityDate: Date;
  agentId: string;
  agentNameSnapshot: string;
  stay: boolean;
  totalPax: number;
  btgKkgZrbgPax: number;
  ziplinePax: number;
  shortRaftPax: number;
  midRaftPax: number;
  vehicleInfo?: string;
  vehicleTrips: number;
  labourSalary: number;
  amount: number;
  paidAmount: number;
  expenses: ActivityExpense[];
  notes?: string;
  createdBy: string;
  createdByName: string;
};

export async function createActivity(input: CreateActivityInput) {
  const balanceAmount = calculateBalance(input.amount, input.paidAmount);
  const paymentStatus = calculatePaymentStatus(input.amount, input.paidAmount);
  const paymentHistory: PaymentEntry[] =
    input.paidAmount > 0
      ? [
          {
            id: crypto.randomUUID(),
            amount: input.paidAmount,
            method: "Other",
            notes: "Initial payment on create",
            paidAt: new Date(),
            collectedBy: input.createdBy,
            collectedByName: input.createdByName,
          },
        ]
      : [];

  const ref = await addDoc(collection(getDb(), "activities"), {
    ...input,
    balanceAmount,
    paymentStatus,
    paymentHistory,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  invalidateActivityCache();
  return ref.id;
}

export async function updateActivity(
  id: string,
  input: Omit<CreateActivityInput, "createdBy" | "createdByName">
) {
  const balanceAmount = calculateBalance(input.amount, input.paidAmount);
  const paymentStatus = calculatePaymentStatus(input.amount, input.paidAmount);
  await updateDoc(doc(getDb(), "activities", id), {
    ...input,
    balanceAmount,
    paymentStatus,
    updatedAt: serverTimestamp(),
  });
  invalidateActivityCache();
}

export async function collectPayment(opts: {
  activityId: string;
  amount: number;
  method: string;
  notes?: string;
  collectedBy: string;
  collectedByName: string;
}): Promise<Activity> {
  const activity = await getActivity(opts.activityId);
  if (!activity) throw new Error("Activity not found");

  const collectAmount = Number(opts.amount);
  if (!(collectAmount > 0)) throw new Error("Enter an amount greater than 0");

  const due = calculateBalance(activity.amount, activity.paidAmount);
  if (due <= 0) throw new Error("Nothing pending for this activity");
  if (collectAmount > due + 0.001) {
    throw new Error(`Cannot collect more than pending (${due})`);
  }

  const trimmedNotes = opts.notes?.trim();
  const entry: PaymentEntry = {
    id: crypto.randomUUID(),
    amount: collectAmount,
    method: opts.method || "Cash",
    paidAt: new Date(),
    collectedBy: opts.collectedBy,
    collectedByName: opts.collectedByName,
    ...(trimmedNotes ? { notes: trimmedNotes } : {}),
  };

  const paymentHistory = [...(activity.paymentHistory || [])];
  if (paymentHistory.length === 0 && activity.paidAmount > 0) {
    paymentHistory.push({
      id: crypto.randomUUID(),
      amount: activity.paidAmount,
      method: "Other",
      notes: "Previously recorded payment",
      paidAt: activity.createdAt || new Date(),
      collectedBy: activity.createdBy,
      collectedByName: activity.createdByName,
    });
  }
  paymentHistory.push(entry);

  const paidAmount = paymentHistory.reduce((s, p) => s + p.amount, 0);
  const balanceAmount = calculateBalance(activity.amount, paidAmount);
  const paymentStatus = calculatePaymentStatus(activity.amount, paidAmount);

  await updateDoc(doc(getDb(), "activities", opts.activityId), {
    paymentHistory,
    paidAmount,
    balanceAmount,
    paymentStatus,
    updatedAt: serverTimestamp(),
  });
  invalidateActivityCache();

  return {
    ...activity,
    paymentHistory,
    paidAmount,
    balanceAmount,
    paymentStatus,
  };
}

export async function deleteActivity(id: string) {
  await deleteDoc(doc(getDb(), "activities", id));
  invalidateActivityCache();
}

const activityRangeCache = new Map<string, { at: number; items: Activity[] }>();
const ACTIVITY_CACHE_TTL_MS = 20_000;

function rangeCacheKey(startDate: Date, endDate: Date, agentId?: string) {
  return `${startDate.getTime()}:${endDate.getTime()}:${agentId || ""}`;
}

export function invalidateActivityCache() {
  activityRangeCache.clear();
}

export function peekActivitiesInRange(
  startDate: Date,
  endDate: Date,
  agentId?: string
): Activity[] | null {
  const cached = activityRangeCache.get(
    rangeCacheKey(startDate, endDate, agentId)
  );
  if (!cached) return null;
  if (Date.now() - cached.at >= ACTIVITY_CACHE_TTL_MS) return null;
  return cached.items;
}

export async function listActivitiesInRange(
  startDate: Date,
  endDate: Date,
  agentId?: string
): Promise<Activity[]> {
  const key = rangeCacheKey(startDate, endDate, agentId);
  const cached = activityRangeCache.get(key);
  if (cached && Date.now() - cached.at < ACTIVITY_CACHE_TTL_MS) {
    return cached.items;
  }

  const constraints: QueryConstraint[] = [
    where("activityDate", ">=", startDate),
    where("activityDate", "<=", endDate),
    orderBy("activityDate", "desc"),
  ];
  if (agentId) constraints.splice(2, 0, where("agentId", "==", agentId));
  const snap = await getDocs(query(collection(getDb(), "activities"), ...constraints));
  const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Activity);
  activityRangeCache.set(key, { at: Date.now(), items });
  return items;
}

/* ---------- Users ---------- */

export async function listUsers(): Promise<AppUser[]> {
  const snap = await getDocs(query(collection(getDb(), "users"), orderBy("name")));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AppUser);
}

export async function upsertUserProfile(
  uid: string,
  data: {
    name: string;
    email: string;
    role: AppUser["role"];
    active: boolean;
  }
) {
  await setDoc(
    doc(getDb(), "users", uid),
    { ...data, updatedAt: serverTimestamp(), createdAt: serverTimestamp() },
    { merge: true }
  );
}

export async function updateUserProfile(
  uid: string,
  data: Partial<Pick<AppUser, "name" | "role" | "active">>
) {
  await updateDoc(doc(getDb(), "users", uid), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

/* ---------- Settings ---------- */

export async function getAppSettings(): Promise<AppSettings> {
  const snap = await getDoc(doc(getDb(), "settings", "app"));
  if (!snap.exists()) {
    return {
      currency: "INR",
      activityTypes: [...ACTIVITY_TYPE_LABELS],
      expenseTypes: [...EXPENSE_TYPES],
    };
  }
  return snap.data() as AppSettings;
}

export async function ensureDefaultSettings() {
  const ref = doc(getDb(), "settings", "app");
  const snap = await getDoc(ref);
  if (snap.exists()) return;
  await setDoc(ref, {
    currency: "INR",
    activityTypes: [...ACTIVITY_TYPE_LABELS],
    expenseTypes: [...EXPENSE_TYPES],
  });
}

export async function updateExpenseTypes(expenseTypes: string[]) {
  const cleaned = expenseTypes
    .map((t) => t.trim())
    .filter(Boolean);
  const unique = Array.from(new Set(cleaned));
  if (unique.length === 0) {
    throw new Error("At least one expense type is required");
  }
  const ref = doc(getDb(), "settings", "app");
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      currency: "INR",
      activityTypes: [...ACTIVITY_TYPE_LABELS],
      expenseTypes: unique,
    });
    return unique;
  }
  await updateDoc(ref, { expenseTypes: unique });
  return unique;
}
