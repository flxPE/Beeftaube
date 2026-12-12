/** Onboarding Schritt 1: einen eindeutigen Nutzernamen wählen. */
import { signOut } from 'firebase/auth';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, ErrorText, Input } from '../../components/ui';
import { normalizeUsername, registerUsername } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { auth } from '../../lib/firebase';
import { colors, spacing } from '../../lib/theme';

export default function UsernameScreen() {
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      await registerUsername(user.uid, name);
      // Sobald das Profil existiert, springt _layout.tsx zum nächsten Schritt.
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Das hat nicht geklappt.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Wie sollen dich deine Freunde finden?</Text>
      <Text style={styles.text}>
        Dein Nutzername ist öffentlich. Andere können dich damit oder über deinen QR-Code
        hinzufügen. Er lässt sich später nicht mehr ändern.
      </Text>
      <Input
        placeholder="z. B. felix_taube"
        autoCapitalize="none"
        autoCorrect={false}
        value={name}
        onChangeText={(t) => setName(normalizeUsername(t))}
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Weiter" onPress={save} loading={busy} disabled={name.length < 3} />
      <Button title="Abmelden" variant="secondary" onPress={() => signOut(auth)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  text: { fontSize: 15, color: colors.muted, lineHeight: 21 },
});
