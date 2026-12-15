/**
 * Der Live-Anflug: ein Fortschrittsbalken, auf dem eine kleine Taube flattert.
 *
 * Der Fortschritt wird nur auf dem Handy ausgerechnet:
 *   (jetzt − Abflug) / (Ankunft − Abflug)
 * Der Server muss dafür nicht ständig gefragt werden.
 */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { formatDuration } from '../lib/format';
import { colors, spacing } from '../lib/theme';
import { useNow } from '../lib/useNow';

type Props = {
  sentAt: number; // Millisekunden
  arrivesAt: number; // Millisekunden
  label?: string;
};

const PIGEON_SIZE = 26;

export function PigeonProgress({ sentAt, arrivesAt, label }: Props) {
  const now = useNow(1000);
  const total = Math.max(1, arrivesAt - sentAt);
  const progress = Math.min(1, Math.max(0, (now - sentAt) / total));
  const remaining = arrivesAt - now;

  // Breite der Leiste messen, damit die Taube an der richtigen Stelle sitzt.
  const [trackWidth, setTrackWidth] = useState(0);

  // Flügelschlag: die Taube wippt endlos leicht auf und ab.
  // (scaleX: -1 spiegelt das Emoji, damit die Taube nach rechts fliegt.)
  const flap = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(flap, { toValue: 1, duration: 280, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(flap, { toValue: 0, duration: 280, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [flap]);

  const translateY = flap.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const rotate = flap.interpolate({ inputRange: [0, 1], outputRange: ['-6deg', '6deg'] });
  const pigeonX = Math.max(0, progress * trackWidth - PIGEON_SIZE / 2);

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.sky}>
        <Animated.Text
          style={[styles.pigeon, { transform: [{ translateX: pigeonX }, { translateY }, { rotate }, { scaleX: -1 }] }]}
          accessibilityLabel="Fliegende Taube"
        >
          🕊️
        </Animated.Text>
      </View>
      <View style={styles.track} onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={styles.eta}>
        {remaining > 0 ? `Ankunft in ${formatDuration(remaining)}` : 'Landet gleich …'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  sky: { height: PIGEON_SIZE + 6, justifyContent: 'flex-end' },
  pigeon: { fontSize: PIGEON_SIZE, lineHeight: PIGEON_SIZE + 4, position: 'absolute', left: 0, bottom: 0 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.primary },
  eta: { fontSize: 12, color: colors.muted },
});
