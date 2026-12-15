/**
 * Eine Taube im Chat.
 *
 * - Eigene Taube: Inhalt ist sofort sichtbar, dazu "fliegt noch" mit Balken oder "gelandet".
 * - Fremde Taube im Flug: nur der Live-Anflug, der Inhalt ist noch geheim.
 * - Fremde Taube gelandet: Inhalt wird vom Server freigegeben und hier geladen.
 */
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import { getImageUrl, loadMessage } from '../lib/api';
import { formatDistance, formatTime } from '../lib/format';
import { colors, spacing } from '../lib/theme';
import type { Flight, PigeonMessage } from '../lib/types';
import { PigeonProgress } from './PigeonProgress';

export function PigeonBubble({ flight, mine }: { flight: Flight; mine: boolean }) {
  const landed = flight.status === 'landed';
  // Den Inhalt dürfen wir laden, wenn wir ihn geschickt haben oder die Taube gelandet ist.
  const canRead = mine || landed;

  const [message, setMessage] = useState<PigeonMessage | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!canRead) return;
    let cancelled = false;
    (async () => {
      try {
        const msg = await loadMessage(flight.id);
        if (cancelled || !msg) return;
        setMessage(msg);
        if (msg.imagePath) {
          const url = await getImageUrl(msg.imagePath);
          if (!cancelled) setImageUrl(url);
        }
      } catch (e) {
        console.warn('Taube konnte nicht geöffnet werden', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canRead, flight.id]);

  return (
    <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
      {canRead ? (
        message ? (
          <>
            {imageUrl ? <Image source={{ uri: imageUrl }} style={styles.image} /> : null}
            {flight.hasImage && !imageUrl ? <ActivityIndicator /> : null}
            {message.text ? <Text style={styles.text}>{message.text}</Text> : null}
          </>
        ) : (
          <ActivityIndicator />
        )
      ) : null}

      {landed ? (
        <Text style={styles.meta}>
          🕊️ gelandet · {formatDistance(flight.distanceKm)} · {formatTime(flight.arrivesAt.toDate())}
        </Text>
      ) : (
        <PigeonProgress
          label={mine ? 'Deine Taube fliegt noch' : `Taube von @${flight.senderUsername} im Anflug`}
          sentAt={flight.sentAt.toMillis()}
          arrivesAt={flight.arrivesAt.toMillis()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { maxWidth: '85%', borderRadius: 16, padding: spacing.md, gap: spacing.sm },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.mine },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.theirs, minWidth: '70%' },
  text: { fontSize: 16, color: colors.text, lineHeight: 22 },
  image: { width: 220, height: 220, borderRadius: 10, backgroundColor: colors.border },
  meta: { fontSize: 12, color: colors.muted },
});
