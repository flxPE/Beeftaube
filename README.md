# 🕊️ Beeftaube

Ein Messenger, bei dem jede Nachricht wie eine Brieftaube fliegt. Je weiter Absender und
Empfänger voneinander entfernt sind, desto länger dauert die Zustellung: Luftlinie vom
Standort beim Absenden bis zum Heimatort des Empfängers, geteilt durch **70 km/h**.

| Strecke | Luftlinie | Flugzeit |
| --- | --- | --- |
| Innerhalb einer Stadt | 5 km | ca. 4 Minuten |
| Berlin nach Hamburg | 255 km | ca. 3,6 Stunden |
| Berlin nach München | 505 km | ca. 7,2 Stunden |
| Frankfurt nach New York | 6.200 km | ca. 3,7 Tage |

Dieses Repository enthält das **Grundgerüst (MVP)**:

- Login und Registrierung per E-Mail
- Nutzername wählen
- Heimatort per Stecknadel auf einer Karte setzen (später in den Einstellungen änderbar)
- Freunde per Nutzername oder QR-Code hinzufügen
- Tauben mit Text und einem Bild verschicken
- Live-Anflug: Der Empfänger sieht schon während des Flugs einen Fortschrittsbalken mit
  flatternder Taube, den Inhalt aber erst nach der Landung
- Server-Teil (Cloud Functions), der Flugzeiten berechnet und die Tauben pünktlich zustellt

Gebaut mit **Expo (React Native, TypeScript)** für die App und **Firebase** als Backend.

---

## Inhalt

