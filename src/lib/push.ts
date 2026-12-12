/**
 * Push-Benachrichtigungen ("Eine Taube ist unterwegs", "Taube gelandet").
 *
 * Wir nutzen den kostenlosen Expo-Push-Dienst. Das Handy bekommt einen
 * "Push-Token", den wir im Profil speichern. Die Cloud Function schickt
 * dann an diesen Token.
 *
 * Wichtig: Push braucht eine EAS-Projekt-ID (`npx eas-cli init`, siehe README)
 * und funktioniert auf Android nicht in Expo Go, nur in einem Development Build.
 * Fehlt etwas davon, überspringen wir Push einfach. Die App läuft trotzdem.
 */
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { doc, setDoc } from 'firebase/firestore';
import { Platform } from 'react-native';

import { db } from './firebase';

// Auch bei offener App einen Hinweis zeigen.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPush(uid: string) {
  try {
    if (!Device.isDevice) return; // Simulatoren bekommen keine Pushes.

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
      console.log('Push übersprungen: noch keine EAS-Projekt-ID (siehe README).');
      return;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Tauben',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;

    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await setDoc(doc(db, 'users', uid), { pushToken: token }, { merge: true });
  } catch (error) {
    console.log('Push konnte nicht eingerichtet werden:', error);
  }
}
