import {readFromSupabase} from './source.js';
export async function api(c,path,method='GET',body,token=c.session?.access_token){
  let response;
  try {
    response=await fetch(c.project+path,{method,headers:{
      apikey:c.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),
      ...(method==='POST'&&path.startsWith('/rest/')?{Prefer:'resolution=merge-duplicates,return=minimal'}:{})
    },body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',redirect:'error',
      referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(15000)});
  } catch {throw Object.assign(Error('Keine Verbindung. Änderungen werden erneut übertragen.'),{network:true});}
  if(!response.ok)throw Object.assign(Error('Datenbankzugriff fehlgeschlagen ('+response.status+'). Prüfe Update.sql und die Zugriffsrechte.'),{status:response.status});
  const text=await response.text();
  return text?JSON.parse(text):null;
}
export async function login(project,key,email,password){
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(project)||!/^sb_publishable_[\w-]+$/.test(key)) throw Error('Konfiguration prüfen.');
  const c={project,key};
  c.session=await api(c,'/auth/v1/token?grant_type=password','POST',{email,password});
  return c;
}
export function mergeReviews(state,rows){
  const events=new Map(state.history.filter(h=>h.id).map(h=>[h.id,h]));
  for(const r of rows){
    const h=r.event;
    if(typeof h?.id==='string' && typeof h.card==='string' && Number.isFinite(h.record?.at)) events.set(h.id,{...h,synced:true});
  }
  const sorted=[...events.values()].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
  state.history=[...state.history.filter(h=>!h.id),...sorted];
  for(const h of sorted) if(!state.progress[h.card]||state.progress[h.card].at<=h.record.at)state.progress[h.card]=h.record;
}
async function rows(c,path){
  const result=[];
  for(;;){
    const batch=await api(c,path+'&limit=500&offset='+result.length);
    if(!Array.isArray(batch))throw Error('Ungültige Antwort der Datenbank.');
    if(!batch.length)return result;
    result.push(...batch);
  }
}
export async function synchronize(state){
  const c=state.cloud;
  if(!c)return;
  await c.renew?.(c);
  const user=c.session.user.id;
  const pending=state.history.filter(h=>h.id&&h.card&&h.record&&!h.synced);
  for(let i=0;i<pending.length;i+=100){
    const part=pending.slice(i,i+100);
    await api(c,'/rest/v1/reviews','POST',part.map(h=>({user_id:user,id:h.id,event:{...h,synced:true}})));
    for(const h of part)h.synced=true;
  }
  const [events,catalog]=await Promise.all([
    rows(c,'/rest/v1/reviews?select=event&user_id=eq.'+encodeURIComponent(user)+'&order=id'),
    api(c,'/rest/v1/courses?select=id,semester,name,art&order=semester.asc,id.asc')
  ]);
  mergeReviews(state,events);
  const semesters=new Map();
  for(const row of catalog){
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.id)||!Number.isInteger(row.semester)||!row.name||
        !['mechanik','funktion','physik','mikro','book'].includes(row.art)) throw Error('Prüfe die Einträge in courses.');
    if(!semesters.has(row.semester))semesters.set(row.semester,{number:row.semester,courses:[]});
    semesters.get(row.semester).courses.push({id:row.id,name:row.name,art:row.art});
  }
  const list=[...semesters.values()];
  const cards=await readFromSupabase(c.project,c.key,list.flatMap(s=>s.courses),fetch,c.session.access_token);
  state.semesters=list.length?list:[{number:3,courses:[]}];
  if(!semesters.has(state.active))state.active=state.semesters[0].number;
  state.cards=cards;
}
