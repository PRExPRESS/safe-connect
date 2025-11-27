import { Contact } from "@/types/contact";
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
} from "firebase/firestore";
import { auth, firestore } from "./firebaseConfig";

export interface ContactCreateInput {
  name: string;
  phone: string;
  relation?: string;
}

export interface ContactUpdateInput {
  name?: string;
  phone?: string;
  relation?: string;
}

function getUserContactsCollection(uid: string) {
  return collection(firestore, "users", uid, "contacts");
}

/**
 * Lists contacts for the given user from Firestore.
 * @param uid - Optional user ID; defaults to the currently authenticated user.
 * @returns Array of contacts sorted by creation time ascending.
 */
export async function listContacts(uid?: string): Promise<Contact[]> {
  const userId = uid || auth.currentUser?.uid;
  if (!userId) return [];
  const q = query(getUserContactsCollection(userId), orderBy("createdAt", "asc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
}

/**
 * Subscribes to real-time updates of the user's contacts.
 * Emits the current list immediately and on subsequent changes.
 * @param callback - Invoked with the latest contacts list.
 * @param uid - Optional user ID; defaults to the currently authenticated user.
 * @returns Unsubscribe function to stop listening.
 */
export function subscribeToContacts(
  callback: (contacts: Contact[]) => void,
  uid?: string
): () => void {
  const userId = uid || auth.currentUser?.uid;
  if (!userId) {
    // Emit empty and no-op unsubscribe
    callback([]);
    return () => {};
  }
  const q = query(getUserContactsCollection(userId), orderBy("createdAt", "asc"));
  const unsub = onSnapshot(q, (snap) => {
    const contacts: Contact[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
    callback(contacts);
  });
  return unsub;
}

/**
 * Adds a new contact to Firestore for the user.
 * @param input - Contact payload with name, phone, and optional relation.
 * @param uid - Optional user ID; defaults to the current user.
 * @returns The newly created contact (optimistic object; server timestamps applied).
 */
export async function addContact(input: ContactCreateInput, uid?: string): Promise<Contact> {
  const userId = uid || auth.currentUser?.uid;
  if (!userId) throw new Error("Not authenticated");

  const payload = {
    name: input.name,
    phone: input.phone,
    relation: input.relation || "Other",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const ref = await addDoc(getUserContactsCollection(userId), payload);
  // createdAt is serverTimestamp; optimistic local object
  return { id: ref.id, name: payload.name, phone: payload.phone, relation: payload.relation };
}

/**
 * Updates an existing contact in Firestore.
 * @param id - Contact document ID.
 * @param input - Partial fields to update.
 * @param uid - Optional user ID; defaults to the current user.
 */
export async function updateContact(id: string, input: ContactUpdateInput, uid?: string): Promise<void> {
  const userId = uid || auth.currentUser?.uid;
  if (!userId) throw new Error("Not authenticated");
  const ref = doc(firestore, "users", userId, "contacts", id);
  await updateDoc(ref, { ...input, updatedAt: serverTimestamp() });
}

/**
 * Deletes a contact from Firestore.
 * @param id - Contact document ID.
 * @param uid - Optional user ID; defaults to the current user.
 */
export async function deleteContact(id: string, uid?: string): Promise<void> {
  const userId = uid || auth.currentUser?.uid;
  if (!userId) throw new Error("Not authenticated");
  const ref = doc(firestore, "users", userId, "contacts", id);
  await deleteDoc(ref);
}
