import {synchronize} from './cloud.js';
import {activeSemester, selectedCards, makeQueue, makeSession, rate, grades} from './core.js';
import {readState, saveState, clearProfile} from './storage.js';
import {icon, btn, tool, count, esc} from './ui.js';
import {home, courseView, learning, stats, rules, roundView} from './views.js';
import {dialog, sheet, settings, semesters, cardDetail} from './forms.js';

const main=document.getElementById('main');
const nav=document.getElementById('navigation');
const tools=document.getElementById('tools');
const toast=document.getElementById('toast');
export async function launch(connection,auth) {
let state=await readState(connection);
state.cloud=connection;
state.cloudStatus='Lade Lernstand …';
let session, activeCard, filter={}, page='', course, toastTimer, installPrompt;
let syncing=false, queued=false, leaving=false;
function status(message){
  state.cloudStatus=message;
  const label=document.querySelector('#sync-status');
  if(label) label.textContent=message;
  const alert=document.getElementById('connection-alert');
  alert.hidden=!message.startsWith('Fehler') && !message.startsWith('Offline');
  alert.textContent=alert.hidden?'':message;
}
function signOffScreen(){
  sheet.close();
  main.replaceChildren();nav.replaceChildren();tools.replaceChildren();
  document.body.classList.add('locked');
}
async function logout(){
  if(leaving)return;
  leaving=true;
  signOffScreen();
  const pending=state.history.some(h=>h.id&&h.card&&!h.synced);
  await Promise.allSettled([auth.signOut(connection),pending?Promise.resolve():clearProfile()]);
  history.replaceState(null,"",location.pathname+location.search);
  location.reload();
}
async function syncCloud(){
  if(leaving) return;
  if(!navigator.onLine){status('Offline · Dein Lernstand wird beim nächsten Verbinden abgeglichen.');return;}
  if(syncing){queued=true;return;}
  syncing=true;
  try {
    try {await synchronize(state);}
    catch(err) {
      if(err.status!==401)throw err;
      await connection.renew(connection,true);
      await synchronize(state);
    }
    if(leaving)return;
    status('Synchronisiert um '+new Date().toLocaleTimeString('de-CH',{hour:'2-digit',minute:'2-digit'}));
    saveState(state);
    if(page!=='runde'&&!sheet.open){
      if(page==='vorlesung'){
        course=activeSemester(state).courses.find(c=>c.id===course?.id);
        if(!course){go('');return;}
      }
      render();
    }
  }catch(err){
    if(leaving)return;
    if(err.expired){
      leaving=true;signOffScreen();location.reload();return;
    }
    status('Fehler beim Abgleich · '+err.message);
    saveState(state);
  }finally{
    syncing=false;
    if(queued){queued=false;void syncCloud();}
  }
}
const emptyFilters = () => ({course:course?.id || '',kind:'',chapter:''});
function tell(text) {
  toast.textContent=text;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove('visible'),3000);
}

function appearance() {
  const {theme, reduceMotion} = state.settings;
  document.documentElement.dataset.theme=theme;
  document.documentElement.classList.toggle('reduced',reduceMotion);
  document.querySelector('meta[name="theme-color"]').content=theme==='dark'?'#121b2d':'#ffffff';
  tools.innerHTML=tool('theme',theme==='dark'?'sun':'moon',theme==='dark'?'Hellen Modus aktivieren':'Dunkelmodus aktivieren')+
    '<span class="divider"></span>'+tool('settings','gear','Einstellungen');
}

