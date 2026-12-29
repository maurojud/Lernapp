import {initialState} from './core.js';

let db;
let rev = 0;
let blocked = false;
const warning = () => document.getElementById('storage-alert');
function stop(message) {
  blocked = true;
  warning().hidden = false;
  warning().textContent = message;
}
export async function readState() {
  try {
    db = await new Promise((resolve, reject) => {
      // Keep the previous database on the original root deployment.
      // Separate project paths on a shared GitHub Pages host get independent data.
      const basePath = new URL('./',location.href).pathname;
      const name = basePath === '/' ? 'lernkurve' : 'lernapp:' + basePath;
      const req = indexedDB.open(name,1);
      req.onupgradeneeded = () => req.result.createObjectStore('profile');
      req.onsuccess = () => resolve(req.result);
      req.onerror = reject;
    });
    const snapshot = await new Promise((resolve,reject) => {
      const req = db.transaction('profile').objectStore('profile').get('local');
      req.onsuccess = () => resolve(req.result);
      req.onerror = reject;
    });
    if (!snapshot) return initialState();
    if (snapshot.version !== 1) throw new Error('Unbekannte Datenversion.');
    rev = snapshot.rev || 0;
    return snapshot;
  } catch {
    stop('Der Gerätespeicher ist nicht verfügbar. Änderungen gelten nur bis zum Neuladen.');
    return initialState();
  }
}

export function saveState(state) {
  if (blocked) return;
  const expected = rev++;
  const snapshot = structuredClone({...state, rev});
  try {
    const tx = db.transaction('profile','readwrite');
    const table = tx.objectStore('profile');
    const check = table.get('local');
    tx.onabort = () => {
      if (!blocked) stop('Speichern fehlgeschlagen. Prüfe den freien Speicherplatz auf deinem Gerät.');
    };
    check.onsuccess = () => {
      if (blocked || (check.result?.rev || 0) !== expected) {
        stop('In einem anderen Tab hat sich dein Lernstand geändert. Lade die Seite neu, um weiter zu speichern.');
        tx.abort();
        return;
      }
      table.put(snapshot, 'local');
    };
  } catch {
    stop('Die letzten Änderungen konnten auf diesem Gerät nicht gespeichert werden.');
  }
}
