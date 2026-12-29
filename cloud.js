import {readFromSupabase} from './source.js';
export async function api(c,path,method='GET',body,token=c.session?.access_token){
 const r=await fetch(c.project+path,{method,headers:{apikey:c.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),Prefer:'resolution=merge-duplicates,return=minimal'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!r.ok) throw new Error('Supabase: '+r.status+' – Anmeldung, SQL und Verbindung prüfen.');
 return r.status===204||r.headers.get('content-length')==='0'?null:await r.text().then(t=>t?JSON.parse(t):null);
}
export async function login(project,key,email,password){
 project=project.trim().replace(/\/$/,''); key=key.trim();
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(project)||!/^sb_publishable_[\w-]+$/.test(key)) throw new Error('Projekt-URL und Publishable Key prüfen.');
 const c={project,key}; c.session=await api(c,'/auth/v1/token?grant_type=password','POST',{email,password}); return c;
}
export function mergeReviews(state,rows){
 const events=new Map(state.history.filter(h=>h.id).map(h=>[h.id,h]));
 for(const r of rows){const h=r.event; if(h?.id&&h.card&&h.record) events.set(h.id,h);}
 const sorted=[...events.values()].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
 state.history=[...state.history.filter(h=>!h.id),...sorted];
 for(const h of sorted) if(!state.progress[h.card]||state.progress[h.card].at<=h.record.at) state.progress[h.card]=h.record;
}
export async function synchronize(state){
 const c=state.cloud;
 if(!c) return;
 if((c.session.expires_at||0)*1000<Date.now()+60000){c.session=await api(c,'/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:c.session.refresh_token},null);}
 const user=c.session.user.id;
 const pending=state.history.filter(h=>h.id&&h.card&&h.record&&!h.synced);
 for(const h of pending){await api(c,'/rest/v1/reviews','POST',{user_id:user,id:h.id,event:{...h,synced:true}});h.synced=true;}
 const rows=[];for(let offset=0;;){const batch=await api(c,'/rest/v1/reviews?select=event&order=id&limit=200&offset='+offset);if(!batch.length)break;rows.push(...batch);offset+=batch.length;}
 mergeReviews(state,rows);
 const catalog=await api(c,'/rest/v1/courses?select=*&order=semester.asc,id.asc');
 const semesters=new Map();for(const row of catalog){if(!semesters.has(row.semester))semesters.set(row.semester,{number:row.semester,courses:[]});semesters.get(row.semester).courses.push({id:row.id,name:row.name,art:row.art});}
 if(semesters.size){state.semesters=[...semesters.values()];if(!semesters.has(state.active))state.active=state.semesters[0].number;}
 const cards=await readFromSupabase(c.project,c.key,state.semesters.flatMap(s=>s.courses),fetch,c.session.access_token);
 state.cards=cards;
}
