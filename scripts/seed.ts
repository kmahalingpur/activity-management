/**
 * Seed admin + demo agents/activities.
 *
 * Usage:
 *   1. Fill .env.local with Firebase web config
 *   2. Enable Email/Password auth + create Firestore
 *   3. Temporarily use open rules OR deploy firestore.rules after seeding with console
 *   4. npx tsx scripts/seed.ts
 *
 * Admin: REPLACE_WITH_ADMIN_EMAIL / your-admin-password
 */
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import { initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
} from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";

function loadEnvLocal() {
  const path = resolve(process.cwd(), ".env.local");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (!m) continue;
    const key = m[1].trim();
    const val = m[2].trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
};

if (!config.apiKey || !config.projectId) {
  console.error("Missing Firebase env. Copy .env.example → .env.local and fill values.");
  process.exit(1);
}

const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app);

const ADMIN = {
  email: "REPLACE_WITH_ADMIN_EMAIL",
  password: "<set password while running the script>",
  name: "Admin",
};

const DEMO_AGENTS = [
  { name: "River Adventures", phone: "XXXXXXXXXX", active: true },
  { name: "Blue Wave Travels", phone: "XXXXXXXXXX", active: true },
  { name: "Mountain Trails", phone: "XXXXXXXXXX", active: true },
  { name: "Green Valley Tours", phone: "XXXXXXXXXX", active: true },
];

async function ensureAdmin() {
  let uid: string;
  try {
    const cred = await createUserWithEmailAndPassword(
      auth,
      ADMIN.email,
      ADMIN.password
    );
    uid = cred.user.uid;
    console.log("Created admin auth user");
  } catch (e: unknown) {
    const code = (e as { code?: string }).code;
    if (code !== "auth/email-already-in-use") throw e;
    const cred = await signInWithEmailAndPassword(
      auth,
      ADMIN.email,
      ADMIN.password
    );
    uid = cred.user.uid;
    console.log("Admin auth user already exists — signed in");
  }

  await setDoc(
    doc(db, "users", uid),
    {
      name: ADMIN.name,
      email: ADMIN.email,
      role: "admin",
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  await setDoc(doc(db, "settings", "app"), {
    currency: "INR",
    activityTypes: ["BTG / KKG / ZRBG", "Zipline", "Short Raft", "Mid Raft"],
    expenseTypes: ["Vehicle", "Labour", "Food", "Fuel", "Maintenance", "Other"],
  });

  return uid;
}

async function seedAgents() {
  const existing = await getDocs(collection(db, "agents"));
  if (!existing.empty) {
    console.log("Agents already present — skipping agent seed");
    return existing.docs.map((d) => ({ id: d.id, ...(d.data() as { name: string }) }));
  }
  const ids: { id: string; name: string }[] = [];
  for (const a of DEMO_AGENTS) {
    const ref = await addDoc(collection(db, "agents"), {
      ...a,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    ids.push({ id: ref.id, name: a.name });
  }
  console.log(`Seeded ${ids.length} agents`);
  return ids;
}

async function seedActivities(
  adminUid: string,
  agents: { id: string; name: string }[]
) {
  const existing = await getDocs(
    query(collection(db, "activities"), where("createdBy", "==", adminUid))
  );
  if (existing.size >= 4) {
    console.log("Demo activities already present — skipping");
    return;
  }

  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const samples = [
    {
      agent: agents[0],
      stay: true,
      totalPax: 18,
      btgKkgZrbgPax: 6,
      ziplinePax: 4,
      shortRaftPax: 5,
      midRaftPax: 3,
      vehicleInfo: "KA 01 AB 1234",
      vehicleTrips: 2,
      labourSalary: 1500,
      amount: 8500,
      paidAmount: 6000,
      expenses: [
        { id: "e1", type: "Vehicle", amount: 1000, notes: "Transfer" },
        { id: "e2", type: "Labour", amount: 1500, notes: "Day crew" },
      ],
    },
    {
      agent: agents[1],
      stay: false,
      totalPax: 12,
      btgKkgZrbgPax: 4,
      ziplinePax: 3,
      shortRaftPax: 3,
      midRaftPax: 2,
      vehicleInfo: "KA 02 CD 5678",
      vehicleTrips: 1,
      labourSalary: 1000,
      amount: 5400,
      paidAmount: 5400,
      expenses: [{ id: "e3", type: "Food", amount: 800 }],
    },
    {
      agent: agents[2],
      stay: true,
      totalPax: 10,
      btgKkgZrbgPax: 2,
      ziplinePax: 2,
      shortRaftPax: 4,
      midRaftPax: 2,
      vehicleInfo: "",
      vehicleTrips: 0,
      labourSalary: 800,
      amount: 4200,
      paidAmount: 0,
      expenses: [{ id: "e4", type: "Fuel", amount: 500 }],
    },
    {
      agent: agents[3],
      stay: false,
      totalPax: 8,
      btgKkgZrbgPax: 2,
      ziplinePax: 2,
      shortRaftPax: 2,
      midRaftPax: 2,
      vehicleInfo: "KA 03 EF 9012",
      vehicleTrips: 1,
      labourSalary: 900,
      amount: 3600,
      paidAmount: 2000,
      expenses: [{ id: "e5", type: "Maintenance", amount: 300 }],
    },
  ];

  for (const s of samples) {
    const balanceAmount = Math.max(0, s.amount - s.paidAmount);
    const paymentStatus =
      balanceAmount === 0 && s.amount > 0
        ? "paid"
        : s.paidAmount > 0
          ? "partial"
          : "pending";
    const paymentHistory =
      s.paidAmount > 0
        ? [
            {
              id: crypto.randomUUID(),
              amount: s.paidAmount,
              method: s.paidAmount === s.amount ? "UPI" : "Cash",
              notes: "Seed initial payment",
              paidAt: today,
              collectedBy: adminUid,
              collectedByName: ADMIN.name,
            },
          ]
        : [];
    await addDoc(collection(db, "activities"), {
      activityDate: today,
      agentId: s.agent.id,
      agentNameSnapshot: s.agent.name,
      stay: s.stay,
      totalPax: s.totalPax,
      btgKkgZrbgPax: s.btgKkgZrbgPax,
      ziplinePax: s.ziplinePax,
      shortRaftPax: s.shortRaftPax,
      midRaftPax: s.midRaftPax,
      vehicleInfo: s.vehicleInfo,
      vehicleTrips: s.vehicleTrips,
      labourSalary: s.labourSalary,
      amount: s.amount,
      paidAmount: s.paidAmount,
      balanceAmount,
      paymentStatus,
      paymentHistory,
      expenses: s.expenses,
      notes: "Demo seed data — safe to delete",
      createdBy: adminUid,
      createdByName: ADMIN.name,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  console.log("Seeded demo activities");
}

async function main() {
  const uid = await ensureAdmin();
  const agents = await seedAgents();
  await seedActivities(uid, agents);
  console.log("\nSeed complete.");
  console.log(`Login: ${ADMIN.email} / ${ADMIN.password}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
