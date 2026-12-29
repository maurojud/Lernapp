import {settingsFor,sessionStore} from './auth.js';
const element=id=>document.getElementById(id);
const form=element('sign-in'),notice=element('login-error'),submit=element('sign-button');
let auth,opened=false;
const fail=message=>{ notice.textContent=message;submit.disabled=!auth;submit.textContent='Anmelden'; };
async function openApp(c){
  if(opened)return;
  opened=true;form.reset();
  try{
    const {launch}=await import('./app.js');
    await launch(c,auth);
    document.body.classList.remove('locked');
    element('login').hidden=true;
    document.getElementById('main').focus({preventScroll:true});
  } catch{
    opened=false;
    fail('Die App konnte nicht geladen werden. Bitte die Seite neu laden und den GitHub-Upload prüfen.');
  }
}
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!auth||submit.disabled)return;
  submit.disabled=true;submit.textContent='Anmeldung läuft …';notice.textContent='';
  try{
    const c=await auth.signIn(form.elements.email.value,form.elements.password.value);
    await openApp(c);
  }catch(err){
    form.elements.password.value='';
    fail(err.status===400?'Prüfe E-Mail und Passwort. Das Konto muss in Supabase bestätigt sein.':
      err.status===401?'Die Projektkonfiguration in GitHub ist ungültig.':
      err.status===429?'Zu viele Versuche. Bitte warte kurz.':
      err.network?'Für die Anmeldung brauchst du eine Internetverbindung. Prüfe auch die Projektadresse in GitHub.':
      'Anmeldung fehlgeschlagen. Prüfe den E-Mail-Login und den Browserspeicher.');
  }
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
try{
  const {PROJECT,PUBLISHABLE_KEY}=await import('./config.js');
  auth=sessionStore(settingsFor(PROJECT,PUBLISHABLE_KEY),localStorage,new URL('./',location.href).pathname);
  window.addEventListener('storage', e=>{
    if(e.key===auth.key && (!e.newValue || !e.oldValue || JSON.parse(e.oldValue).user.id!==JSON.parse(e.newValue).user.id)) location.reload();
  });
  const restored=await auth.restore();
  if(restored) await openApp(restored);
  else fail('');
}catch(err){
  fail(err.expired?err.message:auth?'Die Sitzung konnte nicht geprüft werden. Bitte melde dich an.':
    'Einrichtung fehlt. Bitte die beiden Werte in config.js auf GitHub prüfen und die Seite neu laden.');
}