1. [Was du brauchst](#1-was-du-brauchst)
2. [Werkzeuge auf dem Mac installieren](#2-werkzeuge-auf-dem-mac-installieren)
3. [Code herunterladen](#3-code-herunterladen)
4. [Firebase-Projekt anlegen](#4-firebase-projekt-anlegen)
5. [Server-Teil hochladen](#5-server-teil-hochladen)
6. [App auf dem iPhone starten](#6-app-auf-dem-iphone-starten)
7. [Ausprobieren mit zwei Konten](#7-ausprobieren-mit-zwei-konten)
8. [Wie der Code aufgebaut ist](#8-wie-der-code-aufgebaut-ist)
9. [Wie eine Taube fliegt](#9-wie-eine-taube-fliegt)
10. [Häufige Probleme](#10-häufige-probleme)
11. [Was als Nächstes kommt](#11-was-als-nächstes-kommt)

---

## 1. Was du brauchst

- einen **Mac**
- ein **iPhone** (oder Android-Handy) im selben WLAN wie der Mac
- ein **Google-Konto** (für Firebase)
- ein **GitHub-Konto** (für den Code)
- eine **Kreditkarte** für den Firebase-Tarif „Blaze“. Keine Sorge: Für ein Hobbyprojekt
  bleibst du im Gratis-Kontingent und zahlst 0 €. Wir richten in Schritt 4 eine
  Budget-Warnung ein, damit es keine Überraschungen gibt.

Plane für die Einrichtung einen Nachmittag ein. Du musst jeden Schritt nur einmal machen.

> **Tipp:** Befehle in `grauen Kästen` tippst (oder kopierst) du ins **Terminal** und drückst
> Enter. Das Terminal findest du unter Programme → Dienstprogramme → Terminal.

---

## 2. Werkzeuge auf dem Mac installieren

1. **Apple-Entwicklerwerkzeuge** (bringen u. a. Git mit):
   ```bash
   xcode-select --install
   ```
   Im Fenster auf „Installieren“ klicken und warten.

2. **Homebrew** (ein Installationsprogramm für Entwickler-Tools): Gehe auf
   [brew.sh](https://brew.sh), kopiere den Befehl unter „Install Homebrew“ und führe ihn im
   Terminal aus. Am Ende zeigt Homebrew zwei, drei Befehle unter „Next steps“ an. Führe die
   auch aus.

3. **Node.js** (damit läuft JavaScript auf deinem Mac):
   ```bash
   brew install node@22
   brew link node@22
   node -v
   ```
   Die letzte Zeile sollte etwas wie `v22.x.x` anzeigen.

4. **Visual Studio Code** (Editor zum Lesen und Ändern des Codes): von
   [code.visualstudio.com](https://code.visualstudio.com) laden und installieren.

5. **GitHub-Kommandozeile** und **Firebase-Kommandozeile**:
   ```bash
   brew install gh
   npm install -g firebase-tools
   ```

6. **Git deinen Namen sagen** (dieselbe E-Mail wie bei GitHub):
   ```bash
   git config --global user.name "Dein Name"
   git config --global user.email "deine@mail.de"
   ```

---

## 3. Code herunterladen

1. Bei GitHub anmelden (öffnet den Browser):
   ```bash
   gh auth login
   ```
   Wähle: GitHub.com → HTTPS → Login with a web browser.

2. Code holen und Abhängigkeiten installieren:
   ```bash
   cd ~
   gh repo clone flxpe/beeftaube
   cd beeftaube
   npm install
   cd functions && npm install && cd ..
   ```

3. Projekt in VS Code öffnen:
   ```bash
   code .
   ```
   (Falls `code` nicht gefunden wird: VS Code öffnen, `Cmd + Shift + P`, „Shell Command:
   Install 'code' command in PATH“ wählen.)

---

## 4. Firebase-Projekt anlegen

Alles hier passiert im Browser auf [console.firebase.google.com](https://console.firebase.google.com).

1. **Projekt erstellen**: „Projekt hinzufügen“ → Name `beeftaube` → Google Analytics kannst
   du ausschalten → Erstellen.

2. **Tarif auf Blaze umstellen**: Unten links auf „Spark“ bzw. „Upgrade“ klicken → „Blaze“
   wählen → Rechnungskonto mit Kreditkarte anlegen. Cloud Functions und der Bildspeicher
   brauchen diesen Tarif.
   - **Budget-Warnung**: Im selben Dialog (oder unter
     [console.cloud.google.com/billing](https://console.cloud.google.com/billing) → Budgets &
     Benachrichtigungen) ein Budget von **5 €** mit E-Mail-Warnung anlegen.

3. **Login einschalten**: Links „Build“ → **Authentication** → „Jetzt starten“ → Reiter
   „Sign-in method“ → **E-Mail/Passwort** aktivieren → Speichern.

4. **Datenbank anlegen**: „Build“ → **Firestore Database** → „Datenbank erstellen“
   - Standort: **`europe-west3 (Frankfurt)`** (wichtig für den Datenschutz, lässt sich später
     nicht ändern)
   - Modus: „Im Produktionsmodus starten“ (unsere eigenen Regeln laden wir in Schritt 5 hoch)

5. **Bildspeicher anlegen**: „Build“ → **Storage** → „Jetzt starten“ → Standort ebenfalls
   **`europe-west3`** → Produktionsmodus.

6. **App registrieren und Zugangsdaten holen**: Zahnrad oben links → Projekteinstellungen →
   unten „Meine Apps“ → das **Web-Symbol `</>`** wählen (ja, Web, auch wenn es eine
   Handy-App ist: Wir nutzen das JavaScript-SDK) → Name `beeftaube-app` → Registrieren.
   Firebase zeigt dir jetzt einen Block `const firebaseConfig = { apiKey: "...", ... }`.

7. **Zugangsdaten eintragen**: Im Terminal im Ordner `beeftaube`:
   ```bash
   cp .env.example .env
   code .env
   ```
   Trage die Werte aus dem `firebaseConfig`-Block ein, zum Beispiel:
   ```
   EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSy...
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=beeftaube-12345.firebaseapp.com
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=beeftaube-12345
   ...
   ```
   Die Datei `.env` wird absichtlich **nicht** zu GitHub hochgeladen.

8. **Datenschutz-Vertrag**: Projekteinstellungen → Reiter „Datenschutz“ (Privacy) → die
   „Data Processing Terms“ (Auftragsverarbeitung) akzeptieren.

---

## 5. Server-Teil hochladen

Der Server-Teil besteht aus den Sicherheitsregeln (wer darf was lesen) und den Cloud
Functions (Flugzeit berechnen, Taube zustellen).

```bash
firebase login
firebase use --add
```
Bei `firebase use --add` dein Projekt auswählen und als Alias `default` eingeben.

Dann alles hochladen:
```bash
firebase deploy --only firestore,storage,functions
```

- Beim ersten Mal fragt Firebase eventuell, ob es APIs aktivieren darf (Cloud Functions,
  Cloud Build, Cloud Tasks, Cloud Scheduler …). Immer mit **Y** bestätigen.
- Bei den Storage-Regeln fragt Firebase eventuell, ob Storage auf Firestore zugreifen darf
  („cross-service rules“). Auch hier **Y**: Nur so darf der Empfänger das Bild nach der
  Landung sehen.
- Der erste Upload dauert ein paar Minuten. Am Ende steht `Deploy complete!`.

Nach jeder Änderung im Ordner `functions/` oder an den `*.rules`-Dateien wieder
`firebase deploy` ausführen.

---

## 6. App auf dem iPhone starten

1. Auf dem iPhone die App **„Expo Go“** aus dem App Store installieren.
2. Auf dem Mac im Ordner `beeftaube`:
   ```bash
   npx expo start
   ```
3. Im Terminal erscheint ein QR-Code. Mit der **normalen iPhone-Kamera** scannen → „In Expo
   Go öffnen“.
4. Die App lädt kurz und zeigt dann den Login. 🎉

Jede Änderung, die du in VS Code speicherst, erscheint nach ein, zwei Sekunden auf dem
Handy. Zum Beenden im Terminal `Ctrl + C` drücken.

> Klappt die Verbindung nicht (z. B. im Firmen- oder Uni-WLAN), starte mit
> `npx expo start --tunnel`.

---

## 7. Ausprobieren mit zwei Konten

Für eine Taube brauchst du zwei Personen:

1. Auf deinem iPhone ein Konto anlegen, Nutzernamen wählen, Heimatort setzen.
2. Auf einem zweiten Handy (Freund, Familie) ebenfalls Expo Go installieren, deinen QR-Code
   aus dem Terminal scannen und ein zweites Konto anlegen.
   - Alternative auf dem Mac: Xcode aus dem App Store installieren, dann im Terminal bei
     laufendem `npx expo start` die Taste **`i`** drücken. Das öffnet einen
     iPhone-Simulator.
3. Im Reiter **Freunde** den Nutzernamen des anderen eintragen oder seinen QR-Code mit
   „Code scannen“ einlesen.
4. Im Reiter **Tauben** den Freund antippen und eine Nachricht losschicken.
5. Auf dem anderen Handy erscheint die Taube sofort unter „Im Anflug“ mit
   Fortschrittsbalken. Der Inhalt erscheint erst bei der Landung.

> **Tipp zum Testen:** Wenn beide Heimatorte nah beieinander liegen, dauert ein Flug nur
> etwa eine Minute (das ist die Mindestflugzeit).

---

## 8. Wie der Code aufgebaut ist

```
beeftaube/
├── src/
│   ├── app/                    ← Jede Datei hier ist ein Bildschirm (Expo Router)
│   │   ├── _layout.tsx         ← Entscheidet, welcher Bildschirm gerade erlaubt ist
│   │   ├── login.tsx           ← Anmelden / Registrieren
│   │   ├── onboarding/
│   │   │   ├── username.tsx    ← Nutzername wählen
│   │   │   └── home.tsx        ← Heimatort beim ersten Start setzen
│   │   ├── (tabs)/             ← Die drei Reiter unten
│   │   │   ├── index.tsx       ← „Tauben“: im Anflug + Freundesliste
│   │   │   ├── friends.tsx     ← „Freunde“: hinzufügen, eigener QR-Code
│   │   │   └── settings.tsx    ← „Einstellungen“: Heimatort ändern, abmelden
│   │   ├── chat/[uid].tsx      ← Chat mit einem Freund
│   │   ├── scan.tsx            ← QR-Code-Scanner
│   │   └── home-location.tsx   ← Heimatort später ändern
│   ├── components/             ← Wiederverwendbare Bausteine
│   │   ├── PigeonProgress.tsx  ← Fortschrittsbalken mit flatternder Taube
│   │   ├── PigeonBubble.tsx    ← Eine Taube im Chat
│   │   ├── HomeLocationPicker.tsx ← Karte mit Stecknadel
│   │   └── ui.tsx              ← Knopf, Eingabefeld, Fehlertext
│   └── lib/                    ← Logik ohne Bildschirm
│       ├── firebase.ts         ← Verbindung zu Firebase
│       ├── auth.tsx            ← Wer ist eingeloggt?
│       ├── api.ts              ← Alle Datenbank-Zugriffe
│       ├── push.ts             ← Push-Benachrichtigungen
│       ├── format.ts           ← Zeiten und Entfernungen auf Deutsch
│       └── theme.ts            ← Farben
├── functions/                  ← Server-Teil (Cloud Functions)
│   └── src/
│       ├── index.ts            ← sendPigeon, deliverPigeon, sweepOverduePigeons
│       ├── geo.ts              ← Entfernung und Flugzeit berechnen
│       ├── geo.test.ts         ← Tests dazu (npm test im Ordner functions)
│       └── config.ts           ← Geschwindigkeit & Co. zum Anpassen
├── firestore.rules             ← Wer darf welche Daten lesen/schreiben
├── storage.rules               ← Wer darf welche Bilder sehen
├── app.json                    ← App-Name, Berechtigungstexte usw.
└── .env.example                ← Vorlage für deine Firebase-Zugangsdaten
```

**Die Taubengeschwindigkeit ändern?** In `functions/src/config.ts` den Wert
`PIGEON_SPEED_KMH` anpassen und `firebase deploy --only functions` ausführen.

---

## 9. Wie eine Taube fliegt

1. **Absenden:** Die App fragt einmalig den GPS-Standort ab (nie im Hintergrund), lädt
   optional das Bild hoch und ruft die Cloud Function `sendPigeon` auf.
2. **Prüfen und rechnen:** Der Server prüft, ob ihr Kontakte seid, liest den Heimatort des
   Empfängers und berechnet die Luftlinie (Haversine-Formel). Flugzeit = Entfernung ÷ 70 km/h,
   mindestens 1 Minute, mit ±3 % Zufall (damit man den Heimatort nicht zurückrechnen kann).
3. **Speichern:** Zwei Dokumente entstehen:
   - `flights/{id}`: der sichtbare Teil (wer, wann, wie weit). Beide sehen ihn sofort.
   - `messages/{id}`: der Inhalt. Am Anfang steht nur der Absender in `visibleTo`.
   Der Standort des Absenders wird **nicht** gespeichert, nur die Entfernung.
4. **Wecker stellen:** Ein Cloud Task wird auf die Ankunftszeit geplant.
5. **Live-Anflug:** Die Empfänger-App rechnet den Fortschritt selbst aus
   `(jetzt − Abflug) / (Ankunft − Abflug)` und bewegt Balken und Taube.
6. **Landung:** Zur Ankunftszeit läuft `deliverPigeon`: Status wird „landed“, der Empfänger
   kommt in `visibleTo`. Ab jetzt erlauben die Sicherheitsregeln ihm, Text und Bild zu lesen.
7. **Sicherheitsnetz:** `sweepOverduePigeons` prüft alle 5 Minuten, ob eine Taube überfällig
   ist, und stellt sie nachträglich zu.

Weil Flugzeit und Freigabe nur auf dem Server passieren, kann auch eine manipulierte App
nicht vorzeitig mitlesen.

**Datenmodell (Firestore)**

| Sammlung | Inhalt | Wer darf lesen |
| --- | --- | --- |
| `users/{uid}` | username, homeLat, homeLng (auf ca. 1 km gerundet), pushToken | nur die Person selbst |
| `usernames/{name}` | uid | alle Eingeloggten (Suche, QR) |
| `contacts/{uid}/list/{contactUid}` | contactUid, username, via | nur die Person selbst |
| `flights/{id}` | senderUid, recipientUid, senderUsername, sentAt, arrivesAt, distanceKm, status, hasImage | Absender und Empfänger |
| `messages/{id}` | text, imagePath, visibleTo | wer in `visibleTo` steht |

Bilder liegen in Storage unter `pigeons/{absenderUid}/{flugId}/image.jpg`.

> Abweichung vom Konzept: Statt einer getrennten Sammlung `payloads` gibt es nur `messages`
> mit dem Feld `visibleTo`. Das spart Kopieren und ist genauso sicher.

---

## 10. Häufige Probleme

| Problem | Lösung |
| --- | --- |
| App zeigt „Fast geschafft! Die Firebase-Zugangsdaten fehlen noch“ | `.env` fehlt oder ist leer (Schritt 4.7). Danach `npx expo start` neu starten. |
| „Missing or insufficient permissions“ | Regeln noch nicht hochgeladen: `firebase deploy --only firestore,storage` |
| Taube startet nicht: „internal“ oder „not-found“ | Functions noch nicht hochgeladen oder falsche Region. `firebase deploy --only functions` und in `.env` `EXPO_PUBLIC_FIREBASE_FUNCTIONS_REGION=europe-west3` prüfen. |
| „Dein Kontakt hat noch keinen Heimatort“ | Die andere Person muss das Onboarding abschließen. |
| Taube landet ein paar Minuten zu spät | Der Cloud Task durfte nicht planen. In der [Google-Cloud-Konsole → IAM](https://console.cloud.google.com/iam-admin/iam) dem Konto „Compute Engine default service account“ die Rollen **Cloud Tasks Enqueuer** und **Service Account User** geben. Bis dahin stellt das Sicherheitsnetz alle 5 Minuten zu. Details: `firebase functions:log`. |
| iPhone findet den Mac nicht | Gleiches WLAN? Sonst `npx expo start --tunnel`. |
| Fehlermeldungen vom Server ansehen | `firebase functions:log` oder in der Firebase-Konsole unter Functions → Logs. |

---

## 11. Was als Nächstes kommt

Bewusst noch **nicht** im Grundgerüst (siehe Konzept):

- **Push-Benachrichtigungen einschalten:** Der Code ist da, braucht aber ein kostenloses
  Expo-Konto. Auf [expo.dev](https://expo.dev) registrieren, dann `npx eas-cli@latest login`
  und `npx eas-cli@latest init`. Auf Android funktionieren Pushes nur in einem Development
  Build, nicht in Expo Go.
- **Google- und Apple-Login:** brauchen einen Development Build
  (`npx expo run:ios` oder `eas build --profile development`).
- **Einladungslink**, Kontaktanfragen annehmen/ablehnen, Blockieren und Melden
- **Heimatort höchstens einmal pro Tag ändern**, Urlaubsmodus mit automatischer Rückkehr
- **Konto löschen** in der App (Pflicht für den App Store)
- Datenschutzerklärung und Impressum vor dem Store-Release

### Für Fortgeschrittene: lokal testen ohne echte Cloud

Mit den Firebase-Emulatoren läuft alles auf deinem Mac (braucht Java:
`brew install openjdk`):

```bash
cd functions && npm test && npm run build && cd ..
firebase emulators:start --project demo-beeftaube --only auth,firestore,functions,storage
# in einem zweiten Terminal:
node scripts/emulator-e2e.cjs
```

Der Test legt zwei Konten an, schickt eine Taube mit Bild, prüft, dass der Empfänger vor der
Landung nichts lesen kann, und wartet auf die Landung.
