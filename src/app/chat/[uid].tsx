/** Chat mit einem Kontakt: alle Tauben hin und her, unten das Eingabefeld. */
import * as ImagePicker from 'expo-image-picker';
import { Stack, useLocalSearchParams } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PigeonBubble } from '../../components/PigeonBubble';
import { Button, ErrorText, Input } from '../../components/ui';
import { listenToConversation, sendPigeon } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { db } from '../../lib/firebase';
import { formatDistance, formatDuration } from '../../lib/format';
import { colors, spacing } from '../../lib/theme';
import type { Flight } from '../../lib/types';

export default function ChatScreen() {
  const { uid: otherUid } = useLocalSearchParams<{ uid: string }>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Flight>>(null);

  const [otherName, setOtherName] = useState('');
  const [flights, setFlights] = useState<Flight[]>([]);
  const [text, setText] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Namen des Kontakts aus dem eigenen Adressbuch holen (für die Überschrift).
  useEffect(() => {
    if (!user || !otherUid) return;
    getDoc(doc(db, 'contacts', user.uid, 'list', otherUid)).then((snap) => {
      if (snap.exists()) setOtherName(snap.data().username);
    });
  }, [user, otherUid]);

  // Alle Tauben dieses Gesprächs live mitlesen.
  useEffect(() => {
    if (!user || !otherUid) return;
    return listenToConversation(user.uid, otherUid, setFlights);
  }, [user, otherUid]);

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6, // kleinere Datei, schnellerer Upload
      allowsEditing: true,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  }

  async function send() {
    if (!user || !otherUid) return;
    setSending(true);
    setError('');
    setInfo('');
    try {
      const result = await sendPigeon({ senderUid: user.uid, recipientUid: otherUid, text: text.trim(), imageUri });
      setText('');
      setImageUri(null);
      setInfo(
        `Taube gestartet! ${formatDistance(result.distanceKm)}, Ankunft in ${formatDuration(result.arrivesAt - Date.now())}.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Die Taube wollte nicht losfliegen.');
    } finally {
      setSending(false);
    }
  }

  const canSend = (text.trim().length > 0 || !!imageUri) && !sending;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <Stack.Screen options={{ title: otherName ? `@${otherName}` : '' }} />

      <FlatList
        ref={listRef}
        data={flights}
        keyExtractor={(f) => f.id}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item }) => <PigeonBubble flight={item} mine={item.senderUid === user?.uid} />}
        ListEmptyComponent={
          <Text style={styles.empty}>Noch keine Tauben. Schick die erste los!</Text>
        }
      />

      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
        <ErrorText>{error}</ErrorText>
        {info ? <Text style={styles.info}>{info}</Text> : null}
        {imageUri ? (
          <Pressable onPress={() => setImageUri(null)} style={styles.preview}>
            <Image source={{ uri: imageUri }} style={styles.previewImage} />
            <Text style={styles.previewText}>Bild entfernen</Text>
          </Pressable>
        ) : null}
        <View style={styles.row}>
          <Pressable onPress={pickImage} style={styles.iconButton} accessibilityLabel="Bild anhängen">
            <Text style={styles.icon}>🖼️</Text>
          </Pressable>
          <Input
            style={styles.input}
            placeholder="Was soll die Taube mitnehmen?"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={2000}
          />
          <Button title="Los" onPress={send} disabled={!canSend} loading={sending} style={styles.send} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.md, gap: spacing.sm, flexGrow: 1 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 60, fontSize: 15 },
  composer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    gap: spacing.xs,
  },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  input: { flex: 1, maxHeight: 120 },
  send: { paddingHorizontal: 18 },
  iconButton: { padding: spacing.sm },
  icon: { fontSize: 24 },
  info: { color: colors.primaryDark, fontSize: 13 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  previewImage: { width: 48, height: 48, borderRadius: 8 },
  previewText: { color: colors.danger, fontSize: 13 },
});