function router() {
  if(leaving)return;
  sheet.close();
  let [key,id] = location.hash.replace(/^#\/?/, '').split('/');
  if(key!=='runde') session=null;
  if(key==='vorlesung') {
    const parent=state.semesters.find(s=>s.courses.some(c=>c.id===id));
    if (parent && parent.number!==state.active) {
      state.active=parent.number; saveState(state);
    }
  }
  course=key==='vorlesung' ? activeSemester(state).courses.find(c=>c.id===id):null;
  if ((key==='vorlesung'&&!course) || (key==='runde'&&!session) || !['','vorlesung','lernen','statistik','runde'].includes(key)) {
    history.replaceState(null,'','#/');
    key='';
  }
  page=key;
  filter=emptyFilters();
  render(true);
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
}

function go(path,replace=false) {
  if(replace) history.replaceState(null,'','#/'+path);
  else if(location.hash!=='#/'+path) history.pushState(null,'','#/'+path);
  router();
}

function render(animate=false) {
  if(leaving)return;
  const selected=page==='vorlesung'?'':page==='runde'?'lernen':page;
  const links=[['','grid','Übersicht'],['lernen','learn','Lernen'],['statistik','chart','Statistik']];
  nav.innerHTML=links.map(([target,glyph,label])=>
    `<a href="#/${target}" ${selected===target?'aria-current="page"':''}>${icon(glyph,19)}${label}</a>`).join('');
  document.body.classList.toggle('in-round',page==='runde');
  document.title=(course?.name || (page==='runde'?'Lernrunde':links.find(([k])=>k===selected)?.[2]))+' · Lernapp';
  let html;
  switch(page) {
    case 'vorlesung': html=courseView(state,course,filter);break;
    case 'lernen': html=learning(state,filter);break;
    case 'statistik': html=stats(state);break;
    case 'runde': html=roundView(state,session);break;
    default: html=home(state);
  }
  main.innerHTML=`<div class="${animate?'enter':''}">${html}</div>`;
}
function noCards() {
  dialog('Noch keine Karten',`<p>${course?'Für '+esc(course.name):'Im '+state.active+'. Semester'} gibt es noch keine Karteikarten.</p>
    <p>Im Testlauf kannst du die Selbstkontrolle ausprobieren. Er zählt nicht für die Statistik.</p>
    <div class="foot">${btn('demo','Testlauf starten','play','primary wide')}</div>`);
}

function begin(cards,demo=false) {
  const origin=page==='runde'?session.origin:page==='vorlesung'?'vorlesung/'+course.id:page;
  const previous=page==='runde'?session.previous:{...filter};
  session={...makeSession(cards,demo),origin,previous};
  go('runde',page==='runde');
}
function start(all=false) {
  const cards=selectedCards(state,filter);
  if (!cards.length) {noCards();return;}
  const queue=makeQueue(cards,state.progress,{all,limit:state.settings.roundSize});
  if (!queue.length) {
    dialog('Alles wiederholt',`<p>Für diese Auswahl sind gerade keine Karten fällig. Beim freien Üben kannst du schon früher weiterlernen.</p>
      <div class="foot">${btn('free','Frei üben','learn','primary wide')}</div>`);
    return;
  }
  begin(queue);
}
function demo() {
  // Transient UI walkthrough only. No course, catalog or storage entry.
  begin([
    {id:'test-1',kind:'Bedienung',question:'Wie deckst du die Lösung auf?',answer:'Mit „Lösung anzeigen“. Jetzt kannst du selbst einschätzen, wie gut du die Antwort wusstest.'},
    {id:'test-2',kind:'Wiederholung',question:'Bei welcher Bewertung kommt eine Karte am schnellsten wieder?',answer:'Bei „Falsch“. Die Karte wird nach fünf Minuten fällig. Wenn es genug andere Fragen gibt, siehst du sie schon in derselben Runde wieder.'}
  ],true);
}
function exitRound(){
  const {origin,previous}=session;
  go(origin,true);
  filter=previous;
  render();
}

function setTheme() {
  state.settings.theme=state.settings.theme==='light'?'dark':'light';
  saveState(state);appearance();
}
function showSettings() {
  settings(state,window.matchMedia('(display-mode: standalone)').matches || navigator.standalone);
}
function saveAndShow(message, dest=null) {
  saveState(state);
  sheet.close();
  if (dest!==null) go(dest);
  else render();
  if (message) tell(message);
}
function removeDialog(label,message,confirmAction) {
  dialog(label,`<p>${esc(message)}</p><div class="btn-row right">${btn('close','Abbrechen','','secondary')}${btn(confirmAction,'Löschen','trash','red')}</div>`);
}
function showInstall() {
  if (installPrompt) {
    const prompt=installPrompt;installPrompt=null;
    sheet.close();prompt.prompt();return;
  }
  dialog('App installieren',`<p>Öffne Lernapp im Browser auf deinem Handy.</p>
    <p><b>iPhone</b><br>Öffne in Safari das Teilen-Menü und wähle „Zu Home-Bildschirm hinzufügen“. Aktiviere „Als Web-App öffnen“ und tippe auf „Hinzufügen“.</p>
    <p><b>Android</b><br>Öffne in Chrome das Dreipunkt-Menü und wähle „Installieren und Verknüpfung erstellen“ oder „Zum Startbildschirm hinzufügen“. Bestätige mit „Installieren“.</p>
    <p class="small">Die verfügbaren Optionen hängen von deinem Browser ab. Bei verbundener Datenbank wird dein Lernstand synchronisiert.</p>`);
}
const actions={
  theme:setTheme, settings:showSettings, close:()=>sheet.close(),
  grid:()=>setLayout('grid'), list:()=>setLayout('list'),
  semesters:()=>semesters(state), 
  semester:el=>{state.active=Number(el.dataset.value);saveAndShow('','');},
  'card-detail':el=>{
    activeCard=selectedCards(state).find(c=>c.id===el.dataset.id);
    if(activeCard) cardDetail(activeCard);
  },
  'clear-filter':()=>{filter=emptyFilters();render();},
  'start':()=>start(), 'course-start':()=>start(), free:()=>start(true),
  source:()=>{sheet.close();syncCloud();}, logout, how:()=>dialog('Wiederholungen',rules()),
  demo, exit:exitRound, install:showInstall,
  reveal:()=>{
    if(!session?.queue.length || session.shown) return;
    session.shown=true;render();
    const solution=main.querySelector('.solution');
    solution?.focus({preventScroll:true});
    if(solution && solution.getBoundingClientRect().top<0) solution.scrollIntoView({block:'start'});
  },
  rate:el=>{
    if(!session || !rate(state,session,el.dataset.grade)) return;
    if(!session.demo) {saveState(state);syncCloud();}
    render();window.scrollTo(0,0);
    main.focus({preventScroll:true});
  }
};

function setLayout(layout) {
  state.settings.layout=layout;
  saveState(state);render();
  main.querySelector('[data-action="'+layout+'"]').focus({preventScroll:true});
}
document.addEventListener('click',event=>{
  const el=event.target.closest('[data-action]');
  if (el && !el.disabled) {
    actions[el.dataset.action]?.(el);
  }
  else if(event.target===sheet) {
    const r=sheet.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) sheet.close();
  }
  if(event.target.closest('.skip')) {event.preventDefault();main.focus();}
});
document.addEventListener('change',event=>{
  const el=event.target;
  if(el.dataset.filter) {
    const key=el.dataset.filter;
    filter[key]=el.value;
    if(key==='course') filter.chapter='';
    render();
    main.querySelector('[data-filter="'+key+'"]')?.focus({preventScroll:true});
  }
  if(el.dataset.setting) {
    if(el.dataset.setting==='dark') return setTheme();
    if(el.dataset.setting==='roundSize') state.settings.roundSize=Number(el.value);
    if(el.dataset.setting==='reduceMotion') state.settings.reduceMotion=el.checked;
    saveState(state);
    document.documentElement.classList.toggle('reduced',state.settings.reduceMotion);
    if(page!=='runde') render();
  }
});

