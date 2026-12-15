/**
 * Alle Zugriffe auf Firebase an einem Ort.
 *
 * Die Bildschirme rufen nur diese Funktionen auf und müssen dadurch nicht
 * wissen, wie die Daten in Firestore abgelegt sind.
 */
import * as Location from 'expo-location';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { db, functions, storage } from './firebase';
import type { Contact, Flight, PigeonMessage } from './types';

// ---------------------------------------------------------------------------
// Nutzername
// ---------------------------------------------------------------------------

/** Erlaubt: 3 bis 20 Zeichen, nur Kleinbuchstaben, Ziffern und Unterstrich. */
export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export function normalizeUsername(input: string) {
  return input.trim().toLowerCase().replace(/^@/, '');
}

/**
 * Legt das Profil an und reserviert den Nutzernamen.
 * Beides passiert in einem Rutsch (Batch): Ist der Name schon vergeben,
 * lehnen die Firestore-Regeln den ganzen Batch ab.
 */
export async function registerUsername(uid: string, rawUsername: string) {
  const username = normalizeUsername(rawUsername);
  if (!USERNAME_PATTERN.test(username)) {
    throw new Error('Der Name braucht 3 bis 20 Zeichen: a bis z, 0 bis 9 oder _.');
  }
  const taken = await getDoc(doc(db, 'usernames', username));
  if (taken.exists()) {
    throw new Error('Dieser Name ist leider schon vergeben.');
  }
  const batch = writeBatch(db);
  batch.set(doc(db, 'usernames', username), { uid });
  batch.set(doc(db, 'users', uid), { username, createdAt: serverTimestamp() }, { merge: true });
  await batch.commit();
}

// ---------------------------------------------------------------------------
// Heimatort
// ---------------------------------------------------------------------------

/**
 * Rundet auf 2 Nachkommastellen, das sind etwa 1 km.
 * So speichern wir nie die genaue Hausnummer (Datenschutz).
 */
function roundCoord(value: number) {
  return Math.round(value * 100) / 100;
}

export async function saveHomeLocation(uid: string, lat: number, lng: number) {
  await setDoc(
    doc(db, 'users', uid),
    { homeLat: roundCoord(lat), homeLng: roundCoord(lng), homeUpdatedAt: serverTimestamp() },
    { merge: true },
  );
}

// ---------------------------------------------------------------------------
// Kontakte
// ---------------------------------------------------------------------------

/** Was im eigenen QR-Code steht, z. B. beeftaube://add/felix_taube */
export function qrValueFor(username: string) {
  return `beeftaube://add/${username}`;
}

/** Liest den Nutzernamen wieder aus einem gescannten QR-Code. null, wenn es kein Beeftaube-Code ist. */
export function usernameFromQr(data: string) {
  const match = data.match(/^beeftaube:\/\/add\/([a-z0-9_]{3,20})$/);
  return match ? match[1] : null;
}

/**
 * Fügt einen Kontakt hinzu, und zwar in beide Richtungen:
 * Ich lande auch im Adressbuch der anderen Person, damit sie mir antworten kann.
 * (Kontaktanfragen und Blockieren kommen später, siehe Konzept.)
 */
export async function addContact(
  myUid: string,
  myUsername: string,
  otherRawUsername: string,
  via: Contact['via'],
) {
  const otherUsername = normalizeUsername(otherRawUsername);
  if (!USERNAME_PATTERN.test(otherUsername)) {
    throw new Error('Das ist kein gültiger Nutzername.');
  }
  if (otherUsername === myUsername) {
    throw new Error('Du kannst dir nicht selbst eine Taube schicken.');
  }
  const lookup = await getDoc(doc(db, 'usernames', otherUsername));
  if (!lookup.exists()) {
    throw new Error(`Niemand heißt @${otherUsername}.`);
  }
  const otherUid = lookup.data().uid as string;

  const batch = writeBatch(db);
  batch.set(doc(db, 'contacts', myUid, 'list', otherUid), {
    contactUid: otherUid,
    username: otherUsername,
    addedAt: serverTimestamp(),
    via,
  });
  batch.set(doc(db, 'contacts', otherUid, 'list', myUid), {
    contactUid: myUid,
    username: myUsername,
    addedAt: serverTimestamp(),
    via,
  });
  await batch.commit();
  return otherUsername;
}

