/** Onboarding Schritt 2: Heimatort auf der Karte festlegen. */
import { HomeLocationPicker } from '../../components/HomeLocationPicker';
import { useAuth } from '../../lib/auth';

export default function OnboardingHomeScreen() {
  const { user } = useAuth();
  if (!user) return null;
  // Nach dem Speichern leitet _layout.tsx automatisch in die App weiter.
  return <HomeLocationPicker uid={user.uid} saveLabel="Taubenschlag hier bauen" onSaved={() => {}} />;
}
