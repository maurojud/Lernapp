// Optional, explicitly requested, one-way import. No key is retained or included in any URL.
import {validateCard} from './core.js';
const fields = 'id,course_id,chapter,kind,question,answer';

export async function readFromSupabase(project, publishableKey, courses, request=fetch, token=null) {
  const url = project.trim().replace(/\/$/,'');
  const key = publishableKey.trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) throw new Error('Prüfe die Projekt-URL mit der Endung .supabase.co.');
  if (!/^sb_publishable_[a-zA-Z0-9_-]{10,}$/.test(key)) throw new Error('Hier ist nur ein Publishable Key mit dem Anfang sb_publishable_ möglich.');
  const namespace = new URL(url).hostname.split('.')[0];
  const picked = new Map();
  const limit = 200;
  // Ask until an empty page, even on servers configured with a smaller maximum.
  for (let offset=0; offset<=10000;) {
    let result;
    try {
      result = await request(url+'/rest/v1/cards?select='+fields+'&order=id.asc&limit='+limit+'&offset='+offset, {
        headers:{apikey:key, Accept:'application/json', ...(token?{Authorization:'Bearer '+token}:{})}, credentials:'omit', referrerPolicy:'no-referrer',
        redirect:'error', cache:'no-store', signal:AbortSignal.timeout(15000)
      });
    } catch { throw new Error('Supabase ist nicht erreichbar. Prüfe die Verbindung und die Projekt-URL.'); }
    if (!result.ok) throw new Error('Kein Zugriff auf die Karten. Prüfe Schlüssel, Spalten und Leserechte.');
    const batch = await result.json();
    if (!Array.isArray(batch)) throw new Error('Unerwartete Antwort der Datenbank.');
    if (!batch.length) return [...picked.values()];
    for (const row of batch) {
      const id='sb:'+namespace+':'+row.id;
      if (row.id == null || !['string','number'].includes(typeof row.id) || !String(row.id).trim() || picked.has(id)) {
        throw new Error('Die Karten-IDs müssen eindeutig sein.');
      }
      if (!courses.some(c=> c.id === row.course_id)) throw new Error('Diese Vorlesungs-ID fehlt in der App: '+String(row.course_id).slice(0,85));
      const card = {id, course:row.course_id, chapter:row.chapter ?? '', kind:row.kind, question:row.question, answer:row.answer};
      picked.set(id,validateCard(card,courses));
    }
    offset += batch.length;
  }
  throw new Error('Importiere höchstens 10 000 Karten pro Projekt.');
}

export function mergeCards(current, incoming) {
  const cards = new Map(current.map(c=>[c.id,c]));
  for (const card of incoming) cards.set(card.id,card);
  return Array.from(cards.values());
}
