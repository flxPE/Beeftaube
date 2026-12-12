/**
 * Firebase liefert `getReactNativePersistence` nur in seinem React-Native-Paket aus.
 * Zur Laufzeit ist die Funktion da, aber TypeScript sieht die Web-Typen.
 * Diese kleine Ergänzung macht sie für TypeScript sichtbar.
 */
import type { Persistence } from 'firebase/auth';

declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}
