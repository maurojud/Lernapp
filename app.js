import {login,synchronize} from './cloud.js';
import {activeSemester, createSemester, saveCourse, validateCard, selectedCards, makeQueue, makeSession, rate, grades} from './core.js';
import {readState, saveState} from './storage.js';
import {readFromSupabase, mergeCards} from './source.js';
import {icon, btn, tool, count, esc} from './ui.js';
import {home, courseView, learning, stats, rules, roundView} from './views.js';
import {dialog, sheet, settings, courseForm, semesters, semesterForm, cardForm, cardDetail, sourceForm} from './forms.js';

const main=document.getElementById('main');
const nav=document.getElementById('navigation');
const tools=document.getElementById('tools');
const toast=document.getElementById('toast');
let state = await readState();
let session, activeCard, filter={}, page='', course, toastTimer, installPrompt;
let syncing=false;
async function syncCloud(){
 if(!state.cloud||syncing||!navigator.onLine)return;
 syncing=true;
 try{await synchronize(state);state.cloudStatus='Synchronisiert';saveState(state);if(page!=='runde'&&!sheet.open){if(page==='vorlesung'){course=activeSemester(state).courses.find(c=>c.id===course?.id);if(!course){go('');return;}}render();}}
 catch(e){state.cloudStatus=e.message;saveState(state);tell('Synchronisierung ausstehend – lokal gespeichert.');}
 finally{syncing=false;}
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
    <div class="foot">${btn('demo','Testlauf starten','play','primary wide')}${btn('new-card','Karte erstellen','plus','secondary wide')}</div>`);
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
  semesters:()=>semesters(state), 'new-semester':()=>semesterForm(state),
  semester:el=>{state.active=Number(el.dataset.value);saveAndShow('','');},
  'remove-semester':()=>removeDialog('Semester löschen?',`Das leere ${state.active}. Semester wird entfernt.`,'confirm-semester'),
  'confirm-semester':()=>{
    if (activeSemester(state).courses.length || state.semesters.length<2) return;
    state.semesters=state.semesters.filter(s=>s.number!==state.active);
    state.active=state.semesters.at(-1).number;
    saveAndShow('Semester gelöscht','');
  },
  'new-course':()=>courseForm(state), 'edit-course':()=>courseForm(state,course),
  'remove-course':()=>removeDialog('Vorlesung löschen?',`„${course.name}“ wird aus dem ${state.active}. Semester entfernt.`,'confirm-course'),
  'confirm-course':()=>{
    if(!course || selectedCards(state,{course:course.id}).length) return;
    const semester=activeSemester(state);
    semester.courses=semester.courses.filter(c=>c.id!==course.id);
    state.history=state.history.filter(v=>v.course!==course.id);
    saveAndShow('Vorlesung gelöscht','');
  },
  'new-card':()=>cardForm(state,filter), 'edit-card':()=>cardForm(state,filter,activeCard),
  'card-detail':el=>{
    activeCard=selectedCards(state).find(c=>c.id===el.dataset.id);
    if(activeCard) cardDetail(activeCard);
  },
  'remove-card':()=>removeDialog('Karte löschen?','Diese Frage und ihr Wiederholungsplan werden entfernt.','confirm-card'),
  'confirm-card':()=>{
    state.cards=state.cards.filter(c=>c.id!==activeCard.id);
    delete state.progress[activeCard.id];filter=emptyFilters();saveAndShow('Karte gelöscht');
  },
  'clear-filter':()=>{filter=emptyFilters();render();},
  'start':()=>start(), 'course-start':()=>start(), free:()=>start(true),
  source:()=>sourceForm(state), how:()=>dialog('Wiederholungen',rules()),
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
    if(state.cloud && ['new-card','edit-card','remove-card','confirm-card','new-course','edit-course','remove-course','confirm-course','new-semester','remove-semester','confirm-semester'].includes(el.dataset.action)){tell('Lerninhalte bitte im Supabase Table Editor verwalten.');return;}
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

sheet.addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.target;
  const data=Object.fromEntries(new FormData(form));
  const error=form.querySelector('.error');
  error.textContent='';
  try {
    switch(form.dataset.mode){
      case 'semester':
        createSemester(state,Number(data.number));
        saveAndShow(data.number+'. Semester hinzugefügt','');break;
      case 'new-course':
      case 'edit-course': {
        const editing=form.dataset.mode==='edit-course';
        saveCourse(state,data.name,data.art,editing?course.id:null);
        saveAndShow(editing?'Vorlesung gespeichert':'Vorlesung hinzugefügt',editing?null:'');
        break;
      }
      case 'card': {
        const next={id:data.id || crypto.randomUUID(), course:data.course, chapter:data.chapter.trim(), kind:data.kind, question:data.question.trim(), answer:data.answer.trim()};
        validateCard(next,activeSemester(state).courses);
        state.cards=mergeCards(state.cards,[next]);
        filter=emptyFilters();
        const changeCourse=course && next.course!==course.id;
        saveAndShow('Karte gespeichert',changeCourse?'vorlesung/'+next.course:null);break;
      }
      case 'import': {
        if(syncing) throw new Error('Synchronisierung läuft. Bitte kurz warten.');
        if(state.cloud && state.cloud.session.user.email!==data.email.trim()) throw new Error('Dieses Gerät ist bereits mit einem anderen Konto verbunden.');
        const c=await login(data.project,data.key,data.email.trim(),data.password);
        if(state.cloud && (state.cloud.project!==c.project||state.cloud.session.user.id!==c.session.user.id)) throw new Error('Kontowechsel wird nicht unterstützt.');
        state.cloud=c;saveState(state);sheet.close();await syncCloud();tell(state.cloudStatus);break;
      }
    }
  }catch(err){
    error.textContent=err.message || 'Die Eingaben konnten nicht gespeichert werden.';
    error.scrollIntoView({block:'nearest'});
    if(form.dataset.mode==='import'){
      const submit=form.querySelector('[type=submit]');
      submit.disabled=false;submit.textContent='Verbinden';
    }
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
if('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(()=>{ /* The app also works without offline support. */ });
}
