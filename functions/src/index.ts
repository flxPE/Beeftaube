/**
 * Der Server-Teil von Beeftaube (Firebase Cloud Functions).
 *
 * Drei Funktionen:
 *  - sendPigeon:   Die App ruft sie beim Absenden auf. Sie rechnet die Flugzeit aus,
 *                  speichert die Taube und stellt einen "Wecker" (Cloud Task) auf die Ankunftszeit.
 *  - deliverPigeon: Der Wecker. Läuft zur Ankunftszeit und gibt den Inhalt für den Empfänger frei.
 *  - sweepOverduePigeons: Sicherheitsnetz. Prüft alle 5 Minuten, ob eine Taube überfällig ist.
 *
 * Wichtig: Die Flugzeit wird nur hier auf dem Server berechnet. So kann niemand
 * mit einer veränderten App schneller zustellen oder vorzeitig mitlesen.
 */
import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getFunctions } from 'firebase-admin/functions';
import { getStorage } from 'firebase-admin/storage';
import { logger, setGlobalOptions } from 'firebase-functions/v2';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onTaskDispatched } from 'firebase-functions/v2/tasks';

import { MAX_TEXT_LENGTH, REGION } from './config';
import { distanceKm, flightDurationMs, isValidCoordinate } from './geo';
import { formatDuration, sendPush } from './push';

initializeApp();
const db = getFirestore();

// Alle Functions laufen in Frankfurt. maxInstances schützt vor unerwarteten Kosten.
setGlobalOptions({ region: REGION, maxInstances: 10 });

type SendPigeonInput = {
  flightId: string;
  recipientUid: string;
  text: string;
  imagePath: string | null;
  lat: number; // Standort des Absenders, wird NICHT gespeichert
  lng: number;
};

// ---------------------------------------------------------------------------
// 1. Taube losschicken
// ---------------------------------------------------------------------------
export const sendPigeon = onCall<SendPigeonInput>(async (request) => {
  const senderUid = request.auth?.uid;
  if (!senderUid) throw new HttpsError('unauthenticated', 'Bitte zuerst anmelden.');

  const { flightId, recipientUid, imagePath, lat, lng } = request.data ?? ({} as SendPigeonInput);
  const text = typeof request.data?.text === 'string' ? request.data.text.trim() : '';

  // --- Eingaben prüfen -----------------------------------------------------
  if (typeof flightId !== 'string' || !/^[A-Za-z0-9]{20}$/.test(flightId)) {
    throw new HttpsError('invalid-argument', 'Ungültige Tauben-ID.');
  }
  if (typeof recipientUid !== 'string' || !recipientUid || recipientUid === senderUid) {
    throw new HttpsError('invalid-argument', 'Ungültiger Empfänger.');
  }
  if (!isValidCoordinate(lat, lng)) {
    throw new HttpsError('invalid-argument', 'Ungültiger Standort.');
  }
  if (text.length > MAX_TEXT_LENGTH) {
    throw new HttpsError('invalid-argument', `Höchstens ${MAX_TEXT_LENGTH} Zeichen pro Taube.`);
  }
  const expectedImagePath = `pigeons/${senderUid}/${flightId}/image.jpg`;
  if (imagePath != null && imagePath !== expectedImagePath) {
    throw new HttpsError('invalid-argument', 'Ungültiger Bildpfad.');
  }
  if (!text && !imagePath) {
    throw new HttpsError('invalid-argument', 'Eine leere Taube fliegt nicht los.');
  }
  if (imagePath) {
    const [exists] = await getStorage().bucket().file(imagePath).exists();
    if (!exists) throw new HttpsError('failed-precondition', 'Das Bild wurde nicht gefunden.');
  }

  // --- Kontakt und Heimatort prüfen ----------------------------------------
  const [contactSnap, senderSnap, recipientSnap] = await Promise.all([
    db.doc(`contacts/${senderUid}/list/${recipientUid}`).get(),
    db.doc(`users/${senderUid}`).get(),
    db.doc(`users/${recipientUid}`).get(),
  ]);
  if (!contactSnap.exists) {
    throw new HttpsError('permission-denied', 'Ihr seid noch keine Kontakte.');
  }
  const sender = senderSnap.data();
  const recipient = recipientSnap.data();
  if (!sender?.username) throw new HttpsError('failed-precondition', 'Dein Profil ist unvollständig.');
  if (!recipient || typeof recipient.homeLat !== 'number' || typeof recipient.homeLng !== 'number') {
    throw new HttpsError('failed-precondition', 'Dein Kontakt hat noch keinen Heimatort.');
  }

  // --- Flugzeit berechnen --------------------------------------------------
  // Der Heimatort gilt so, wie er beim Absenden ist (siehe Konzept, offene Designfragen).
  const km = distanceKm(lat, lng, recipient.homeLat, recipient.homeLng);
  const sentAt = Date.now();
  const arrivesAt = sentAt + flightDurationMs(km);
  const roundedKm = Math.round(km * 10) / 10;

  // --- Speichern -----------------------------------------------------------
  // flights = sichtbarer Teil (wer, wann, wie weit), messages = Inhalt, zuerst nur für den Absender.
  // Der Absender-Standort (lat/lng) wird absichtlich nirgends gespeichert.
  const batch = db.batch();
  batch.create(db.doc(`flights/${flightId}`), {
    senderUid,
    recipientUid,
    senderUsername: sender.username,
    sentAt: Timestamp.fromMillis(sentAt),
    arrivesAt: Timestamp.fromMillis(arrivesAt),
    distanceKm: roundedKm,
    status: 'flying',
    hasImage: !!imagePath,
  });
  batch.create(db.doc(`messages/${flightId}`), {
    senderUid,
    recipientUid,
    text,
    imagePath: imagePath ?? null,
    visibleTo: [senderUid],
  });
  try {
    await batch.commit();
  } catch (error) {
    // create() schlägt fehl, wenn es die ID schon gibt (z. B. doppelt gedrückt).
    logger.warn('Taube konnte nicht gespeichert werden', { flightId, error });
    throw new HttpsError('already-exists', 'Diese Taube ist schon unterwegs.');
  }

  // --- Wecker stellen ------------------------------------------------------
  try {
    const queue = getFunctions().taskQueue<{ flightId: string }>(
      `locations/${REGION}/functions/deliverPigeon`,
    );
    await queue.enqueue({ flightId }, { scheduleTime: new Date(arrivesAt), id: flightId });
  } catch (error) {
    // Kein Drama: Das Sicherheitsnetz (sweepOverduePigeons) stellt die Taube dann zu.
    logger.error('Cloud Task konnte nicht geplant werden', { flightId, error });
  }

  await sendPush(
    recipient.pushToken,
    '🕊️ Eine Taube ist unterwegs',
    `Von @${sender.username}, Ankunft in ${formatDuration(arrivesAt - sentAt)}.`,
    { flightId, senderUid },
  );

  return { flightId, arrivesAt, distanceKm: roundedKm };
});

