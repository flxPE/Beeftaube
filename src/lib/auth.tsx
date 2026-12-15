/**
 * Login-Zustand für die ganze App.
 *
 * `AuthProvider` hört auf Firebase Auth und auf das eigene Profil in Firestore.
 * Jeder Bildschirm kann mit `useAuth()` nachsehen, wer eingeloggt ist.
 */
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { auth, db } from './firebase';
import type { UserProfile } from './types';

type AuthState = {
  /** Firebase-Nutzer oder null, wenn niemand eingeloggt ist. */
  user: User | null;
  /** Profil aus users/{uid}. null, solange noch kein Nutzername gewählt wurde. */
  profile: UserProfile | null;
  /** true, solange wir noch nicht wissen, ob jemand eingeloggt ist. */
  loading: boolean;
};

const AuthContext = createContext<AuthState>({ user: null, profile: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);

  // 1. Wer ist eingeloggt?
  useEffect(() => {
    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
  }, []);

  // 2. Sobald jemand eingeloggt ist: Profil live mitlesen.
  useEffect(() => {
    if (!user) {
      setProfile(null);
      setProfileReady(true);
      return;
    }
    setProfileReady(false);
    return onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        setProfile(snap.exists() ? (snap.data() as UserProfile) : null);
        setProfileReady(true);
      },
      (error) => {
        console.warn('Profil konnte nicht geladen werden', error);
        setProfileReady(true);
      },
    );
  }, [user]);

  const loading = !authReady || !profileReady;
  return <AuthContext.Provider value={{ user, profile, loading }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

/** Hat die Person schon einen Heimatort gesetzt? */
export function hasHome(profile: UserProfile | null) {
  return typeof profile?.homeLat === 'number' && typeof profile?.homeLng === 'number';
}
