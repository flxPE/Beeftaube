/**
 * Login und Registrierung per E-Mail und Passwort.
 *
 * Google- und Apple-Login kommen später: Sie funktionieren in Expo Go nicht
 * und brauchen einen Development Build (siehe Konzept, Meilenstein 2).
 */
import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, ErrorText, Input } from '../components/ui';
import { auth } from '../lib/firebase';
import { colors, spacing } from '../lib/theme';

/** Übersetzt die englischen Firebase-Fehler in verständliches Deutsch. */
function germanError(error: unknown) {
  const code = error instanceof FirebaseError ? error.code : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Diese E-Mail-Adresse sieht nicht richtig aus.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-Mail oder Passwort stimmt nicht.';
    case 'auth/email-already-in-use':
      return 'Mit dieser E-Mail gibt es schon ein Konto. Melde dich an.';
    case 'auth/weak-password':
      return 'Das Passwort braucht mindestens 6 Zeichen.';
    case 'auth/network-request-failed':
      return 'Keine Internetverbindung.';
    default:
      return 'Das hat nicht geklappt. Versuch es noch einmal.';
  }
}

export default function LoginScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function submit() {
    setBusy(true);
    setError('');
    setInfo('');
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      }
      // Nach dem Login leitet _layout.tsx automatisch weiter.
    } catch (e) {
      setError(germanError(e));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError('');
    if (!email.trim()) {
      setError('Trag zuerst deine E-Mail-Adresse ein.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo('Wir haben dir eine E-Mail zum Zurücksetzen geschickt.');
    } catch (e) {
      setError(germanError(e));
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <Text style={styles.logo}>🕊️</Text>
        <Text style={styles.title}>Beeftaube</Text>
        <Text style={styles.subtitle}>Nachrichten, die wirklich unterwegs sind.</Text>

        <View style={styles.form}>
          <Input
            placeholder="E-Mail"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Input
            placeholder="Passwort"
            secureTextEntry
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChangeText={setPassword}
          />
          <ErrorText>{error}</ErrorText>
          {info ? <Text style={styles.info}>{info}</Text> : null}
          <Button
            title={mode === 'login' ? 'Anmelden' : 'Konto erstellen'}
            onPress={submit}
            loading={busy}
            disabled={!email || password.length < 6}
          />
          <Pressable onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
            <Text style={styles.link}>
              {mode === 'login' ? 'Noch kein Konto? Jetzt registrieren' : 'Schon ein Konto? Anmelden'}
            </Text>
          </Pressable>
          {mode === 'login' ? (
            <Pressable onPress={resetPassword}>
              <Text style={styles.linkMuted}>Passwort vergessen?</Text>
            </Pressable>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  logo: { fontSize: 64, textAlign: 'center' },
  title: { fontSize: 34, fontWeight: '800', textAlign: 'center', color: colors.text },
  subtitle: { fontSize: 16, textAlign: 'center', color: colors.muted, marginBottom: spacing.xl },
  form: { gap: spacing.sm },
  info: { color: colors.primaryDark, fontSize: 14 },
  link: { color: colors.primary, textAlign: 'center', marginTop: spacing.sm, fontSize: 15 },
  linkMuted: { color: colors.muted, textAlign: 'center', fontSize: 14 },
});
