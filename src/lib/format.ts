/** Kleine Helfer, um Zeiten und Entfernungen hübsch auf Deutsch anzuzeigen. */

/** 3 Std. 40 Min., 12 Min., 45 Sek. oder 2 Tg. 5 Std. */
export function formatDuration(ms: number) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days} Tg. ${hours} Std.`;
  if (hours > 0) return `${hours} Std. ${minutes} Min.`;
  if (minutes > 0) return `${minutes} Min.`;
  return `${seconds} Sek.`;
}

/** 1 Nachkommastelle unter 10 km, darüber ganze Kilometer. */
export function formatDistance(km: number) {
  return km < 10 ? `${km.toFixed(1).replace('.', ',')} km` : `${Math.round(km).toLocaleString('de-DE')} km`;
}

export function formatTime(date: Date) {
  return date.toLocaleString('de-DE', {
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
