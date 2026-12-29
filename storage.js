import {initialState} from './core.js';

let db;
let rev = 0;
let profileKey;
const getRow=key=>new Promise((resolve,reject)=>{
  const req=db.transaction('profile').objectStore('profile').get(key);
  req.onsuccess=()=>resolve(req.result);
  req.onerror=reject;
});
export function clearProfile(){
  if(!db)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('profile','readwrite');
    tx.objectStore('profile').delete(profileKey);
    tx.oncomplete=resolve;tx.onabort=reject;
  });
}
let blocked = false;
const warning = () => document.getElementById('storage-alert');
function stop(message) {
  blocked = true;
  warning().hidden = false;
  warning().textContent = message;
}
export async function readState(c) {
  profileKey='user:'+c.project+':'+c.session.user.id;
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
    let snapshot=await getRow(profileKey);
    const old=await getRow('local');
    if(old?.cloud?.project===c.project && old?.cloud?.session?.user?.id===c.session.user.id){
      const {cloud,cloudStatus,...legacy}=old;
      if (!snapshot) snapshot={...legacy,rev:0};
      const tx=db.transaction('profile','readwrite'),table=tx.objectStore('profile');
      table.put(snapshot,profileKey);
      table.delete('local');
    }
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
  const {cloud,cloudStatus,...persist}=state;
  const snapshot=structuredClone({...persist,rev});
  try {
    const tx = db.transaction('profile','readwrite');
    const table = tx.objectStore('profile');
    const check = table.get(profileKey);
    tx.onabort = () => {
      if (!blocked) stop('Speichern fehlgeschlagen. Prüfe den freien Speicherplatz auf deinem Gerät.');
    };
    check.onsuccess = () => {
      if (blocked || (check.result?.rev || 0) !== expected) {
        stop('In einem anderen Tab hat sich dein Lernstand geändert. Lade die Seite neu, um weiter zu speichern.');
        tx.abort();
        return;
      }
      table.put(snapshot,profileKey);
    };
  } catch {
    stop('Die letzten Änderungen konnten auf diesem Gerät nicht gespeichert werden.');
  }
}
