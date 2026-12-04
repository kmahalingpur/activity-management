import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirebaseAuth, getDb, isFirebaseConfigured } from "./config";
import type { AppUser } from "@/types";
import type { UserRole } from "@/lib/constants";

export { isFirebaseConfigured };

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(getFirebaseAuth(), callback);
}

export async function loginWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(getFirebaseAuth(), email, password);
}

export async function logout() {
  return signOut(getFirebaseAuth());
}

export async function resetPassword(email: string) {
  return sendPasswordResetEmail(getFirebaseAuth(), email);
}

export async function fetchAppUser(uid: string): Promise<AppUser | null> {
  const snap = await getDoc(doc(getDb(), "users", uid));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as AppUser;
}

export async function ensureUserProfile(
  uid: string,
  data: { name: string; email: string; role: UserRole; active?: boolean }
) {
  const ref = doc(getDb(), "users", uid);
  const existing = await getDoc(ref);
  if (existing.exists()) return;
  await setDoc(ref, {
    name: data.name,
    email: data.email,
    role: data.role,
    active: data.active ?? true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/** Create Auth user without switching the current session (secondary app).
 *  If the email already exists in Auth (orphan from a failed profile write),
 *  signs in on the secondary app with the given password and returns that uid
 *  so the caller can upsert the Firestore profile.
 */
export async function createAuthUser(
  email: string,
  password: string
): Promise<string> {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
  };
  const secondary = initializeApp(config, `secondary-${Date.now()}`);
  const secondaryAuth = getAuth(secondary);
  try {
    try {
      const cred = await createUserWithEmailAndPassword(
        secondaryAuth,
        email,
        password
      );
      return cred.user.uid;
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: string }).code)
          : "";
      if (code !== "auth/email-already-in-use") throw err;

      // Auth user exists but may lack a Firestore profile — recover uid.
      const existing = await signInWithEmailAndPassword(
        secondaryAuth,
        email,
        password
      );
      const uid = existing.user.uid;
      await signOut(secondaryAuth);
      return uid;
    }
  } finally {
    await deleteApp(secondary);
  }
}
