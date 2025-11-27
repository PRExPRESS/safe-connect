import { firebaseConfig } from '@/constants/firebase';
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Auth (React Native automatically uses AsyncStorage for persistence)
const auth = getAuth(app);

// Initialize Realtime Database (For Location/SOS)
const database = getDatabase(app);

// Initialize Firestore (For feedback and structured data)
const firestore = getFirestore(app);

export { auth, database, firestore };
