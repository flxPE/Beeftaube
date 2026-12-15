/**
 * Wurzel der App: Hier entscheidet sich, welcher Bildschirm erlaubt ist.
 *
 * - Nicht eingeloggt              -> Login
 * - Eingeloggt, ohne Nutzername   -> Nutzername wählen
 * - Ohne Heimatort                -> Heimatort auf der Karte setzen
 * - Alles fertig                  -> die eigentliche App (Tabs, Chat, Scanner)
 *
 * `Stack.Protected` blendet Bildschirme aus, deren Bedingung (guard) nicht passt,
 * und leitet automatisch auf den ersten erlaubten Bildschirm um.
 */
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AuthProvider, hasHome, useAuth } from '../lib/auth';
import { isFirebaseConfigured } from '../lib/firebase';
import { registerForPush } from '../lib/push';
import { colors } from '../lib/theme';

export default function RootLayout() {
  if (!isFirebaseConfigured) return <MissingConfig />;
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </AuthProvider>
  );
}

function RootNavigator() {
  const { user, profile, loading } = useAuth();

  // Nach dem Login einmal Push einrichten (klappt nur, wenn alles dafür bereit ist).
  useEffect(() => {
    if (user && profile?.username) registerForPush(user.uid);
  }, [user, profile?.username]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const loggedIn = !!user;
  const hasUsername = !!profile?.username;
  const ready = loggedIn && hasUsername && hasHome(profile);

  return (
    <Stack screenOptions={{ headerTintColor: colors.primary, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={!loggedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={loggedIn && !hasUsername}>
        <Stack.Screen name="onboarding/username" options={{ title: 'Willkommen', headerBackVisible: false }} />
      </Stack.Protected>

      <Stack.Protected guard={loggedIn && hasUsername && !hasHome(profile)}>
        <Stack.Screen name="onboarding/home" options={{ title: 'Dein Heimatort', headerBackVisible: false }} />
      </Stack.Protected>

      <Stack.Protected guard={ready}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="chat/[uid]" options={{ title: '' }} />
        <Stack.Screen name="scan" options={{ title: 'QR-Code scannen', presentation: 'modal' }} />
        <Stack.Screen name="home-location" options={{ title: 'Heimatort ändern' }} />
      </Stack.Protected>
    </Stack>
  );
}

/** Wird angezeigt, solange die .env-Datei fehlt. */
function MissingConfig() {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>🕊️ Fast geschafft!</Text>
      <Text style={styles.text}>
        Die Firebase-Zugangsdaten fehlen noch. Kopiere die Datei .env.example nach .env, trage
        die Werte aus der Firebase-Konsole ein und starte danach `npx expo start` neu.
        {'\n\n'}Eine Schritt-für-Schritt-Anleitung steht im README.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 12, color: colors.text },
  text: { fontSize: 16, color: colors.text, textAlign: 'center', lineHeight: 22 },
});
