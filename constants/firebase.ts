// Firebase Configuration Constants
// Store sensitive keys in .env file and reference them here

export const FIREBASE_CONFIG = {
  API_KEY: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "AIzaSyAAnz5SWs8XdoTxkb1r0iMKzcavDyng668",
  AUTH_DOMAIN: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "safe-connect-cbed1.firebaseapp.com",
  DATABASE_URL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL || "https://safe-connect-cbed1-default-rtdb.firebaseio.com/",
  PROJECT_ID: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "safe-connect-cbed1",
  STORAGE_BUCKET: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "safe-connect-cbed1.firebasestorage.app",
  MESSAGING_SENDER_ID: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "686787724444",
  APP_ID: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "1:686787724444:web:89cb568c4e385143249959"
};

// Firebase config object ready for initialization
export const firebaseConfig = {
  apiKey: FIREBASE_CONFIG.API_KEY,
  authDomain: FIREBASE_CONFIG.AUTH_DOMAIN,
  databaseURL: FIREBASE_CONFIG.DATABASE_URL,
  projectId: FIREBASE_CONFIG.PROJECT_ID,
  storageBucket: FIREBASE_CONFIG.STORAGE_BUCKET,
  messagingSenderId: FIREBASE_CONFIG.MESSAGING_SENDER_ID,
  appId: FIREBASE_CONFIG.APP_ID
};