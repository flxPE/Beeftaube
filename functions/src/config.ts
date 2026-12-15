/**
 * Stellschrauben für das Spiel. Hier kannst du z. B. die Taubengeschwindigkeit ändern.
 */

/** Region der Functions: Frankfurt (DSGVO). Muss zu EXPO_PUBLIC_FIREBASE_FUNCTIONS_REGION in der App passen. */
export const REGION = 'europe-west3';

/** Fluggeschwindigkeit in km/h. Echte Brieftauben schaffen etwa 60 bis 90 km/h. */
export const PIGEON_SPEED_KMH = 70;

/** Mindestflugzeit, damit auch Nachbarn eine kleine Taube sehen: 1 Minute. */
export const MIN_FLIGHT_MS = 60 * 1000;

/**
 * Zufällige Abweichung der Flugzeit (±3 %). Sie erschwert es, aus vielen Tauben
 * den genauen Heimatort eines Kontakts zurückzurechnen (Datenschutz).
 */
export const JITTER = 0.03;

/** Längste erlaubte Nachricht in Zeichen. */
export const MAX_TEXT_LENGTH = 2000;