document.addEventListener('keydown', e=>{
  if (page!=='runde' || e.repeat || e.metaKey || e.altKey || e.ctrlKey || sheet.open || !session) return;
  if(e.key==='Escape') exitRound();
  if(e.target.closest('button,a,select,input,textarea')) return;
  if((e.key===' '||e.key==='Enter')&&!session.shown && session.queue.length) {
    e.preventDefault();actions.reveal();
  }else if(session.shown && /^[123]$/.test(e.key)) {
    e.preventDefault();actions.rate({dataset:{grade:grades[Number(e.key)-1]}});
  }
});

window.addEventListener('hashchange',router);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{installPrompt=null;tell('Lernapp wurde installiert');});
let lastRefresh=Date.now();
function refreshDue(){
  const now=Date.now();
  if(document.hidden || page==='runde' || sheet.open || document.activeElement?.matches('button,select,input,textarea,a')) return;
  const changed=new Date(lastRefresh).toDateString()!==new Date(now).toDateString() ||
    Object.values(state.progress).some(p=>p.due>lastRefresh && p.due<=now);
  lastRefresh=now;
  if(changed) render();
}
document.addEventListener('visibilitychange',refreshDue);
setInterval(refreshDue,30000);
appearance();router();syncCloud();
window.addEventListener("online",syncCloud);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncCloud();});
setInterval(syncCloud,60000);
window.addEventListener('offline',syncCloud);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

}
