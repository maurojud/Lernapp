import {api,login} from './cloud.js';

export function settingsFor(raw,rawKey) {
  const input=raw.trim();
  const ref=input.match(/^https:\/\/supabase\.com\/dashboard\/project\/([a-z0-9-]+)(?:[/?#].*)?$/i)?.[1]
    || input.match(/^https:\/\/([a-z0-9-]+)\.supabase\.co\/?$/i)?.[1]
    || input.match(/^[a-z0-9-]{5,64}$/i)?.[0];
  if (!ref || !/^sb_publishable_[\w-]{10,}$/.test(rawKey.trim()))
    throw Error('Die Einrichtung in GitHub ist noch unvollständig. Bitte config.js prüfen.');
  return {project:'https://'+ref.toLowerCase()+'.supabase.co',key:rawKey.trim()};
}
export function sessionStore(config, store, base) {
  const key='lernapp-auth:'+base+':'+config.project;
  const load=()=>{try{return JSON.parse(store.getItem(key))}catch{return null}};
  function keep(data, expected) {
    if (!data?.access_token || !data?.refresh_token || !data?.user?.id ||
        (expected && expected!==data.user.id)) throw Error('Ungültige Sitzung.');
    const value={access_token:data.access_token,refresh_token:data.refresh_token,
      expires_at:data.expires_at || Date.now()/1000+(data.expires_in||3600),
      user:{id:data.user.id,email:data.user.email}};
    store.setItem(key,JSON.stringify(value));
    return value;
  }
  const run=fn=>globalThis.navigator?.locks?.request ? navigator.locks.request(key,fn):fn();
  const invalid=()=>Object.assign(Error('Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.'),{expired:true});
  async function renew(c,force=false) {
    return run(async()=>{
      const saved=load();
      if(!saved || saved.user.id!==c.session.user.id) throw invalid();
      if((!force || saved.access_token!==c.session.access_token) && saved.expires_at*1000>Date.now()+60000) {
        c.session=saved; return;
      }
      let next;
      try {
        next=await api(c,'/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:saved.refresh_token},null);
      } catch(err) {
        if([400,401,403].includes(err.status)) {
          if(load()?.refresh_token===saved.refresh_token) store.removeItem(key);
          throw invalid();
        }
        throw err;
      }
      if(load()?.refresh_token!==saved.refresh_token) throw invalid();
      c.session=keep(next,saved.user.id);
    });
  }
  const connect=session=>({...config,session,renew});
  return {key,load,renew,
    async signIn(email,password) {
      const c=await login(config.project,config.key,email.trim(),password);
      return connect(keep(c.session));
    },
    async restore() {
      const session=load();
      if(!session?.user?.id) return null;
      const c=connect(session);
      if(!navigator.onLine) return c;
      try {
        await renew(c);
        const user=await api(c,'/auth/v1/user');
        if(user.id!==session.user.id) throw invalid();
      } catch(err) {
        if(err.expired || [401,403].includes(err.status)){
          if(load()?.user.id===session.user.id) store.removeItem(key);
          throw invalid();
        }
        if(!err.network) throw err;
      }
      return c;
    },
    async signOut(c){
      store.removeItem(key);
      try{await api(c,'/auth/v1/logout?scope=local','POST')}catch{/* local session is already cleared */}
    }
  };
}
