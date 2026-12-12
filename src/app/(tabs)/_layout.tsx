/** Die drei Reiter unten: Tauben, Freunde, Einstellungen. */
import { Tabs } from 'expo-router/js-tabs';
import { Text } from 'react-native';

import { colors } from '../../lib/theme';

// Einfache Emoji-Icons, damit wir keine Icon-Bibliothek brauchen.
const icon = (emoji: string) => () => <Text style={{ fontSize: 20 }}>{emoji}</Text>;

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primary, headerTintColor: colors.text }}>
      <Tabs.Screen name="index" options={{ title: 'Tauben', tabBarIcon: icon('🕊️') }} />
      <Tabs.Screen name="friends" options={{ title: 'Freunde', tabBarIcon: icon('👥') }} />
      <Tabs.Screen name="settings" options={{ title: 'Einstellungen', tabBarIcon: icon('⚙️') }} />
    </Tabs>
  );
}
