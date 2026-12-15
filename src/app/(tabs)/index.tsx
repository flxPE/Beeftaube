/**
 * Startseite: oben die Tauben, die gerade zu mir unterwegs sind (Live-Anflug),
 * darunter alle Kontakte. Tippen öffnet den Chat.
 */
import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { PigeonProgress } from '../../components/PigeonProgress';
import { listenToContacts, listenToIncoming } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { colors, spacing } from '../../lib/theme';
import type { Contact, Flight } from '../../lib/types';

export default function PigeonsScreen() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [incoming, setIncoming] = useState<Flight[]>([]);

  useEffect(() => {
    if (!user) return;
    const stopContacts = listenToContacts(user.uid, setContacts);
    const stopIncoming = listenToIncoming(user.uid, setIncoming);
    return () => {
      stopContacts();
      stopIncoming();
    };
  }, [user]);

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={contacts}
      keyExtractor={(c) => c.contactUid}
      ListHeaderComponent={
        incoming.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Im Anflug</Text>
            {incoming.map((f) => (
              <Pressable key={f.id} style={styles.card} onPress={() => router.push(`/chat/${f.senderUid}`)}>
                <PigeonProgress
                  label={`Taube von @${f.senderUsername}`}
                  sentAt={f.sentAt.toMillis()}
                  arrivesAt={f.arrivesAt.toMillis()}
                />
              </Pressable>
            ))}
            <Text style={styles.sectionTitle}>Freunde</Text>
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🪺</Text>
          <Text style={styles.emptyText}>Noch keine Freunde im Taubenschlag.</Text>
          <Link href="/friends" style={styles.link}>
            Freunde hinzufügen
          </Link>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable style={styles.row} onPress={() => router.push(`/chat/${item.contactUid}`)}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{item.username.slice(0, 1).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>@{item.username}</Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm },
  section: { gap: spacing.sm, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginTop: spacing.sm },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: spacing.md,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.mine,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: colors.primaryDark },
  name: { fontSize: 17, color: colors.text },
  empty: { alignItems: 'center', marginTop: 80, gap: spacing.sm },
  emptyEmoji: { fontSize: 48 },
  emptyText: { fontSize: 16, color: colors.muted },
  link: { fontSize: 16, color: colors.primary, fontWeight: '600' },
});
