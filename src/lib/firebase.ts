/**
 * Verbindung zu Firebase.
 *
 * Hier wird Firebase genau einmal gestartet. Alle anderen Dateien importieren
 * `auth`, `db`, `storage` und `functions` von hier.
 *
 * Die Zugangsdaten kommen aus der Datei `.env` (siehe `.env.example` und README).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
// getReactNativePersistence gibt es nur im React-Native-Teil von Firebase.
// TypeScript kennt ihn deshalb nicht von selbst, siehe src/types/firebase-auth-rn.d.ts.
import { getAuth, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

/** true, wenn die .env-Datei ausgefüllt ist. Sonst zeigt die App einen Hinweis. */
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

// Beim schnellen Neuladen (Fast Refresh) läuft diese Datei mehrmals.
// Darum nur starten, wenn noch keine App existiert.
const isFirstStart = getApps().length === 0;
export const app = isFirstStart ? initializeApp(firebaseConfig) : getApp();

// Login merken: Ohne AsyncStorage müsste man sich nach jedem App-Start neu einloggen.
export const auth: Auth = isFirstStart
  ? initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })
  : getAuth(app);

export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(
  app,
  process.env.EXPO_PUBLIC_FIREBASE_FUNCTIONS_REGION ?? 'europe-west3',
);
