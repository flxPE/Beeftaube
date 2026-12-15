/**
 * Die Datentypen von Beeftaube. Sie entsprechen den Dokumenten in Firestore
 * (siehe Abschnitt "Datenmodell" im README).
 */
import type { Timestamp } from 'firebase/firestore';

/** users/{uid}: Profil. Nur die Person selbst darf es lesen (Heimatort ist privat). */
export type UserProfile = {
  username: string;
  homeLat?: number;
  homeLng?: number;
  homeUpdatedAt?: Timestamp;
  pushToken?: string;
  createdAt?: Timestamp;
};

/** contacts/{uid}/list/{contactUid}: ein Eintrag im eigenen Adressbuch. */
export type Contact = {
  contactUid: string;
  username: string;
  addedAt?: Timestamp;
  via: 'name' | 'qr';
};

/**
 * flights/{flightId}: der sichtbare Teil einer Taube (wer, wann, wie weit).
 * Absender und Empfänger sehen ihn sofort, den Inhalt aber noch nicht.
 */
export type Flight = {
  id: string;
  senderUid: string;
  recipientUid: string;
  senderUsername: string;
  sentAt: Timestamp;
  arrivesAt: Timestamp;
  distanceKm: number;
  status: 'flying' | 'landed';
  hasImage: boolean;
};

/**
 * messages/{flightId}: der Inhalt einer Taube.
 * `visibleTo` enthält am Anfang nur den Absender. Bei der Landung
 * fügt der Server den Empfänger hinzu. Erst dann darf er lesen.
 */
export type PigeonMessage = {
  senderUid: string;
  recipientUid: string;
  text: string;
  imagePath: string | null;
  visibleTo: string[];
  landedAt?: Timestamp;
};
