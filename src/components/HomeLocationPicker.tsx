/**
 * Karte zum Festlegen des Heimatorts.
 *
 * Tippe auf die Karte oder ziehe die Stecknadel. Der Ort wird auf ca. 1 km
 * gerundet gespeichert. Kontakte sehen ihn nie, nur der Server rechnet damit.
 */
import * as Location from 'expo-location';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, type LatLng, type Region } from 'react-native-maps';

import { saveHomeLocation } from '../lib/api';
import { colors, spacing } from '../lib/theme';
import { Button, ErrorText } from './ui';

// Startansicht: Deutschland, falls noch kein Heimatort gesetzt ist.
const GERMANY: Region = { latitude: 51.1, longitude: 10.4, latitudeDelta: 9, longitudeDelta: 9 };

export function HomeLocationPicker(props: {
  uid: string;
  initial?: LatLng | null;
  saveLabel: string;
  onSaved: () => void;
}) {
  const [pin, setPin] = useState<LatLng | null>(props.initial ?? null);
  const [region, setRegion] = useState<Region>(
    props.initial ? { ...props.initial, latitudeDelta: 0.2, longitudeDelta: 0.2 } : GERMANY,
  );
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  // Einmalig den aktuellen Standort holen, nur wenn die Person den Knopf drückt.
  async function useCurrentLocation() {
    setError('');
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Kein Zugriff auf den Standort. Setze die Nadel einfach von Hand.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const here = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      setPin(here);
      setRegion({ ...here, latitudeDelta: 0.1, longitudeDelta: 0.1 });
    } catch {
      setError('Standort konnte nicht bestimmt werden.');
    } finally {
      setLocating(false);
    }
  }

  async function save() {
    if (!pin) return;
    setSaving(true);
    setError('');
    try {
      await saveHomeLocation(props.uid, pin.latitude, pin.longitude);
      props.onSaved();
    } catch (e) {
      setError('Speichern hat nicht geklappt. Bist du online?');
      console.warn(e);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        region={region}
        onRegionChangeComplete={setRegion}
        onPress={(e) => setPin(e.nativeEvent.coordinate)}
      >
        {pin ? (
          <Marker
            coordinate={pin}
            draggable
            onDragEnd={(e) => setPin(e.nativeEvent.coordinate)}
            title="Dein Taubenschlag"
          />
        ) : null}
      </MapView>
      <View style={styles.panel}>
        <Text style={styles.hint}>
          {pin
            ? 'Hier landen alle Tauben, die an dich geschickt werden. Du kannst die Nadel noch verschieben.'
            : 'Tippe auf die Karte, um deinen Heimatort (deinen Taubenschlag) festzulegen.'}
        </Text>
        <ErrorText>{error}</ErrorText>
        <Button title="Meinen aktuellen Standort nehmen" variant="secondary" onPress={useCurrentLocation} loading={locating} />
        <Button title={props.saveLabel} onPress={save} disabled={!pin} loading={saving} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  panel: { padding: spacing.md, gap: spacing.sm, backgroundColor: colors.background },
  hint: { fontSize: 15, color: colors.text },
});
