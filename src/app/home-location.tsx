/** Heimatort später ändern, z. B. bei Umzug oder im Urlaub. */
import { router } from 'expo-router';

import { HomeLocationPicker } from '../components/HomeLocationPicker';
import { hasHome, useAuth } from '../lib/auth';

export default function ChangeHomeScreen() {
  const { user, profile } = useAuth();
  if (!user) return null;
  const initial = hasHome(profile) ? { latitude: profile!.homeLat!, longitude: profile!.homeLng! } : null;
  return (
    <HomeLocationPicker
      uid={user.uid}
      initial={initial}
      saveLabel="Neuen Heimatort speichern"
      onSaved={() => router.back()}
    />
  );
}
