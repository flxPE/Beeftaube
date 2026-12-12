/**
 * Ende-zu-Ende-Test gegen die lokalen Firebase-Emulatoren (für Fortgeschrittene).
 *
 * Prüft Sicherheitsregeln und Zustellung: zwei Testkonten, Kontakt, Taube mit Bild,
 * kein Mitlesen vor der Landung, Landung per Cloud Task, Lesen danach.
 *
 * 1. Terminal 1:  cd functions && npm run build && cd .. && firebase emulators:start --project demo-beeftaube --only auth,firestore,functions,storage
 * 2. Terminal 2:  node scripts/emulator-e2e.cjs
 * Dauer: gut 1 Minute (so lange fliegt die Test-Taube).
 */
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } = require('firebase/auth');
const fs = require('firebase/firestore');
const { getFunctions, connectFunctionsEmulator, httpsCallable } = require('firebase/functions');
const st = require('firebase/storage');

const cfg = { apiKey: 'demo', projectId: 'demo-beeftaube', storageBucket: 'demo-beeftaube.appspot.com', appId: 'x' };
function client(name) {
  const app = initializeApp(cfg, name);
  const auth = getAuth(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = fs.getFirestore(app); fs.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  const fn = getFunctions(app, 'europe-west3'); connectFunctionsEmulator(fn, '127.0.0.1', 5001);
  const storage = st.getStorage(app); st.connectStorageEmulator(storage, '127.0.0.1', 9199);
  return { app, auth, db, fn, storage };
}
let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function denied(p) { try { await p; return false; } catch (e) { return /permission|unauthorized|denied/i.test(e.code + e.message); } }

(async () => {
  const A = client('a'), B = client('b');
  const t = Date.now();
  const ua = (await createUserWithEmailAndPassword(A.auth, `a${t}@x.de`, 'secret1')).user.uid;
  const ub = (await createUserWithEmailAndPassword(B.auth, `b${t}@x.de`, 'secret1')).user.uid;
  const na = 'anna' + (t % 100000), nb = 'ben' + (t % 100000);
  async function reg(C, uid, name) {
    const b = fs.writeBatch(C.db);
    b.set(fs.doc(C.db, 'usernames', name), { uid });
    b.set(fs.doc(C.db, 'users', uid), { username: name, createdAt: fs.serverTimestamp() }, { merge: true });
    await b.commit();
  }
  await reg(A, ua, na); await reg(B, ub, nb);
  ok(await denied(reg(B, ub, na)), 'vergebener Nutzername wird abgelehnt');
  ok(await denied(fs.setDoc(fs.doc(A.db, 'users', ua), { username: 'neu' }, { merge: true })), 'Nutzername nicht änderbar');
  // Heimatorte: A Berlin, B Berlin-Mitte (sehr nah)
  await fs.setDoc(fs.doc(A.db, 'users', ua), { homeLat: 52.52, homeLng: 13.40, homeUpdatedAt: fs.serverTimestamp() }, { merge: true });
  await fs.setDoc(fs.doc(B.db, 'users', ub), { homeLat: 52.52, homeLng: 13.41, homeUpdatedAt: fs.serverTimestamp() }, { merge: true });
  ok(await denied(fs.getDoc(fs.doc(B.db, 'users', ua))), 'fremdes Profil (Heimatort) ist privat');

  // Ohne Kontakt keine Taube
  const callA = httpsCallable(A.fn, 'sendPigeon');
  const fid0 = fs.doc(fs.collection(A.db, 'flights')).id;
  ok(await (async () => { try { await callA({ flightId: fid0, recipientUid: ub, text: 'hi', imagePath: null, lat: 52.5, lng: 13.4 }); return false; } catch (e) { return e.code === 'functions/permission-denied'; } })(), 'ohne Kontakt keine Taube');

  // Kontakt beidseitig (wie addContact)
  const b = fs.writeBatch(A.db);
  b.set(fs.doc(A.db, 'contacts', ua, 'list', ub), { contactUid: ub, username: nb, addedAt: fs.serverTimestamp(), via: 'name' });
  b.set(fs.doc(A.db, 'contacts', ub, 'list', ua), { contactUid: ua, username: na, addedAt: fs.serverTimestamp(), via: 'name' });
  await b.commit();
  ok((await fs.getDocs(fs.collection(B.db, 'contacts', ub, 'list'))).size === 1, 'B sieht A im Adressbuch');
  ok(await denied(fs.setDoc(fs.doc(A.db, 'contacts', ub, 'list', ua), { contactUid: ua, username: nb, via: 'name' })), 'falscher Name im fremden Adressbuch abgelehnt');

  // Bild hochladen + Taube senden
  const fid = fs.doc(fs.collection(A.db, 'flights')).id;
  const path = `pigeons/${ua}/${fid}/image.jpg`;
  await st.uploadBytes(st.ref(A.storage, path), new Uint8Array([255, 216, 255, 217]), { contentType: 'image/jpeg' });
  ok(await denied(st.uploadBytes(st.ref(B.storage, path), new Uint8Array([1]), { contentType: 'image/jpeg' })), 'fremdes Bild nicht überschreibbar');
  const res = (await callA({ flightId: fid, recipientUid: ub, text: 'Gurr!', imagePath: path, lat: 52.52, lng: 13.40 })).data;
  console.log('  sendPigeon ->', res);
  ok(res.distanceKm > 0.5 && res.distanceKm < 1, 'Entfernung ~0,7 km');

  const inc = await fs.getDocs(fs.query(fs.collection(B.db, 'flights'), fs.where('recipientUid', '==', ub), fs.where('status', '==', 'flying')));
  ok(inc.size === 1 && inc.docs[0].data().senderUsername === na, 'B sieht die anfliegende Taube');
  ok(await denied(fs.getDoc(fs.doc(B.db, 'messages', fid))), 'B kann den Inhalt vor der Landung NICHT lesen');
  ok(await denied(st.getDownloadURL(st.ref(B.storage, path))), 'B kann das Bild vor der Landung NICHT sehen');
  ok((await fs.getDoc(fs.doc(A.db, 'messages', fid))).data().text === 'Gurr!', 'A sieht eigene Nachricht sofort');
  ok(await denied(fs.setDoc(fs.doc(B.db, 'flights', fid), { status: 'landed' }, { merge: true })), 'App kann Flug nicht manipulieren');

  // Lange Strecke Berlin -> München (B schickt an A, A wohnt in Berlin; Standort München)
  const fid2 = fs.doc(fs.collection(B.db, 'flights')).id;
  const r2 = (await httpsCallable(B.fn, 'sendPigeon')({ flightId: fid2, recipientUid: ua, text: 'Servus', imagePath: null, lat: 48.137, lng: 11.575 })).data;
  const h = (r2.arrivesAt - Date.now()) / 3.6e6;
  console.log(`  München -> Berlin: ${r2.distanceKm} km, ${h.toFixed(2)} h`);
  ok(r2.distanceKm > 500 && h > 6.9 && h < 7.5, 'München->Berlin ca. 7,2 Std.');

  // Auf Landung warten (Cloud-Tasks-Emulator)
  const wait = res.arrivesAt - Date.now() + 15000;
  console.log(`  warte ${Math.round(wait / 1000)} s auf die Landung ...`);
  await new Promise((r) => setTimeout(r, wait));
  const f = (await fs.getDoc(fs.doc(B.db, 'flights', fid))).data();
  ok(f.status === 'landed', 'Taube ist gelandet (deliverPigeon per Cloud Task)');
  const m = await fs.getDoc(fs.doc(B.db, 'messages', fid));
  ok(m.data().text === 'Gurr!', 'B liest den Inhalt nach der Landung');
  ok(typeof (await st.getDownloadURL(st.ref(B.storage, path))) === 'string', 'B sieht das Bild nach der Landung');
  const f2 = (await fs.getDoc(fs.doc(A.db, 'flights', fid2))).data();
  ok(f2.status === 'flying', 'lange Taube fliegt noch');
  console.log(fails ? `${fails} FEHLER` : 'ALLES OK');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