// ---------------------------------------------------------------------------
// 2. Taube landet (gemeinsame Logik für Wecker und Sicherheitsnetz)
// ---------------------------------------------------------------------------
type DeliverResult = { status: 'landed' } | { status: 'skipped' } | { status: 'early'; waitMs: number };

async function deliver(flightId: string): Promise<DeliverResult> {
  const flightRef = db.doc(`flights/${flightId}`);
  const messageRef = db.doc(`messages/${flightId}`);

  // Eine Transaktion verhindert, dass dieselbe Taube doppelt landet,
  // falls Wecker und Sicherheitsnetz gleichzeitig laufen.
  let waitMs = 0;
  const landed = await db.runTransaction(async (tx) => {
    const snap = await tx.get(flightRef);
    const flight = snap.data();
    if (!flight || flight.status !== 'flying') return null; // schon gelandet oder unbekannt
    waitMs = (flight.arrivesAt as Timestamp).toMillis() - Date.now();
    if (waitMs > 5000) return null; // noch zu früh, nie vorzeitig zustellen

    tx.update(flightRef, { status: 'landed', landedAt: FieldValue.serverTimestamp() });
    tx.update(messageRef, {
      visibleTo: FieldValue.arrayUnion(flight.recipientUid),
      landedAt: FieldValue.serverTimestamp(),
    });
    return flight;
  });

  if (!landed) return waitMs > 5000 ? { status: 'early', waitMs } : { status: 'skipped' };
  logger.info('Taube gelandet', { flightId });

  const recipient = (await db.doc(`users/${landed.recipientUid}`).get()).data();
  await sendPush(
    recipient?.pushToken,
    '🕊️ Taube gelandet!',
    `@${landed.senderUsername} hat dir etwas geschickt.`,
    { flightId, senderUid: landed.senderUid },
  );
  return { status: 'landed' };
}

const isEmulator = process.env.FUNCTIONS_EMULATOR === 'true';
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Der Wecker: wird von Cloud Tasks genau zur Ankunftszeit aufgerufen.
export const deliverPigeon = onTaskDispatched<{ flightId: string }>(
  {
    retryConfig: { maxAttempts: 5, minBackoffSeconds: 30 },
    rateLimits: { maxConcurrentDispatches: 20 },
    timeoutSeconds: 540,
  },
  async (request) => {
    const { flightId } = request.data;
    const result = await deliver(flightId);
    if (result.status !== 'early') return;

    if (isEmulator && result.waitMs < 8 * 60 * 1000) {
      // Der lokale Emulator ignoriert die geplante Uhrzeit und ruft sofort auf.
      // Damit man kurze Flüge trotzdem lokal testen kann, warten wir hier einfach.
      await sleep(result.waitMs + 1000);
      await deliver(flightId);
      return;
    }
    // In der echten Cloud passiert das praktisch nie. Fehler werfen = Cloud Tasks versucht es später erneut.
    throw new Error(`Taube ${flightId} ist noch ${Math.round(result.waitMs / 1000)} s unterwegs`);
  },
);

// ---------------------------------------------------------------------------
// 3. Sicherheitsnetz: alle 5 Minuten überfällige Tauben zustellen
// ---------------------------------------------------------------------------
export const sweepOverduePigeons = onSchedule('every 5 minutes', async () => {
  const overdue = await db
    .collection('flights')
    .where('status', '==', 'flying')
    .where('arrivesAt', '<=', Timestamp.now())
    .limit(100)
    .get();

  for (const doc of overdue.docs) {
    await deliver(doc.id);
  }
  if (!overdue.empty) logger.info(`${overdue.size} überfällige Taube(n) zugestellt`);
});
