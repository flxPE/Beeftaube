/** Einstellungen: Heimatort ändern und abmelden. */
import { router } from 'expo-router';
import { signOut } from 'firebase/auth';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { auth } from '../../lib/firebase';
import { colors, spacing } from '../../lib/theme';

export default function SettingsScreen() {
  const { user, profile } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.label}>Nutzername</Text>
        <Text style={styles.value}>@{profile?.username}</Text>
        <Text style={styles.label}>E-Mail</Text>
        <Text style={styles.value}>{user?.email}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Heimatort</Text>
        <Text style={styles.text}>
          Hier landen deine Tauben. Umzug oder Urlaub? Verschiebe deinen Taubenschlag einfach.
          Tauben, die schon fliegen, landen noch am alten Ort.
        </Text>
        <Button title="Heimatort ändern" variant="secondary" onPress={() => router.push('/home-location')} />
      </View>

      <Button title="Abmelden" variant="secondary" onPress={() => signOut(auth)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.md, gap: spacing.md, backgroundColor: colors.background },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: spacing.md, gap: spacing.xs },
  label: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase' },
  value: { fontSize: 17, color: colors.text, marginBottom: spacing.sm },
  text: { fontSize: 15, color: colors.text, marginBottom: spacing.sm, lineHeight: 21 },
});
