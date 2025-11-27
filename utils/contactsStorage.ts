import {
  addContact as addContactFs,
  deleteContact as deleteContactFs,
  subscribeToContacts,
  updateContact as updateContactFs,
} from '@/services/contactsService';
import { Contact } from '@/types/contact';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Firestore-backed contacts storage with a similar API used by screens
class ContactsStorage {
  private contacts: Contact[] = [];
  private listeners: ((contacts: Contact[]) => void)[] = [];
  private unsubscribeFs?: () => void;
  private loadedFromLocal = false;

  private static STORAGE_KEY = '@safeconnect_contacts_v1';

  constructor() {
    // Preload locally cached contacts on startup (fire-and-forget)
    void this.loadFromLocal();
  }

  // Lazy subscribe on first listener to avoid attaching without consumers

  getContacts(): Contact[] {
    // Ensure local cache is attempted if not yet loaded
    if (!this.loadedFromLocal) {
      void this.loadFromLocal();
    }
    return [...this.contacts];
  }

  async addContact(contact: Omit<Contact, 'id'>): Promise<Contact> {
    const created = await addContactFs({
      name: contact.name,
      phone: contact.phone,
      relation: contact.relation,
    });
    // Snapshot listener will refresh contacts; return created for UI messages
    return created;
  }

  async removeContact(id: string): Promise<boolean> {
    await deleteContactFs(id);
    // Snapshot will update contacts; return true to match previous behavior
    return true;
  }

  async updateContact(id: string, data: Partial<Omit<Contact, 'id'>>): Promise<void> {
    await updateContactFs(id, data);
  }

  subscribe(listener: (contacts: Contact[]) => void): () => void {
    this.listeners.push(listener);

    // Attach Firestore subscription if not already
    if (!this.unsubscribeFs) {
      this.unsubscribeFs = subscribeToContacts((contacts) => {
        this.contacts = contacts;
        this.notifyListeners();
        // Persist latest contacts locally for offline SOS
        void this.saveToLocal();
      });
    }

    // Emit current cache immediately
    listener([...this.contacts]);

    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
      if (this.listeners.length === 0 && this.unsubscribeFs) {
        this.unsubscribeFs();
        this.unsubscribeFs = undefined;
      }
    };
  }

  private notifyListeners(): void {
    const snapshot = [...this.contacts];
    this.listeners.forEach(listener => listener(snapshot));
  }

  private async loadFromLocal(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(ContactsStorage.STORAGE_KEY);
      if (raw) {
        const parsed: Contact[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.contacts = parsed;
          this.notifyListeners();
        }
      }
    } catch {
      // Silently ignore local load errors
    } finally {
      this.loadedFromLocal = true;
    }
  }

  private async saveToLocal(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        ContactsStorage.STORAGE_KEY,
        JSON.stringify(this.contacts)
      );
    } catch {
      // Silently ignore local save errors
    }
  }
}

export const contactsStorage = new ContactsStorage();