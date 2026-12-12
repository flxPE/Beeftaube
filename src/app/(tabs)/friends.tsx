/**
 * Freunde hinzufügen: per Nutzername oder per QR-Code.
 * Der eigene QR-Code enthält einen Link wie beeftaube://add/felix_taube.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Button, ErrorText, Input } from '../../components/ui';
import { addContact, qrValueFor } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { colors, spacing } from '../../lib/theme';

export default function FriendsScreen() {
  const { user, profile } = useAuth();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!user || !profile) return null;

  async function add() {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const added = await addContact(user!.uid, profile!.username, name, 'name');
      setSuccess(`@${added} ist jetzt in deinem Taubenschlag.`);
      setName('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Das hat nicht geklappt.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Per Nutzername</Text>
        <Input
          placeholder="@nutzername"
          autoCapitalize="none"
          autoCorrect={false}
          value={name}
          onChangeText={setName}
        />
        <ErrorText>{error}</ErrorText>
        {success ? <Text style={styles.success}>{success}</Text> : null}
        <Button title="Hinzufügen" onPress={add} loading={busy} disabled={name.length < 3} />
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Per QR-Code</Text>
        <Text style={styles.text}>Lass deinen Code scannen oder scanne den Code deines Gegenübers.</Text>
        <View style={styles.qr}>
          <QRCode value={qrValueFor(profile.username)} size={200} />
          <Text style={styles.username}>@{profile.username}</Text>
        </View>
        <Button title="Code scannen" variant="secondary" onPress={() => router.push('/scan')} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  text: { fontSize: 15, color: colors.muted },
  success: { fontSize: 14, color: colors.primaryDark },
  qr: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  username: { fontSize: 16, fontWeight: '600', color: colors.text },
});
