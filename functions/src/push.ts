/**
 * Push-Nachrichten über den kostenlosen Expo-Push-Dienst verschicken.
 * Fehler werden nur protokolliert: Eine Taube kommt auch ohne Push an.
 */
import { logger } from 'firebase-functions/v2';

export async function sendPush(token: string | undefined, title: string, body: string, data: object) {
  if (!token || !token.startsWith('ExponentPushToken')) return;
  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ to: token, title, body, data, sound: 'default' }),
    });
    if (!response.ok) logger.warn('Push fehlgeschlagen', { status: response.status });
  } catch (error) {
    logger.warn('Push fehlgeschlagen', error);
  }
}

/** "3 Std. 40 Min." für die Push-Nachricht beim Abflug. */
export function formatDuration(ms: number) {
  const minutesTotal = Math.max(1, Math.round(ms / 60000));
  const days = Math.floor(minutesTotal / 1440);
  const hours = Math.floor((minutesTotal % 1440) / 60);
  const minutes = minutesTotal % 60;
  if (days > 0) return `${days} Tg. ${hours} Std.`;
  if (hours > 0) return `${hours} Std. ${minutes} Min.`;
  return `${minutes} Min.`;
}
