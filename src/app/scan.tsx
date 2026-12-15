/** QR-Code eines Freundes scannen und ihn direkt hinzufügen. */
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/ui';
import { addContact, usernameFromQr } from '../lib/api';
import { useAuth } from '../lib/auth';
import { colors, spacing } from '../lib/theme';

export default function ScanScreen() {
  const { user, profile } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [message, setMessage] = useState('Halte die Kamera auf den Beeftaube-Code deines Freundes.');
  // Die Kamera meldet denselben Code viele Male pro Sekunde. Wir verarbeiten nur den ersten.
  const handling = useRef(false);

  if (!permission) return <View style={styles.container} />;

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.text}>Zum Scannen braucht Beeftaube einmal Zugriff auf die Kamera.</Text>
        <Button title="Kamera erlauben" onPress={requestPermission} />
      </View>
    );
  }

  async function onScanned(data: string) {
    if (handling.current || !user || !profile) return;
    handling.current = true;
    const username = usernameFromQr(data);
    if (!username) {
      setMessage('Das ist kein Beeftaube-Code.');
      setTimeout(() => (handling.current = false), 1500);
      return;
    }
    try {
      await addContact(user.uid, profile.username, username, 'qr');
      setMessage(`@${username} hinzugefügt!`);
      setTimeout(() => router.back(), 800);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Das hat nicht geklappt.');
      setTimeout(() => (handling.current = false), 1500);
    }
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={(result) => onScanned(result.data)}
      />
      <View style={styles.panel}>
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  camera: { flex: 1 },
  panel: { padding: spacing.lg },
  text: { fontSize: 16, color: colors.text, textAlign: 'center' },
});