/** Hört live auf das eigene Adressbuch. Gibt eine Funktion zum Abmelden zurück. */
export function listenToContacts(uid: string, onChange: (contacts: Contact[]) => void): Unsubscribe {
  return onSnapshot(collection(db, 'contacts', uid, 'list'), (snap) => {
    const list = snap.docs.map((d) => d.data() as Contact);
    list.sort((a, b) => a.username.localeCompare(b.username));
    onChange(list);
  });
}

// ---------------------------------------------------------------------------
// Tauben (Flüge)
// ---------------------------------------------------------------------------

function toFlight(id: string, data: unknown): Flight {
  return { id, ...(data as Omit<Flight, 'id'>) };
}

/**
 * Alle Tauben zwischen mir und einem Kontakt, in beide Richtungen, älteste zuerst.
 * Firestore kann kein "ODER" über zwei Felder, darum zwei Abfragen, die wir zusammenführen.
 */
export function listenToConversation(
  myUid: string,
  otherUid: string,
  onChange: (flights: Flight[]) => void,
): Unsubscribe {
  let sent: Flight[] = [];
  let received: Flight[] = [];
  const emit = () => {
    const all = [...sent, ...received];
    all.sort((a, b) => (a.sentAt?.toMillis() ?? 0) - (b.sentAt?.toMillis() ?? 0));
    onChange(all);
  };

  const flights = collection(db, 'flights');
  const unsubSent = onSnapshot(
    query(flights, where('senderUid', '==', myUid), where('recipientUid', '==', otherUid)),
    (snap) => {
      sent = snap.docs.map((d) => toFlight(d.id, d.data()));
      emit();
    },
  );
  const unsubReceived = onSnapshot(
    query(flights, where('senderUid', '==', otherUid), where('recipientUid', '==', myUid)),
    (snap) => {
      received = snap.docs.map((d) => toFlight(d.id, d.data()));
      emit();
    },
  );
  return () => {
    unsubSent();
    unsubReceived();
  };
}

/** Alle Tauben, die gerade zu mir unterwegs sind (für die Startseite). */
export function listenToIncoming(myUid: string, onChange: (flights: Flight[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'flights'), where('recipientUid', '==', myUid), where('status', '==', 'flying')),
    (snap) => {
      const list = snap.docs.map((d) => toFlight(d.id, d.data()));
      list.sort((a, b) => a.arrivesAt.toMillis() - b.arrivesAt.toMillis());
      onChange(list);
    },
  );
}

/** Lädt den Inhalt einer Taube. Klappt für den Empfänger erst nach der Landung. */
export async function loadMessage(flightId: string): Promise<PigeonMessage | null> {
  const snap = await getDoc(doc(db, 'messages', flightId));
  return snap.exists() ? (snap.data() as PigeonMessage) : null;
}

export async function getImageUrl(imagePath: string) {
  return getDownloadURL(ref(storage, imagePath));
}

// ---------------------------------------------------------------------------
// Taube losschicken
// ---------------------------------------------------------------------------

type SendResult = { flightId: string; arrivesAt: number; distanceKm: number };

/**
 * Schickt eine Taube los.
 *
 * 1. Standort einmalig abfragen (nur jetzt, nie im Hintergrund).
 * 2. Optional das Bild hochladen.
 * 3. Die Cloud Function `sendPigeon` berechnet Entfernung und Ankunftszeit
 *    auf dem Server, damit niemand die Flugzeit in der App verkürzen kann.
 */
export async function sendPigeon(opts: {
  senderUid: string;
  recipientUid: string;
  text: string;
  imageUri?: string | null;
}): Promise<SendResult> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    throw new Error(
      'Ohne Standort weiß die Taube nicht, wo sie losfliegt. Bitte erlaube den Zugriff in den Einstellungen.',
    );
  }
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });

  // Die ID für die Taube erzeugen wir schon hier, damit das Bild den passenden Ordner bekommt.
  const flightId = doc(collection(db, 'flights')).id;

  let imagePath: string | null = null;
  if (opts.imageUri) {
    imagePath = `pigeons/${opts.senderUid}/${flightId}/image.jpg`;
    const blob = await (await fetch(opts.imageUri)).blob();
    await uploadBytes(ref(storage, imagePath), blob, { contentType: 'image/jpeg' });
  }

  const call = httpsCallable<unknown, SendResult>(functions, 'sendPigeon');
  const result = await call({
    flightId,
    recipientUid: opts.recipientUid,
    text: opts.text,
    imagePath,
    lat: position.coords.latitude,
    lng: position.coords.longitude,
  });
  return result.data;
}
