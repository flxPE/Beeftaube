/** Kleine Tests für die Flugzeit-Rechnung. Ausführen mit `npm test` im Ordner functions. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { distanceKm, flightDurationMs, isValidCoordinate } from './geo';

const BERLIN = [52.52, 13.405] as const;
const HAMBURG = [53.551, 9.994] as const;
const MUNICH = [48.137, 11.575] as const;

test('Berlin nach Hamburg sind etwa 255 km', () => {
  const km = distanceKm(...BERLIN, ...HAMBURG);
  assert.ok(km > 250 && km < 260, `war ${km}`);
});

test('Berlin nach München sind etwa 505 km', () => {
  const km = distanceKm(...BERLIN, ...MUNICH);
  assert.ok(km > 500 && km < 510, `war ${km}`);
});

test('gleicher Ort ergibt 0 km', () => {
  assert.equal(distanceKm(...BERLIN, ...BERLIN), 0);
});

test('255 km dauern bei 70 km/h ohne Zufall etwa 3,6 Stunden', () => {
  const hours = flightDurationMs(255, 0.5) / 3_600_000;
  assert.ok(Math.abs(hours - 3.64) < 0.01, `war ${hours}`);
});

test('Zufall bleibt innerhalb von ±3 %', () => {
  const base = flightDurationMs(100, 0.5);
  assert.ok(flightDurationMs(100, 0) >= base * 0.97 - 1);
  assert.ok(flightDurationMs(100, 1) <= base * 1.03 + 1);
});

test('Nachbarn bekommen mindestens 1 Minute Flug', () => {
  assert.equal(flightDurationMs(0.1, 0.5), 60_000);
});

test('Koordinaten werden geprüft', () => {
  assert.ok(isValidCoordinate(52.5, 13.4));
  assert.ok(!isValidCoordinate(91, 0));
  assert.ok(!isValidCoordinate('52', 13));
});
