/**
 * Reine Rechenfunktionen ohne Firebase. Dadurch lassen sie sich leicht testen
 * (siehe geo.test.ts, ausführen mit `npm test`).
 */
import { JITTER, MIN_FLIGHT_MS, PIGEON_SPEED_KMH } from './config';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/**
 * Luftlinie zwischen zwei Punkten auf der Erde in Kilometern (Haversine-Formel).
 * Die Erde wird dabei als Kugel angenommen, das ist für Tauben genau genug.
 */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Flugzeit in Millisekunden: Entfernung / Geschwindigkeit, mindestens 1 Minute.
 * `random` ist eine Zahl zwischen 0 und 1 (für Tests fest einstellbar).
 */
export function flightDurationMs(km: number, random: number = Math.random()) {
  const hours = km / PIGEON_SPEED_KMH;
  const jitterFactor = 1 + (random * 2 - 1) * JITTER; // zwischen 0,97 und 1,03
  return Math.max(MIN_FLIGHT_MS, Math.round(hours * 3600 * 1000 * jitterFactor));
}

export function isValidCoordinate(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}
